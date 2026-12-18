/* Die 3D-Abfahrt: ein Rennkurs durch den verschneiten Wald, jedes Rennen ist ein Tor.
   Tor und Zieltransparent sind ein Modell aus Blender (teile/tor.glb), es wird einmal geladen und vervielfältigt. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Auslauf } from "./auslauf";
import { Gelaende, weich } from "./gelaende";
import { Ideallinie, scheitel, type Tor } from "./ideallinie";
import { KARTE, malSpuren } from "./spuren";
import { Wald, ladeBild } from "./wald";
import kornBild from "./teile/korn.webp";
import leuteBild from "./teile/leute.webp";
import lichtTor from "./teile/licht-tor.jpg";
import lichtZiel from "./teile/licht-ziel.jpg";
import tiefBild from "./teile/tiefschnee.webp";
import modell from "./teile/tor.glb";
import { LICHT, WURF } from "./licht";

export interface Tafel { gross: string; ort: string; datum: string }
export interface Schilder { tore: Tafel[]; ziel: string; start: [string, string]; name: string; zuruf: string }

type Netz = THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
type Ort = [number, number, number];

const ERSTES = 27;        // Meter bis zum ersten Tor
const TUCH = 1.3;         // Breite des Tortuchs
const HORIZONT = 0.6;     // Höhe des Horizonts im Bild (0 = oben)
const FOTO = { b: 2600, h: 1463, x: 0.505, y: 0.763 }; // Pistenkante im Waldfoto
const RAND = 6.8;         // hier stehen die Fangnetze
const BREMSEN = 21;       // so weit hinter der Ziellinie bleibt man stehen
const ROT = "#c8141f";
const BLAU = "#1450a8";

function zufall(saat: number): () => number {
  let s = saat;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export class Abfahrt {
  /** Gefahrene Strecke in Metern */
  readonly laenge: number;
  /** Ab diesem Anteil der Strecke ist man im Ziel */
  readonly zielAnteil: number;
  private tore: Tor[] = [];
  private ziel: number;
  private linie: Ideallinie;
  private anfang: number;
  private land: Gelaende;

  private renderer: THREE.WebGLRenderer;
  private szene = new THREE.Scene();
  private schattenSzene = new THREE.Scene();
  private schattenBild = new THREE.WebGLRenderTarget(8, 8, { depthBuffer: false, samples: 4 });
  private kamera = new THREE.PerspectiveCamera(58, 1, 0.12, 260);
  private boden: Netz | null = null;
  private wald: Wald | null = null;
  private bauten: { gruppe: THREE.Group; fahne: Netz; z: number }[] = [];
  private transparent: Netz | null = null;
  private auslauf: Auslauf | null = null;
  private zeit = { value: 0 };
  private kameraOrt = { value: new THREE.Vector3() };
  private wunsch = 0;
  private stand = 0;
  private fahrt = 0;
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
    this.kamera.rotation.order = "YXZ";
    // Kein Kurs ist gleichmäßig gesteckt: Abstand und Versatz wechseln von Tor zu Tor
    const r = zufall(4242);
    let w = ERSTES;
    schilder.tore.forEach((_, i) => {
      this.tore.push({ w, seite: i % 2 ? -1 : 1, stange: 1.15 + r() * 0.45 });
      w += 14.2 + r() * 2.8;
    });
    this.ziel = w + 8;
    this.linie = new Ideallinie(scheitel(this.tore, this.ziel), -10, this.ziel + 50);
    this.land = new Gelaende(this.ziel);
    this.anfang = this.linie.strecke(0);
    this.laenge = this.linie.strecke(this.ziel + BREMSEN) - this.anfang;
    this.zielAnteil = (this.linie.strecke(this.ziel) - this.anfang) / this.laenge;
  }

  async baue(): Promise<void> {
    const [korn, tief, leute, l1, l2, gltf] = await Promise.all([
      ladeBild(kornBild), ladeBild(tiefBild), ladeBild(leuteBild), ladeBild(lichtTor), ladeBild(lichtZiel),
      new GLTFLoader().parseAsync(modell.slice().buffer, ""),
      document.fonts.load("900 expanded 100px Archivo").catch(() => []),
    ]);
    const teil = (name: string): THREE.BufferGeometry => (gltf.scene.getObjectByName(name) as THREE.Mesh).geometry;
    this.baueBoden(korn, tief);
    this.wald = await Wald.baue(this.land, this.kameraOrt, zufall(4711), (q) => this.textur(q));
    this.szene.add(this.wald.baeume);
    this.schattenSzene.add(this.wald.schatten);
    this.baueTore(teil("stoff"), teil("stange"), teil("gelenk"), this.textur(l1, false, false));
    this.baueZiel(teil("transparent"), this.textur(l2, false, false));
    this.baueFangnetze();
    this.auslauf = new Auslauf(this.land, {
      fest: (farbe, karten) => this.fest(farbe, karten), leinen: (b, h, male) => this.leinen(b, h, male), rohr: (a, b, r, seiten) => this.rohr(a, b, r, seiten),
      zufall: zufall(1963), kamera: this.kameraOrt, zeit: this.zeit,
    }, this.textur(leute, false, false), this.schilder.name, this.schilder.zuruf);
    this.szene.add(this.auslauf.gruppe);
    this.baueSchatten();
    this.baueLuft();
    new ResizeObserver(() => this.messe()).observe(this.leinwand);
    this.messe();
  }

  /** Andere Sprache: Tore, Zieltransparent und Startschrift neu bemalen */
  beschrifte(schilder: Schilder): void {
    this.schilder = schilder;
    const tausche = (netz: Netz | null, name: string, neu: THREE.Texture): void => {
      const platz = netz?.material.uniforms[name];
      if (!platz) return;
      (platz.value as THREE.Texture).dispose();
      platz.value = neu;
    };
    this.bauten.forEach((b, i) => {
      const tafel = schilder.tore[i];
      if (tafel) tausche(b.fahne, "uKarte", this.torBild(tafel, i));
    });
    tausche(this.transparent, "uKarte", this.zielBild());
    tausche(this.boden, "uSchrift", this.startBild());
    this.auslauf?.rufe(schilder.zuruf);
    this.tor = -2;
  }

  /** 0 = Start, 1 = Ziel */
  setze(anteil: number): void { this.wunsch = Math.min(1, Math.max(0, anteil)); }

  /** Stand der Uhr auf der Anzeigetafel */
  stoppe(zeit: string): void { this.auslauf?.schreibe(zeit); }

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

  private textur(quelle: TexImageSource, wiederholen = false, kippen = true): THREE.Texture {
    const tx = new THREE.Texture(quelle);
    if (wiederholen) tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.flipY = kippen;
    tx.anisotropy = Math.min(12, this.renderer.capabilities.getMaxAnisotropy());
    tx.needsUpdate = true;
    return tx;
  }

  private leinen(b: number, h: number, male: (s: CanvasRenderingContext2D) => void): THREE.Texture {
    const c = document.createElement("canvas");
    c.width = b;
    c.height = h;
    const s = c.getContext("2d");
    if (s) male(s);
    return this.textur(c, false, false);
  }

  /* ---------- Schnee ---------- */

  private baueBoden(korn: HTMLImageElement, tief: HTMLImageElement): void {
    const form = new THREE.PlaneGeometry(150, 190, 76, 152);
    form.rotateX(-Math.PI / 2);
    form.translate(0, 0, -85);
    const lang = this.ziel + KARTE.nach + KARTE.vor;
    const spur = this.textur(malSpuren(this.tore, this.ziel, this.linie, zufall(90210)), false, false);
    const stoff = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uKorn: { value: this.textur(korn, true) }, uTief: { value: this.textur(tief, true) }, uSpur: { value: spur },
        uSchrift: { value: this.startBild() }, uFeld: { value: new THREE.Vector4(0, -9, 9, 9) },
        uSchatten: { value: this.schattenBild.texture }, uBild: { value: new THREE.Vector2(1, 1) }, uKam: this.kameraOrt,
      },
      vertexShader: `
        varying vec3 vW; varying float vU; ${this.land.glsl}
        void main(){
          vec4 w = modelMatrix * vec4(position, 1.);
          vU = w.x - mitte(w.z);
          w.y = hang(vU, w.z) + hoehe(w.z);
          vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `
        uniform sampler2D uKorn, uTief, uSpur, uSchrift, uSchatten;
        uniform vec3 uKam; uniform vec2 uBild; uniform vec4 uFeld;
        varying vec3 vW; varying float vU; ${LICHT} ${this.land.glsl}
        float relief(vec2 k){ vec3 m = texture2D(uSpur, k).rgb; return m.b * .75 - m.r; }
        void main(){
          float d = uKam.z - vW.z, ax = abs(vU), w = -vW.z;
          float gross = texture2D(uTief, vW.xz / 37.).r + texture2D(uTief, vW.zx / 83.).g - 1.;
          float rand = ax - weite(vW.z) + gross * 2.4;
          float platz = smoothstep(${(this.ziel + 2).toFixed(2)}, ${(this.ziel + 9).toFixed(2)}, w); // im Auslauf ist der Schnee zerfahren
          float tief = smoothstep(7., 7.5, rand);

          // Spuren: aus der Karte wird ein Relief
          vec2 k = vec2((vU + ${KARTE.halb.toFixed(1)}) / ${(2 * KARTE.halb).toFixed(1)}, (w + ${KARTE.vor.toFixed(1)}) / ${lang.toFixed(2)});
          vec2 e = vec2(.0013, ${(0.07 / lang).toFixed(6)});
          float innen = 1. - smoothstep(6.1, 6.45, ax);
          vec3 m = texture2D(uSpur, k).rgb * innen;
          vec2 s = innen * vec2(relief(k + vec2(e.x, 0.)) - relief(k - vec2(e.x, 0.)), relief(k - vec2(0., e.y)) - relief(k + vec2(0., e.y))) * vec2(1.35, .7);

          // Rillen der Pistenraupe, dort weggefahren, wo die Läufer waren
          float q = vU / .058 + gross * .5;
          float glatt = clamp(m.g * 1.5 + m.b * .8 + platz * (.55 + gross), 0., 1.);
          s.x += cos(q * 6.2832) * (1. - smoothstep(.16, .5, fwidth(q))) * (1. - glatt) * (1. - tief) * .34;
          // Naht zwischen zwei Bahnen der Raupe und der kleine Wall am Pistenrand
          float naht = ax - 2.35 + gross * .25;
          s.x += (exp(-pow((naht + .05) / .045, 2.)) - exp(-pow((naht - .05) / .045, 2.))) * .3 * (1. - glatt);
          s.x += sign(vU) * (exp(-pow((rand - 7.02) / .17, 2.)) * .8 - exp(-pow((rand - 7.5) / .3, 2.)) * .55);

          vec2 fein = texture2D(uKorn, vW.xz / 1.9).xy - .5, wind = texture2D(uTief, vW.xz / 5.7).xy - .5;
          s -= fein * mix(.5, 1.1, max(tief, m.b)) + wind * (.22 + tief * 1.5 + m.b * .5 + platz * .45);

          vec3 N = normalize(vec3(-s.x, 1., -s.y)), V = normalize(uKam - vW);
          float sonne = clamp(dot(N, SONNE) / SONNE.y, 0., 1.6) * (1. - texture2D(uSchatten, gl_FragCoord.xy / uBild).r);
          vec3 c = vec3(.585, .70, .85) * (.94 + .06 * N.y) + vec3(.375, .272, .118) * sonne;
          c *= 1. - .24 * m.r;
          c = mix(c, c * vec3(.925, .965, .995), m.g * .75);
          c += pow(max(dot(N, normalize(SONNE + V)), 0.), 70.) * m.g * .16 * sonne;
          c *= .965 + .12 * (gross + .12);
          // Einzelne Kristalle blitzen in der Sonne auf
          vec2 z = floor(vW.xz * 70.);
          float blitz = fract(sin(dot(z, vec2(12.9898, 78.233))) * 43758.5453);
          c += step(.9988, blitz) * .5 * sonne * (1. - smoothstep(6., 16., d));

          // Farbe im Schnee: blaue Kurslinien, rote Ziellinie und die Schrift am Start
          float lueckig = .62 + .5 * texture2D(uKorn, vW.xz / .7).r + gross;
          float kurs = (1. - smoothstep(.018, .06, abs(ax - 4.9 + gross * .12))) * step(w, ${this.ziel.toFixed(2)});
          c = mix(c, c * vec3(.34, .56, .93), kurs * .62 * lueckig * (1. - tief));
          float zl = (1. - smoothstep(.15, .23, abs(w - ${this.ziel.toFixed(2)}))) * step(ax, 6.2);
          c = mix(c, c * vec3(.92, .17, .2), clamp(zl * .95 * lueckig, 0., 1.));
          vec2 t = (vec2(vU, vW.z) - uFeld.xy) / uFeld.zw + .5;
          if (t.x > 0. && t.x < 1. && t.y > 0. && t.y < 1.) c = mix(c, c * vec3(.10, .31, .74), clamp(texture2D(uSchrift, t).a * (.55 + .42 * lueckig), 0., 1.));

          gl_FragColor = vec4(ferne(c, d), 1. - smoothstep(72., 128., d));
        }`,
    });
    this.boden = new THREE.Mesh(form, stoff);
    this.boden.renderOrder = 0;
    this.boden.frustumCulled = false;
    this.szene.add(this.boden);
  }

  /** Der Titel ist mit blauer Rennfarbe vor den Start gespritzt. */
  private startBild(): THREE.Texture {
    const N = 1024;
    return this.leinen(N, N, (s) => {
      const r = zufall(815);
      s.fillStyle = s.shadowColor = "#1c62b4";
      s.shadowBlur = 10;
      // Die nahe Zeile ist schmaler, damit beide aus Fahrersicht gleich breit wirken
      const zeile = (text: string, oben: number, unten: number, breit: number): void => {
        s.font = "900 expanded 100px Archivo, Arial, sans-serif";
        const mass = s.measureText(text);
        s.save();
        s.translate(N / 2, unten);
        s.scale((N * breit) / mass.width, (unten - oben) / mass.actualBoundingBoxAscent);
        s.textAlign = "center";
        s.fillText(text, 0, 0);
        s.restore();
      };
      zeile(this.schilder.start[0], 30, 590, 0.94);
      zeile(this.schilder.start[1], 690, 985, 0.47);
      // Ausgefranst und dünner, wo der Schnee durchkommt
      s.shadowBlur = 0;
      s.globalCompositeOperation = "destination-out";
      for (let i = 0; i < 5200; i++) {
        s.globalAlpha = 0.08 + r() * 0.3;
        s.beginPath();
        s.ellipse(r() * N, r() * N, 0.8 + r() * 2.4, 0.8 + r() * 5, 0, 0, 6.3);
        s.fill();
      }
    });
  }

  /* ---------- Feste Teile: Tore, Ziel, Netze ---------- */

  private fest(farbe: string, karten: { karte?: THREE.Texture; licht?: THREE.Texture; hell?: boolean } = {}): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, // "transparent" nur, damit es nach dem Schnee gezeichnet wird
      uniforms: { uFarbe: { value: new THREE.Color().setStyle(farbe, THREE.LinearSRGBColorSpace) }, uKarte: { value: karten.karte ?? null }, uLicht: { value: karten.licht ?? null }, uKam: this.kameraOrt },
      vertexShader: `varying vec3 vW, vN; varying vec2 vU; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = mat3(modelMatrix) * normal; vU = uv; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `
        uniform vec3 uFarbe, uKam; uniform sampler2D uKarte, uLicht; varying vec3 vW, vN; varying vec2 vU; ${LICHT}
        void main(){
          vec3 c = ${karten.karte ? "texture2D(uKarte, vU).rgb" : "uFarbe"};
          ${karten.hell ? "" : karten.licht
            ? "c *= pow(texture2D(uLicht, vU).rgb * 1.13, vec3(1.5));"
            : "vec3 N = normalize(vN); c *= vec3(.50, .60, .74) + vec3(.62, .52, .36) * max(dot(N, SONNE), 0.) + .16 * max(-N.y, 0.);"}
          gl_FragColor = vec4(ferne(c, uKam.z - vW.z), 1.);
        }`,
    });
  }

  private torBild(tafel: Tafel, i: number): THREE.Texture {
    const B = 768;
    const H = 512;
    return this.leinen(B, H, (s) => {
      const r = zufall(77 + i * 13);
      s.fillStyle = i % 2 ? BLAU : ROT;
      s.fillRect(0, 0, B, H);
      // Gewebe
      for (let y = 0; y < H; y += 2) { s.fillStyle = `rgba(0,0,0,${0.015 + r() * 0.03})`; s.fillRect(0, y, B, 1); }
      for (let x = 0; x < B; x += 2) { s.fillStyle = `rgba(255,255,255,${r() * 0.028})`; s.fillRect(x, 0, 1, H); }
      // Saum oben und unten, Schlauch für die Stangen mit doppelter Naht
      s.fillStyle = "rgba(0,0,0,.13)";
      s.fillRect(0, 0, 40, H);
      s.fillRect(B - 40, 0, 40, H);
      s.strokeStyle = "rgba(255,255,255,.34)";
      s.lineWidth = 1.5;
      s.setLineDash([7, 4]);
      for (const x of [38, 44, B - 44, B - 38]) { s.beginPath(); s.moveTo(x, 0); s.lineTo(x, H); s.stroke(); }
      for (const y of [13, H - 13]) { s.beginPath(); s.moveTo(0, y); s.lineTo(B, y); s.stroke(); }
      s.setLineDash([]);

      s.fillStyle = "#f3f5f6";
      s.textAlign = "center";
      const passe = (text: string, art: string, gross: number, y: number): void => {
        let g = gross;
        do s.font = `${art} ${g}px Archivo, Arial, sans-serif`; while (s.measureText(text).width > B - 130 && (g -= 4) > 20);
        s.fillText(text, B / 2, y);
      };
      const zahl = /^\d+$/.test(tafel.gross);
      passe(tafel.gross, "900 expanded", zahl ? 330 : 132, zahl ? 312 : 262);
      passe(tafel.ort.toUpperCase(), "800", 92, 434);
      // Aufgespritzter Schnee, unten mehr als oben
      for (let k = 0; k < 900; k++) {
        const y = H - r() * r() * H * 0.9;
        s.fillStyle = `rgba(244,249,253,${0.12 + r() * 0.55})`;
        s.beginPath();
        s.ellipse(r() * B, y, 0.5 + r() * r() * 3.2, 0.5 + r() * r() * 3.2, 0, 0, 6.3);
        s.fill();
      }
    });
  }

  private baueTore(stoff: THREE.BufferGeometry, stange: THREE.BufferGeometry, gelenk: THREE.BufferGeometry, licht: THREE.Texture): void {
    const farben = [this.fest(ROT), this.fest(BLAU)];
    const schwarz = this.fest("#23272b");
    this.tore.forEach((t, i) => {
      const tafel = this.schilder.tore[i];
      if (!tafel) return;
      const fahne: Netz = new THREE.Mesh(stoff, this.fest(ROT, { karte: this.torBild(tafel, i), licht }));
      const g = new THREE.Group();
      g.add(fahne, new THREE.Mesh(stange, farben[i % 2]), new THREE.Mesh(gelenk, schwarz));
      const z = -t.w;
      g.position.set(this.land.mitte(z) + t.seite * (t.stange - TUCH / 2 + 0.016), this.land.hoehe(z), z);
      g.rotation.y = -t.seite * 0.2;
      g.traverse((o) => { o.renderOrder = 3; });
      this.bauten.push({ gruppe: g, fahne, z });
      this.szene.add(g);
    });
  }

  private zielBild(): THREE.Texture {
    return this.leinen(2048, 260, (s) => {
      s.fillStyle = ROT;
      s.fillRect(0, 0, 2048, 260);
      const r = zufall(5);
      for (let y = 0; y < 260; y += 2) { s.fillStyle = `rgba(0,0,0,${0.015 + r() * 0.03})`; s.fillRect(0, y, 2048, 1); }
      s.fillStyle = "#f3f5f6";
      s.textAlign = "center";
      s.textBaseline = "middle";
      s.font = "900 expanded 206px Archivo, Arial, sans-serif";
      s.fillText(this.schilder.ziel, 1024, 140);
      // Außen ein Schachbrett
      for (const x0 of [0, 2048 - 260]) for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) if ((i + k) % 2) s.fillRect(x0 + i * 65, k * 65, 65, 65);
    });
  }

  private rohr(a: Ort, b: Ort, r: number, seiten = 7): THREE.BufferGeometry {
    const von = new THREE.Vector3(...a);
    const bis = new THREE.Vector3(...b);
    const achse = bis.clone().sub(von);
    const form = new THREE.CylinderGeometry(r, r, achse.length(), seiten, 1, true);
    form.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), achse.clone().normalize()));
    const m = von.add(bis).multiplyScalar(0.5);
    form.translate(m.x, m.y, m.z);
    return form;
  }

  /** Zwei Alutürme mit Querträger, davor das gespannte Transparent */
  private baueZiel(tuch: THREE.BufferGeometry, licht: THREE.Texture): void {
    const K = 0.15;
    const teile: THREE.BufferGeometry[] = [];
    const traverse = (a: THREE.Vector3, b: THREE.Vector3, q1: THREE.Vector3, q2: THREE.Vector3): void => {
      const ecken = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i = 0, k = 0]) => q1.clone().multiplyScalar(i * K).addScaledVector(q2, k * K));
      const n = Math.round(a.distanceTo(b) / 0.5);
      const punkt = (i: number, k: number): Ort => a.clone().lerp(b, i / n).add(ecken[k % 4]!).toArray();
      for (let k = 0; k < 4; k++) {
        teile.push(this.rohr(punkt(0, k), punkt(n, k), 0.026));
        for (let i = 0; i < n; i++) teile.push(this.rohr(punkt(i, k + (i % 2)), punkt(i + 1, k + 1 - (i % 2)), 0.01, 4));
      }
    };
    const X = new THREE.Vector3(1, 0, 0);
    const Y = new THREE.Vector3(0, 1, 0);
    const Z = new THREE.Vector3(0, 0, 1);
    for (const x of [-6.45, 6.45]) traverse(new THREE.Vector3(x, -0.2, -0.34), new THREE.Vector3(x, 5.5, -0.34), X, Z);
    traverse(new THREE.Vector3(-6.6, 5.62, -0.34), new THREE.Vector3(6.6, 5.62, -0.34), Z, Y);
    const g = new THREE.Group();
    this.transparent = new THREE.Mesh(tuch, this.fest(ROT, { karte: this.zielBild(), licht }));
    g.add(new THREE.Mesh(mergeGeometries(teile), this.fest("#b9c1c9")), this.transparent);
    g.position.set(this.land.mitte(-this.ziel), 0, -this.ziel);
    g.traverse((o) => { o.renderOrder = 3; });
    this.szene.add(g);
  }

  /** Rote B-Netze an den Stellen, wo man beim Sturz im Wald landen würde */
  private netzStrecken(): [seite: number, von: number, bis: number][] {
    const z = this.ziel;
    return [[1, 18, 62], [-1, 49, 103], [1, 92, 137], [-1, 128, 160], [1, z - 34, z + 1], [-1, z - 30, z + 1]];
  }

  private baueFangnetze(): void {
    const r = zufall(31);
    const ort: number[] = [];
    const uv: number[] = [];
    const ecken: number[] = [];
    const pfosten: THREE.BufferGeometry[] = [];
    const FELD = 2.4;
    const fein = 5;
    for (const [seite, von, bis] of this.netzStrecken()) {
      const n = Math.round((bis - von) / FELD);
      const stand = Array.from({ length: n + 1 }, () => ({ u: RAND + r() * 0.14, h: 1.84 + r() * 0.12, neigung: (r() - 0.4) * 0.16 }));
      const start = ort.length / 3;
      for (let i = 0; i <= n * fein; i++) {
        const a = stand[Math.floor(i / fein)]!;
        const b = stand[Math.min(n, Math.floor(i / fein) + 1)]!;
        const p = (i % fein) / fein;
        const durch = Math.sin(p * Math.PI);
        const w = von + (i / fein) * FELD;
        const u = seite * (a.u + (b.u - a.u) * p + durch * 0.07);
        const y0 = this.land.hoehe(-w) + this.land.hang(u, -w);
        const oben = a.h + (b.h - a.h) * p - durch * 0.13;
        const kipp = seite * (a.neigung + (b.neigung - a.neigung) * p);
        const x = this.land.mitte(-w) + u;
        ort.push(x, y0 + 0.02, -w, x + kipp, y0 + oben, -w);
        uv.push(w / 0.4, 0, w / 0.4, 5);
        if (i < n * fein) { const k = start + i * 2; ecken.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
        if (i % fein === 0) pfosten.push(this.rohr([x, y0 - 0.2, -w], [x + kipp * 1.05, y0 + a.h + 0.07, -w], 0.017, 6));
      }
    }
    const form = new THREE.BufferGeometry();
    form.setAttribute("position", new THREE.Float32BufferAttribute(ort, 3));
    form.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    form.setIndex(ecken);
    const masche = this.leinen(256, 256, (s) => {
      s.strokeStyle = "#fff";
      s.lineWidth = 2.6;
      for (let i = -256; i <= 512; i += 32) {
        s.beginPath();
        s.moveTo(i, 0);
        s.lineTo(i + 256, 256);
        s.moveTo(i + 256, 0);
        s.lineTo(i, 256);
        s.stroke();
      }
    });
    masche.wrapS = masche.wrapT = THREE.RepeatWrapping;
    const netz = new THREE.Mesh(form, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uMasche: { value: masche }, uKam: this.kameraOrt },
      vertexShader: `varying vec2 vU; varying float vZ; void main(){ vU = uv; vZ = position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `
        uniform sampler2D uMasche; uniform vec3 uKam; varying vec2 vU; varying float vZ; ${LICHT}
        void main(){
          float d = uKam.z - vZ, a = texture2D(uMasche, vU).a;
          float seil = 1. - smoothstep(.03, .07, min(vU.y, 5. - vU.y));
          gl_FragColor = vec4(ferne(vec3(.80, .13, .11), d), max(a * mix(.95, .6, smoothstep(4., 22., d)), seil * .85) * (1. - smoothstep(80., 120., d)) * smoothstep(.3, 1.6, d));
        }`,
    }));
    const stangen = new THREE.Mesh(mergeGeometries(pfosten), this.fest("#d9d3a6"));
    for (const teil of [netz, stangen]) {
      teil.renderOrder = 5;
      teil.frustumCulled = false;
      this.szene.add(teil);
    }
  }

  /** Schatten von Toren, Ziel und Netzen. Sie stehen fest, darum reicht es, sie einmal auf den Schnee zu legen. */
  private baueSchatten(): void {
    const ort: number[] = [];
    const dunkel: number[] = [];
    const wirf = ([x, y, z]: Ort): Ort => {
      const zz = z + WURF.z * y;
      return [x + WURF.x * y, this.land.hoehe(zz), zz];
    };
    const viereck = (a: [Ort, Ort, Ort, Ort], stark: number): void => {
      for (const e of [a[0], a[1], a[2], a[0], a[2], a[3]]) { ort.push(...wirf(e)); dunkel.push(stark); }
    };
    const stange = (x: number, z: number, hoch: number, r: number, stark: number): void => {
      const qx = -WURF.z * r * 0.72;
      const qz = WURF.x * r * 0.72;
      viereck([[x - qx, 0, z - qz], [x + qx, 0, z + qz], [x + qx, hoch, z + qz], [x - qx, hoch, z - qz]], stark);
    };
    for (const t of this.tore) {
      const z = -t.w;
      const m = this.land.mitte(z) + t.seite * (t.stange - TUCH / 2);
      const c = Math.cos(t.seite * 0.2);
      const s = Math.sin(t.seite * 0.2);
      for (const q of [-0.64, 0.64]) stange(m + q * c, z + q * s, 1.82, 0.02, 0.85);
      const a = [m - 0.65 * c, z - 0.65 * s] as const;
      const b = [m + 0.65 * c, z + 0.65 * s] as const;
      viereck([[a[0], 0.7, a[1]], [b[0], 0.7, b[1]], [b[0], 1.55, b[1]], [a[0], 1.55, a[1]]], 0.8);
    }
    const mz = this.land.mitte(-this.ziel);
    const zz = -this.ziel;
    viereck([[mz - 6.1, 3.98, zz], [mz + 6.1, 3.98, zz], [mz + 6.1, 5.75, zz], [mz - 6.1, 5.75, zz]], 0.8);
    for (const x of [-6.45, 6.45]) stange(mz + x, zz - 0.34, 5.6, 0.14, 0.6);
    for (const [seite, von, bis] of this.netzStrecken()) {
      if (seite > 0) continue; // rechts fällt der Schatten in den Wald
      for (let w = von; w < bis; w += 2.4) {
        const a = this.land.mitte(-w) - RAND - 0.07;
        const b = this.land.mitte(-w - 2.4) - RAND - 0.07;
        viereck([[a, 0, -w], [b, 0, -w - 2.4], [b, 1.85, -w - 2.4], [a, 1.85, -w]], 0.24);
        stange(a, -w, 1.95, 0.02, 0.6);
      }
    }
    for (const { a, b, von, bis, stark } of this.auslauf?.waende ?? []) viereck([[a[0], von, a[1]], [b[0], von, b[1]], [b[0], bis, b[1]], [a[0], bis, a[1]]], stark);
    const form = new THREE.BufferGeometry();
    form.setAttribute("position", new THREE.Float32BufferAttribute(ort, 3));
    form.setAttribute("aDunkel", new THREE.Float32BufferAttribute(dunkel, 1));
    const netz = new THREE.Mesh(form, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: "attribute float aDunkel; varying float vA; void main(){ vA = aDunkel; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }",
      fragmentShader: "varying float vA; void main(){ gl_FragColor = vec4(vA); }",
    }));
    netz.frustumCulled = false;
    this.schattenSzene.add(netz);
  }

  /** Ein paar Kristalle in der Luft */
  private baueLuft(): void {
    const n = innerWidth < 700 ? 160 : 320;
    const form = new THREE.BufferGeometry();
    form.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3).map(() => Math.random() * 100), 3));
    const punkte = new THREE.Points(form, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false,
      uniforms: { uZeit: this.zeit, uKam: this.kameraOrt, uMass: { value: 1 } },
      vertexShader: `
        uniform float uZeit, uMass; uniform vec3 uKam; varying float vA;
        void main(){
          vec3 kiste = vec3(26., 13., 34.);
          vec3 p = position + vec3(sin(uZeit * .7 + position.z) * .6 + uZeit * .5, -uZeit * .7, 0.);
          p = mod(p - uKam + vec3(13., 5., 34.), kiste) - vec3(13., 5., 34.) + uKam;
          vec4 mv = viewMatrix * vec4(p, 1.);
          vA = smoothstep(.4, 2., -mv.z) * (1. - smoothstep(22., 34., -mv.z)) * (.45 + .55 * sin(uZeit * 3. + position.x * 9.));
          gl_PointSize = min(20., uMass * (.012 + fract(position.x) * .02) / -mv.z);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: "varying float vA; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(1., 1., 1., (1. - smoothstep(.3, 1., r)) * max(vA, 0.) * .9); }",
    }));
    punkte.renderOrder = 8;
    punkte.frustumCulled = false;
    punkte.name = "luft";
    this.szene.add(punkte);
  }

  /* ---------- Fahren ---------- */

  private messe(): void {
    const b = this.leinwand.clientWidth;
    const h = this.leinwand.clientHeight;
    if (!b || !h) return;
    const dichte = Math.min(b < 700 ? 1.5 : 1.75, devicePixelRatio || 1) * this.guete;
    this.renderer.setPixelRatio(dichte);
    this.renderer.setSize(b, h, false);
    this.schattenBild.setSize(Math.ceil((b * dichte) / 2), Math.ceil((h * dichte) / 2));
    this.kamera.aspect = b / h;
    this.kamera.fov = b / h < 0.8 ? 72 : 58;
    this.kamera.updateProjectionMatrix();
    const luft = this.szene.getObjectByName("luft");
    if (luft instanceof THREE.Points) (luft.material as THREE.ShaderMaterial).uniforms["uMass"]!.value = h * dichte;
    // Etwas größer als das Bild, damit beim Schwingen kein Rand zu sehen ist
    const fh = Math.max((b * 1.24 * FOTO.h) / FOTO.b, (HORIZONT * h * 1.14) / FOTO.y);
    const fb = (fh * FOTO.b) / FOTO.h;
    Object.assign(this.kulisse.style, {
      width: `${fb}px`, height: `${fh}px`,
      left: `${b / 2 - FOTO.x * fb}px`, top: `${HORIZONT * h - FOTO.y * fh}px`,
      transformOrigin: `${FOTO.x * 100}% ${FOTO.y * 100}%`,
    });
    const u = this.boden?.material.uniforms;
    if (u) {
      (u["uBild"]!.value as THREE.Vector2).set(this.renderer.domElement.width, this.renderer.domElement.height);
      const brennweite = h / 2 / Math.tan(THREE.MathUtils.degToRad(this.kamera.fov / 2));
      const [von, bis] = b / h < 0.8 ? [6.4, 22] : [4.3, 14]; // im Hochformat weiter weg, darunter stehen die Knöpfe
      const breit = Math.min(9.4, (0.9 * b * (von + (bis - von) * 0.6)) / brennweite);
      (u["uFeld"]!.value as THREE.Vector4).set(0, -(von + bis) / 2, breit, bis - von);
    }
    this.zeichne(0);
  }

  private zeichne(dt: number): void {
    this.zeit.value += dt;
    const vorher = this.stand;
    this.stand += (this.wunsch - this.stand) * (dt ? 1 - Math.exp(-dt * 7) : 1);
    const tempo = dt ? (Math.abs(this.stand - vorher) * this.laenge) / dt : 0;
    this.fahrt += (Math.min(1, tempo / 7) - this.fahrt) * (1 - Math.exp(-dt * 5));

    const w = this.linie.wo(this.anfang + this.stand * this.laenge);
    const z = -w;
    const lage = Math.max(-1, Math.min(1, this.linie.druck(w) / 0.08)); // 1 = volle Rechtskurve
    const x = (v: number): number => this.linie.seitlich(v) + this.land.mitte(-v);

    const k = this.kamera;
    const halb = Math.tan(THREE.MathUtils.degToRad(k.fov / 2));
    // Der Körper liegt innen in der Kurve und geht tief, im Wechsel kommt er hoch
    const hoehe = 1.74 - 0.24 * Math.abs(lage) * this.fahrt + Math.sin(w * 5.3) * 0.006 * this.fahrt;
    k.position.set(x(w) + lage * 0.2, this.land.hoehe(z) + hoehe, z);
    // Der Blick geht voraus zum nächsten Tor, nicht auf die Skispitzen
    const vor = 9.5;
    const blick = Math.atan((x(w + vor) - x(w)) / vor) * 0.74;
    const gefaelle = (this.land.hoehe(z - 7) - this.land.hoehe(z + 1)) / 8;
    const eben = Math.atan((HORIZONT - 0.5) * 2 * halb);
    k.rotation.set(eben + gefaelle * 0.5, -blick * weich(1, 14, w), -lage * 0.15 * (0.35 + 0.65 * this.fahrt));
    k.updateMatrixWorld();
    this.kameraOrt.value.copy(k.position);
    if (this.boden) this.boden.position.z = Math.round(z / 1.25) * 1.25;

    const schub = (Math.tan(k.rotation.y) / (halb * k.aspect)) * (this.leinwand.clientWidth / 2);
    const heben = ((Math.tan(k.rotation.x) - Math.tan(eben)) / halb) * (this.leinwand.clientHeight / 2);
    this.kulisse.style.transform = `translate3d(${schub.toFixed(1)}px,${heben.toFixed(1)}px,0) rotate(${k.rotation.z.toFixed(4)}rad) scale(${(1 + this.stand * 0.1).toFixed(4)})`;

    this.wald?.ordne(z);
    for (const b of this.bauten) {
      const d = z - b.z;
      b.gruppe.visible = d > -0.6 && d < 125;
      b.gruppe.rotation.x = -weich(1.5, 0.2, d) * 1.1; // die Kippstange schlägt weg, sobald man sie berührt
    }
    const erstes = this.tore[0]?.w ?? 0;
    const nr = w < erstes - 14 ? -1 : Math.min(this.tore.length - 1, this.tore.filter((t) => t.w + 1.2 < w).length);
    if (nr !== this.tor) {
      this.tor = nr;
      this.beiTor(nr);
    }
    this.renderer.setRenderTarget(this.schattenBild);
    this.renderer.render(this.schattenSzene, k);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.szene, k);
  }
}
