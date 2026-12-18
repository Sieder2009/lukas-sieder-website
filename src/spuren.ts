/* Die Spuren der Läufer auf der Piste. Rot: so tief sind die Kanten eingeschnitten.
   Grün: so glatt ist der Schnee gefahren. Blau: loser Schnee, der aus der Kurve geschoben wurde. */
import { Ideallinie, scheitel, type Tor } from "./ideallinie";

/** Ausschnitt der Piste in Metern */
export const KARTE = { halb: 6.5, vor: 8, nach: 34 };
const LAEUFER = 24;
const SKI = 0.19; // halber Abstand der Ski

export function malSpuren(tore: Tor[], ziel: number, eigene: Ideallinie, zufall: () => number): HTMLCanvasElement {
  const karte = document.createElement("canvas");
  karte.width = 1024;
  karte.height = 4096;
  const s = karte.getContext("2d");
  if (!s) return karte;
  const bis = ziel + KARTE.nach;
  s.fillStyle = "#000";
  s.fillRect(0, 0, karte.width, karte.height);
  // Ab hier in Metern malen
  s.setTransform(karte.width / (2 * KARTE.halb), 0, 0, karte.height / (bis + KARTE.vor), karte.width / 2, (KARTE.vor * karte.height) / (bis + KARTE.vor));
  s.globalCompositeOperation = "lighter";

  const streu = (grenze: number): number => (zufall() + zufall() + zufall() - 1.5) * (grenze / 0.9);
  const band = (u0: number, w0: number, u1: number, w1: number, b: number): void => {
    s.beginPath();
    s.moveTo(u0 - b, w0);
    s.lineTo(u0 + b, w0);
    s.lineTo(u1 + b, w1);
    s.lineTo(u1 - b, w1);
    s.fill();
  };
  const klumpen = (u: number, w: number, r: number, stark: number): void => {
    s.globalAlpha = stark;
    s.beginPath();
    s.ellipse(u, w, r, r * (1 + zufall()), 0, 0, 6.3);
    s.fill();
  };

  const schritt = 0.35;
  const fahre = (linie: Ideallinie, frisch: boolean, halt: number): void => {
    const eng = SKI * (frisch ? 1 : 0.8 + zufall() * 0.5);
    for (let w = -KARTE.vor; w < halt; w += schritt) {
      const u0 = linie.seitlich(w);
      const u1 = linie.seitlich(w + schritt);
      const k = linie.druck(w);
      const p = Math.min(1, Math.abs(k) / 0.07);
      s.fillStyle = "#0f0";
      s.globalAlpha = frisch ? 0.16 : 0.035 + p * 0.06;
      band(u0, w, u1, w + schritt, 0.34);
      // Im Auslauf stellt man die Ski quer und rutscht, bis man steht
      const quer = (w - halt + 4.5) / 4.5;
      if (quer > 0) {
        s.globalAlpha = 0.22;
        band(u0, w, u1, w + schritt, 0.2 + quer * 0.62);
        for (let i = 0; i < 7; i++) {
          const o = (zufall() - 0.5) * (0.4 + quer * 1.2);
          s.fillStyle = "#f00";
          s.globalAlpha = 0.1 + zufall() * 0.3;
          band(u0 + o, w, u1 + o, w + schritt, 0.012 + zufall() * 0.02);
        }
        s.fillStyle = "#00f";
        for (let i = 0; i < 3; i++) klumpen(u0 + (zufall() - 0.5) * (0.8 + quer * 1.6), w + zufall(), 0.015 + zufall() * zufall() * 0.08, 0.2 + zufall() * 0.5);
        continue;
      }
      // Der Außenski trägt fast alles, im Wechsel liegen beide Ski flach und zeichnen kaum
      s.fillStyle = "#f00";
      for (const seite of [-1, 1]) {
        const aussen = seite * k < 0;
        s.globalAlpha = (frisch ? 2.1 : 1) * (0.03 + p * (aussen ? 0.34 : 0.13));
        band(u0 + seite * eng, w, u1 + seite * eng, w + schritt, p > 0.25 ? (aussen ? 0.032 : 0.02) : 0.035);
      }
      // Loser Schnee liegt auf der Außenseite der Kurve
      s.fillStyle = "#00f";
      if (!frisch && zufall() < p * p * 0.95) {
        const weit = 0.42 + zufall() * zufall() * 1.5 * p;
        klumpen(u0 - Math.sign(k) * weit, w + 0.3 + zufall() * 0.7, 0.015 + zufall() * zufall() * 0.075, 0.2 + zufall() * 0.5);
      }
    }
    // Der weggeschobene Schnee bleibt als kleiner Wall liegen
    const u = linie.seitlich(halt);
    s.fillStyle = "#00f";
    for (let i = 0; i < 90; i++) klumpen(u + (zufall() + zufall() - 1) * 1.1, halt + zufall() * zufall() * 1.6, 0.015 + zufall() * zufall() * 0.09, 0.25 + zufall() * 0.5);
  };
  for (let i = 0; i < LAEUFER; i++) fahre(new Ideallinie(scheitel(tore, ziel, streu), -10, bis + 2), false, ziel + 11 + zufall() * 18);
  fahre(eigene, true, ziel + 24);

  // Aufgebohrter Schnee am Fuß der Stangen
  s.fillStyle = "#00f";
  for (const t of tore) {
    for (const stange of [t.stange, t.stange - 1.27]) {
      for (let i = 0; i < 26; i++) klumpen(t.seite * stange + streu(0.2), t.w + streu(0.3), 0.012 + zufall() * 0.04, 0.5);
    }
  }
  return karte;
}
