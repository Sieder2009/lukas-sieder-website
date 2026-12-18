/* Der Auslauf hinter der Ziellinie: Banden rundherum, dahinter Zuschauer und Zelte, hinten die Anzeigetafel. */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Gelaende } from "./gelaende";
import { LICHT } from "./licht";

type Ort = [number, number, number];
type Stift = CanvasRenderingContext2D;
export interface Werkzeug {
  fest(farbe: string, karten?: { karte?: THREE.Texture; hell?: boolean }): THREE.ShaderMaterial;
  leinen(b: number, h: number, male: (s: Stift) => void): THREE.Texture;
  rohr(a: Ort, b: Ort, r: number, seiten?: number): THREE.BufferGeometry;
  zufall: () => number;
  kamera: { value: THREE.Vector3 };
  zeit: { value: number };
}
/** Was einen Schatten in den Auslauf wirft: eine senkrechte Fläche über der Linie von a nach b */
export interface Wand { a: [x: number, z: number]; b: [x: number, z: number]; von: number; bis: number; stark: number }

const ROT = "#c8141f";
const BLAU = "#1450a8";
const HINTEN = 44;  // so weit hinter der Ziellinie steht die hintere Bande
const MATTE = 2.02; // Länge einer Matte
const HOCH = 1.12;
const LAKEN = 4.3;  // Stelle des Leintuchs an der hinteren Bande
const FAHNEN = [11, 24]; // diese Zuschauer haben eine dabei
const LEUTE = { spalten: 14, reihen: 2, breit: 1.5, unten: 0.5, hoch: 2.12 };

export class Auslauf {
  readonly gruppe = new THREE.Group();
  readonly waende: Wand[] = [];
  private tafel: THREE.Texture;
  private tuch: THREE.Texture;
  private stift: Stift | null = null;
  private tuchStift: Stift | null = null;
  private zeit = "";

  constructor(private land: Gelaende, private w: Werkzeug, leute: THREE.Texture, private name: string, zuruf: string) {
    const rand = this.linie();
    this.banden(rand);
    this.zuschauer(rand, leute);
    this.zelte();
    this.tafel = w.leinen(760, 400, (s) => { this.stift = s; });
    this.tuch = w.leinen(880, 220, (s) => { this.tuchStift = s; });
    this.anzeigetafel();
    this.bettlaken();
    this.schreibe("0:00,0");
    this.rufe(zuruf);
    this.gruppe.traverse((o) => { o.renderOrder = 3; });
  }

  private ort(u: number, w: number, y = 0): Ort {
    const z = -(this.land.ziel + w);
    return [this.land.mitte(z) + u, this.land.hoehe(z) + this.land.hang(u, z) + y, z];
  }

  /** Verlauf der Bande von links vorn um den Auslauf herum bis rechts vorn, alle zwei Meter ein Punkt */
  private linie(): { u: number; w: number; nu: number; nw: number }[] {
    const halb: [number, number][] = [];
    for (let w = 1.2; w < HINTEN - 7; w += 0.2) halb.push([7 + this.land.weite(-(this.land.ziel + w)), w]);
    for (let g = 0; g <= 90; g += 2) halb.push([9 + 7 * Math.cos((g * Math.PI) / 180), HINTEN - 7 + 7 * Math.sin((g * Math.PI) / 180)]);
    const ganz = [...halb.map(([u, w]): [number, number] => [-u, w]), ...halb.reverse()];
    const aus: { u: number; w: number; nu: number; nw: number }[] = [];
    let rest = 0;
    for (let i = 1; i < ganz.length; i++) {
      const [u0, w0] = ganz[i - 1]!;
      const [u1, w1] = ganz[i]!;
      const lang = Math.hypot(u1 - u0, w1 - w0);
      if (!lang) continue;
      for (; rest < lang; rest += MATTE) aus.push({ u: u0 + ((u1 - u0) * rest) / lang, w: w0 + ((w1 - w0) * rest) / lang, nu: -(w1 - w0) / lang, nw: (u1 - u0) / lang });
      rest -= lang;
    }
    return aus;
  }

  /* ---------- Banden ---------- */

  private mattenBild(): THREE.Texture {
    const B = 512;
    const H = 288;
    const r = this.w.zufall;
    const arten: [farbe: string, text: string][] = [[BLAU, ""], [BLAU, ""], ["#e9edf0", ""], [BLAU, ""], [ROT, "ZIEL"], [ROT, "ARRIVO"], [ROT, "FINISH"], [ROT, ""]];
    return this.w.leinen(B * 4, H * 2, (s) => arten.forEach(([farbe, text], i) => {
      s.save();
      s.translate((i % 4) * B, Math.floor(i / 4) * H);
      s.beginPath();
      s.rect(0, 0, B, H);
      s.clip();
      s.fillStyle = farbe;
      s.fillRect(0, 0, B, H);
      if (text) {
        s.fillStyle = "#f3f5f6";
        s.font = "900 expanded 120px Archivo, Arial, sans-serif";
        s.textAlign = "center";
        const breit = Math.min(1, (B - 64) / s.measureText(text).width);
        s.translate(B / 2, 188);
        s.scale(breit, 1);
        s.fillText(text, 0, 0);
        s.scale(1 / breit, 1);
        s.translate(-B / 2, -188);
      }
      // Schaumstoff unter Plane: Wölbung, Falten an den Ecken, dunkle Fugen
      const bauch = s.createLinearGradient(0, 0, 0, H);
      bauch.addColorStop(0, "rgba(255,255,255,.2)");
      bauch.addColorStop(0.18, "rgba(255,255,255,0)");
      bauch.addColorStop(0.7, "rgba(0,10,30,.04)");
      bauch.addColorStop(1, "rgba(0,10,30,.34)");
      s.fillStyle = bauch;
      s.fillRect(0, 0, B, H);
      s.lineCap = "round";
      for (let k = 0; k < 26; k++) {
        const x = r() < 0.5 ? r() * 60 : B - r() * 60;
        const y = r() * H;
        s.strokeStyle = r() < 0.5 ? "rgba(0,8,30,.13)" : "rgba(255,255,255,.1)";
        s.lineWidth = 2 + r() * 5;
        s.beginPath();
        s.moveTo(x, y);
        s.quadraticCurveTo(x + (B / 2 - x) * 0.12, y + (r() - 0.5) * 30, x + (B / 2 - x) * (0.15 + r() * 0.3), y + (r() - 0.5) * 60);
        s.stroke();
      }
      s.fillStyle = "rgba(0,8,24,.5)";
      s.fillRect(0, 0, 5, H);
      s.fillRect(B - 5, 0, 5, H);
      // Hingespritzter Schnee
      for (let k = 0; k < 420; k++) {
        const y = H - r() * r() * H * 0.75;
        s.fillStyle = `rgba(244,249,253,${0.15 + r() * 0.6})`;
        s.beginPath();
        s.ellipse(r() * B, y, 1 + r() * r() * 7, 1 + r() * r() * 4, 0, 0, 6.3);
        s.fill();
      }
      s.restore();
    }));
  }

  private banden(rand: ReturnType<Auslauf["linie"]>): void {
    const r = this.w.zufall;
    const pos: number[] = [];
    const norm: number[] = [];
    const uv: number[] = [];
    const texte = [4, 5, 6];
    for (let i = 0; i + 1 < rand.length; i++) {
      const p = rand[i]!;
      const q = rand[i + 1]!;
      const laken = p.w > HINTEN - 2 && Math.abs(p.u - LAKEN) < 4.2; // dort hängt das Leintuch darüber
      const art = i % 4 === 2 && !laken ? texte[Math.floor(i / 4) % 3]! : i % 24 > 20 ? 2 : i % 2 ? 1 : 3;
      const vor = (r() - 0.5) * 0.09; // keine Matte steht genau in der Reihe
      const oben = HOCH + (r() - 0.5) * 0.05;
      const ecke = (e: typeof p, aussen: number, y: number): Ort => this.ort(e.u + e.nu * (aussen + vor), e.w + e.nw * (aussen + vor), y);
      const a = ecke(p, 0, -0.05);
      const b = ecke(q, 0, -0.05);
      const c = ecke(q, 0.1, oben);
      const d = ecke(p, 0.1, oben);
      const e = ecke(q, 0.3, oben - 0.02);
      const f = ecke(p, 0.3, oben - 0.02);
      const u0 = (art % 4) / 4 + 0.001;
      const u1 = u0 + 0.248;
      const v0 = Math.floor(art / 4) / 2 + 0.004;
      const v1 = v0 + 0.49;
      const flaeche = (punkte: Ort[], n: Ort, karte: [number, number][]): void => {
        for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...punkte[k]!); norm.push(...n); uv.push(...karte[k]!); }
      };
      flaeche([a, b, c, d], [-p.nu * 0.99, 0.09, p.nw * 0.99], [[u0, v1], [u1, v1], [u1, v0], [u0, v0]]);
      flaeche([d, c, e, f], [0, 1, 0], [[u0, v0 + 0.02], [u1, v0 + 0.02], [u1, v0], [u0, v0]]);
      this.waende.push({ a: [a[0], a[2]], b: [b[0], b[2]], von: 0, bis: oben, stark: 0.85 });
    }
    const form = new THREE.BufferGeometry();
    form.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    form.setAttribute("normal", new THREE.Float32BufferAttribute(norm, 3));
    form.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    this.gruppe.add(new THREE.Mesh(form, this.w.fest(BLAU, { karte: this.mattenBild() })));
  }

  /* ---------- Zuschauer ---------- */

  private zuschauer(rand: ReturnType<Auslauf["linie"]>, bild: THREE.Texture): void {
    const r = this.w.zufall;
    const alle: { x: number; y: number; z: number; g: number; nr: number; flip: number; hell: number; takt: number }[] = [];
    let letzter = -1;
    for (let reihe = 0; reihe < 3; reihe++) {
      for (let s = 0; s < (rand.length - 1) * MATTE; s += (0.56 + reihe * 0.1) * (0.75 + r() * 0.6)) {
        const p = rand[Math.floor(s / MATTE)]!;
        // Gruppen und Lücken, vorn am Zielbogen steht niemand
        const dicht = 0.62 + 0.4 * Math.sin(s * 0.37 + reihe) + 0.25 * Math.sin(s * 0.93 + 2 * reihe);
        if (p.w < 9 || r() > dicht + 0.16 - reihe * 0.2) continue;
        const t = s % MATTE;
        const aussen = 0.62 + reihe * 0.72 + r() * 0.3;
        const [x, y, z] = this.ort(p.u + p.nw * t + p.nu * aussen, p.w - p.nu * t + p.nw * aussen, 0.1 + reihe * 0.24);
        let nr = Math.floor(r() * LEUTE.spalten * LEUTE.reihen);
        // Nicht zweimal derselbe nebeneinander und nur hie und da eine Fahne
        if (nr === letzter || (FAHNEN.includes(nr) && r() < 0.75)) nr = (nr + 5) % (LEUTE.spalten * LEUTE.reihen);
        letzter = nr;
        const g = 0.93 + r() * 0.13;
        alle.push({ x, y, z, g, nr, flip: r() < 0.5 ? -1 : 1, hell: 0.88 + r() * 0.2, takt: r() < 0.4 ? r() * 6.3 : -1 });
        this.waende.push({ a: [x - 0.2, z], b: [x + 0.2, z], von: 0.9, bis: 1.72 * g, stark: 0.75 });
      }
    }
    alle.sort((p, q) => p.z - q.z);
    const ort: number[] = [];
    const eck: number[] = [];
    const art: number[] = [];
    for (const m of alle) {
      for (const [i, k] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] as const) {
        ort.push(m.x, m.y, m.z);
        eck.push(i, k, m.g, m.takt);
        art.push(((m.nr % LEUTE.spalten) + (m.flip > 0 ? i : 1 - i)) / LEUTE.spalten, (Math.floor(m.nr / LEUTE.spalten) + 1 - k) / LEUTE.reihen, m.hell);
      }
    }
    const form = new THREE.BufferGeometry();
    form.setAttribute("position", new THREE.Float32BufferAttribute(ort, 3));
    form.setAttribute("aEck", new THREE.Float32BufferAttribute(eck, 4));
    form.setAttribute("aArt", new THREE.Float32BufferAttribute(art, 3));
    const netz = new THREE.Mesh(form, new THREE.ShaderMaterial({
      transparent: true, alphaToCoverage: true, side: THREE.DoubleSide,
      uniforms: { uBild: { value: bild }, uKam: this.w.kamera, uZeit: this.w.zeit },
      vertexShader: `
        attribute vec4 aEck; attribute vec3 aArt; uniform float uZeit; varying vec3 vA; varying float vZ;
        void main(){
          vec3 w = position;
          w.x += (aEck.x - .5) * ${LEUTE.breit.toFixed(2)} * aEck.z;
          w.y += (${LEUTE.unten.toFixed(2)} + aEck.y * ${LEUTE.hoch.toFixed(2)}) * aEck.z;
          if (aEck.w >= 0.) w.y += max(0., sin(uZeit * (4.4 + aEck.w * .25) + aEck.w * 5.)) * .07;
          vA = aArt; vZ = w.z;
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
        }`,
      fragmentShader: `
        uniform sampler2D uBild; uniform vec3 uKam; varying vec3 vA; varying float vZ; ${LICHT}
        void main(){
          vec4 c = texture2D(uBild, vA.xy);
          float a = clamp((c.a - .5) / max(fwidth(c.a), .001) + .5, 0., 1.);
          if (a < .02) discard;
          vec3 k = mix(vec3(dot(c.rgb, vec3(.3, .59, .11))), c.rgb, .86) * vA.z;
          gl_FragColor = vec4(ferne(k, uKam.z - vZ), a);
        }`,
    }));
    netz.frustumCulled = false;
    this.gruppe.add(netz);
  }

  /* ---------- Zelte, Anzeigetafel, Leintuch ---------- */

  private zelte(): void {
    const stoff: number[] = [];
    const dreieck = (...p: Ort[]): void => { for (const e of p) stoff.push(...e); };
    for (const [u, w, m] of [[-18.6, 45.5, 2.1], [-14.2, 50, 2.3], [15.4, 49.6, 2.3], [19.4, 45, 2.1]] as const) {
      const [x, y, z] = this.ort(u, w);
      // Das Dach schwingt sich zur Spitze hinauf
      const ringe: [number, number][] = [[1, -0.3], [1, 2.35], [1.06, 2.3], [0.62, 2.85], [0.3, 3.5], [0.02, 4.5]];
      for (let i = 0; i + 1 < ringe.length; i++) {
        const [r0, h0] = ringe[i]!;
        const [r1, h1] = ringe[i + 1]!;
        for (const [ax, az, bx, bz] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]] as const) {
          const a: Ort = [x + ax * m * r0, y + h0, z + az * m * r0];
          const b: Ort = [x + bx * m * r0, y + h0, z + bz * m * r0];
          const c: Ort = [x + bx * m * r1, y + h1, z + bz * m * r1];
          const d: Ort = [x + ax * m * r1, y + h1, z + az * m * r1];
          dreieck(a, b, c, a, c, d);
        }
      }
    }
    const form = new THREE.BufferGeometry();
    form.setAttribute("position", new THREE.Float32BufferAttribute(stoff, 3));
    form.computeVertexNormals();
    this.gruppe.add(new THREE.Mesh(form, this.w.fest("#e8edf1")));
  }

  private anzeigetafel(): void {
    const [x, y, z] = this.ort(-5, HINTEN + 5.6);
    const B = 7.6;
    const H = 4;
    const unten = y + 2.75;
    const g = new THREE.Group();
    const bild = new THREE.Mesh(new THREE.PlaneGeometry(B, H), this.w.fest("#000", { karte: this.tafel, hell: true }));
    // Die Karten werden ohne Kippen geladen, darum stehen die Koordinaten kopf
    const uv = bild.geometry.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
    bild.position.set(x, unten + H / 2, z);
    const kasten = new THREE.Mesh(new THREE.BoxGeometry(B + 0.3, H + 0.3, 0.35), this.w.fest("#1b1f24"));
    kasten.position.set(x, unten + H / 2, z - 0.2);
    const rohre: THREE.BufferGeometry[] = [];
    for (const s of [-1, 1]) {
      const bx = x + s * (B / 2 - 0.5);
      for (const [dx, dz] of [[-0.17, -0.2], [0.17, -0.2], [-0.17, -0.54], [0.17, -0.54]] as const) rohre.push(this.w.rohr([bx + dx, y - 0.3, z + dz], [bx + dx, unten + H + 0.1, z + dz], 0.028));
      for (let i = 0; i < 8; i++) rohre.push(this.w.rohr([bx + (i % 2 ? 0.17 : -0.17), y + i * 0.4, z - 0.2], [bx + (i % 2 ? -0.17 : 0.17), y + (i + 1) * 0.4, z - 0.2], 0.012, 4));
    }
    g.add(kasten, bild, new THREE.Mesh(mergeGeometries(rohre), this.w.fest("#b9c1c9")));
    this.gruppe.add(g);
  }

  /** Die Zeit auf der Tafel. Während der Fahrt läuft sie in Zehnteln, im Ziel steht sie. */
  schreibe(zeit: string): void {
    const s = this.stift;
    if (!s || zeit === this.zeit) return;
    this.zeit = zeit;
    s.fillStyle = "#06080b";
    s.fillRect(0, 0, 760, 400);
    s.fillStyle = "#d3121f";
    s.fillRect(0, 0, 760, 118);
    s.textAlign = "left";
    s.fillStyle = "#fff";
    s.font = "800 expanded 64px Archivo, Arial, sans-serif";
    s.fillText(this.name.toUpperCase(), 34, 82, 692);
    s.fillStyle = "#ffd21f";
    s.font = "900 expanded 168px Archivo, Arial, sans-serif";
    s.textAlign = "right";
    s.fillText(zeit, 726, 322, 692);
    // Leuchtpunkte
    s.fillStyle = "rgba(0,0,0,.3)";
    for (let i = 0; i < 760; i += 5) s.fillRect(i, 0, 1, 400);
    for (let i = 0; i < 400; i += 5) s.fillRect(0, i, 760, 1);
    this.tafel.needsUpdate = true;
  }

  private bettlaken(): void {
    const form = new THREE.PlaneGeometry(4.4, 1.1, 40, 8);
    const ort = form.getAttribute("position");
    const uv = form.getAttribute("uv");
    for (let i = 0; i < ort.count; i++) {
      const x = ort.getX(i);
      const hoch = ort.getY(i) / 1.1 + 0.5;
      // Hängt zwischen den Knoten durch und wirft unten Falten
      const durch = Math.abs(Math.sin((x / 4.4 + 0.5) * Math.PI * 3)) * 0.07;
      ort.setY(i, ort.getY(i) - durch * (0.4 + 0.6 * hoch));
      ort.setZ(i, Math.sin(x * 5.2 + hoch) * 0.035 * (1.2 - hoch) + 0.05);
      uv.setY(i, 1 - uv.getY(i));
    }
    form.computeVertexNormals();
    const netz = new THREE.Mesh(form, this.w.fest("#fff", { karte: this.tuch }));
    const [x, y, z] = this.ort(LAKEN, HINTEN - 0.16);
    netz.position.set(x, y + 0.66, z);
    this.gruppe.add(netz);
  }

  /** Ein altes Leintuch, mit dem Pinsel beschrieben */
  rufe(text: string): void {
    const s = this.tuchStift;
    if (!s) return;
    const r = this.w.zufall;
    s.fillStyle = "#eef0ee";
    s.fillRect(0, 0, 880, 220);
    for (let i = 0; i < 40; i++) {
      s.fillStyle = `rgba(90,110,140,${0.02 + r() * 0.04})`;
      s.fillRect(r() * 880, 0, 4 + r() * 26, 220);
    }
    s.lineCap = s.lineJoin = "round";
    const schritt = 820 / text.length;
    [...text].forEach((b, i) => {
      const rein = text.indexOf(" ") > i;
      s.strokeStyle = rein ? "#123f8c" : "#c01722";
      const hoch = 128 + r() * 18;
      const x0 = 32 + i * schritt + (r() - 0.5) * 6;
      const y0 = 40 + (r() - 0.5) * 18;
      const breit = schritt * (0.66 + r() * 0.08);
      for (const strich of BUCHSTABEN[b] ?? []) {
        s.lineWidth = 17 + r() * 5;
        s.beginPath();
        strich.forEach(([x, y], k) => {
          const px = x0 + x * breit + (r() - 0.5) * 5;
          const py = y0 + y * hoch + (r() - 0.5) * 6;
          if (k) s.lineTo(px, py); else s.moveTo(px, py);
        });
        s.stroke();
      }
    });
    this.tuch.needsUpdate = true;
  }
}

/** Pinselstriche der Buchstaben, die auf dem Leintuch vorkommen */
const BUCHSTABEN: Record<string, [number, number][][]> = {
  A: [[[0, 1], [0.48, 0], [1, 1]], [[0.2, 0.64], [0.82, 0.62]]],
  F: [[[0.05, 1], [0.05, 0], [0.95, 0]], [[0.05, 0.47], [0.75, 0.45]]],
  G: [[[0.95, 0.16], [0.6, 0], [0.2, 0.12], [0, 0.5], [0.18, 0.88], [0.6, 1], [0.95, 0.85], [0.95, 0.55], [0.55, 0.55]]],
  H: [[[0.02, 0], [0.04, 1]], [[0.96, 0], [0.94, 1]], [[0.04, 0.5], [0.94, 0.47]]],
  K: [[[0.04, 0], [0.04, 1]], [[0.92, 0], [0.06, 0.55]], [[0.3, 0.42], [0.96, 1]]],
  L: [[[0.06, 0], [0.04, 1], [0.92, 0.98]]],
  O: [[[0.5, 0], [0.12, 0.14], [0, 0.5], [0.12, 0.87], [0.5, 1], [0.88, 0.86], [1, 0.5], [0.87, 0.13], [0.5, 0]]],
  P: [[[0.05, 1], [0.05, 0], [0.7, 0.02], [0.95, 0.26], [0.7, 0.52], [0.06, 0.55]]],
  R: [[[0.05, 1], [0.05, 0], [0.7, 0.02], [0.92, 0.25], [0.7, 0.48], [0.06, 0.52]], [[0.45, 0.52], [0.96, 1]]],
  S: [[[0.92, 0.12], [0.5, 0], [0.1, 0.16], [0.16, 0.42], [0.8, 0.58], [0.92, 0.82], [0.5, 1], [0.04, 0.88]]],
  U: [[[0.02, 0], [0.05, 0.74], [0.3, 1], [0.7, 1], [0.94, 0.74], [0.97, 0]]],
  Z: [[[0.04, 0.02], [0.95, 0], [0.03, 1], [0.97, 0.97]]],
};
