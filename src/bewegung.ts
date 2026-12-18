/* Alle Bewegungen der Seite. Bewegt wird nur transform,
   der Inhalt ist auch ohne Animation immer da. */
export const ruhig = matchMedia("(prefers-reduced-motion: reduce)");

export const begrenze = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

/** Läuft Bild für Bild, aber nur solange das Element zu sehen ist. */
export function solangeSichtbar(el: Element, male: (dt: number, jetzt: number) => void): void {
  let bild = 0;
  let vorher = 0;
  const schleife = (jetzt: number): void => {
    bild = requestAnimationFrame(schleife);
    const dt = begrenze((jetzt - vorher) / 1000, 0, 0.05);
    vorher = jetzt;
    male(dt, jetzt / 1000);
  };
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(bild);
    if (!e?.isIntersecting) return;
    vorher = performance.now();
    bild = requestAnimationFrame(schleife);
  }).observe(el);
}

/** Container gleiten leicht versetzt an ihren Platz, sobald sie ins Bild kommen. */
export function container(wurzel: ParentNode = document): void {
  if (ruhig.matches || !("IntersectionObserver" in window)) return;
  const waechter = new IntersectionObserver((treffer) => {
    for (const t of treffer) {
      if (!t.isIntersecting) continue;
      t.target.classList.add("da");
      waechter.unobserve(t.target);
    }
  });
  for (const el of wurzel.querySelectorAll<HTMLElement>("[data-rein]")) {
    const reihe = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
    el.style.setProperty("--w", `${(reihe % 6) * 60}ms`);
    el.classList.add("wartet");
    waechter.observe(el);
  }
}

/** Alles, was am Scrollen hängt: Kopfleiste und aufgehende Wörter. */
export function scrollen(): void {
  const kopf = document.querySelector("header");
  const reiter = document.getElementById("reiter");
  const ziele = [...document.querySelectorAll<HTMLAnchorElement>("#nav a")];
  let geplant = false;
  const male = (): void => {
    geplant = false;
    kopf?.classList.toggle("oben", scrollY < 24);
    // Der weiße Reiter springt im Menü zu dem Abschnitt, der gerade zu sehen ist
    const jetzt = ziele.filter((a) => (document.querySelector(a.hash)?.getBoundingClientRect().top ?? Infinity) < innerHeight * 0.45).pop();
    for (const a of ziele) {
      if (a === jetzt) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    }
    if (reiter) {
      if (jetzt) { reiter.style.left = `${jetzt.offsetLeft}px`; reiter.style.width = `${jetzt.offsetWidth}px`; }
      reiter.classList.toggle("da", Boolean(jetzt));
    }
    if (ruhig.matches) return;

    // Die großen Wörter gehen hinter dem Grat auf wie der Mond
    for (const wort of document.querySelectorAll<HTMLElement>("[data-steigt]")) {
      const r = (wort.parentElement ?? wort).getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) continue;
      const p = begrenze((innerHeight * 0.95 - r.top) / (innerHeight * 0.75), 0, 1);
      wort.style.transform = `translate3d(0,${((1 - p) ** 2 * 72).toFixed(2)}%,0)`;
    }
  };
  const plane = (): void => {
    if (geplant) return;
    geplant = true;
    requestAnimationFrame(male);
  };
  addEventListener("scroll", plane, { passive: true });
  addEventListener("resize", plane);
  male();
}

/* ---------- Startbild: Gondeln am Seil ---------- */

const FOTO = 2880; // auf diese Breite ist der Seilverlauf im Foto ausgemessen
type Seil = (m: number) => [x: number, y: number, groesse: number];

/** Vorderes Seil. m = Weg talwärts, 0 ist der Platz aus dem Foto. */
const seilA: Seil = (m) => {
  const y = (118 + m) / 1000;
  return [1830.97 - 962.42 * y - 114.39 * y * y + 46.91 * y ** 3 - 1715.9, m, 1 - m / 1274];
};
/** Hinteres Seil */
const seilB: Seil = (m) => {
  const x = (1600 - m) / 1000;
  return [-m, 1476.02 - 347.31 * x - 171.22 * x * x + 27.82 * x ** 3 - 596, 1 - m / 1244];
};

interface Gondel { bahn: HTMLElement; kabine: HTMLElement; seil: Seil; ort: number; tempo: number; winkel: number; dreh: number; phase: number }

/**
 * Die Gondeln fahren beim Laden ein und beim Scrollen weiter, eine bergauf, eine talwärts.
 * Die Kabinen pendeln dabei wie echte Gewichte: Anfahren, Bremsen und Wind bringen sie ins Schwingen.
 */
export function hero(): void {
  const start = document.getElementById("start");
  const szene = document.getElementById("szene");
  const foto = szene?.querySelector<HTMLElement>(".foto");
  const name = szene?.querySelector<HTMLElement>(".wort");
  if (!start || !szene || !foto || !name) return;

  const gondel = (id: string, seil: Seil, ort: number, phase: number): Gondel => {
    const bahn = document.getElementById(id) as HTMLElement;
    return { bahn, kabine: bahn.querySelector(".kabine") as HTMLElement, seil, ort, tempo: 0, winkel: 0, dreh: 0, phase };
  };
  // Die Gondeln halten dort, wo der Name lesbar bleibt; im Hochformat weiter unten
  const hochkant = (): number => begrenze((1.35 - innerWidth / innerHeight) / 0.7, 0, 1);
  const ruheA = (): number => 300 + 110 * hochkant();
  const ruheB = (): number => -230 + 180 * hochkant();
  const a = gondel("bahn-a", seilA, ruheA() + 330, 0);
  const b = gondel("bahn-b", seilB, ruheB() - 290, 2.4);

  const zeige = (g: Gondel): void => {
    const f = foto.clientWidth / FOTO;
    const [x, y, s] = g.seil(g.ort);
    g.bahn.style.transform = `translate3d(${(x * f).toFixed(2)}px,${(y * f).toFixed(2)}px,0) scale(${s.toFixed(4)})`;
    g.kabine.style.transform = `rotate(${g.winkel.toFixed(5)}rad)`;
  };
  if (ruhig.matches) {
    const lege = (): void => { a.ort = ruheA(); b.ort = ruheB(); zeige(a); zeige(b); };
    addEventListener("resize", lege);
    lege();
    return;
  }

  const fahre = (g: Gondel, ziel: number, dt: number, t: number): void => {
    const schub = (ziel - g.ort) * 1.3 - g.tempo * 2.2;
    g.tempo += schub * dt;
    g.ort += g.tempo * dt;
    const wind = Math.sin(t * 0.8 + g.phase) * 0.028 + Math.sin(t * 2.1 + g.phase * 3) * 0.02;
    g.dreh += (-3.9 * g.winkel - 0.45 * g.dreh + begrenze(schub * -0.0009, -0.3, 0.3) + wind) * dt;
    g.winkel = begrenze(g.winkel + g.dreh * dt, -0.11, 0.11);
    zeige(g);
  };

  let mausX = 0;
  let mausY = 0;
  let x = 0;
  let y = 0;
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    start.addEventListener("pointermove", (ev) => {
      mausX = ev.clientX / innerWidth - 0.5;
      mausY = ev.clientY / innerHeight - 0.5;
    }, { passive: true });
  }
  solangeSichtbar(start, (dt, t) => {
    const weg = scrollY / innerHeight;
    fahre(a, ruheA() + weg * 420, dt, t);
    fahre(b, ruheB() - weg * 330, dt, t);
    const nach = 1 - Math.exp(-dt * 4);
    x += (mausX - x) * nach;
    y += (mausY - y) * nach;
    // Der Name steht weiter hinten: Er wandert gegen die Maus und versinkt beim Scrollen hinter dem Grat
    szene.style.transform = `translate3d(${(x * -14).toFixed(2)}px,${(scrollY * 0.22 + y * -8).toFixed(2)}px,0) scale(1.022)`;
    name.style.transform = `translate3d(${(x * 24).toFixed(2)}px,${(scrollY * 0.2 + y * 12).toFixed(2)}px,0)`;
  });
}

/* ---------- Schneefall ---------- */

interface Flocke { x: number; y: number; r: number; v: number; phase: number; hell: number }

/** Eine weiche Flocke, außen leicht bläulich, damit sie auch vor hellem Himmel zu sehen ist. */
function flockenbild(): HTMLCanvasElement {
  const bild = document.createElement("canvas");
  bild.width = bild.height = 64;
  const stift = bild.getContext("2d");
  if (stift) {
    const v = stift.createRadialGradient(32, 32, 0, 32, 32, 32);
    v.addColorStop(0, "rgba(240,248,254,1)");
    v.addColorStop(0.3, "rgba(234,245,252,.92)");
    v.addColorStop(0.65, "rgba(216,233,245,.36)");
    v.addColorStop(1, "rgba(206,226,240,0)");
    stift.fillStyle = v;
    stift.fillRect(0, 0, 64, 64);
  }
  return bild;
}

/** Schneefall vor der Landschaft, aber hinter dem Text. Auf der Piste schneit es stattdessen in 3D. */
export function schnee(leinwand: HTMLCanvasElement): void {
  const stift = leinwand.getContext("2d");
  if (!stift || ruhig.matches) return;
  const muster = flockenbild();
  let breite = 0;
  let hoehe = 0;
  let flocken: Flocke[] = [];
  let deckung = 1;
  const neu = (oben: boolean): Flocke => {
    const nah = Math.random() ** 2.4;
    return {
      x: Math.random() * (breite + 160) - 160, y: oben ? -14 : Math.random() * hoehe,
      r: 1.6 + nah * 6.5, v: 22 + nah * 74, phase: Math.random() * 6.28, hell: 0.45 + nah * 0.5,
    };
  };
  new ResizeObserver(() => {
    const dichte = Math.min(1.5, devicePixelRatio || 1);
    breite = leinwand.clientWidth;
    hoehe = leinwand.clientHeight;
    leinwand.width = Math.round(breite * dichte);
    leinwand.height = Math.round(hoehe * dichte);
    stift.setTransform(dichte, 0, 0, dichte, 0, 0);
    flocken = Array.from({ length: Math.round(Math.min(230, (breite * hoehe) / 4800)) }, () => neu(false));
  }).observe(leinwand);

  solangeSichtbar(leinwand, (dt, t) => {
    const war = deckung;
    const aufPiste = document.body.classList.contains("auf-piste");
    deckung = begrenze(deckung + (aufPiste ? -dt : dt) * 2, 0, 1);
    if (!deckung && !war) return;
    stift.clearRect(0, 0, breite, hoehe);
    flocken.forEach((f, i) => {
      f.y += f.v * dt;
      f.x += (Math.sin(t / 1.5 + f.phase) * 14 + f.v * 0.2) * dt;
      if (f.y > hoehe + 14) flocken[i] = neu(true);
      stift.globalAlpha = f.hell * deckung;
      stift.drawImage(muster, f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
    });
  });
}
