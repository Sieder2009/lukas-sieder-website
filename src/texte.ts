/* Alle Texte der Oberfläche in drei Sprachen. */
import type { Ausfall, Disziplin, Kategorie, Sprache, Text } from "./typen";

export const SPRACHEN: Sprache[] = ["de", "en", "it"];
const GEBIET: Record<Sprache, string> = { de: "de-DE", en: "en-GB", it: "it-IT" };

const TEXTE = {
  // Titel und Beschreibung, wie sie bei Google stehen: höchstens etwa 60 und 155 Zeichen
  seitentitel: { de: "Lukas Sieder | Skirennfahrer aus Südtirol, Ergebnisse", en: "Lukas Sieder | Alpine ski racer from South Tyrol, Italy", it: "Lukas Sieder | Sciatore alpino dell'Alto Adige, risultati" },
  beschreibung: {
    de: "Lukas Sieder fährt Slalom und Riesenslalom für die Fiamme Gialle. Ergebnisse nach Saison, {n} Podestplätze, bester FIS-Rang im Slalom: {r}.",
    en: "Lukas Sieder races slalom and giant slalom for the Fiamme Gialle. Results by season, {n} podiums, best FIS slalom rank: {r}.",
    it: "Lukas Sieder gareggia in slalom e gigante per le Fiamme Gialle. Risultati per stagione, {n} podi, miglior posizione FIS in slalom: {r}.",
  },
  berufWort: { de: "Skirennfahrer", en: "Alpine ski racer", it: "Sciatore alpino" },
  sportart: { de: "Ski alpin", en: "Alpine skiing", it: "Sci alpino" },
  altVorschau: { de: "Der Name Sieder hinter verschneiten Bergen im Abendlicht, davor zwei Gondeln", en: "The name Sieder behind snowy mountains at dusk with two gondolas in front", it: "Il nome Sieder dietro montagne innevate al tramonto, davanti due cabine" },
  menue: { de: "Menü", en: "Menu", it: "Menu" },
  navSteckbrief: { de: "Steckbrief", en: "Profile", it: "Profilo" },
  navAbfahrt: { de: "Abfahrt", en: "Ski run", it: "Discesa" },
  navErgebnisse: { de: "Ergebnisse", en: "Results", it: "Risultati" },
  navGalerie: { de: "Galerie", en: "Gallery", it: "Galleria" },
  navKontakt: { de: "Kontakt", en: "Contact", it: "Contatti" },
  los: { de: "Fahr seine Rennen ab", en: "Ski through his races", it: "Scia tra le sue gare" },
  rang: { de: "{d}, Rang der {l}", en: "{d}, rank on the {l}", it: "{d}, posizione nella {l}" },
  liste: { de: "{nr}. FIS-Punkteliste {s}", en: "{nr} FIS points list {s}", it: "{nr}ª lista punti FIS {s}" },
  kurzListe: { de: "{nr}. Liste {s}", en: "{nr} list {s}", it: "{nr}ª lista {s}" },
  rangWort: { de: "Rang {r}", en: "Rank {r}", it: "Posto {r}" },
  fisPunkte: { de: "{p} FIS-Punkte", en: "{p} FIS points", it: "{p} punti FIS" },
  geboren: { de: "Geburtsdatum", en: "Date of birth", it: "Data di nascita" },
  alter: { de: "Alter", en: "Age", it: "Età" },
  jahre: { de: "{n} Jahre", en: "{n}", it: "{n} anni" },
  wegTitel: { de: "Von {a} auf {b}", en: "From {a} to {b}", it: "Da {a} a {b}" },
  wegText: { de: "{d}: Rang auf der FIS-Punkteliste seit {s}. Bester Rang {b}, je kleiner die Zahl, desto besser.", en: "{d}: rank on the FIS points list since {s}. Best rank {b}, lower is better.", it: "{d}: posizione nella lista punti FIS dalla stagione {s}. Miglior posizione {b}: più basso è il numero, meglio è." },
  disziplinWahl: { de: "Disziplin wählen", en: "Choose a discipline", it: "Scegli la disciplina" },
  listeWahl: { de: "Punkteliste wählen", en: "Choose a points list", it: "Scegli la lista punti" },
  listenTitel: { de: "{d}: seine besten Ränge", en: "{d}: his best ranks", it: "{d}: le sue migliori posizioni" },
  besteZuerst: { de: "Beste zuerst", en: "Best first", it: "Prima le migliori" },
  neuesteZuerst: { de: "Neueste zuerst", en: "Newest first", it: "Prima le più recenti" },
  listenAuf: { de: "Alle {n} Punktelisten aufklappen", en: "Open all {n} points lists", it: "Apri tutte le {n} liste punti" },
  listenZu: { de: "Alle zuklappen", en: "Close all", it: "Chiudi tutte" },
  listenZahl: { de: "{n} Listen", en: "{n} lists", it: "{n} liste" },
  listenRest: { de: "Auf {n} älteren Listen hat er in dieser Disziplin noch keine Punkte.", en: "On {n} older lists he has no points in this discipline yet.", it: "In {n} liste più vecchie non ha ancora punti in questa disciplina." },
  inListe: { de: "{nr}. Liste", en: "{nr} list", it: "{nr}ª lista" },
  besterRang: { de: "Bester Rang", en: "Best rank", it: "Miglior posto" },
  seitDem: { de: "Seit dem {a}", en: "Since {a}", it: "Dal {a}" },
  fussSeite: { de: "Auf dieser Seite", en: "On this page", it: "In questa pagina" },
  fussKontakt: { de: "Folgen", en: "Follow", it: "Segui" },
  fussInfo: { de: "Infos", en: "Info", it: "Info" },
  fisProfil: { de: "FIS-Profil", en: "FIS profile", it: "Profilo FIS" },
  menueZu: { de: "Zu", en: "Close", it: "Chiudi" },
  schliessen: { de: "Schließen", en: "Close", it: "Chiudi" },
  folge: { de: "Folge Lukas auf Instagram", en: "Follow Lukas on Instagram", it: "Segui Lukas su Instagram" },
  podestTitel: { de: "{n} Podestplätze", en: "{n} podiums", it: "{n} podi" },
  podestText: { de: "Alle ersten, zweiten und dritten Plätze seit {a}, in allen Rennkategorien.", en: "Every first, second and third place since {a}, in all race categories.", it: "Tutti i primi, secondi e terzi posti dal {a}, in tutte le categorie di gara." },
  zweite: { de: "zweite Plätze", en: "second places", it: "secondi posti" },
  dritte: { de: "dritte Plätze", en: "third places", it: "terzi posti" },
  ortTipp: { de: "Unterstrichene Orte führen zur ganzen Rangliste bei FIS.", en: "Underlined places link to the full results at FIS.", it: "I luoghi sottolineati portano alla classifica completa su FIS." },
  saisonWahl: { de: "Saison wählen", en: "Choose a season", it: "Scegli la stagione" },
  aeltere: { de: "Saison {j} ansehen", en: "See season {j}", it: "Vedi la stagione {j}" },
  laeuft: { de: "Die Saison läuft noch.", en: "The season is still running.", it: "La stagione è ancora in corso." },
  abDann: { de: "Vor dem {a} sind bisher nur die Podestplätze eingetragen.", en: "Before {a}, only the podiums have been entered so far.", it: "Prima del {a} per ora sono inseriti solo i podi." },
  nurPodest: { de: "Bisher sind nur die Podestplätze eingetragen.", en: "Only the podiums have been entered so far.", it: "Per ora sono inseriti solo i podi." },
  alleBeiFis: { de: "Alle Rennen bei FIS", en: "All races at FIS", it: "Tutte le gare su FIS" },
  weitereRaenge: { de: "Rang in den anderen Disziplinen", en: "Rank in the other disciplines", it: "Posizione nelle altre discipline" },
  start1: { de: "Start", en: "start", it: "partenza" },
  starts: { de: "Starts", en: "starts", it: "partenze" },
  top101: { de: "Top-10-Platz", en: "top-10 finish", it: "top 10" },
  top10: { de: "Top-10-Plätze", en: "top-10 finishes", it: "top 10" },
  podest1: { de: "Podestplatz", en: "podium", it: "podio" },
  podest: { de: "Podestplätze", en: "podiums", it: "podi" },
  sieg1: { de: "Sieg", en: "win", it: "vittoria" },
  siege: { de: "Siege", en: "wins", it: "vittorie" },
  rennenZahl: { de: "{n} Rennen", en: "{n} races", it: "{n} gare" },
  letzte: { de: "Die letzten", en: "The last", it: "Le ultime" },
  laufText: { de: "Scroll dich hinunter. Jedes Tor ist ein Rennen, das neueste kommt zum Schluss.", en: "Scroll down the slope. Every gate is a race, the newest one comes last.", it: "Scorri per scendere. Ogni porta è una gara, la più recente è l'ultima." },
  start: { de: "Lauf starten", en: "Start the run", it: "Parti" },
  halt: { de: "Anhalten", en: "Pause", it: "Pausa" },
  weiter: { de: "Weiterfahren", en: "Keep going", it: "Continua" },
  nochmal: { de: "Noch einmal", en: "Go again", it: "Ancora una volta" },
  alleSehen: { de: "Als Liste sehen", en: "See the list", it: "Vedi la lista" },
  zuTafel: { de: "Zu den Ergebnissen", en: "Go to the results", it: "Vai ai risultati" },
  mehr: { de: "Mehr sehen ({n})", en: "Show more ({n})", it: "Mostra altre ({n})" },
  weniger: { de: "Weniger sehen", en: "Show less", it: "Mostra meno" },
  tor: { de: "Tor {i} von {n}", en: "Gate {i} of {n}", it: "Porta {i} di {n}" },
  platz: { de: "Platz", en: "Place", it: "Posto" },
  titelTafel: { de: "Platzierungen nach Saison", en: "Results by season", it: "Risultati per stagione" },
  filtern: { de: "Nach Disziplin filtern", en: "Filter by discipline", it: "Filtra per disciplina" },
  alle: { de: "Alle", en: "All", it: "Tutte" },
  saison: { de: "Saison", en: "Season", it: "Stagione" },
  punkte: { de: "Punkte", en: "points", it: "punti" },
  daten: { de: "Daten:", en: "Data:", it: "Dati:" },
  fisLink: { de: "FIS-Profil mit allen aktuellen Ergebnissen", en: "FIS profile with all current results", it: "profilo FIS con tutti i risultati aggiornati" },
  stand: { de: "Stand {a}", en: "as of {a}", it: "aggiornati al {a}" },
  galerieHinweis: { de: "Skigebiete, in denen Lukas Rennen gefahren ist", en: "Ski areas where Lukas has raced", it: "Le stazioni sciistiche dove Lukas ha gareggiato" },
  amPlatz: { de: "{n}. Platz", en: "{n} place", it: "{n}° posto" },
  gebietfotos: { de: "Skigebiete, zugeschnitten und teils farblich angepasst", en: "Ski areas, cropped and partly colour-corrected", it: "Stazioni sciistiche, ritagliate e in parte corrette nei colori" },
  bildZurueck: { de: "Voriges Bild", en: "Previous picture", it: "Immagine precedente" },
  bildWeiter: { de: "Nächstes Bild", en: "Next picture", it: "Immagine successiva" },
  ziel: { de: "Ziel", en: "Finish", it: "Arrivo" },
  zuruf: { de: "HOPP LUKAS", en: "GO LUKAS", it: "FORZA LUKAS" },
  laufzeit: { de: "Deine Laufzeit: {z}", en: "Your time: {z}", it: "Il tuo tempo: {z}" },
  sponsoren: { de: "Sponsoren", en: "Sponsors", it: "Sponsor" },
  fotos: { de: "Fotos:", en: "Photos:", it: "Foto:" },
  altBerg: { de: "Zwei Gondeln am Seil vor schneebedeckten Bergen im Abendlicht", en: "Two gondolas on their cable in front of snowy mountains at dusk", it: "Due cabine sulla fune davanti a montagne innevate al tramonto" },
  altNacht: { de: "Beleuchtete Piste im verschneiten Wald bei Nacht", en: "Floodlit piste in a snowy forest at night", it: "Pista illuminata nel bosco innevato di notte" },
  altFassa: { de: "Skipiste zwischen verschneiten Fichten vor einer Felswand", en: "Piste between snowy spruces below a rock face", it: "Pista tra abeti innevati sotto una parete di roccia" },
  sprache: { de: "Sprache", en: "Language", it: "Lingua" },
} satisfies Record<string, Record<Sprache, string>>;

export type Schluessel = keyof typeof TEXTE;

const DISZIPLINEN: Record<Disziplin, Text> = {
  "Slalom": "Slalom",
  "Riesenslalom": { de: "Riesenslalom", en: "Giant slalom", it: "Slalom gigante" },
  "Super-G": "Super-G",
  "Abfahrt": { de: "Abfahrt", en: "Downhill", it: "Discesa libera" },
  "Alpine Kombination": { de: "Alpine Kombination", en: "Alpine combined", it: "Combinata alpina" },
};
const KATEGORIEN: Record<Kategorie, Text> = {
  "FIS-Rennen": { de: "FIS-Rennen", en: "FIS race", it: "Gara FIS" },
  "Nationales Juniorenrennen": { de: "Nationales Juniorenrennen", en: "National junior race", it: "Gara nazionale giovani" },
  "Nationale Meisterschaft": { de: "Nationale Meisterschaft", en: "National championships", it: "Campionati nazionali" },
  "Nationale Juniorenmeisterschaft": { de: "Nationale Juniorenmeisterschaft", en: "National junior championships", it: "Campionati nazionali giovani" },
};
/** Große Anzeige und kleiner Zusatz */
const AUSFAELLE: Record<Ausfall, [Text, Text]> = {
  "Ausfall 1. Lauf": [{ de: "Ausfall", en: "Out", it: "Fuori" }, { de: "1. Lauf", en: "Run 1", it: "1ª manche" }],
  "Ausfall 2. Lauf": [{ de: "Ausfall", en: "Out", it: "Fuori" }, { de: "2. Lauf", en: "Run 2", it: "2ª manche" }],
  "Nicht gestartet": [{ de: "Kein Start", en: "No start", it: "Non partito" }, ""],
};
/** Südtiroler Orte tragen im Deutschen einen anderen Namen. */
const ORTE: Record<string, string> = {
  "Gsies": "Valle di Casies", "Kronplatz": "Plan de Corones", "Gröden": "Val Gardena", "Seiser Alm": "Alpe di Siusi",
  "Innichen": "San Candido", "Jochgrimm": "Passo Oclini", "Taisten": "Tesido", "Taisten, Toblach": "Tesido, Dobbiaco",
  "Rosskopf": "Monte Cavallo", "Ahrntal": "Valle Aurina", "Sulden": "Solda", "Schnalstal": "Val Senales", "Sexten": "Sesto",
  "Furkelpass": "Passo Furcia", "St. Vigil, Furkelpass": "San Vigilio, Passo Furcia", "Ratschings": "Racines",
};

let aktuell: Sprache = "de";
export const sprache = (): Sprache => aktuell;
export const setzeSprache = (s: Sprache): void => { aktuell = s; };

export const wort = (text: Text): string => (typeof text === "string" ? text : text[aktuell]);
export function t(schluessel: Schluessel, werte: Record<string, string | number> = {}): string {
  const text = TEXTE[schluessel][aktuell].replace(/\{(\w+)\}/g, (_, k: string) => String(werte[k] ?? ""));
  // Italienisch: dal 8 dicembre wird dall'8 dicembre
  return aktuell === "it" ? text.replace(/\b(dal|al|del) (?=(8|11) )/gi, "$1l'") : text;
}
/** Nummer einer Liste: "25", auf Englisch "25th" */
export const nummer = (n: number): string => {
  if (aktuell !== "en") return String(n);
  const endung = n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th";
  return `${n}${endung}`;
};
export const disziplin = (d: Disziplin): string => wort(DISZIPLINEN[d]);
export const kategorie = (k: Kategorie): string => wort(KATEGORIEN[k]);
export const ausfall = (a: Ausfall): [string, string] => [wort(AUSFAELLE[a][0]), wort(AUSFAELLE[a][1])];
export const ort = (name: string): string => (aktuell === "de" ? name : ORTE[name] ?? name);
export const zahl = (n: number): string => n.toLocaleString(GEBIET[aktuell], { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const langesDatum = (iso: string): string => {
  const [j = 0, m = 1, tag = 1] = iso.split("-").map(Number);
  return new Date(j, m - 1, tag).toLocaleDateString(GEBIET[aktuell], { day: "numeric", month: "long", year: "numeric" });
};
export const kurzDatum = (iso: string): string => iso.split("-").reverse().join(aktuell === "de" ? "." : "/");

export function gemerkteSprache(): string {
  try { return localStorage.getItem("sprache") ?? ""; } catch { return ""; }
}
export function merkeSprache(s: Sprache): void {
  try { localStorage.setItem("sprache", s); } catch { /* ohne Speicher geht es auch */ }
}
