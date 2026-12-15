/* Der Weg auf der Punkteliste. Die Linie ist das Seil, die Gondel hängt am Rang
   und fährt zu der Liste, auf die man zeigt: mit Maus, Finger oder Pfeiltasten. */
import { ruhig, solangeSichtbar } from "./bewegung";
import { LISTEN } from "./listen";

export interface Halt { saison: string; nr: number; rang: number; punkte: number }
/** Text am Schild: die große Zeile, zwei kleine und ein Satz zum Vorlesen */
export type Beschriftung = (halt: Halt) => { gross: string; klein: [string, string]; satz: string };

const begrenze = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const mische = (a: number, b: number, p: number): number => a + (b - a) * p;

export class Verlauf {
  private halte: (Halt | null)[] = [];
  private von = 0;
  private readonly bis = LISTEN.length - 1;
  private max = 1;

  private svg: SVGSVGElement;
  private bahn: HTMLElement;
  private kabine: HTMLElement;
  private schild: HTMLElement;

  // Zeichenfläche in Pixeln
  private mass = { b: 0, h: 0, rand: 0, links: 0, rechts: 0, oben: 0, unten: 0, schild: 0, schildHoehe: 0, kabine: 0 };
  private hoehen: number[] = [];
  private alteHoehen: number[] = [];
  private uebergang = 1;

  // Bewegung der Gondel, gemessen in Listen
  private ort = 0;
  private tempo = 0;
  private ziel = 0;
  private gemuetlich = false;
  private winkel = 0;
  private dreh = 0;
  private seite = 1;
  private tiefe = 0;
  private gezeigt = -1;

  constructor(private el: HTMLElement, private beschrifte: Beschriftung) {
    this.svg = el.querySelector("svg") as SVGSVGElement;
    this.bahn = el.querySelector(".seilbahn") as HTMLElement;
    this.kabine = el.querySelector(".kabine") as HTMLElement;
    this.schild = el.querySelector(".schild") as HTMLElement;

    el.addEventListener("pointermove", (ev) => { if (ev.pointerType === "mouse" || ev.buttons) this.zeigeAuf(ev.clientX); });
    el.addEventListener("pointerdown", (ev) => this.zeigeAuf(ev.clientX));
    el.addEventListener("pointerleave", (ev) => { if (ev.pointerType === "mouse") this.fahre(this.bis, true); });
    el.addEventListener("keydown", (ev) => {
      const weite: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10, Home: -999, End: 999 };
      const w = weite[ev.key];
      if (!w) return;
      ev.preventDefault();
      this.fahre(this.ziel + w);
    });
  }

  /** Andere Disziplin: Das Seil spannt sich neu. */
  zeige(disziplin: number): void {
    const erstesMal = !this.halte.length;
    this.halte = LISTEN.map((l) => {
      const w = l.werte[disziplin];
      return w ? { saison: l.saison, nr: l.nr, rang: w.rang, punkte: w.punkte } : null;
    });
    this.von = Math.max(0, this.halte.findIndex(Boolean));
    this.max = Math.max(...this.halte.map((h) => h?.rang ?? 0));
    this.gezeigt = -1;
    if (erstesMal) {
      this.ort = this.ziel = ruhig.matches ? this.bis : this.von;
      new ResizeObserver(() => this.messe()).observe(this.el);
      if (!ruhig.matches) {
        solangeSichtbar(this.el, (dt, t) => this.takt(dt, t));
        // Sobald die Kurve gut zu sehen ist, fährt die Gondel einmal von ganz unten nach heute
        const waechter = new IntersectionObserver(([e]) => {
          if (!e?.isIntersecting) return;
          waechter.disconnect();
          if (this.ziel === this.von) this.fahre(this.bis, true);
        }, { threshold: 0.65 });
        waechter.observe(this.el);
      }
    }
    this.alteHoehen = this.hoehen;
    this.uebergang = erstesMal || ruhig.matches ? 1 : 0;
    this.messe();
    this.fahre(this.ziel, this.gemuetlich);
  }

  private fahre(liste: number, gemuetlich = false): void {
    this.ziel = begrenze(Math.round(liste), this.von, this.bis);
    this.gemuetlich = gemuetlich;
    const h = this.halte[this.ziel];
    this.el.setAttribute("aria-valuemin", String(this.von + 1));
    this.el.setAttribute("aria-valuemax", String(this.bis + 1));
    this.el.setAttribute("aria-valuenow", String(this.ziel + 1));
    if (h) this.el.setAttribute("aria-valuetext", this.beschrifte(h).satz);
    if (!ruhig.matches) return;
    this.ort = this.ziel;
    this.stelle(1);
  }

  private zeigeAuf(clientX: number): void {
    const { links, rechts } = this.mass;
    const p = (clientX - this.el.getBoundingClientRect().left - links) / (rechts - links);
    this.fahre(mische(this.von, this.bis, p));
  }

  private x(i: number): number { return mische(this.mass.links, this.mass.rechts, (i - this.von) / (this.bis - this.von)); }
  private yRang(rang: number): number { return mische(this.mass.oben, this.mass.unten, rang / this.max); }
  private y(i: number): number {
    const a = Math.floor(i);
    const hoehe = (n: number): number => {
      const neu = this.hoehen[begrenze(n, this.von, this.bis)] ?? 0;
      const alt = this.alteHoehen[n];
      const p = this.uebergang;
      return alt === undefined || p >= 1 ? neu : mische(alt, neu, p * p * (3 - 2 * p));
    };
    return mische(hoehe(a), hoehe(a + 1), i - a);
  }

  private messe(): void {
    const b = this.el.clientWidth;
    const h = this.el.clientHeight;
    if (!b || !this.halte.length) return;
    const rand = parseFloat(getComputedStyle(this.el).paddingLeft);
    this.mass = {
      b, h, rand, links: rand + (b < 620 ? 48 : 84), rechts: b - rand, oben: 46, unten: h - 74,
      schild: this.schild.offsetWidth, schildHoehe: this.schild.offsetHeight, kabine: this.kabine.offsetWidth,
    };
    let letzter = this.max;
    this.hoehen = this.halte.map((halt) => this.yRang((letzter = halt?.rang ?? letzter)));
    this.baue();
    this.zeichneLinie();
    this.stelle(1);
  }

  /** Netz, Saisons und die zwei beschrifteten Punkte: Anfang und bester Rang */
  private baue(): void {
    const { b, h, rand, rechts, oben, unten } = this.mass;
    const schmal = b < 620;
    const start = this.halte[this.von]?.rang ?? 0;
    const teile: string[] = [];
    const schritt = [100, 250, 500, 1000].find((s) => this.max / s <= 4) ?? 2000;
    for (let r = schritt; r < this.max; r += schritt) {
      const y = this.yRang(r);
      teile.push(`<line class="netz" x1="${rand}" x2="${rechts}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}"/>`);
      // Am Anfang der Linie steht schon der erste Rang
      if (Math.abs(y - 8 - this.yRang(start)) > 24) teile.push(`<text x="${rand}" y="${(y - 8).toFixed(1)}">${r}</text>`);
    }
    const anfaenge = LISTEN.flatMap((l, i) => (i === this.von || (i > this.von && l.saison !== LISTEN[i - 1]?.saison) ? [i] : []));
    anfaenge.forEach((i, n) => {
      const x = this.x(i);
      const naechste = n + 1 < anfaenge.length ? this.x(anfaenge[n + 1] ?? i) : rechts;
      const name = LISTEN[i]?.saison ?? "";
      teile.push(`<line class="netz" x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${oben}" y2="${unten + 34}"/>`);
      if (schmal && naechste - x > 38) teile.push(`<text text-anchor="middle" x="${((x + naechste) / 2).toFixed(1)}" y="${h - 42}">${name.slice(2)}</text>`);
      if (!schmal && naechste - x > 66) teile.push(`<text x="${(x + 7).toFixed(1)}" y="${h - 42}">${name}</text>`);
    });
    teile.push('<path class="hang"/><line class="lot"/><path class="seil"/>');
    const bester = this.halte.reduce((best, halt, i) => (halt && halt.rang < (this.halte[best]?.rang ?? Infinity) ? i : best), this.von);
    for (const i of new Set([this.von, bester])) {
      const halt = this.halte[i];
      if (!halt) continue;
      const lage = i === this.von ? 'class="zahl erste" text-anchor="end" x="-12" y="6"' : `class="zahl" text-anchor="${i > this.bis - 6 ? "end" : "middle"}" y="-16"`;
      teile.push(`<g class="halt" data-i="${i}"><circle r="5"/><text ${lage}>${halt.rang}</text></g>`);
    }
    this.svg.setAttribute("viewBox", `0 0 ${b} ${h}`);
    this.svg.innerHTML = `<defs><linearGradient id="hangfarbe" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#8fbcd8" stop-opacity=".62"/><stop offset="1" stop-color="#cfe4f1" stop-opacity="0"/></linearGradient></defs>${teile.join("")}`;
  }

  private zeichneLinie(): void {
    const punkte: string[] = [];
    for (let i = this.von; i <= this.bis; i++) punkte.push(`${this.x(i).toFixed(1)} ${this.y(i).toFixed(1)}`);
    const linie = `M${punkte.join("L")}`;
    const boden = this.mass.unten + 34;
    this.svg.querySelector(".seil")?.setAttribute("d", linie);
    this.svg.querySelector(".hang")?.setAttribute("d", `${linie}L${this.mass.rechts} ${boden}L${this.mass.links} ${boden}Z`);
    for (const g of this.svg.querySelectorAll<SVGGElement>(".halt")) {
      const i = Number(g.dataset.i);
      g.setAttribute("transform", `translate(${this.x(i).toFixed(1)} ${this.y(i).toFixed(1)})`);
    }
  }

  private takt(dt: number, t: number): void {
    if (this.uebergang < 1) {
      this.uebergang = Math.min(1, this.uebergang + dt / 0.9);
      this.zeichneLinie();
    }
    const [feder, bremse] = this.gemuetlich ? [2.6, 3.1] : [60, 15];
    const schub = (this.ziel - this.ort) * feder - this.tempo * bremse;
    this.tempo += schub * dt;
    this.ort = begrenze(this.ort + this.tempo * dt, this.von, this.bis);
    // Die Kabine ist ein Pendel: Beim Anfahren bleibt sie zurück, beim Bremsen schwingt sie vor
    const ruck = (schub * (this.mass.rechts - this.mass.links)) / (this.bis - this.von) / 60;
    const wind = Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3) * 0.03;
    this.dreh += (-4.4 * this.winkel - 1.5 * this.dreh + begrenze(ruck, -1.7, 1.7) + wind) * dt;
    this.winkel = begrenze(this.winkel + this.dreh * dt, -0.28, 0.28);
    this.stelle(dt);
  }

  private stelle(dt: number): void {
    const { b, h, unten, schild, schildHoehe, kabine } = this.mass;
    const x = this.x(this.ort);
    const y = this.y(this.ort);
    this.bahn.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    this.kabine.style.transform = `rotate(${this.winkel.toFixed(4)}rad)`;
    const lot = this.svg.querySelector(".lot");
    if (lot) for (const [name, wert] of [["x1", x], ["x2", x], ["y1", y], ["y2", unten + 34]] as const) lot.setAttribute(name, wert.toFixed(1));

    const liste = Math.round(this.ort);
    const halt = this.halte[liste];
    if (halt && liste !== this.gezeigt) {
      this.gezeigt = liste;
      const { gross, klein } = this.beschrifte(halt);
      const [a, c, d] = this.schild.children;
      if (a) a.textContent = gross;
      if (c) c.textContent = klein[0];
      if (d) d.textContent = klein[1];
      this.mass.schild = this.schild.offsetWidth;
    }
    // Das Schild steht neben der Kabine, immer auf der Seite mit mehr Platz
    this.seite = mische(this.seite, x > b / 2 ? -1 : 1, dt >= 1 ? 1 : 1 - Math.exp(-dt * 9));
    const rechts = x + kabine * 0.42 + 12;
    const links = x - kabine * 0.72 - 12 - schild;
    const px = begrenze(mische(links, rechts, (this.seite + 1) / 2), 8, b - schild - 8);
    // und so tief, dass es die Linie nicht verdeckt
    let tief = y + 26;
    for (let i = this.von; i <= this.bis; i++) {
      const xi = this.x(i);
      if (xi > px - 8 && xi < px + schild + 8) tief = Math.max(tief, this.y(i) + 14);
    }
    this.tiefe = mische(this.tiefe, begrenze(tief, 8, h - schildHoehe - 64), dt >= 1 ? 1 : 1 - Math.exp(-dt * 8));
    this.schild.style.transform = `translate3d(${px.toFixed(1)}px,${this.tiefe.toFixed(1)}px,0)`;
  }
}
