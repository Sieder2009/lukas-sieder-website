/* Die Linie durch die Tore. Gefahren wird außen um die innere Stange herum, der Scheitel liegt kurz vor dem Tor:
   So ist der Schwung am Tor schon fast fertig und die Ski laufen zum nächsten.
   u ist der Abstand von der Pistenmitte, w der Weg den Hang hinunter, beides in Metern. */

export interface Tor {
  w: number;
  /** 1 = rechts, -1 = links */
  seite: number;
  /** Abstand der Schwungstange von der Mitte */
  stange: number;
}
export type Punkt = [w: number, u: number];

const SCHRITT = 0.1;

export class Ideallinie {
  readonly laenge: number;
  private u: Float64Array;
  private steigung: Float64Array;
  private kruemmung: Float64Array;
  private bogen: Float64Array;

  constructor(punkte: Punkt[], private von: number, bis: number) {
    const n = Math.ceil((bis - von) / SCHRITT) + 1;
    const kurve = glatteKurve(punkte);
    let u = Float64Array.from({ length: n }, (_, i) => kurve(von + i * SCHRITT));
    // Der Druck auf den Ski baut sich weich auf und ab, nicht mit einem Knick
    for (let mal = 0; mal < 3; mal++) u = gemittelt(u, 11);
    const ableitung = (a: Float64Array): Float64Array => a.map((_, i) => ((a[Math.min(n - 1, i + 1)] ?? 0) - (a[Math.max(0, i - 1)] ?? 0)) / (2 * SCHRITT));
    this.u = u;
    this.steigung = ableitung(u);
    const zweite = ableitung(this.steigung);
    this.kruemmung = zweite.map((z, i) => z / (1 + (this.steigung[i] ?? 0) ** 2) ** 1.5);
    this.bogen = new Float64Array(n);
    for (let i = 1; i < n; i++) this.bogen[i] = (this.bogen[i - 1] ?? 0) + SCHRITT * Math.hypot(1, this.steigung[i] ?? 0);
    this.laenge = this.bogen[n - 1] ?? 0;
  }

  private lies(a: Float64Array, w: number): number {
    const p = Math.min(a.length - 1.001, Math.max(0, (w - this.von) / SCHRITT));
    const i = Math.floor(p);
    return (a[i] ?? 0) + ((a[i + 1] ?? 0) - (a[i] ?? 0)) * (p - i);
  }
  seitlich(w: number): number { return this.lies(this.u, w); }
  richtung(w: number): number { return this.lies(this.steigung, w); }
  /** Größer als 0: Rechtskurve */
  druck(w: number): number { return this.lies(this.kruemmung, w); }
  /** Gefahrene Strecke bis w */
  strecke(w: number): number { return this.lies(this.bogen, w); }
  /** Wo man nach dieser gefahrenen Strecke ist */
  wo(strecke: number): number {
    let a = 0;
    let b = this.bogen.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if ((this.bogen[m] ?? 0) <= strecke) a = m; else b = m;
    }
    const s = this.bogen[a] ?? 0;
    return this.von + (a + Math.min(1, Math.max(0, (strecke - s) / Math.max(1e-6, (this.bogen[b] ?? 0) - s)))) * SCHRITT;
  }
}

/** Scheitelpunkte einer Fahrt. Ohne "streuung" die eigene Linie, mit ihr die eines anderen Läufers. */
export function scheitel(tore: Tor[], ziel: number, streuung: (grenze: number) => number = () => 0): Punkt[] {
  const letztes = tore[tore.length - 1];
  const erstes = tore[0];
  const s = streuung(1) < 0 ? -1 : 1; // auf diese Seite schwingt man im Auslauf ab
  return [
    [-12, streuung(0.25)], [0, streuung(0.25)],
    ...(erstes ? [[erstes.w - 14, -erstes.seite * 0.5 + streuung(0.3)] as Punkt] : []),
    ...tore.map((t): Punkt => [t.w - 1.1 + streuung(0.9), t.seite * (t.stange + 0.52 + Math.abs(streuung(0.24)) - 0.03)]),
    ...(letztes ? [[letztes.w + 13, -letztes.seite * 0.3 + streuung(0.5)] as Punkt] : []),
    [ziel + 3, streuung(0.8)], [ziel + 13, s * 1.7 + streuung(1.6)], [ziel + 23, s * 0.2 + streuung(2)], [ziel + 34, -s * 2.4], [ziel + 60, -s * 7],
  ];
}

/** Kubische Kurve durch alle Punkte mit möglichst wenig Krümmung */
function glatteKurve(punkte: Punkt[]): (w: number) => number {
  const n = punkte.length;
  const w = punkte.map((p) => p[0]);
  const u = punkte.map((p) => p[1]);
  const m = new Array<number>(n).fill(0);
  const c = new Array<number>(n).fill(0);
  const d = new Array<number>(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    const a = w[i]! - w[i - 1]!;
    const b = w[i + 1]! - w[i]!;
    const teiler = 2 * (a + b) - a * c[i - 1]!;
    c[i] = b / teiler;
    d[i] = (6 * ((u[i + 1]! - u[i]!) / b - (u[i]! - u[i - 1]!) / a) - a * d[i - 1]!) / teiler;
  }
  for (let i = n - 2; i > 0; i--) m[i] = d[i]! - c[i]! * m[i + 1]!;
  return (x) => {
    let i = 0;
    while (i < n - 2 && x > w[i + 1]!) i++;
    const h = w[i + 1]! - w[i]!;
    const a = (w[i + 1]! - x) / h;
    const b = (x - w[i]!) / h;
    return a * u[i]! + b * u[i + 1]! + ((a ** 3 - a) * m[i]! + (b ** 3 - b) * m[i + 1]!) * h * h / 6;
  };
}

function gemittelt(a: Float64Array, halb: number): Float64Array {
  const n = a.length;
  const summe = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) summe[i + 1] = (summe[i] ?? 0) + (a[i] ?? 0);
  return a.map((_, i) => {
    const h = Math.min(halb, i, n - 1 - i); // am Rand schmaler, damit nichts verrutscht
    return ((summe[i + h + 1] ?? 0) - (summe[i - h] ?? 0)) / (2 * h + 1);
  });
}
