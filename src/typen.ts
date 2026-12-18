export type Sprache = "de" | "en" | "it";
/** Entweder in allen Sprachen gleich oder je Sprache ein Text */
export type Text = string | Record<Sprache, string>;

export type Disziplin = "Slalom" | "Riesenslalom" | "Super-G" | "Abfahrt" | "Alpine Kombination";
export type Kategorie = "FIS-Rennen" | "Nationales Juniorenrennen" | "Nationale Meisterschaft" | "Nationale Juniorenmeisterschaft";
export type Ausfall = "Ausfall 1. Lauf" | "Ausfall 2. Lauf" | "Nicht gestartet";

export interface Ergebnis {
  /** Datum als JJJJ-MM-TT */
  datum: string;
  ort: string;
  land: string;
  disziplin: Disziplin;
  kategorie: Kategorie;
  /** Platzierung als Zahl, sonst der Grund */
  platz: number | Ausfall;
  punkte: number | null;
  /** Nummer des Rennens bei FIS, daraus wird der Link zur ganzen Rangliste */
  rennen?: number;
}

/** Ein Skigebiet in der Galerie */
export interface Gebiet {
  /** Genau wie in ERGEBNISSE geschrieben; die italienische Fassung steht bei ORTE in texte.ts */
  ort: string;
  /** Bild im Ordner "bilder", ohne Endung; dazu gehört eine kleine Fassung mit "-klein" */
  bild: string;
  /** Hochformat */
  hoch?: boolean;
  /** Was am Handy in der Mitte stehen soll, von links gemessen; dort ist das Bild schmaler */
  mitte?: string;
  alt: Text;
  foto: { von: string; seite: string; lizenz: { name: string; link: string } };
}

export interface PunkteStand {
  disziplin: Disziplin;
  rang: number;
  punkte: number;
}

export interface Sportler {
  name: string;
  /** Adresse der Website, z. B. "https://www.beispiel.it/"; leer = noch nicht im Internet */
  adresse: string;
  beruf: Text;
  /** Pfad zum Porträt, z. B. "bilder/portrait.jpg"; leer = Platzhalter */
  portrait: string;
  /** Geburtstag als JJJJ-MM-TT, das Alter rechnet die Seite selbst aus */
  geboren: string;
  fisProfil: string;
  /** Tag, an dem die Daten zuletzt übernommen wurden, JJJJ-MM-TT */
  stand: string;
  fakten: [Text, Text][];
  text: Text[];
  kontakt: Kontakt[];
  impressum: { anschrift: string; email: string; telefon: string; steuernummer: string };
  sponsoren: Sponsor[];
}

export interface Sponsor {
  name: Text;
  /** Dorthin führt der Name */
  link: Text;
  /** Pfad zum Logo, z. B. "bilder/milchhof.svg"; fehlt es, steht dort der Name */
  logo?: string;
}

export interface Kontakt {
  name: Text;
  wert: Text;
  link?: string;
}
