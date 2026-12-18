/* Die Form des Hangs. Dieselben Formeln stehen einmal für die Kamera und einmal für die Grafikkarte da,
   darum müssen beide Fassungen immer gleich bleiben. */

export const weich = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export class Gelaende {
  /** Für die Grafikkarte: hoehe(z), mitte(z), weite(z) und hang(u, z) */
  readonly glsl: string;

  constructor(readonly ziel: number) {
    this.glsl = `
      float kuppen(float w){ return smoothstep(17., 36., w) * (1. - smoothstep(${(ziel - 26).toFixed(1)}, ${(ziel - 8).toFixed(1)}, w)); }
      float hoehe(float z){ float w = -z; return kuppen(w) * (.5 * sin(w * .104 + .6) + .24 * sin(w * .183 + 2.1)) + 4.5 * smoothstep(${(ziel + 47).toFixed(1)}, ${(ziel + 82).toFixed(1)}, w); }
      float mitte(float z){ float w = -z, a = ${(ziel - 14).toFixed(1)}; if (w > a) w = a + 14. * (1. - exp((a - w) / 14.)); return 2.7 * sin(w * .031) * smoothstep(8., 70., w); }
      float weite(float z){ return smoothstep(${(ziel + 1).toFixed(1)}, ${(ziel + 15).toFixed(1)}, -z) * 9.; }
      float hang(float u, float z){ return smoothstep(7.5, 34., abs(u) - weite(z)) * 6.5; }`;
  }

  /** Kuppen und Mulden; am Start und im Ziel ist es eben, hinter dem Auslauf steigt der Wald an */
  hoehe(z: number): number {
    const w = -z;
    const stark = weich(17, 36, w) * (1 - weich(this.ziel - 26, this.ziel - 8, w));
    return stark * (0.5 * Math.sin(w * 0.104 + 0.6) + 0.24 * Math.sin(w * 0.183 + 2.1)) + 4.5 * weich(this.ziel + 47, this.ziel + 82, w);
  }
  /** Die Piste zieht sich in weiten Bögen durch den Wald, der Auslauf ist gerade */
  mitte(z: number): number {
    const a = this.ziel - 14;
    const w = -z > a ? a + 14 * (1 - Math.exp((a + z) / 14)) : -z;
    return 2.7 * Math.sin(w * 0.031) * weich(8, 70, w);
  }
  /** Hinter der Ziellinie öffnet sich die Piste nach beiden Seiten */
  weite(z: number): number { return weich(this.ziel + 1, this.ziel + 15, -z) * 9; }
  /** Neben der Piste steigt der Wald an */
  hang(u: number, z: number): number { return weich(7.5, 34, Math.abs(u) - this.weite(z)) * 6.5; }
}
