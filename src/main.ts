import { Abfahrt, type Schilder } from "./abfahrt";
import * as Bewegung from "./bewegung";
import { ERGEBNISSE, LUECKENLOS_AB, NEUESTE, SPORTLER } from "./daten";
import { GEBIETE } from "./gebiete";
import { DISZIPLINEN, LISTEN } from "./listen";
import { ausfall, disziplin, ersteSprache, kategorie, kurzDatum, langesDatum, merkeSprache, nummer, ort, setzeSprache, sprache, t, wort, zahl, type Schluessel } from "./texte";
import type { Ergebnis, PunkteStand, Sprache, Text } from "./typen";
import { Verlauf } from "./verlauf";

function hol<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Element #${id} fehlt in index.html`);
  return el as T;
}

const sicher = (wert: string | number): string =>
  String(wert).replace(/[&<>"']/g, (z) => `&#${z.charCodeAt(0)};`);
const fuelle = <T>(id: string, liste: readonly T[], zeile: (eintrag: T, nr: number) => string): void => {
  hol(id).innerHTML = liste.map(zeile).join("");
};
const paar = (name: Text, inhalt: string): string => `<div data-rein="hoch"><dt>${sicher(wort(name))}</dt><dd>${inhalt}</dd></div>`;
/** Eine große Zeile. Gemessen wird ihre Breite in em, daraus macht das CSS die passende Größe. */
function grossesWort(id: string, text: string): void {
  const el = hol(id);
  el.textContent = text;
  const feld = document.createRange();
  feld.selectNodeContents(el);
  const em = feld.getBoundingClientRect().width / parseFloat(getComputedStyle(el).fontSize);
  if (em > 0) el.style.setProperty("--z", em.toFixed(3));
}
const bisPlatz = (liste: Ergebnis[], n: number): Ergebnis[] => liste.filter((e) => typeof e.platz === "number" && e.platz <= n);
/** FIS zählt die Saison nach dem Jahr, in dem sie endet: Der Winter 2026/27 ist die Saison 2027. */
const saisonVon = (iso: string): number => Number(iso.slice(0, 4)) + (Number(iso.slice(5, 7)) >= 7 ? 1 : 0);

/** Große Anzeige und Zusatz, z. B. ["2", "Platz"] oder ["Ausfall", "2. Lauf"] */
const platz = (e: Ergebnis): [string, string] => (typeof e.platz === "number" ? [String(e.platz), t("platz")] : ausfall(e.platz));

/** Der Ort führt zur ganzen Rangliste des Rennens bei FIS, wenn die Rennnummer bekannt ist. */
const ortLink = (e: Ergebnis): string => (e.rennen
  ? `<a href="${sicher(`${SPORTLER.fisProfil.replace("athlete-biography", "results")}&raceid=${e.rennen}`)}" target="_blank" rel="noopener">${sicher(ort(e.ort))}</a>`
  : sicher(ort(e.ort)));

/** Zeigt, dass der Verweis auf eine andere Seite führt */
const PFEIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M8 5h11v11"/></svg>';

const alter = (iso: string): number => {
  const heute = new Date();
  const jahre = heute.getFullYear() - Number(iso.slice(0, 4));
  const nochNicht = (heute.getMonth() + 1) * 100 + heute.getDate() < Number(iso.slice(5, 7)) * 100 + Number(iso.slice(8));
  return jahre - (nochNicht ? 1 : 0);
};

function steckbrief(): void {
  hol("beruf").textContent = wort(SPORTLER.beruf);
  fuelle("text", SPORTLER.text, (x) => `<p>${sicher(wort(x))}</p>`);
  const [nation, ...weitere] = SPORTLER.fakten;
  const fakten: [Text, Text][] = [...(nation ? [nation] : []), [t("geboren"), langesDatum(SPORTLER.geboren)], [t("alter"), t("jahre", { n: alter(SPORTLER.geboren) })], ...weitere];
  fuelle("fakten", fakten, ([name, wert]) => paar(name, sicher(wort(wert))));
  const liste = LISTEN[LISTEN.length - 1];
  const [erste, ...rest] = (liste?.werte ?? []).filter((w): w is PunkteStand => w !== null);
  if (liste && erste) {
    hol("rangtext").textContent = t("rang", { d: disziplin(erste.disziplin), l: t("liste", { nr: nummer(liste.nr), s: liste.saison }) });
    grossesWort("rangzahl", String(erste.rang));
  }
  fuelle("punkte", rest, (p) => `<li data-rein="hoch"><span>${sicher(disziplin(p.disziplin))}</span><b>${p.rang}</b><small>${sicher(t("fisPunkte", { p: zahl(p.punkte) }))}</small></li>`);
  if (SPORTLER.portrait) {
    const bild = new Image();
    bild.src = SPORTLER.portrait;
    bild.alt = SPORTLER.name;
    hol("portrait").hidden = false;
    hol("portrait").replaceChildren(bild);
  }

  for (const a of document.querySelectorAll<HTMLAnchorElement>("a[data-fis]")) a.href = SPORTLER.fisProfil;
  hol("stand").textContent = t("stand", { a: langesDatum(SPORTLER.stand) });
  fuelle("wege", SPORTLER.kontakt, (k) => {
    const wert = sicher(wort(k.wert));
    return k.link
      ? `<div class="gross"><dt>${sicher(wort(k.name))}</dt><dd><a href="${sicher(k.link)}" target="_blank" rel="noopener">${wert}${PFEIL}</a></dd></div>`
      : paar(k.name, wert);
  });
  fuelle("partner", SPORTLER.sponsoren, (s) => {
    const name = sicher(wort(s.name));
    return `<li data-rein="hoch"><a href="${sicher(wort(s.link))}" target="_blank" rel="noopener">${s.logo ? `<img src="${sicher(s.logo)}" alt="${name}">` : name}${PFEIL}</a><span>${sicher(wort(s.zusatz))}</span></li>`;
  });
}

/* ---------- Der Weg auf der Punkteliste ---------- */

const verlauf = new Verlauf(hol("verlauf"), (h) => {
  const rang = t("rangWort", { r: h.rang });
  const punkte = t("fisPunkte", { p: zahl(h.punkte) });
  const liste = t("kurzListe", { nr: nummer(h.nr), s: h.saison });
  return { gross: rang, klein: [punkte, liste], satz: `${liste}: ${rang}, ${punkte}` };
});
let kurve = 0; // gezeigte Disziplin
let listenOffen = false;

function weg(): void {
  fuelle("wegwahl", DISZIPLINEN, (d, i) => `<button type="button" data-i="${i}" aria-pressed="${i === kurve}">${sicher(disziplin(d))}</button>`);
  const halte = LISTEN.flatMap((l) => { const w = l.werte[kurve]; return w ? [{ saison: l.saison, rang: w.rang }] : []; });
  const erster = halte[0];
  const jetzt = halte[halte.length - 1];
  const d = DISZIPLINEN[kurve];
  if (!erster || !jetzt || !d) return;
  grossesWort("wegtitel", t("wegTitel", { a: erster.rang, b: jetzt.rang }));
  hol("wegtext").textContent = t("wegText", { d: disziplin(d), s: erster.saison, b: Math.min(...halte.map((h) => h.rang)) });
  verlauf.zeige(kurve);
  zeigeListen();
}

/** Alle Listen als Tabelle, eine Spalte je Saison */
function zeigeListen(): void {
  const knopf = hol("listenknopf");
  const ziel = hol("listen");
  knopf.textContent = t(listenOffen ? "listenZu" : "listenAuf", { n: LISTEN.length });
  knopf.setAttribute("aria-expanded", String(listenOffen));
  ziel.hidden = !listenOffen;
  if (!listenOffen) { ziel.replaceChildren(); return; }
  const kopf = [t("spalteListe"), t("spalteRang"), t("spaltePunkte")].map((x) => `<th scope="col">${sicher(x)}</th>`).join("");
  ziel.innerHTML = [...new Set(LISTEN.map((l) => l.saison))].reverse().map((s) => {
    const zeilen = LISTEN.filter((l) => l.saison === s).reverse().map((l) => {
      const w = l.werte[kurve];
      return `<tr><td>${l.nr}</td><td>${w ? w.rang : "–"}</td><td>${w ? zahl(w.punkte) : "–"}</td></tr>`;
    });
    return `<table><caption>${sicher(t("saison"))} ${s}</caption><thead><tr>${kopf}</tr></thead><tbody>${zeilen.join("")}</tbody></table>`;
  }).join("");
}

hol("wegwahl").addEventListener("click", (ev) => {
  const i = Number((ev.target as Element).closest<HTMLElement>("[data-i]")?.dataset.i ?? kurve);
  if (i === kurve) return;
  kurve = i;
  weg();
  hol("wegwahl").querySelector<HTMLElement>(`[data-i="${i}"]`)?.focus({ preventScroll: true });
});
hol("listenknopf").addEventListener("click", () => { listenOffen = !listenOffen; zeigeListen(); });

/* ---------- Podest ---------- */

function podest(): void {
  const alle = bisPlatz(ERGEBNISSE, 3);
  const erstes = alle[alle.length - 1];
  hol("podesttitel").textContent = t("podestTitel", { n: alle.length });
  if (erstes) hol("podesttext").textContent = t("podestText", { a: langesDatum(erstes.datum) });
  const namen = [t("siege"), t("zweite"), t("dritte")];
  fuelle("stufen", namen, (name, i) => {
    const rennen = alle.filter((e) => e.platz === i + 1);
    const zeilen = rennen.map((e) => `<li><b>${ortLink(e)}</b><span>${kurzDatum(e.datum)}</span><small>${sicher(disziplin(e.disziplin))}, ${sicher(kategorie(e.kategorie))} (${sicher(e.land)})</small></li>`);
    return `<li class="stufe s${i + 1}"><h3><b>${rennen.length}</b> ${sicher(name)}</h3><ol>${zeilen.join("")}</ol></li>`;
  });
}

/* ---------- Ergebnisse ---------- */

const SAISONS = [...new Set(ERGEBNISSE.map((e) => saisonVon(e.datum)))]; // neueste zuerst
let saison = SAISONS[0] ?? 0;
let gewaehlt = "Alle"; // Disziplin
let alleOffen = false; // erst die neuesten Rennen, mit "Mehr sehen" alle

/** Was von dieser Saison noch fehlt; leer, wenn jedes Rennen eingetragen ist */
function luecke(jahr: number): string {
  if (LUECKENLOS_AB <= `${jahr - 1}-07-01`) return "";
  return LUECKENLOS_AB > `${jahr}-06-30` ? t("nurPodest") : t("abDann", { a: langesDatum(LUECKENLOS_AB) });
}

/** "5 Starts, 1 Podestplatz": Starts und Top 10 nur, wenn die Saison vollständig ist, sonst wären sie falsch. */
function bilanz(rennen: Ergebnis[]): string {
  const fehlt = luecke(saison);
  const menge = (n: number, eins: Schluessel, viele: Schluessel): string => `<b>${n}</b>&nbsp;${sicher(t(n === 1 ? eins : viele))}`;
  const teile = [menge(bisPlatz(rennen, 3).length, "podest1", "podest"), menge(bisPlatz(rennen, 1).length, "sieg1", "siege")];
  if (!fehlt) teile.unshift(menge(rennen.filter((e) => e.platz !== "Nicht gestartet").length, "start1", "starts"), menge(bisPlatz(rennen, 10).length, "top101", "top10"));
  const heute = new Date().toISOString().slice(0, 10);
  const zusatz = [
    ...(saison === saisonVon(heute) ? [sicher(t("laeuft"))] : []),
    ...(fehlt ? [`${sicher(fehlt)} <a href="${sicher(`${SPORTLER.fisProfil}&type=result#filter`)}" target="_blank" rel="noopener">${sicher(t("alleBeiFis"))}</a>`] : []),
  ];
  return `${teile.join(", ")}${zusatz.length ? `<small>${zusatz.join(" ")}</small>` : ""}`;
}

function ergebnisse(): void {
  const jahre = hol("saisons");
  const filter = hol("filter");
  const ziel = hol("rennen");
  const mehr = hol<HTMLButtonElement>("mehr");
  const aeltere = hol<HTMLButtonElement>("aeltere");
  const zeile = (e: Ergebnis, gleitet: boolean): string => {
    const [gross, klein] = platz(e);
    const gewertet = typeof e.platz === "number";
    const art = e.platz === 1 ? " sieg" : gewertet && Number(e.platz) <= 3 ? " vorn" : gewertet ? "" : " aus";
    return `<li class="zeile${art}"${gleitet ? ' data-rein="hoch"' : ""}><span class="pl">${sicher(gross)}${gewertet ? "" : ` <small>${sicher(klein)}</small>`}</span>
      <span class="wo"><b>${ortLink(e)}</b><small>${sicher(disziplin(e.disziplin))}, ${sicher(kategorie(e.kategorie))} (${sicher(e.land)})</small></span>
      <span class="wann">${kurzDatum(e.datum)}<small>${e.punkte === null ? "" : `${zahl(e.punkte)} ${t("punkte")}`}</small></span></li>`;
  };
  const auswahl = (w: string): Ergebnis[] => ERGEBNISSE.filter((e) => saisonVon(e.datum) === saison && (w === "Alle" || e.disziplin === w));
  /** Zeilen ab dieser Nummer gleiten herein, die anderen stehen schon da. */
  const zeichne = (neuAb = 0): void => {
    const alle = auswahl(gewaehlt);
    ziel.innerHTML = alle.slice(0, alleOffen ? alle.length : NEUESTE).map((e, i) => zeile(e, i >= neuAb)).join("");
    for (const k of filter.querySelectorAll("button")) k.setAttribute("aria-pressed", String(k.dataset.wert === gewaehlt));
    const rest = alle.length - NEUESTE;
    mehr.hidden = rest <= 0;
    mehr.textContent = alleOffen ? t("weniger") : t("mehr", { n: rest });
    mehr.setAttribute("aria-expanded", String(alleOffen));
  };
  /** Neue Saison: Bilanz, Disziplinen und Liste passen immer zusammen. */
  const zeigeSaison = (): void => {
    const rennen = auswahl("Alle");
    const disziplinen = DISZIPLINEN.filter((d) => rennen.some((e) => e.disziplin === d));
    if (!disziplinen.some((d) => d === gewaehlt)) gewaehlt = "Alle";
    for (const k of jahre.querySelectorAll("button")) k.setAttribute("aria-pressed", String(Number(k.dataset.jahr) === saison));
    hol("bilanz").innerHTML = bilanz(rennen);
    const davor = SAISONS[SAISONS.indexOf(saison) + 1];
    aeltere.hidden = !davor;
    if (davor) aeltere.textContent = t("aeltere", { j: davor });
    const knopf = (wert: string, name: string): string => `<button type="button" data-wert="${sicher(wert)}">${sicher(name)} (${auswahl(wert).length})</button>`;
    filter.hidden = disziplinen.length < 2;
    filter.innerHTML = knopf("Alle", t("alle")) + disziplinen.map((d) => knopf(d, disziplin(d))).join("");
    zeichne();
  };

  jahre.style.setProperty("--n", String(SAISONS.length));
  jahre.innerHTML = SAISONS.map((j) => `<button type="button" data-jahr="${j}"><b>${j}</b> <small>${j - 1}/${String(j).slice(2)}</small></button>`).join("");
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
  const alleSehen = document.getElementById("alleSehen"); // fehlt, wenn es keine Abfahrt gibt
  if (alleSehen) {
    alleSehen.textContent = t("alleSehen");
    alleSehen.onclick = () => { alleOffen = true; saison = SAISONS[0] ?? saison; zeigeSaison(); };
  }
  zeigeSaison();
}

const uhrzeit = (ms: number): string => {
  const h = Math.floor(ms / 10);
  return `${Math.floor(h / 6000)}:${String(Math.floor(h / 100) % 60).padStart(2, "0")},${String(h % 100).padStart(2, "0")}`;
};

/** Wird beim Sprachwechsel aufgerufen, sobald die Piste steht. */
let neuBeschriften = (): void => undefined;

async function abfahrt(): Promise<void> {
  const lauf = hol("lauf");
  const ohneLauf = (): void => { // Die Ergebnistafel zeigt dann alles
    lauf.remove();
    document.querySelector('nav a[href="#lauf"]')?.remove();
    const knopf = document.querySelector<HTMLAnchorElement>('a.knopf[href="#lauf"]');
    if (!knopf) return;
    knopf.href = "#tafel";
    knopf.dataset.t = "zuTafel";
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
    anzeige.innerHTML = `<div class="eis aus rot"><p class="feld"><small>${sicher(t("ziel"))}</small><strong>${laufzeit}</strong></p></div>`;
  };
  const beiTor = (nr: number): void => {
    const e = rennen[nr];
    lauf.classList.toggle("unterwegs", Boolean(e));
    if (!e) { anzeige.replaceChildren(); return; }
    torzahl.textContent = t("tor", { i: nr + 1, n });
    const [gross, klein] = platz(e);
    const art = `${nr % 2 ? "blau" : "rot"}${typeof e.platz === "number" ? "" : " aus"}`;
    anzeige.innerHTML = `<div class="eis ${art}"><p class="feld"><small>${sicher(klein)}</small><strong>${sicher(gross)}</strong></p>
      <p class="angaben"><b>${sicher(ort(e.ort))}</b><span>${sicher(disziplin(e.disziplin))}</span><span>${kurzDatum(e.datum)}</span></p></div>`;
  };
  const schilder = (): Schilder => ({
    tore: rennen.map((e) => ({ gross: platz(e)[0], ort: ort(e.ort), datum: kurzDatum(e.datum) })),
    ziel: t("ziel").toUpperCase(),
    start: [t("letzte"), t("rennenZahl", { n })],
  });

  let piste: Abfahrt;
  try {
    piste = new Abfahrt(hol<HTMLCanvasElement>("piste"), hol("kulisse"), schilder(), beiTor);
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
    } else if (!beginn && !fertig && s < 0.5) {
      beginn = performance.now();
    }
    if (s >= piste.zielAnteil && beginn && !fertig) imZiel();
    beschrifteKnopf();
  };
  neuBeschriften = () => {
    piste.beschrifte(schilder());
    beschrifteKnopf();
    if (laufzeit) zeit.textContent = t("laufzeit", { z: laufzeit });
  };
  addEventListener("scroll", pruefe, { passive: true });
  addEventListener("resize", pruefe);
  pruefe();

  new IntersectionObserver(([e]) => piste.laufen(Boolean(e?.isIntersecting))).observe(lauf);
  // Sobald die Piste das Bild füllt, schneit es dort in 3D
  new IntersectionObserver(([e]) => document.body.classList.toggle("auf-piste", Boolean(e?.isIntersecting)), { rootMargin: "-45% 0px" }).observe(lauf);
  setInterval(() => { if (beginn && !fertig) uhr.textContent = uhrzeit(performance.now() - beginn); }, 47);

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
      s = Math.min(1, s + (dt * tempo * 12.5) / piste.laenge); // 12,5 m pro Sekunde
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

/** Skigebiete, in denen er gefahren ist. Unter jedem Bild steht sein bester eingetragener Platz dort. */
function gebiete(): void {
  const s = hol("streifen");
  // Die Bilder entstehen nur einmal, beim Wechsel der Sprache ändern sich nur die Texte
  if (!s.children.length) {
    fuelle("streifen", GEBIETE, (g) => {
      const [breite, hoehe, klein] = g.hoch ? [1080, 1500, 720] : [1600, 1143, 1100];
      return `<figure${g.hoch ? ' class="hoch"' : ""}><img src="bilder/${g.bild}-klein.webp" srcset="bilder/${g.bild}-klein.webp ${klein}w,bilder/${g.bild}.webp ${breite}w" sizes="${g.hoch ? "(max-width:820px) 74vw,42vh" : "(max-width:820px) 135vw,82vh"}" width="${breite}" height="${hoehe}" loading="lazy" style="--mitte:${g.mitte ?? "50%"}"><figcaption></figcaption></figure>`;
    });
  }
  GEBIETE.forEach((g, i) => {
    const figur = s.children[i] as HTMLElement;
    // Sortieren behält bei gleichem Platz die Reihenfolge, also steht das neueste Rennen vorn
    const bestes = bisPlatz(ERGEBNISSE, Infinity).filter((e) => e.ort === g.ort).sort((a, b) => Number(a.platz) - Number(b.platz))[0];
    const zeile = bestes ? [t("amPlatz", { n: nummer(Number(bestes.platz)) }), disziplin(bestes.disziplin), langesDatum(bestes.datum)].join(", ") : "";
    (figur.querySelector("img") as HTMLImageElement).alt = wort(g.alt);
    (figur.querySelector("figcaption") as HTMLElement).innerHTML = `<b>${sicher(ort(g.ort))}</b>${sicher(zeile)}`;
  });
  hol("gebietfotos").innerHTML = `${sicher(t("gebietfotos"))} ${GEBIETE.map(({ ort: name, foto }) =>
    `<a href="${sicher(foto.seite)}">${sicher(ort(name))}</a>: ${sicher(foto.von)} (<a href="${sicher(foto.lizenz.link)}">${sicher(foto.lizenz.name)}</a>)`).join(", ")}`;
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
  };
  knopf.addEventListener("click", () => setze(!nav.classList.contains("offen")));
  nav.addEventListener("click", () => setze(false));
  addEventListener("keydown", (ev) => { if (ev.key === "Escape") setze(false); });
}

function zeigeSprache(neu: Sprache): void {
  setzeSprache(neu);
  document.documentElement.lang = neu;
  for (const el of document.querySelectorAll<HTMLElement>("[data-t]")) el.textContent = t(el.dataset.t as Schluessel);
  for (const el of document.querySelectorAll<HTMLElement>("[data-a]")) el.setAttribute("aria-label", t(el.dataset.a as Schluessel));
  for (const k of document.querySelectorAll<HTMLElement>("[data-s]")) k.setAttribute("aria-pressed", String(k.dataset.s === neu));
  for (const el of document.querySelectorAll<HTMLImageElement>("[data-alt]")) el.alt = t(el.dataset.alt as Schluessel);
  const laufzahl = document.getElementById("laufzahl"); // fehlt, wenn es keine Abfahrt gibt
  if (laufzahl) {
    laufzahl.textContent = `${t("letzte")} ${t("rennenZahl", { n: Math.min(NEUESTE, ERGEBNISSE.length) })}`;
    hol("hinweis").textContent = t("laufText");
  }
  grossesWort("zielwort", t("ziel"));
  steckbrief();
  weg();
  ergebnisse();
  podest();
  gebiete();
  neuBeschriften();
}

hol("sprachen").addEventListener("click", (ev) => {
  const s = (ev.target as Element).closest<HTMLElement>("[data-s]")?.dataset.s as Sprache | undefined;
  if (!s || s === sprache()) return;
  merkeSprache(s);
  zeigeSprache(s);
  dispatchEvent(new Event("resize"));
});

zeigeSprache(ersteSprache());
galerie();
menue();
void document.fonts.ready.then(() => {
  for (const id of ["rangzahl", "wegtitel", "zielwort"]) grossesWort(id, hol(id).textContent ?? "");
});
Bewegung.container();
Bewegung.scrollen();
Bewegung.hero();
Bewegung.schnee(hol<HTMLCanvasElement>("schnee"));
void abfahrt();
