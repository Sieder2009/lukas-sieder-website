/* Die 3D-Abfahrt: eine Piste durch den verschneiten Wald, jedes Rennen ist ein Tor. */
import * as THREE from "three";
import fichte1 from "./teile/fichte1.webp";
import fichte2 from "./teile/fichte2.webp";
import gruppe from "./teile/gruppe.webp";
import pisteBild from "./teile/piste.jpg";
import tiefBild from "./teile/tief.jpg";

export interface Tafel { gross: string; ort: string; datum: string }
export interface Schilder { tore: Tafel[]; ziel: string; start: [string, string] }

type Bildnetz = THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;

const ERSTES = 26;        // Meter bis zum ersten Tor
const ABSTAND = 15;       // Meter zwischen zwei Toren
const SEITE = 3.05;       // Abstand der Tore von der Mitte
const SCHWUNG = 1.2;      // so weit fährt die Kamera nach links und rechts
const HORIZONT = 0.6;     // Höhe des Horizonts im Bild (0 = oben)
const FOTO = { b: 2600, h: 1463, x: 0.505, y: 0.763 }; // Pistenkante im Waldfoto
const WALD = 168;         // Länge eines Waldstücks, das sich wiederholt
const SPRAY = { b: 9.4, l: 9.7 }; // Schriftfeld auf dem Schnee vor dem Start, in Metern
const ROT = "#d5202f";
const BLAU = "#1556b0";

const weich = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hang = (x: number): number => weich(7.5, 34, Math.abs(x)) * 6.5;

const lade = (url: string): Promise<HTMLImageElement> => new Promise((ok, fehler) => {
  const bild = new Image();
  bild.onload = () => ok(bild);
  bild.onerror = () => fehler(new Error("Bild fehlt"));
  bild.src = url;
});

function zufall(saat: number): () => number {
  let s = saat;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

interface Baum { x: number; z: number; b: number; h: number; art: number; flip: number; hell: number }
interface Tor { gruppe: THREE.Group; fahne: Bildnetz; z: number }

export class Abfahrt {
  readonly laenge: number;
  /** Ab diesem Anteil der Strecke ist man unter dem Zielbanner durch */
  readonly zielAnteil: number;
  private renderer: THREE.WebGLRenderer;
  private szene = new THREE.Scene();
  private kamera = new THREE.PerspectiveCamera(58, 1, 0.1, 400);
  private boden = new THREE.Group();
  private tore: Tor[] = [];
  private banner: Bildnetz | null = null;
  private spray: Bildnetz | null = null;
  private baeume: Baum[] = [];
  private baumDaten: Record<"aOrt" | "aMass" | "aArt", THREE.InstancedBufferAttribute> | null = null;
  private zeit = { value: 0 };
  private kameraOrt = { value: new THREE.Vector3() };
  private ziel = 0;
  private stand = 0;
  private tor = -2;
  private bild = 0;
  private vorher = 0;
  private guete = 1;
  private messung = { zeit: 0, bilder: 0 };

  constructor(
    private leinwand: HTMLCanvasElement,
    private kulisse: HTMLElement,
    private schilder: Schilder,
    private beiTor: (nr: number) => void,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas: leinwand, alpha: true, antialias: true, powerPreference: "high-performance" });
    this.renderer.setClearColor(0, 0);
    this.renderer.sortObjects = true;
    this.kamera.rotation.order = "YXZ";
    const ziel = ERSTES + (schilder.tore.length - 1) * ABSTAND + 24;
    this.laenge = ziel + 9;
    this.zielAnteil = ziel / this.laenge;
  }

  async baue(): Promise<void> {
    const [f1, f2, g, p, t] = await Promise.all([lade(fichte1), lade(fichte2), lade(gruppe), lade(pisteBild), lade(tiefBild), document.fonts.load("900 expanded 100px Archivo").catch(() => [])]);
    this.baueBoden(p, t);
    this.baueSpray();
    this.baueSpur();
    this.baueWald([f1, f2, g]);
    this.schilder.tore.forEach((tafel, i) => this.baueTor(tafel, i));
    this.baueZiel();
    this.baueSchnee();
    new ResizeObserver(() => this.messe()).observe(this.leinwand);
    this.messe();
  }

  /** Andere Sprache: Tore, Zielbanner und Startschrift neu bemalen */
  beschrifte(schilder: Schilder): void {
    this.schilder = schilder;
    const tausche = (netz: Bildnetz | null, neu: THREE.MeshBasicMaterial): void => {
      if (!netz) return;
      netz.material.map?.dispose();
      netz.material.dispose();
      netz.material = neu;
    };
    this.tore.forEach((tor, i) => {
      const tafel = schilder.tore[i];
      if (tafel) tausche(tor.fahne, this.torStoff(tafel, i));
    });
    tausche(this.banner, this.zielStoff());
    tausche(this.spray, this.sprayStoff());
    this.tor = -2;
  }

  /** 0 = Start, 1 = Ziel */
  setze(anteil: number): void { this.ziel = Math.min(1, Math.max(0, anteil)); }

  laufen(an: boolean): void {
    cancelAnimationFrame(this.bild);
    if (!an) return;
    this.vorher = performance.now();
    this.messung = { zeit: this.vorher, bilder: 0 };
    const schleife = (jetzt: number): void => {
      this.bild = requestAnimationFrame(schleife);
      const dt = Math.min(0.05, Math.max(0, (jetzt - this.vorher) / 1000));
      this.vorher = jetzt;
      this.zeichne(dt);
      this.pruefeTempo(jetzt);
    };
    this.bild = requestAnimationFrame(schleife);
  }

  /** Auf langsamen Geräten lieber etwas gröber als ruckelig */
  private pruefeTempo(jetzt: number): void {
    if (++this.messung.bilder < 45) return;
    const proBild = (jetzt - this.messung.zeit) / this.messung.bilder;
    this.messung = { zeit: jetzt, bilder: 0 };
    if (proBild < 25 || proBild > 400 || this.guete < 0.55) return;
    this.guete *= 0.82;
    this.messe();
  }

  private textur(quelle: TexImageSource, wiederholen = false): THREE.Texture {
    const tx = new THREE.Texture(quelle);
    if (wiederholen) tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    tx.needsUpdate = true;
    return tx;
  }

  private linie(z: number): number {
    const t = (-z - ERSTES) / ABSTAND;
    const rand = weich(-1.5, 0, t) * (1 - weich(this.schilder.tore.length - 1, this.schilder.tore.length, t));
    return Math.cos(Math.PI * t) * SCHWUNG * rand;
  }

  private baueBoden(piste: HTMLImageElement, tief: HTMLImageElement): void {
    const form = new THREE.PlaneGeometry(150, 190, 100, 1);
    form.rotateX(-Math.PI / 2);
    form.translate(0, 0, -85);
    const ort = form.getAttribute("position");
    for (let i = 0; i < ort.count; i++) ort.setY(i, hang(ort.getX(i)));
    const stoff = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false,
      uniforms: { uPiste: { value: this.textur(piste, true) }, uTief: { value: this.textur(tief, true) }, uKam: this.kameraOrt },
      vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `
        uniform sampler2D uPiste, uTief; uniform vec3 uKam; varying vec3 vW;
        void main(){
          float d = uKam.z - vW.z, ax = abs(vW.x);
          float n = texture2D(uTief, vW.xz / 23.).r;
          vec3 p = texture2D(uPiste, vW.xz / vec2(5.2, 6.)).rgb;
          vec3 t = texture2D(uTief, vW.xz / 8.5).rgb;
          float kante = ax + (n - .8) * 5.;
          vec3 c = mix(p, t * mix(.93, 1., smoothstep(8., 14., ax)), smoothstep(7.2, 8., kante));
          c *= mix(vec3(1.), vec3(.66, .8, .9), exp(-pow((kante - 7.5) / .42, 2.)));
          c *= .9 + .13 * smoothstep(.55, .95, texture2D(uTief, vW.xz / 41.).g);
          c = pow(c, vec3(1.5, 1.32, 1.16));
          c = mix(c, vec3(.835, .905, .95), 1. - exp(-d * .012));
          gl_FragColor = vec4(c, 1. - smoothstep(70., 135., d));
        }`,
    });
    const netz = new THREE.Mesh(form, stoff);
    netz.renderOrder = 0;
    netz.frustumCulled = false;
    this.boden.add(netz);
    this.szene.add(this.boden);
  }

  /** Farbe auf Schnee: leicht durchscheinend, mit ausgefranstem Rand und kleinen Lücken */
  private spritze(s: CanvasRenderingContext2D, b: number, h: number, farbe: string, male: () => void): void {
    const r = zufall(815);
    s.fillStyle = farbe;
    s.shadowColor = farbe;
    s.shadowBlur = 9;
    male();
    s.shadowBlur = 0;
    s.globalCompositeOperation = "destination-out";
    for (let i = 0; i < (b * h) / 260; i++) {
      s.globalAlpha = 0.1 + r() * 0.35;
      s.beginPath();
      s.arc(r() * b, r() * h, 0.8 + r() * 2.6, 0, 6.3);
      s.fill();
    }
    s.globalAlpha = 1;
    s.globalCompositeOperation = "source-over";
  }

  private sprayStoff(): THREE.MeshBasicMaterial {
    const N = 1024;
    const stoff = this.stoffbild(N, N, (s) => this.spritze(s, N, N, "#1c62b4", () => {
      // Die nahe Zeile ist schmaler, damit beide aus Fahrersicht gleich breit wirken
      const zeile = (text: string, oben: number, unten: number, breit: number): void => {
        s.font = "900 expanded 100px Archivo, Arial, sans-serif";
        const mass = s.measureText(text);
        const hoch = mass.actualBoundingBoxAscent;
        s.save();
        s.translate(N / 2, unten);
        s.scale((N * breit) / mass.width, (unten - oben) / hoch);
        s.textAlign = "center";
        s.fillText(text, 0, 0);
        s.restore();
      };
      zeile(this.schilder.start[0], 30, 590, 0.94);
      zeile(this.schilder.start[1], 690, 985, 0.47);
    }));
    stoff.opacity = 0.86;
    stoff.depthTest = false;
    stoff.depthWrite = false;
    return stoff;
  }

  /** Der Titel steht wie mit blauer Rennfarbe gespritzt vor dem Start im Schnee. */
  private baueSpray(): void {
    const netz = new THREE.Mesh(new THREE.PlaneGeometry(SPRAY.b, SPRAY.l), this.sprayStoff());
    netz.rotation.x = -Math.PI / 2;
    netz.renderOrder = 0.5;
    this.spray = netz;
    this.szene.add(netz);
  }

  /** Die Ideallinie: zwei frisch gezogene Kanten im Schnee. */
  private baueSpur(): void {
    const schritt = 0.5;
    const n = Math.ceil((this.laenge + 30) / schritt);
    const ort = new Float32Array((n + 1) * 6);
    const uv = new Float32Array((n + 1) * 4);
    const ecken: number[] = [];
    for (let i = 0; i <= n; i++) {
      const z = 4 - i * schritt;
      const x = this.linie(z);
      const schraeg = (this.linie(z - 0.2) - this.linie(z + 0.2)) / 0.4;
      const b = 0.3 + Math.abs(schraeg) * 0.12;
      ort.set([x - b, 0.01, z, x + b, 0.01, z], i * 6);
      uv.set([0, i * schritt, 1, i * schritt], i * 4);
      if (i < n) ecken.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const form = new THREE.BufferGeometry();
    form.setAttribute("position", new THREE.BufferAttribute(ort, 3));
    form.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    form.setIndex(ecken);
    const netz = new THREE.Mesh(form, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
      uniforms: { uKam: this.kameraOrt },
      vertexShader: `varying vec2 vU; varying float vZ; void main(){ vU = uv; vZ = position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `
        uniform vec3 uKam; varying vec2 vU; varying float vZ;
        float rille(float m){ return exp(-pow((vU.x - m) / .085, 2.)); }
        float grat(float m){ return exp(-pow((vU.x - m) / .05, 2.)); }
        void main(){
          float d = uKam.z - vZ;
          float r = max(rille(.24), rille(.76)), h = max(grat(.39), grat(.91));
          float a = max(r * .62, h * .7) * (1. - smoothstep(25., 85., d));
          gl_FragColor = vec4(mix(vec3(.36,.55,.7), vec3(1.), step(r, h)), a);
        }`,
    }));
    netz.renderOrder = 1;
    netz.frustumCulled = false;
    this.szene.add(netz);
  }

  private baueWald(bilder: HTMLImageElement[]): void {
    // Alle Bäume in eine gemeinsame Textur
    const blatt = document.createElement("canvas");
    blatt.width = 2048;
    blatt.height = 1024;
    const stift = blatt.getContext("2d");
    const felder: [number, number, number][] = [];
    let links = 24;
    for (const b of bilder) {
      stift?.drawImage(b, links, 1024 - b.height - 8);
      felder.push([links / 2048, b.width / 2048, b.width / b.height]);
      links += b.width + 60;
    }
    const tx = this.textur(blatt);
    tx.premultiplyAlpha = true;

    const r = zufall(4711);
    const reihen = [9.6, 12.6, 16, 20.5, 26, 33];
    reihen.forEach((x, reihe) => {
      const weite = 3.4 + reihe * 0.5;
      for (const seite of [-1, 1]) {
        for (let z = r() * weite; z < WALD; z += weite * (0.75 + r() * 0.7)) {
          const art = reihe === 0 ? (r() < 0.55 ? 0 : 1) : Math.floor(r() * 3);
          const h = (reihe === 0 ? 5.5 : 8) + r() * (reihe === 0 ? 4 : 6);
          this.baeume.push({ x: seite * (x + r() * 2.4), z: -z, h, b: h * (felder[art]?.[2] ?? 0.5), art, flip: r() < 0.5 ? -1 : 1, hell: 0.84 + r() * 0.2 });
        }
      }
    });

    const n = this.baeume.length * 2;
    const instanz = (g: number): THREE.InstancedBufferAttribute => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(n * g), g);
      a.setUsage(THREE.DynamicDrawUsage);
      return a;
    };
    this.baumDaten = { aOrt: instanz(3), aMass: instanz(2), aArt: instanz(3) };
    const bau = (schatten: boolean): THREE.Mesh => {
      const form = new THREE.InstancedBufferGeometry();
      form.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
      form.setIndex([0, 1, 2, 0, 2, 3]);
      for (const [name, a] of Object.entries(this.baumDaten ?? {})) form.setAttribute(name, a);
      form.instanceCount = n;
      const netz = new THREE.Mesh(form, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
        premultipliedAlpha: true,
        uniforms: { uBlatt: { value: tx }, uKam: this.kameraOrt, uFeld: { value: felder.map((f) => new THREE.Vector2(f[0], f[1])) } },
        vertexShader: `
          attribute vec3 aOrt, aArt; attribute vec2 aMass; uniform vec3 uKam; uniform vec2 uFeld[3];
          varying vec2 vU; varying float vD, vHell;
          void main(){
            vec2 q = position.xy; vec2 f = uFeld[int(aArt.x + .5)];
            ${schatten
              ? "vec3 w = aOrt + vec3(q.x * aMass.x * 1.5, 0., (q.y - .5) * aMass.x * .9); vU = q * vec2(2.) - vec2(0., 1.);"
              : "vec3 w = aOrt + vec3(q.x * aMass.x, q.y * aMass.y - .35, 0.); vU = vec2(f.x + (q.x * aArt.y + .5) * f.y, (8. + q.y * 900.) / 1024.);"}
            vD = uKam.z - aOrt.z; vHell = aArt.z;
            gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
          }`,
        fragmentShader: `
          uniform sampler2D uBlatt; varying vec2 vU; varying float vD, vHell;
          void main(){
            float sicht = (1. - smoothstep(115., 150., vD)) * smoothstep(.6, 2.4, vD);
            float dunst = 1. - exp(-vD * .0125);
            ${schatten
              ? "float a = .42 * exp(-dot(vU, vU) * 2.6) * sicht * (1. - dunst); gl_FragColor = vec4(vec3(.2,.38,.54) * a, a);"
              : "vec4 c = texture2D(uBlatt, vU); vec3 k = mix(c.rgb * vHell * vec3(.94,1.04,1.02), vec3(.74,.84,.91) * c.a, dunst); gl_FragColor = vec4(k, c.a) * sicht;"}
            if (gl_FragColor.a < .004) discard;
          }`,
      }));
      netz.renderOrder = schatten ? 2 : 3;
      netz.frustumCulled = false;
      return netz;
    };
    this.szene.add(bau(true), bau(false));
  }

  private stoffbild(b: number, h: number, male: (s: CanvasRenderingContext2D) => void): THREE.MeshBasicMaterial {
    const c = document.createElement("canvas");
    c.width = b;
    c.height = h;
    const s = c.getContext("2d");
    if (s) male(s);
    const tx = this.textur(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map: tx, transparent: true, side: THREE.DoubleSide });
  }

  private tuch(s: CanvasRenderingContext2D, b: number, h: number, farbe: string): void {
    s.fillStyle = farbe;
    s.fillRect(0, 14, b, h - 14);
    const falten = s.createLinearGradient(0, 0, b, h * 0.25);
    [0, 0.16, 0.3, 0.48, 0.66, 0.82, 1].forEach((p, i) => falten.addColorStop(p, i % 2 ? "rgba(255,255,255,.13)" : "rgba(0,10,30,.2)"));
    s.fillStyle = falten;
    s.fillRect(0, 14, b, h - 14);
    // Schnee auf der Oberkante
    s.fillStyle = "#fff";
    s.beginPath();
    s.moveTo(0, 20);
    for (let x = 0; x <= b; x += b / 14) s.quadraticCurveTo(x + b / 28, 18 + Math.abs(Math.sin(x * 0.07 + b)) * 18, x + b / 14, 17 + Math.abs(Math.sin(x * 0.05)) * 8);
    s.lineTo(b, 4);
    s.quadraticCurveTo(b / 2, -4, 0, 6);
    s.fill();
  }

  private torStoff(tafel: Tafel, i: number): THREE.MeshBasicMaterial {
    const B = 512;
    const H = 320;
    return this.stoffbild(B, H, (s) => {
      this.tuch(s, B, H, i % 2 ? BLAU : ROT);
      s.fillStyle = "#fff";
      s.textAlign = "center";
      const passe = (text: string, gewicht: string, gross: number, y: number): void => {
        let g = gross;
        do s.font = `${gewicht} expanded ${g}px Archivo, Arial, sans-serif`; while (s.measureText(text).width > B - 56 && (g -= 4) > 20);
        s.fillText(text, B / 2, y);
      };
      const zahl = /^\d+$/.test(tafel.gross);
      passe(tafel.gross, "900", zahl ? 172 : 86, zahl ? 178 : 154);
      passe(tafel.ort, "800", 58, 246);
      passe(tafel.datum, "600", 36, 293);
    });
  }

  private baueTor(tafel: Tafel, i: number): void {
    const farbe = i % 2 ? BLAU : ROT;
    const seite = i % 2 ? -1 : 1;
    const stoff = this.torStoff(tafel, i);
    const form = new THREE.PlaneGeometry(2, 1.25, 10, 1);
    const ort = form.getAttribute("position");
    for (let k = 0; k < ort.count; k++) ort.setZ(k, Math.cos(ort.getX(k) * 1.5) * 0.09);
    const gruppe = new THREE.Group();
    // Stangen gelten als durchsichtig, sonst zeichnet three.js sie vor dem Schnee und er deckt sie zu
    const fahne = new THREE.Mesh(form, stoff);
    fahne.position.y = 1.28;
    gruppe.add(fahne);
    for (const x of [-1, 1]) {
      const stange = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 8), new THREE.MeshBasicMaterial({ color: farbe, transparent: true }));
      stange.position.set(x, 1.02, 0);
      gruppe.add(stange);
    }
    const z = -(ERSTES + i * ABSTAND);
    gruppe.position.set(seite * SEITE, 0, z);
    gruppe.rotation.y = -seite * 0.28;
    gruppe.traverse((o) => { o.renderOrder = 5; });
    this.tore.push({ gruppe, fahne, z });
    this.szene.add(gruppe);
  }

  private zielStoff(): THREE.MeshBasicMaterial {
    return this.stoffbild(2048, 320, (s) => {
      this.tuch(s, 2048, 320, ROT);
      s.fillStyle = "#fff";
      s.textAlign = "center";
      s.font = "900 expanded 236px Archivo, Arial, sans-serif";
      s.fillText(this.schilder.ziel, 1024, 252);
    });
  }

  private baueZiel(): void {
    const ziel = new THREE.Group();
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(12.5, 1.95), this.zielStoff());
    this.banner = banner;
    banner.position.y = 4.5;
    ziel.add(banner);
    for (const x of [-6.2, 6.2]) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 5.6, 10), new THREE.MeshBasicMaterial({ color: "#2b4a63", transparent: true }));
      mast.position.set(x, 2.7, -0.05);
      ziel.add(mast);
    }
    // Die rot gespritzte Ziellinie im Schnee
    const linie = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 0.8), this.stoffbild(1024, 64, (s) => this.spritze(s, 1024, 64, "#c81e2c", () => s.fillRect(0, 10, 1024, 44))));
    linie.rotation.x = -Math.PI / 2;
    linie.position.y = 0.01;
    ziel.add(linie);
    ziel.position.z = -this.laenge * this.zielAnteil;
    ziel.traverse((o) => { o.renderOrder = 4; });
    this.szene.add(ziel);
  }

  private baueSchnee(): void {
    const n = innerWidth < 700 ? 420 : 900;
    const ort = new Float32Array(n * 3).map(() => Math.random() * 100);
    const form = new THREE.BufferGeometry();
    form.setAttribute("position", new THREE.BufferAttribute(ort, 3));
    const punkte = new THREE.Points(form, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false,
      uniforms: { uZeit: this.zeit, uKam: this.kameraOrt, uMass: { value: 1 } },
      vertexShader: `
        uniform float uZeit, uMass; uniform vec3 uKam; varying float vA;
        void main(){
          vec3 kiste = vec3(26., 13., 34.);
          vec3 p = position + vec3(sin(uZeit * .7 + position.z) * .6 + uZeit * .5, -uZeit * 1.5, 0.);
          p = mod(p - uKam + vec3(13., 5., 34.), kiste) - vec3(13., 5., 34.) + uKam;
          vec4 mv = viewMatrix * vec4(p, 1.);
          vA = smoothstep(.4, 2., -mv.z) * (1. - smoothstep(22., 34., -mv.z));
          gl_PointSize = min(34., uMass * (.02 + fract(position.x) * .035) / -mv.z);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `varying float vA; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(mix(vec3(1.), vec3(.78,.88,.95), r), (1. - smoothstep(.35, 1., r)) * vA * .95); }`,
    }));
    punkte.renderOrder = 8;
    punkte.frustumCulled = false;
    punkte.name = "schnee";
    this.szene.add(punkte);
  }

  private messe(): void {
    const b = this.leinwand.clientWidth;
    const h = this.leinwand.clientHeight;
    if (!b || !h) return;
    const dichte = Math.min(b < 700 ? 1.5 : 1.75, devicePixelRatio || 1) * this.guete;
    this.renderer.setPixelRatio(dichte);
    this.renderer.setSize(b, h, false);
    this.kamera.aspect = b / h;
    this.kamera.fov = b / h < 0.8 ? 72 : 58;
    this.kamera.updateProjectionMatrix();
    const schnee = this.szene.getObjectByName("schnee");
    if (schnee instanceof THREE.Points) (schnee.material as THREE.ShaderMaterial).uniforms["uMass"]!.value = h * dichte;
    const fh = Math.max((b * 1.15 * FOTO.h) / FOTO.b, (HORIZONT * h * 1.14) / FOTO.y);
    const fb = (fh * FOTO.b) / FOTO.h;
    Object.assign(this.kulisse.style, {
      width: `${fb}px`, height: `${fh}px`,
      left: `${b / 2 - FOTO.x * fb}px`, top: `${HORIZONT * h - FOTO.y * fh}px`,
      transformOrigin: `${FOTO.x * 100}% ${FOTO.y * 100}%`,
    });
    if (this.spray) {
      const brennweite = h / 2 / Math.tan(THREE.MathUtils.degToRad(this.kamera.fov / 2));
      const [von, bis] = b / h < 0.8 ? [6.4, 22] : [4.3, 14]; // im Hochformat weiter weg, darunter stehen die Knöpfe
      this.spray.position.z = -(von + bis) / 2;
      this.spray.scale.y = (bis - von) / SPRAY.l;
      this.spray.scale.x = Math.min(1, (0.9 * b * (von + (bis - von) * 0.6)) / brennweite / SPRAY.b);
    }
    this.zeichne(0);
  }

  private zeichne(dt: number): void {
    this.zeit.value += dt;
    this.stand += (this.ziel - this.stand) * (dt ? 1 - Math.exp(-dt * 7) : 1);
    const weg = this.stand * this.laenge;
    const z = -weg;
    const tempo = Math.abs(this.ziel - this.stand) * this.laenge;
    const kurve = (this.linie(z - 1) - this.linie(z + 1)) / 2;
    const druck = this.linie(z - 2.5) + this.linie(z + 2.5) - 2 * this.linie(z);
    const k = this.kamera;
    k.position.set(this.linie(z), 1.78 + Math.sin(weg * 1.7) * Math.min(0.025, tempo * 0.01), z);
    const halb = Math.tan(THREE.MathUtils.degToRad(k.fov / 2));
    k.rotation.set(Math.atan((HORIZONT - 0.5) * 2 * halb), -kurve * 0.42, druck * 0.075);
    k.updateMatrixWorld();
    this.kameraOrt.value.copy(k.position);
    this.boden.position.z = z;

    const schub = (Math.tan(k.rotation.y) / (halb * k.aspect)) * (this.leinwand.clientWidth / 2);
    this.kulisse.style.transform = `translate3d(${schub.toFixed(1)}px,0,0) rotate(${k.rotation.z.toFixed(4)}rad) scale(${(1 + this.stand * 0.1).toFixed(4)})`;

    this.ordneWald(z);
    for (const t of this.tore) {
      const d = z - t.z;
      t.gruppe.visible = d > 0.2 && d < 110;
      t.gruppe.rotation.x = -weich(3.4, 1.1, d) * 0.95;
    }
    const nr = Math.min(this.schilder.tore.length - 1, Math.floor((weg - ERSTES) / ABSTAND + 0.9));
    if (nr !== this.tor) {
      this.tor = nr;
      this.beiTor(nr);
    }
    this.renderer.render(this.szene, k);
  }

  /** Bäume von hinten nach vorn sortieren, damit die Äste sauber überlappen. */
  private ordneWald(z: number): void {
    const daten = this.baumDaten;
    if (!daten) return;
    const stueck = Math.floor(-z / WALD);
    const liste: { b: Baum; z: number }[] = [];
    for (const b of this.baeume) {
      for (const s of [stueck, stueck + 1]) {
        const bz = b.z - s * WALD;
        const d = z - bz;
        if (d > 0.5 && d < 150) liste.push({ b, z: bz });
      }
    }
    liste.sort((p, q) => p.z - q.z);
    const { aOrt, aMass, aArt } = daten;
    const n = aOrt.count;
    for (let i = 0; i < n; i++) {
      const e = liste[i];
      if (!e) { aMass.setXY(i, 0, 0); continue; }
      aOrt.setXYZ(i, e.b.x, hang(e.b.x), e.z);
      aMass.setXY(i, e.b.b, e.b.h);
      aArt.setXYZ(i, e.b.art, e.b.flip, e.b.hell);
    }
    aOrt.needsUpdate = aMass.needsUpdate = aArt.needsUpdate = true;
  }
}
