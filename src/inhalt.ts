/* Alle Inhalte der Seite als HTML. "npm run build" schreibt sie fest in die drei Seiten,
   damit sie ohne JavaScript da sind, auch für Suchmaschinen. Im Browser baut main.ts damit
   nur neu, was sich beim Bedienen ändert. Hier darf darum nichts auf "document" zugreifen. */
import { ERGEBNISSE, LUECKENLOS_AB, NEUESTE, SPORTLER } from "./daten";
import { GEBIETE } from "./gebiete";
import { DISZIPLINEN, LISTEN } from "./listen";
import { BLAETTER, blattInhalt, blattTitel } from "./rechtliches";
import { ausfall, disziplin, kategorie, kurzDatum, langesDatum, nummer, ort, t, wort, zahl, type Schluessel } from "./texte";
import type { Disziplin, Ergebnis, PunkteStand, Text } from "./typen";

/** Weg zum Hauptordner: leer auf der deutschen Seite, "../" in den Ordnern "en" und "it" */
let wurzel = "";
export const setzeWurzel = (w: string): void => { wurzel = w; };
const datei = (pfad: string): string => (/^https?:/.test(pfad) ? pfad : wurzel + pfad);

export const sicher = (wert: string | number): string =>
  String(wert).replace(/[&<>"']/g, (z) => `&#${z.charCodeAt(0)};`);
const reihe = <T>(liste: readonly T[], zeile: (eintrag: T, nr: number) => string): string => liste.map(zeile).join("");
const paar = (name: Text, inhalt: string): string => `<div data-rein="hoch"><dt>${sicher(wort(name))}</dt><dd>${inhalt}</dd></div>`;

export const bisPlatz = (liste: Ergebnis[], n: number): Ergebnis[] => liste.filter((e) => typeof e.platz === "number" && e.platz <= n);
/** FIS zählt die Saison nach dem Jahr, in dem sie endet: Der Winter 2026/27 ist die Saison 2027. */
export const saisonVon = (iso: string): number => Number(iso.slice(0, 4)) + (Number(iso.slice(5, 7)) >= 7 ? 1 : 0);

/** Große Anzeige und Zusatz, z. B. ["2", "Platz"] oder ["Ausfall", "2. Lauf"] */
export const platz = (e: Ergebnis): [string, string] => (typeof e.platz === "number" ? [String(e.platz), t("platz")] : ausfall(e.platz));

/** Der Ort führt zur ganzen Rangliste des Rennens bei FIS, wenn die Rennnummer bekannt ist. */
const ortLink = (e: Ergebnis): string => (e.rennen
  ? `<a href="${sicher(`${SPORTLER.fisProfil.replace("athlete-biography", "results")}&raceid=${e.rennen}`)}" target="_blank" rel="noopener">${sicher(ort(e.ort))}</a>`
  : sicher(ort(e.ort)));

const alter = (iso: string): number => {
  const heute = new Date();
  const jahre = heute.getFullYear() - Number(iso.slice(0, 4));
  const nochNicht = (heute.getMonth() + 1) * 100 + heute.getDate() < Number(iso.slice(5, 7)) * 100 + Number(iso.slice(8));
  return jahre - (nochNicht ? 1 : 0);
};

/** Zu jeder id aus seite.html der Inhalt */
export type Teile = Record<string, string>;

/* ---------- Steckbrief ---------- */

export function steckbrief(): Teile {
  const [nation, ...weitere] = SPORTLER.fakten;
  const fakten: [Text, Text][] = [...(nation ? [nation] : []), [t("geboren"), langesDatum(SPORTLER.geboren)], [t("alter"), t("jahre", { n: alter(SPORTLER.geboren) })], ...weitere];
  const liste = LISTEN[LISTEN.length - 1];
  const [erste, ...rest] = (liste?.werte ?? []).filter((w): w is PunkteStand => w !== null);
  return {
    beruf: sicher(wort(SPORTLER.beruf)),
    text: reihe(SPORTLER.text, (x) => `<p>${sicher(wort(x))}</p>`),
    portrait: SPORTLER.portrait ? `<img src="${sicher(datei(SPORTLER.portrait))}" alt="${sicher(SPORTLER.name)}">` : "",
    fakten: reihe(fakten, ([name, wert]) => paar(name, sicher(wort(wert)))),
    rangtext: liste && erste ? sicher(t("rang", { d: disziplin(erste.disziplin), l: t("liste", { nr: nummer(liste.nr), s: liste.saison }) })) : "",
    rangzahl: erste ? String(erste.rang) : "",
    punkte: reihe(rest, (p) => `<li data-rein="hoch"><span>${sicher(disziplin(p.disziplin))}</span><b>${p.rang}</b><small>${sicher(t("fisPunkte", { p: zahl(p.punkte) }))}</small></li>`),
    stand: sicher(t("stand", { a: langesDatum(SPORTLER.stand) })),
  };
}

/* ---------- Zielraum und Fuß ---------- */

const ABSCHNITTE: [string, Schluessel][] = [["steckbrief", "navSteckbrief"], ["lauf", "navAbfahrt"], ["tafel", "navErgebnisse"], ["galerie", "navGalerie"], ["kontakt", "navKontakt"]];

export function zielraum(): Teile {
  const [erster] = SPORTLER.kontakt;
  return {
    wege: erster ? `<a href="${sicher(erster.link ?? "")}" target="_blank" rel="noopener"><small>${sicher(t("folge"))}</small><b>${sicher(wort(erster.wert))}</b></a>` : "",
    partner: reihe(SPORTLER.sponsoren, (s) => {
      const name = sicher(wort(s.name));
      return `<li><a href="${sicher(wort(s.link))}" target="_blank" rel="noopener">${s.logo ? `<img src="${sicher(datei(s.logo))}" alt="${name}">` : name}</a></li>`;
    }),
  };
}

export function fuss(): Teile {
  const beruf = wort(SPORTLER.beruf).replace(`${SPORTLER.name}, `, "");
  const wege = [...SPORTLER.kontakt, { name: t("fisProfil"), wert: "", link: SPORTLER.fisProfil }];
  return {
    fusstext: sicher(beruf.charAt(0).toUpperCase() + beruf.slice(1)),
    fussseite: reihe(ABSCHNITTE, ([ziel, name]) => `<li><a href="#${ziel}">${sicher(t(name))}</a></li>`),
    fusskontakt: reihe(wege, (k) => {
      const text = sicher(wort(k.name));
      return k.link ? `<li><a href="${sicher(k.link)}" target="_blank" rel="noopener">${text}</a></li>` : `<li>${text}: ${sicher(wort(k.wert))}</li>`;
    }),
    fussinfo: reihe(BLAETTER, (b) => `<li><a href="#${b}">${sicher(blattTitel(b))}</a></li>`),
    jahr: sicher(`© ${new Date().getFullYear()} ${SPORTLER.name}`),
    fussstand: sicher(`${t("daten")} FIS, ${t("stand", { a: langesDatum(SPORTLER.stand) })}`),
  };
}

/* ---------- Der Weg auf der Punkteliste ---------- */

export function weg(kurve: number): Teile {
  const halte = LISTEN.flatMap((l) => { const w = l.werte[kurve]; return w ? [{ saison: l.saison, rang: w.rang }] : []; });
  const erster = halte[0];
  const jetzt = halte[halte.length - 1];
  const d = DISZIPLINEN[kurve];
  if (!erster || !jetzt || !d) return {};
  return {
    wegwahl: reihe(DISZIPLINEN, (x, i) => `<button type="button" data-i="${i}" aria-pressed="${i === kurve}">${sicher(disziplin(x))}</button>`),
    wegtitel: sicher(t("wegTitel", { a: erster.rang, b: jetzt.rang })),
    wegtext: sicher(t("wegText", { d: disziplin(d), s: erster.saison, b: Math.min(...halte.map((h) => h.rang)) })),
  };
}

export type Listenart = "beste" | "neueste";
/** So viele Listen haben in dieser Disziplin einen Rang */
export const listenMitRang = (kurve: number): number => LISTEN.filter((l) => l.werte[kurve]).length;

/** Jede Saison ist eine Zeile mit dem besten Rang, aufgeklappt stehen darin alle ihre Listen. */
export function punktelisten(kurve: number, art: Listenart, offen: ReadonlySet<string>): Teile {
  const d = DISZIPLINEN[kurve] as Disziplin;
  const mitRang = LISTEN.flatMap((l) => { const w = l.werte[kurve]; return w ? [{ saison: l.saison, nr: l.nr, rang: w.rang, punkte: w.punkte }] : []; }).reverse();
  type Zeile = (typeof mitRang)[number];
  const nachRang = (a: Zeile, b: Zeile): number => a.rang - b.rang || a.punkte - b.punkte;
  const saisons = [...new Set(mitRang.map((z) => z.saison))].map((saison) => {
    const zeilen = mitRang.filter((z) => z.saison === saison);
    const bestes = [...zeilen].sort(nachRang)[0] as Zeile;
    return { saison, zeilen: art === "beste" ? [...zeilen].sort(nachRang) : zeilen, bestes };
  });
  if (art === "beste") saisons.sort((a, b) => nachRang(a.bestes, b.bestes));
  const rekord = Math.min(...mitRang.map((z) => z.rang));
  const ohne = LISTEN.length - mitRang.length;
  return {
    listentitel: sicher(t("listenTitel", { d: disziplin(d) })),
    listen: reihe(saisons, ({ saison, zeilen, bestes }) => `<li${bestes.rang === rekord ? ' class="rekord"' : ""}><details data-saison="${saison}"${offen.has(saison) ? " open" : ""}>
    <summary><span class="wann">${saison}</span><span class="rang"><small>${sicher(t("besterRang"))}</small><b>${bestes.rang}</b></span><span class="dazu">${sicher(t("fisPunkte", { p: zahl(bestes.punkte) }))}<small>${sicher(t("inListe", { nr: nummer(bestes.nr) }))}</small></span><span class="menge">${sicher(t("listenZahl", { n: zeilen.length }))}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg></summary>
    <ol>${reihe(zeilen, (z) => `<li${z.rang === rekord ? ' class="rekord"' : ""}><b>${z.rang}</b><span>${sicher(t("inListe", { nr: nummer(z.nr) }))}</span><small>${sicher(`${zahl(z.punkte)} ${t("punkte")}`)}</small></li>`)}</ol></details></li>`),
    listenrest: ohne ? sicher(t("listenRest", { n: ohne })) : "",
    listenknopf: sicher(t("listenAuf", { n: mitRang.length })),
  };
}

/* ---------- Podest ---------- */

/** So kürzt die FIS die Disziplinen ab */
const KUERZEL: Record<Disziplin, string> = { "Slalom": "SL", "Riesenslalom": "GS", "Super-G": "SG", "Abfahrt": "DH", "Alpine Kombination": "AC" };

export function podest(): Teile {
  const alle = bisPlatz(ERGEBNISSE, 3);
  const erstes = alle[alle.length - 1];
  const stufen = [t("siege"), t("zweite"), t("dritte")].map((name, i) => ({ name, rennen: alle.filter((e) => e.platz === i + 1) }));
  return {
    podesttitel: sicher(t("podestTitel", { n: alle.length })),
    podesttext: erstes ? sicher(t("podestText", { a: langesDatum(erstes.datum) })) : "",
    anzahl: reihe(stufen, ({ name, rennen }, i) => `<p class="s${i + 1}"><span>${sicher(name)}</span><b>${rennen.length}</b></p>`),
    stufen: reihe(stufen, ({ name, rennen }, i) => {
      const zeilen = reihe(rennen, (e) => {
        const g = GEBIETE.find((x) => x.ort === e.ort);
        // Gibt es kein Foto von diesem Ort, steht dort das Kürzel der Disziplin
        const bild = g ? `<img src="${datei(`bilder/${g.bild}-mini.webp`)}" width="264" height="188" loading="lazy" alt="">` : `<i aria-hidden="true">${KUERZEL[e.disziplin]}</i>`;
        return `<li>${bild}<b>${ortLink(e)}</b><span>${kurzDatum(e.datum)}</span><small>${sicher(disziplin(e.disziplin))}, ${sicher(kategorie(e.kategorie))} (${sicher(e.land)})</small></li>`;
      });
      return `<li class="stufe s${i + 1}"><h3><b>${rennen.length}</b> ${sicher(name)}</h3><ol>${zeilen}</ol></li>`;
    }),
  };
}

/* ---------- Ergebnisse ---------- */

export const SAISONS = [...new Set(ERGEBNISSE.map((e) => saisonVon(e.datum)))]; // neueste zuerst

/** Rennen einer Saison, "Alle" oder nur eine Disziplin */
export const auswahl = (saison: number, art: string): Ergebnis[] => ERGEBNISSE.filter((e) => saisonVon(e.datum) === saison && (art === "Alle" || e.disziplin === art));

/** Was von dieser Saison noch fehlt; leer, wenn jedes Rennen eingetragen ist */
function luecke(jahr: number): string {
  if (LUECKENLOS_AB <= `${jahr - 1}-07-01`) return "";
  return LUECKENLOS_AB > `${jahr}-06-30` ? t("nurPodest") : t("abDann", { a: langesDatum(LUECKENLOS_AB) });
}

/** "5 Starts, 1 Podestplatz": Starts und Top 10 nur, wenn die Saison vollständig ist, sonst wären sie falsch. */
export function bilanz(saison: number): string {
  const rennen = auswahl(saison, "Alle");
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

export const saisonKnoepfe = (saison: number): string => reihe(SAISONS, (j) => `<button type="button" data-jahr="${j}" aria-pressed="${j === saison}"><b>${j}</b> <small>${j - 1}/${String(j).slice(2)}</small></button>`);

export const disziplinenIn = (saison: number): Disziplin[] => DISZIPLINEN.filter((d) => ERGEBNISSE.some((e) => e.disziplin === d && saisonVon(e.datum) === saison));
export function filterKnoepfe(saison: number, gewaehlt: string): string {
  const knopf = (wert: string, name: string): string => `<button type="button" data-wert="${sicher(wert)}" aria-pressed="${wert === gewaehlt}">${sicher(name)} (${auswahl(saison, wert).length})</button>`;
  return knopf("Alle", t("alle")) + reihe(disziplinenIn(saison), (d) => knopf(d, disziplin(d)));
}

/** Zeilen ab der Nummer "neuAb" gleiten herein, die anderen stehen schon da. */
export const rennzeilen = (rennen: Ergebnis[], neuAb = 0): string => reihe(rennen, (e, i) => {
  const [gross, klein] = platz(e);
  const gewertet = typeof e.platz === "number";
  const art = e.platz === 1 ? " sieg" : gewertet && Number(e.platz) <= 3 ? " vorn" : gewertet ? "" : " aus";
  return `<li class="zeile${art}"${i >= neuAb ? ' data-rein="hoch"' : ""}><span class="pl">${sicher(gross)}${gewertet ? "" : ` <small>${sicher(klein)}</small>`}</span>
      <span class="wo"><b>${ortLink(e)}</b><small>${sicher(disziplin(e.disziplin))}, ${sicher(kategorie(e.kategorie))} (${sicher(e.land)})</small></span>
      <span class="wann">${kurzDatum(e.datum)}<small>${e.punkte === null ? "" : `${zahl(e.punkte)} ${t("punkte")}`}</small></span></li>`;
});

function tafel(): Teile {
  const saison = SAISONS[0] ?? 0;
  return {
    saisons: saisonKnoepfe(saison),
    bilanz: bilanz(saison),
    filter: filterKnoepfe(saison, "Alle"),
    rennen: rennzeilen(auswahl(saison, "Alle").slice(0, NEUESTE)),
  };
}

/* ---------- Abfahrt und Galerie ---------- */

export const letzteRennen = (): string => t("rennenZahl", { n: Math.min(NEUESTE, ERGEBNISSE.length) });

const lauf = (): Teile => ({
  laufzahl: sicher(`${t("letzte")} ${letzteRennen()}`),
  hinweis: sicher(t("laufText")),
  alleSehen: sicher(t("alleSehen")),
});

/** Skigebiete, in denen er gefahren ist. Unter jedem Bild steht sein bester eingetragener Platz dort. */
const galerie = (): Teile => ({
  streifen: reihe(GEBIETE, (g) => {
    // Sortieren behält bei gleichem Platz die Reihenfolge, also steht das neueste Rennen vorn
    const bestes = bisPlatz(ERGEBNISSE, Infinity).filter((e) => e.ort === g.ort).sort((a, b) => Number(a.platz) - Number(b.platz))[0];
    const zeile = bestes ? [t("amPlatz", { n: nummer(Number(bestes.platz)) }), disziplin(bestes.disziplin), langesDatum(bestes.datum)].join(", ") : "";
    const [breite, hoehe, klein] = g.hoch ? [1080, 1500, 720] : [1600, 1143, 1100];
    const bild = datei(`bilder/${g.bild}`);
    return `<figure${g.hoch ? ' class="hoch"' : ""}><img src="${bild}-klein.webp" srcset="${bild}-klein.webp ${klein}w,${bild}.webp ${breite}w" sizes="${g.hoch ? "(max-width:820px) 74vw,42vh" : "(max-width:820px) 135vw,82vh"}" width="${breite}" height="${hoehe}" loading="lazy" alt="${sicher(wort(g.alt))}" style="--mitte:${g.mitte ?? "50%"}"><figcaption><b>${sicher(ort(g.ort))}</b>${sicher(zeile)}</figcaption></figure>`;
  }),
});

const blaetter = (): Teile => ({
  blaetter: reihe(BLAETTER, (b) => `<section id="${b}"><h2>${sicher(blattTitel(b))}</h2><div>${blattInhalt(b)}</div></section>`),
});

/** Die ganze Seite, so wie sie beim Öffnen dasteht */
export const alles = (): Teile => ({
  ...steckbrief(), ...weg(0), ...punktelisten(0, "beste", new Set()), ...lauf(), ...tafel(), ...podest(), ...galerie(), ...zielraum(), ...fuss(), ...blaetter(),
});
