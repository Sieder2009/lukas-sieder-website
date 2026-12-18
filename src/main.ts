import type { Abfahrt, Schilder } from "./abfahrt";
import * as Bewegung from "./bewegung";
import { ERGEBNISSE, NEUESTE, SPORTLER } from "./daten";
import { auswahl, bilanz, disziplinenIn, filterKnoepfe, fuss, letzteRennen, listenMitRang, platz, punktelisten, rennzeilen, SAISONS, setzeWurzel, sicher, steckbrief, weg as wegTeile, type Listenart, type Teile } from "./inhalt";
import { BLAETTER } from "./rechtliches";
import { disziplin, gemerkteSprache, kurzDatum, merkeSprache, nummer, ort, setzeSprache, SPRACHEN, sprache, t, zahl } from "./texte";
import type { Sprache } from "./typen";
import { Verlauf } from "./verlauf";

/* Die Seite steht fertig in index.html, en/index.html oder it/index.html (siehe seiten.ts).
   Hier kommt nur dazu, was sich bewegt oder beim Bedienen ändert. */
const seite = document.documentElement;
setzeSprache(SPRACHEN.find((s) => s === seite.lang) ?? "de");
setzeWurzel(seite.dataset.wurzel ?? "");

function hol<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Element #${id} fehlt in src/seite.html`);
  return el as T;
}

const setze = (teile: Teile): void => { for (const [id, html] of Object.entries(teile)) hol(id).innerHTML = html; };
/** Eine große Zeile. Gemessen wird ihre Breite in em, daraus macht das CSS die passende Größe. */
function miss(id: string): void {
  const el = hol(id);
  const feld = document.createRange();
  feld.selectNodeContents(el);
  const em = feld.getBoundingClientRect().width / parseFloat(getComputedStyle(el).fontSize);
  if (em > 0) el.style.setProperty("--z", em.toFixed(3));
}
/* ---------- Zielraum und Fuß ---------- */

// Alter und Jahr hängen vom heutigen Tag ab, nicht vom Tag, an dem die Seite gebaut wurde
{
  const { fakten = "" } = steckbrief();
  const { jahr = "" } = fuss();
  setze({ fakten, jahr });
}

/** Impressum, Datenschutz und so weiter öffnen sich über ihre Adresse, zum Beispiel #impressum. */
function blaetter(): void {
  const blatt = hol<HTMLDialogElement>("blatt");
  const pruefe = (): void => {
    const b = BLAETTER.find((x) => location.hash === `#${x}`);
    if (!b) { blatt.close(); return; }
    hol("blatttitel").textContent = hol(b).querySelector("h2")?.textContent ?? "";
    hol("blattinhalt").innerHTML = hol(b).querySelector("div")?.innerHTML ?? "";
    if (!blatt.open) blatt.showModal();
    blatt.scrollTop = 0;
  };
  hol("blattzu").addEventListener("click", () => blatt.close());
  blatt.addEventListener("click", (ev) => { if (ev.target === blatt) blatt.close(); });
  blatt.addEventListener("close", () => {
    if (BLAETTER.some((x) => location.hash === `#${x}`)) history.replaceState(null, "", location.pathname + location.search);
  });
  addEventListener("hashchange", pruefe);
  pruefe();
}

/* ---------- Der Weg auf der Punkteliste ---------- */

const verlauf = new Verlauf(hol("verlauf"), (h) => {
  const rang = t("rangWort", { r: h.rang });
  const punkte = t("fisPunkte", { p: zahl(h.punkte) });
  const liste = t("kurzListe", { nr: nummer(h.nr), s: h.saison });
  return { gross: rang, klein: [punkte, liste], satz: `${liste}: ${rang}, ${punkte}` };
});
let kurve = 0; // gezeigte Disziplin
let listenArt: Listenart = "beste";
const offeneSaisons = new Set<string>();

function weg(): void {
  setze(wegTeile(kurve));
  miss("wegtitel");
  verlauf.zeige(kurve);
  zeigeListen();
}
function zeigeListen(): void {
  setze(punktelisten(kurve, listenArt, offeneSaisons));
  for (const k of hol("listenart").querySelectorAll<HTMLElement>("button")) k.setAttribute("aria-pressed", String(k.dataset.art === listenArt));
  listenKnopf();
}
function listenKnopf(): void {
  const alle = [...hol("listen").querySelectorAll("details")];
  const offen = alle.every((d) => d.open);
  hol("listenknopf").textContent = offen ? t("listenZu") : t("listenAuf", { n: listenMitRang(kurve) });
  hol("listenknopf").setAttribute("aria-expanded", String(offen));
}

hol("wegwahl").addEventListener("click", (ev) => {
  const i = Number((ev.target as Element).closest<HTMLElement>("[data-i]")?.dataset.i ?? kurve);
  if (i === kurve) return;
  kurve = i;
  weg();
  hol("wegwahl").querySelector<HTMLElement>(`[data-i="${i}"]`)?.focus({ preventScroll: true });
});
hol("listenart").addEventListener("click", (ev) => {
  const art = (ev.target as Element).closest<HTMLElement>("[data-art]")?.dataset.art;
  if (art !== "beste" && art !== "neueste") return;
  listenArt = art;
  zeigeListen();
});
hol("listenknopf").addEventListener("click", () => {
  const alle = [...hol("listen").querySelectorAll("details")];
  const auf = !alle.every((d) => d.open);
  for (const d of alle) d.open = auf;
});
// "toggle" steigt nicht auf, darum wird es auf dem Weg nach unten abgefangen
hol("listen").addEventListener("toggle", (ev) => {
  const d = ev.target as HTMLDetailsElement;
  const s = d.dataset.saison ?? "";
  if (d.open) offeneSaisons.add(s); else offeneSaisons.delete(s);
  listenKnopf();
}, true);

/* ---------- Ergebnisse ---------- */

let saison = SAISONS[0] ?? 0;
let gewaehlt = "Alle"; // Disziplin
let alleOffen = false; // erst die neuesten Rennen, mit "Mehr sehen" alle

function ergebnisse(): void {
  const jahre = hol("saisons");
  const filter = hol("filter");
  const ziel = hol("rennen");
  const mehr = hol<HTMLButtonElement>("mehr");
  const aeltere = hol<HTMLButtonElement>("aeltere");
  /** Zeilen ab dieser Nummer gleiten herein, die anderen stehen schon da. */
  const zeichne = (neuAb = 0): void => {
    const alle = auswahl(saison, gewaehlt);
    ziel.innerHTML = rennzeilen(alle.slice(0, alleOffen ? alle.length : NEUESTE), neuAb);
    for (const k of filter.querySelectorAll("button")) k.setAttribute("aria-pressed", String(k.dataset.wert === gewaehlt));
    const rest = alle.length - NEUESTE;
    mehr.hidden = rest <= 0;
    mehr.textContent = alleOffen ? t("weniger") : t("mehr", { n: rest });
    mehr.setAttribute("aria-expanded", String(alleOffen));
  };
  /** Neue Saison: Bilanz, Disziplinen und Liste passen immer zusammen. */
  const zeigeSaison = (): void => {
    const disziplinen = disziplinenIn(saison);
    if (!disziplinen.some((d) => d === gewaehlt)) gewaehlt = "Alle";
    for (const k of jahre.querySelectorAll("button")) k.setAttribute("aria-pressed", String(Number(k.dataset.jahr) === saison));
    hol("bilanz").innerHTML = bilanz(saison);
    const davor = SAISONS[SAISONS.indexOf(saison) + 1];
    aeltere.hidden = !davor;
    if (davor) aeltere.textContent = t("aeltere", { j: davor });
    filter.hidden = disziplinen.length < 2;
    filter.innerHTML = filterKnoepfe(saison, gewaehlt);
    zeichne();
  };

  const waehle = (jahr: number): void => {
    saison = jahr;
    alleOffen = false;
    zeigeSaison();
    Bewegung.container(ziel);
  };
  jahre.onclick = (ev) => {
    const jahr = Number((ev.target as Element).closest("button")?.dataset.jahr);
    if (jahr && jahr !== saison) waehle(jahr);
  };
  aeltere.onclick = () => {
    waehle(SAISONS[SAISONS.indexOf(saison) + 1] ?? saison);
    hol("tafel").scrollIntoView();
    jahre.querySelector<HTMLElement>(`[data-jahr="${saison}"]`)?.focus({ preventScroll: true });
  };
  filter.onclick = (ev) => {
    const wert = (ev.target as Element).closest("button")?.dataset.wert;
    if (!wert || wert === gewaehlt) return;
    gewaehlt = wert;
    zeichne();
    Bewegung.container(ziel);
  };
  mehr.onclick = () => {
    alleOffen = !alleOffen;
    zeichne(NEUESTE);
    if (!alleOffen) { hol("tafel").scrollIntoView(); return; }
    Bewegung.container(ziel);
    const erste = ziel.querySelectorAll<HTMLElement>(".zeile")[NEUESTE];
    if (erste) { erste.tabIndex = -1; erste.focus({ preventScroll: true }); }
  };
  hol("alleSehen").onclick = () => { alleOffen = true; saison = SAISONS[0] ?? saison; zeigeSaison(); };
  zeigeSaison();
}

const uhrzeit = (ms: number): string => {
  const h = Math.floor(ms / 10);
  return `${Math.floor(h / 6000)}:${String(Math.floor(h / 100) % 60).padStart(2, "0")},${String(h % 100).padStart(2, "0")}`;
};

/** Die Abfahrt mit ihren 3D-Teilen ist groß. Sie wird erst geladen, wenn man in ihre Nähe kommt. */
declare const Piste: { Abfahrt: typeof Abfahrt };
const ladePiste = (): Promise<void> => new Promise((fertig, fehler) => {
  const skript = document.createElement("script");
  skript.src = `${seite.dataset.wurzel ?? ""}js/abfahrt.js`;
  skript.onload = () => fertig();
  skript.onerror = fehler;
  document.head.append(skript);
});
const inDerNaehe = (el: Element): Promise<void> => new Promise((fertig) => {
  const waechter = new IntersectionObserver(([e]) => {
    if (!e?.isIntersecting) return;
    waechter.disconnect();
    fertig();
  }, { rootMargin: "250% 0px" });
  waechter.observe(el);
});

async function abfahrt(): Promise<void> {
  const lauf = hol("lauf");
  const ohneLauf = (): void => { // Die Ergebnistafel zeigt dann alles
    lauf.remove();
    for (const el of document.querySelectorAll('nav a[href="#lauf"],footer li:has(a[href="#lauf"])')) el.remove();
    const knopf = document.querySelector<HTMLAnchorElement>('a.knopf[href="#lauf"]');
    if (!knopf) return;
    knopf.href = "#tafel";
    knopf.textContent = t("zuTafel");
  };
  if (Bewegung.ruhig.matches) { ohneLauf(); return; }

  // Nur die neuesten Rennen, das letzte Tor ist das jüngste
  const rennen = ERGEBNISSE.slice(0, NEUESTE).reverse();
  const n = rennen.length;
  const anzeige = hol("anzeige");
  const torzahl = hol("torzahl");
  const uhr = hol("uhr");
  const knopf = hol<HTMLButtonElement>("fahren");
  const zeit = hol("zeit");
  const buehne = lauf.firstElementChild as HTMLElement;

  let beginn = 0;
  let fertig = false;
  let auto = 0;
  let laufzeit = "";

  const zeigeZiel = (): void => {
    torzahl.textContent = t("ziel");
    anzeige.innerHTML = `<div class="aus rot"><p class="feld"><small>${sicher(t("ziel"))}</small><strong>${laufzeit}</strong></p></div>`;
  };
  const beiTor = (nr: number): void => {
    const e = rennen[nr];
    lauf.classList.toggle("unterwegs", Boolean(e));
    if (!e) { anzeige.replaceChildren(); return; }
    torzahl.textContent = t("tor", { i: nr + 1, n });
    const [gross, klein] = platz(e);
    const art = `${nr % 2 ? "blau" : "rot"}${typeof e.platz === "number" ? "" : " aus"}`;
    anzeige.innerHTML = `<div class="${art}"><p class="feld"><small>${sicher(klein)}</small><strong>${sicher(gross)}</strong></p>
      <p class="angaben"><b>${sicher(ort(e.ort))}</b><span>${sicher(disziplin(e.disziplin))}</span><span>${kurzDatum(e.datum)}</span></p></div>`;
  };
  const schilder = (): Schilder => ({
    tore: rennen.map((e) => ({ gross: platz(e)[0], ort: ort(e.ort), datum: kurzDatum(e.datum) })),
    ziel: t("ziel").toUpperCase(),
    name: SPORTLER.name,
    zuruf: t("zuruf"),
    start: [t("letzte"), letzteRennen()],
  });

  let piste: Abfahrt;
  await inDerNaehe(lauf);
  try {
    await ladePiste();
    piste = new Piste.Abfahrt(hol<HTMLCanvasElement>("piste"), hol("kulisse"), schilder(), beiTor);
    lauf.style.height = `${Math.round(100 + piste.laenge * 1.5)}vh`;
    await piste.baue();
  } catch {
    ohneLauf(); // ohne WebGL
    return;
  }

  const weg = (): { oben: number; lang: number } => ({ oben: lauf.getBoundingClientRect().top + scrollY, lang: lauf.offsetHeight - buehne.offsetHeight });
  const beschrifteKnopf = (): void => {
    const text = t(auto ? "halt" : fertig ? "nochmal" : beginn ? "weiter" : "start");
    if (knopf.textContent !== text) knopf.textContent = text;
  };
  const halt = (): void => {
    cancelAnimationFrame(auto);
    auto = 0;
    beschrifteKnopf();
  };
  const imZiel = (): void => {
    const ms = performance.now() - beginn;
    fertig = true;
    if (ms < 3000) { beginn = 0; return; } // nur vorbeigesprungen, zum Beispiel über das Menü
    laufzeit = uhrzeit(ms);
    uhr.textContent = laufzeit;
    piste.stoppe(laufzeit);
    zeit.textContent = t("laufzeit", { z: laufzeit });
    zeit.hidden = false;
    zeigeZiel();
  };
  const pruefe = (): void => {
    const { oben, lang } = weg();
    const s = (scrollY - oben) / lang;
    piste.setze(s);
    lauf.classList.toggle("faehrt", s > 0.004);
    if (s <= 0.002) {
      beginn = 0;
      fertig = false;
      uhr.textContent = "0:00,00";
      piste.stoppe("0:00,0");
    } else if (!beginn && !fertig && s < 0.5) {
      beginn = performance.now();
    }
    if (s >= piste.zielAnteil && beginn && !fertig) imZiel();
    beschrifteKnopf();
  };
  addEventListener("scroll", pruefe, { passive: true });
  addEventListener("resize", pruefe);
  pruefe();

  new IntersectionObserver(([e]) => piste.laufen(Boolean(e?.isIntersecting))).observe(lauf);
  // Sobald die Piste das Bild füllt, schneit es dort in 3D
  new IntersectionObserver(([e]) => document.body.classList.toggle("auf-piste", Boolean(e?.isIntersecting)), { rootMargin: "-45% 0px" }).observe(lauf);
  setInterval(() => {
    if (!beginn || fertig) return;
    const jetzt = uhrzeit(performance.now() - beginn);
    uhr.textContent = jetzt;
    piste.stoppe(jetzt.slice(0, -1));
  }, 47);

  knopf.addEventListener("click", () => {
    if (auto) { halt(); return; }
    const { oben, lang } = weg();
    let s = (scrollY - oben) / lang;
    if (fertig || s >= 0.98 || s < 0) {
      s = 0;
      scrollTo({ top: oben, behavior: "instant" });
      pruefe();
    }
    let vorher = performance.now();
    let tempo = 0;
    const fahre = (jetzt: number): void => {
      const dt = Math.min(0.1, Math.max(0, (jetzt - vorher) / 1000));
      vorher = jetzt;
      tempo = Math.min(1, tempo + dt / 1.5);
      const bremsen = Math.min(1, Math.sqrt(((1 - s) * piste.laenge) / 15) + 0.05); // im Auslauf schwingt man ab
      s = Math.min(1, s + (dt * tempo * bremsen * 12.5) / piste.laenge); // 12,5 m pro Sekunde
      auto = requestAnimationFrame(fahre);
      scrollTo({ top: oben + s * lang, behavior: "instant" });
      if (s >= 1) halt();
    };
    auto = requestAnimationFrame(fahre);
    beschrifteKnopf();
  });
  for (const art of ["wheel", "touchstart", "keydown"] as const) {
    addEventListener(art, (ev) => { if (auto && !knopf.contains(ev.target as Node)) halt(); }, { passive: true });
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden && auto) halt(); });
}

function galerie(): void {
  const s = hol("streifen");
  const springe = (richtung: number): void => s.scrollBy({ left: richtung * s.clientWidth * 0.7, behavior: Bewegung.ruhig.matches ? "instant" : "smooth" });
  hol("zurueck").addEventListener("click", () => springe(-1));
  hol("weiter").addEventListener("click", () => springe(1));
}

function menue(): void {
  const knopf = hol("menu");
  const nav = hol("nav");
  const setze = (offen: boolean): void => {
    nav.classList.toggle("offen", offen);
    knopf.setAttribute("aria-expanded", String(offen));
    knopf.textContent = t(offen ? "menueZu" : "menue");
  };
  knopf.addEventListener("click", () => setze(!nav.classList.contains("offen")));
  nav.addEventListener("click", () => setze(false));
  addEventListener("keydown", (ev) => { if (ev.key === "Escape") setze(false); });
}

/** Jede Sprache hat eine eigene Adresse. Beim Wechsel bleibt man im selben Abschnitt. */
function sprachwahl(): void {
  hol("sprachen").addEventListener("click", (ev) => {
    const a = (ev.target as Element).closest<HTMLAnchorElement>("a");
    if (!a) return;
    merkeSprache(a.dataset.s as Sprache);
    a.hash = document.querySelector<HTMLAnchorElement>("#nav a[aria-current]")?.hash ?? "";
  });
  // Wer zum ersten Mal kommt und eine andere Sprache eingestellt hat, bekommt sie angeboten
  if (gemerkteSprache()) return;
  const eigene = SPRACHEN.find((s) => s === navigator.language.slice(0, 2)) ?? "en";
  const ziel = document.querySelector<HTMLAnchorElement>(`#sprachen [data-s="${eigene}"]`);
  if (eigene === sprache() || !ziel) return;
  const angebot = hol<HTMLAnchorElement>("andere");
  angebot.textContent = { de: "Auf Deutsch lesen", en: "Read in English", it: "Leggi in italiano" }[eigene];
  angebot.lang = angebot.hreflang = eigene;
  angebot.href = ziel.href;
  angebot.hidden = false;
  angebot.addEventListener("click", () => merkeSprache(eigene));
}

weg();
ergebnisse();
sprachwahl();
galerie();
menue();
blaetter();
void document.fonts.ready.then(() => {
  for (const id of ["rangzahl", "wegtitel"]) miss(id);
});
Bewegung.container();
Bewegung.scrollen();
Bewegung.hero();
Bewegung.schnee(hol<HTMLCanvasElement>("schnee"));
void abfahrt();
