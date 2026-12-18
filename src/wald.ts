/* Der Wald neben der Piste: freigestellte Fotos von Fichten und ihre langen Schatten im Schnee. */
import * as THREE from "three";
import type { Gelaende } from "./gelaende";
import { LICHT, WURF } from "./licht";
import fichte1 from "./teile/fichte1.webp";
import fichte2 from "./teile/fichte2.webp";
import gruppe from "./teile/gruppe.webp";

const STUECK = 168; // Länge eines Waldstücks, das sich wiederholt

interface Baum { u: number; z: number; b: number; h: number; art: number; flip: number; hell: number }
/** Platz für Banden, Zuschauer und Zelte: so viel weiter außen steht der Wald im Auslauf */
const ABSTAND = 1.6;

export const ladeBild = (url: string): Promise<HTMLImageElement> => new Promise((ok, fehler) => {
  const bild = new Image();
  bild.onload = () => ok(bild);
  bild.onerror = () => fehler(new Error("Bild fehlt"));
  bild.src = url;
});

export class Wald {
  readonly baeume: THREE.Mesh;
  readonly schatten: THREE.Mesh;
  private liste: Baum[] = [];
  private schluss: Baum[] = [];
  private ort: THREE.InstancedBufferAttribute;
  private mass: THREE.InstancedBufferAttribute;
  private art: THREE.InstancedBufferAttribute;

  static async baue(land: Gelaende, kamera: { value: THREE.Vector3 }, r: () => number, textur: (q: TexImageSource) => THREE.Texture): Promise<Wald> {
    return new Wald(await Promise.all([fichte1, fichte2, gruppe].map(ladeBild)), land, kamera, r, textur);
  }

  private constructor(bilder: HTMLImageElement[], private land: Gelaende, private kamera: { value: THREE.Vector3 }, r: () => number, textur: (q: TexImageSource) => THREE.Texture) {
    // Alle Bäume in eine gemeinsame Textur
    const blatt = document.createElement("canvas");
    blatt.width = 2048;
    blatt.height = 1024;
    const stift = blatt.getContext("2d");
    const felder: { x: number; b: number; form: number }[] = [];
    let links = 24;
    for (const b of bilder) {
      stift?.drawImage(b, links, 1024 - b.height - 8);
      felder.push({ x: links / 2048, b: b.width / 2048, form: b.width / b.height });
      links += b.width + 60;
    }
    const tx = textur(blatt);
    tx.premultiplyAlpha = true;

    // Links kommt die Sonne durch die Lücken, rechts steht der Wald dichter
    const luecke = (z: number, seite: number): boolean => Math.sin(z * 0.112 + seite * 1.3) + Math.sin(z * 0.262 + seite) * 0.6 > (seite < 0 ? 0.25 : 0.95);
    [9.4, 12.4, 16, 20.5, 26, 33].forEach((u, reihe) => {
      const weite = 3.5 + reihe * 0.5;
      for (const seite of [-1, 1]) {
        for (let z = r() * weite; z < STUECK; z += weite * (0.7 + r() * 0.95)) {
          const art = reihe === 0 ? (r() < 0.55 ? 0 : 1) : Math.floor(r() * 3);
          const jung = r() < 0.22 ? 0.5 : 1; // dazwischen kleine Bäume
          const h = ((reihe === 0 ? 5 : 7.5) + r() * (reihe === 0 ? 5 : 7.5)) * jung;
          if (reihe < 3 && r() > 0.12 + reihe * 0.05 && luecke(z, seite)) continue;
          this.liste.push({ u: seite * (u + (r() - 0.25) * 3), z: -z, h, b: h * (felder[art]?.form ?? 0.5) * (0.88 + r() * 0.24), art, flip: r() < 0.5 ? -1 : 1, hell: 0.86 + r() * 0.2 });
        }
      }
    });

    // Hinter dem Auslauf ist der Wald zu
    for (let reihe = 0; reihe < 5; reihe++) {
      for (let u = -23 + r() * 3; u < 23; u += 2.6 + r() * 2.6) {
        const art = Math.floor(r() * 3);
        const h = 5.5 + reihe * 0.8 + r() * 4.5;
        this.schluss.push({ u, z: -(land.ziel + 53 + reihe * 4.5 + r() * 3), h, b: h * (felder[art]?.form ?? 0.5) * (0.88 + r() * 0.24), art, flip: r() < 0.5 ? -1 : 1, hell: 0.86 + r() * 0.2 });
      }
    }

    const n = this.liste.length * 2 + this.schluss.length;
    const instanz = (g: number): THREE.InstancedBufferAttribute => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(n * g), g);
      a.setUsage(THREE.DynamicDrawUsage);
      return a;
    };
    this.ort = instanz(3);
    this.mass = instanz(2);
    this.art = instanz(3);
    this.baeume = this.netz(false, tx, felder, n);
    this.schatten = this.netz(true, tx, felder, n);
  }

  private netz(schatten: boolean, tx: THREE.Texture, felder: { x: number; b: number }[], n: number): THREE.Mesh {
    const stufen = schatten ? 6 : 1; // der Schatten legt sich über das Gelände
    const form = new THREE.InstancedBufferGeometry();
    const ort: number[] = [];
    const ecken: number[] = [];
    for (let i = 0; i <= stufen; i++) {
      ort.push(-0.5, i / stufen, 0, 0.5, i / stufen, 0);
      if (i < stufen) ecken.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
    }
    form.setAttribute("position", new THREE.Float32BufferAttribute(ort, 3));
    form.setIndex(ecken);
    form.setAttribute("aOrt", this.ort);
    form.setAttribute("aMass", this.mass);
    form.setAttribute("aArt", this.art);
    form.instanceCount = n;
    const quer = new THREE.Vector2(-WURF.z, WURF.x).normalize();
    const netz = new THREE.Mesh(form, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: !schatten, side: THREE.DoubleSide,
      ...(schatten
        ? { blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }
        : { premultipliedAlpha: true }),
      uniforms: { uBlatt: { value: tx }, uKam: this.kamera, uFeld: { value: felder.map((f) => new THREE.Vector2(f.x, f.b)) } },
      vertexShader: `
        attribute vec3 aOrt, aArt; attribute vec2 aMass; uniform vec3 uKam; uniform vec2 uFeld[3];
        varying vec2 vU; varying float vD, vHell, vQ; ${this.land.glsl}
        void main(){
          vec2 q = position.xy, f = uFeld[int(aArt.x + .5)];
          vU = vec2(f.x + (q.x * aArt.y + .5) * f.y, (8. + q.y * 900.) / 1024.);
          vec3 w = aOrt;
          ${schatten
            ? `w.xz += vec2(${quer.x.toFixed(4)}, ${quer.y.toFixed(4)}) * q.x * aMass.x * .9 + vec2(${WURF.x.toFixed(4)}, ${WURF.z.toFixed(4)}) * q.y * aMass.y;
               w.y = hang(w.x - mitte(w.z), w.z) + hoehe(w.z);`
            : "w += vec3(q.x * aMass.x, q.y * aMass.y - .35, 0.);"}
          vD = uKam.z - aOrt.z; vHell = aArt.z; vQ = q.x;
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
        }`,
      fragmentShader: `
        uniform sampler2D uBlatt; varying vec2 vU; varying float vD, vHell, vQ; ${LICHT}
        void main(){
          float sicht = 1. - smoothstep(112., 148., vD);
          ${schatten
            ? "gl_FragColor = vec4(texture2D(uBlatt, vU, 2.2).a * sicht * .9);"
            : `vec4 c = texture2D(uBlatt, vU);
               sicht *= smoothstep(.6, 2.4, vD);
               // Die Sonnenseite ist wärmer und heller, die andere liegt im Schatten
               vec3 k = c.rgb / max(c.a, .001) * vHell * mix(vec3(1.24, 1.15, 1.02), vec3(.80, .86, .95), smoothstep(-.34, .3, vQ));
               k = mix(vec3(dot(k, vec3(.3, .55, .15))), k, .78);
               gl_FragColor = vec4(ferne(k, vD * 1.15) * c.a, c.a) * sicht;
               if (gl_FragColor.a < .004) discard;`}
        }`,
    }));
    netz.renderOrder = 4;
    netz.frustumCulled = false;
    return netz;
  }

  /** Bäume von hinten nach vorn sortieren, damit die Äste sauber überlappen. */
  ordne(z: number): void {
    const stueck = Math.floor(-z / STUECK);
    const sichtbar: { b: Baum; z: number; u: number }[] = [];
    for (const b of this.liste) {
      for (const s of [stueck - 1, stueck, stueck + 1]) {
        const bz = b.z - s * STUECK;
        const d = z - bz;
        if (d > -9 && d < 150) sichtbar.push({ b, z: bz, u: b.u + Math.sign(b.u) * this.land.weite(bz) * ABSTAND }); // auch knapp dahinter, der Schatten reicht noch ins Bild
      }
    }
    for (const b of this.schluss) if (z - b.z < 150) sichtbar.push({ b, z: b.z, u: b.u });
    sichtbar.sort((p, q) => p.z - q.z);
    for (let i = 0; i < this.ort.count; i++) {
      const e = sichtbar[i];
      if (!e) { this.mass.setXY(i, 0, 0); continue; }
      this.ort.setXYZ(i, e.u + this.land.mitte(e.z), this.land.hang(e.u, e.z) + this.land.hoehe(e.z), e.z);
      this.mass.setXY(i, e.b.b, e.b.h);
      this.art.setXYZ(i, e.b.art, e.b.flip, e.b.hell);
    }
    this.ort.needsUpdate = this.mass.needsUpdate = this.art.needsUpdate = true;
  }
}
