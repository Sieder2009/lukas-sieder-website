/* ===== HIER STEHEN ALLE DATEN DER SEITE =====
   Nach einer Änderung im Ordner "npm run build" ausführen. */

import type { Ergebnis, Sportler } from "./typen";

export const SPORTLER: Sportler = {
  name: "Lukas Sieder",
  // Adresse der Website im Internet. Google braucht sie.
  adresse: "https://lukassieder.siggidy.dev/",
  beruf: {
    de: "Lukas Sieder, Profi-Skifahrer aus Italien. Slalom und Riesenslalom.",
    en: "Lukas Sieder, professional ski racer from Italy. Slalom and giant slalom.",
    it: "Lukas Sieder, sciatore professionista italiano. Slalom e slalom gigante.",
  },
  portrait: "",
  geboren: "2005-08-11",
  fisProfil: "https://www.fis-ski.com/DB/general/athlete-biography.html?sectorcode=AL&competitorid=262286",
  stand: "2026-12-15",
  fakten: [
    [{ de: "Nation", en: "Nation", it: "Nazione" }, { de: "Italien", en: "Italy", it: "Italia" }],
    [{ de: "Wohnort", en: "Home town", it: "Residenza" }, { de: "Freienfeld", en: "Campo di Trens", it: "Campo di Trens" }],
    [{ de: "Verein", en: "Club", it: "Gruppo sportivo" }, "Fiamme Gialle"],
    [{ de: "Ski und Schuhe", en: "Skis and boots", it: "Sci e scarponi" }, "Atomic"],
    [{ de: "FIS-Code", en: "FIS code", it: "Codice FIS" }, "10000344"],
    [{ de: "Status", en: "Status", it: "Stato" }, { de: "Aktiv", en: "Active", it: "Attivo" }],
  ],
  text: [
    {
      de: "Lukas Sieder startet für die Sportgruppe Fiamme Gialle und ist vor allem im Slalom zu Hause.",
      en: "Lukas Sieder races for the Fiamme Gialle sports group and feels most at home in slalom.",
      it: "Lukas Sieder gareggia per il gruppo sportivo Fiamme Gialle e si sente a casa soprattutto nello slalom.",
    },
    {
      de: "Er kann in der italienischen und in der slowakischen Mannschaft mitfahren.",
      en: "He can ski with both the Italian and the Slovak team.",
      it: "Può sciare sia con la squadra italiana sia con quella slovacca.",
    },
  ],
  kontakt: [
    { name: "Instagram", wert: "@sieder_lukas", link: "https://www.instagram.com/sieder_lukas/" },
    // Weitere Wege einfach ergänzen, sie erscheinen unten im Fuß:
    // { name: { de: "E-Mail", en: "Email", it: "E-mail" }, wert: "name@beispiel.it", link: "mailto:name@beispiel.it" },
  ],
  // Was hier ausgefüllt ist, erscheint im Impressum.
  impressum: { anschrift: "", email: "", telefon: "", steuernummer: "" },
  // Stehen unten vor dem Fuß. Gibt es ein Logo: Datei in den Ordner "bilder" legen und hier logo: "bilder/…" ergänzen.
  sponsoren: [
    {
      name: "Atomic",
      link: "https://www.atomic.com/",
    },
    {
      name: { de: "Milchhof Sterzing", en: "Milchhof Sterzing", it: "Latteria Vipiteno" },
      link: { de: "https://www.milchhof-sterzing.it/", en: "https://www.latteria-vipiteno.it/en", it: "https://www.latteria-vipiteno.it/it" },
    },
  ],
};

/** So viele Rennen stehen auf der Piste und zuerst in der Liste; der Rest kommt mit "Mehr sehen". */
export const NEUESTE = 10;

/** Ab diesem Tag sind alle Rennen eingetragen, davor nur die Podestplätze.
    Kommen ältere Rennen dazu, hier das neue Datum eintragen. Die Seite sagt sonst bei jeder Saison, was noch fehlt. */
export const LUECKENLOS_AB = "2026-01-06";

/* Neues Rennen: einfach oben eine Zeile ergänzen.
   Saison, Siege und Podestplätze rechnet die Seite selbst aus.
   Die FIS-Punktelisten stehen in src/listen.ts. */
export const ERGEBNISSE: Ergebnis[] = [
  { datum: "2026-12-15", ort: "Gsies", land: "ITA", disziplin: "Slalom", kategorie: "FIS-Rennen", platz: 2, punkte: 40.16, rennen: 134150 },
  { datum: "2026-12-14", ort: "Gsies", land: "ITA", disziplin: "Slalom", kategorie: "FIS-Rennen", platz: 5, punkte: 43.51, rennen: 134148 },
  { datum: "2026-12-11", ort: "Cavalese", land: "ITA", disziplin: "Riesenslalom", kategorie: "FIS-Rennen", platz: 16, punkte: 57.22, rennen: 135167 },
  { datum: "2026-11-15", ort: "Kåbdalis", land: "SWE", disziplin: "Slalom", kategorie: "FIS-Rennen", platz: 25, punkte: 48.14, rennen: 132234 },
  { datum: "2026-11-14", ort: "Kåbdalis", land: "SWE", disziplin: "Slalom", kategorie: "FIS-Rennen", platz: "Ausfall 2. Lauf", punkte: null, rennen: 132232 },
  { datum: "2026-04-19", ort: "Prali", land: "ITA", disziplin: "Slalom", kategorie: "FIS-Rennen", platz: 1, punkte: 23, rennen: 129590 },
  { datum: "2026-04-18", ort: "Prali", land: "ITA", disziplin: "Slalom", kategorie: "FIS-Rennen", platz: 2, punkte: 24.17, rennen: 129588 },
  { datum: "2026-04-17", ort: "Prali", land: "ITA", disziplin: "Riesenslalom", kategorie: "Nationales Juniorenrennen", platz: "Ausfall 2. Lauf", punkte: null, rennen: 129562 },
  { datum: "2026-04-16", ort: "Prali", land: "ITA", disziplin: "Riesenslalom", kategorie: "Nationales Juniorenrennen", platz: 1, punkte: 29.75, rennen: 129560 },
  { datum: "2026-04-09", ort: "Pfelders", land: "ITA", disziplin: "Slalom", kategorie: "FIS-Rennen", platz: 8, punkte: 31.54, rennen: 129465 },
  { datum: "2026-04-08", ort: "Gsies", land: "ITA", disziplin: "Slalom", kategorie: "FIS-Rennen", platz: 6, punkte: 32.03, rennen: 130889 },
  { datum: "2026-04-07", ort: "Gsies", land: "ITA", disziplin: "Slalom", kategorie: "FIS-Rennen", platz: 5, punkte: 25.21, rennen: 130042 },
  { datum: "2026-04-04", ort: "Chiesa Valmalenco", land: "ITA", disziplin: "Slalom", kategorie: "FIS-Rennen", platz: 6, punkte: 32.54, rennen: 131009 },
  { datum: "2026-04-04", ort: "Chiesa Valmalenco", land: "ITA", disziplin: "Slalom", kategorie: "FIS-Rennen", platz: 2, punkte: 28.13, rennen: 131007 },
  { datum: "2026-04-03", ort: "Sestriere", land: "ITA", disziplin: "Slalom", kategorie: "Nationale Meisterschaft", platz: "Ausfall 2. Lauf", punkte: null, rennen: 129209 },
  { datum: "2026-04-02", ort: "Sestriere", land: "ITA", disziplin: "Riesenslalom", kategorie: "Nationale Meisterschaft", platz: 40, punkte: 75.32, rennen: 129207 },
  { datum: "2026-03-27", ort: "Cavalese", land: "ITA", disziplin: "Slalom", kategorie: "FIS-Rennen", platz: 7, punkte: 37.44, rennen: 130891 },
  { datum: "2026-03-27", ort: "Cavalese", land: "ITA", disziplin: "Slalom", kategorie: "FIS-Rennen", platz: "Ausfall 2. Lauf", punkte: null, rennen: 130040 },
  { datum: "2026-03-26", ort: "Gsies", land: "ITA", disziplin: "Slalom", kategorie: "FIS-Rennen", platz: 5, punkte: 26.36, rennen: 130110 },
  { datum: "2026-03-25", ort: "Gsies", land: "ITA", disziplin: "Slalom", kategorie: "FIS-Rennen", platz: "Ausfall 2. Lauf", punkte: null, rennen: 130108 },
  { datum: "2026-03-22", ort: "Pozza di Fassa", land: "ITA", disziplin: "Slalom", kategorie: "Nationale Meisterschaft", platz: 9, punkte: 28.83, rennen: 129195 },
  { datum: "2026-03-21", ort: "Pejo", land: "ITA", disziplin: "Riesenslalom", kategorie: "FIS-Rennen", platz: 32, punkte: 69.51, rennen: 129516 },
  { datum: "2026-03-20", ort: "Pejo", land: "ITA", disziplin: "Riesenslalom", kategorie: "FIS-Rennen", platz: 33, punkte: 67.7, rennen: 130176 },
  { datum: "2026-03-19", ort: "Pejo", land: "ITA", disziplin: "Super-G", kategorie: "FIS-Rennen", platz: 57, punkte: 89.38, rennen: 130881 },
  { datum: "2026-03-18", ort: "Pejo", land: "ITA", disziplin: "Super-G", kategorie: "FIS-Rennen", platz: "Nicht gestartet", punkte: null, rennen: 130883 },
  { datum: "2026-03-15", ort: "Soriška planina", land: "SLO", disziplin: "Slalom", kategorie: "FIS-Rennen", platz: "Ausfall 1. Lauf", punkte: null, rennen: 128047 },
  { datum: "2026-03-15", ort: "Soriška planina", land: "SLO", disziplin: "Slalom", kategorie: "FIS-Rennen", platz: 1, punkte: 23, rennen: 128045 },
  { datum: "2026-03-10", ort: "Kronplatz", land: "ITA", disziplin: "Slalom", kategorie: "Nationale Meisterschaft", platz: 13, punkte: 33.27, rennen: 131151 },
  { datum: "2026-03-09", ort: "Kronplatz", land: "ITA", disziplin: "Slalom", kategorie: "Nationale Juniorenmeisterschaft", platz: 5, punkte: 28.22, rennen: 131155 },
  { datum: "2026-03-08", ort: "Gröden", land: "ITA", disziplin: "Riesenslalom", kategorie: "Nationales Juniorenrennen", platz: 9, punkte: 35.91, rennen: 130923 },
  { datum: "2026-03-05", ort: "Valgrisenche", land: "ITA", disziplin: "Slalom", kategorie: "FIS-Rennen", platz: "Ausfall 1. Lauf", punkte: null, rennen: 129519 },
  { datum: "2026-03-04", ort: "Valgrisenche", land: "ITA", disziplin: "Slalom", kategorie: "FIS-Rennen", platz: 3, punkte: 25.62, rennen: 129518 },
  { datum: "2026-03-03", ort: "Ayas-Antagnod", land: "ITA", disziplin: "Riesenslalom", kategorie: "FIS-Rennen", platz: 24, punkte: 40.34, rennen: 129517 },
  { datum: "2026-02-28", ort: "Jochgrimm", land: "ITA", disziplin: "Slalom", kategorie: "Nationales Juniorenrennen", platz: 1, punkte: 25.02, rennen: 130106 },
  { datum: "2026-02-27", ort: "Taisten, Toblach", land: "ITA", disziplin: "Slalom", kategorie: "Nationale Juniorenmeisterschaft", platz: "Ausfall 1. Lauf", punkte: null, rennen: 131028 },
  { datum: "2026-02-14", ort: "Bad Wiessee", land: "GER", disziplin: "Slalom", kategorie: "Nationale Meisterschaft", platz: 17, punkte: 44.3, rennen: 129245 },
  { datum: "2026-02-13", ort: "Lenggries", land: "GER", disziplin: "Slalom", kategorie: "Nationale Juniorenmeisterschaft", platz: "Ausfall 2. Lauf", punkte: null, rennen: 129427 },
  { datum: "2026-02-11", ort: "Sutrio, Ravascletto", land: "ITA", disziplin: "Slalom", kategorie: "Nationale Juniorenmeisterschaft", platz: 9, punkte: 42.55, rennen: 129117 },
  { datum: "2026-02-10", ort: "Sutrio, Ravascletto", land: "ITA", disziplin: "Riesenslalom", kategorie: "Nationale Juniorenmeisterschaft", platz: 18, punkte: 48.05, rennen: 129116 },
  { datum: "2026-02-03", ort: "Seiser Alm", land: "ITA", disziplin: "Riesenslalom", kategorie: "FIS-Rennen", platz: 6, punkte: 39.45, rennen: 130096 },
  { datum: "2026-02-02", ort: "Seiser Alm", land: "ITA", disziplin: "Riesenslalom", kategorie: "FIS-Rennen", platz: 5, punkte: 36.31, rennen: 130094 },
  { datum: "2026-02-01", ort: "Innichen", land: "ITA", disziplin: "Riesenslalom", kategorie: "Nationales Juniorenrennen", platz: "Ausfall 1. Lauf", punkte: null, rennen: 130089 },
  { datum: "2026-01-27", ort: "Ponte di Legno", land: "ITA", disziplin: "Riesenslalom", kategorie: "FIS-Rennen", platz: "Ausfall 1. Lauf", punkte: null, rennen: 130174 },
  { datum: "2026-01-23", ort: "Kronplatz", land: "ITA", disziplin: "Riesenslalom", kategorie: "Nationales Juniorenrennen", platz: "Ausfall 1. Lauf", punkte: null, rennen: 130994 },
  { datum: "2026-01-22", ort: "Kronplatz", land: "ITA", disziplin: "Riesenslalom", kategorie: "Nationales Juniorenrennen", platz: 11, punkte: 42.68, rennen: 130993 },
  { datum: "2026-01-20", ort: "Folgaria", land: "ITA", disziplin: "Riesenslalom", kategorie: "FIS-Rennen", platz: "Ausfall 1. Lauf", punkte: null, rennen: 130386 },
  { datum: "2026-01-18", ort: "Badia, La Villa", land: "ITA", disziplin: "Slalom", kategorie: "Nationales Juniorenrennen", platz: 5, punkte: 33.61, rennen: 130072 },
  { datum: "2026-01-16", ort: "Artesina", land: "ITA", disziplin: "Slalom", kategorie: "Nationales Juniorenrennen", platz: 7, punkte: 30.7, rennen: 129551 },
  { datum: "2026-01-15", ort: "Artesina", land: "ITA", disziplin: "Slalom", kategorie: "Nationales Juniorenrennen", platz: 4, punkte: 30.63, rennen: 129550 },
  { datum: "2026-01-06", ort: "Taisten", land: "ITA", disziplin: "Slalom", kategorie: "Nationales Juniorenrennen", platz: "Ausfall 1. Lauf", punkte: null, rennen: 130343 },
  { datum: "2025-12-13", ort: "St. Vigil, Furkelpass", land: "ITA", disziplin: "Slalom", kategorie: "Nationales Juniorenrennen", platz: 1, punkte: null },
  { datum: "2025-12-02", ort: "Sulden", land: "ITA", disziplin: "Slalom", kategorie: "FIS-Rennen", platz: 1, punkte: null },
  { datum: "2025-11-23", ort: "Sexten", land: "ITA", disziplin: "Slalom", kategorie: "Nationales Juniorenrennen", platz: 2, punkte: null },
  { datum: "2024-12-15", ort: "Schnalstal", land: "ITA", disziplin: "Slalom", kategorie: "Nationales Juniorenrennen", platz: 2, punkte: null },
  { datum: "2024-03-23", ort: "Ratschings", land: "ITA", disziplin: "Riesenslalom", kategorie: "Nationales Juniorenrennen", platz: 3, punkte: null },
  { datum: "2024-01-06", ort: "Taisten", land: "ITA", disziplin: "Slalom", kategorie: "Nationales Juniorenrennen", platz: 3, punkte: null },
  { datum: "2023-12-21", ort: "Ahrntal", land: "ITA", disziplin: "Slalom", kategorie: "Nationales Juniorenrennen", platz: 1, punkte: null },
  { datum: "2023-12-20", ort: "Ahrntal", land: "ITA", disziplin: "Slalom", kategorie: "Nationales Juniorenrennen", platz: 3, punkte: null },
  { datum: "2023-11-19", ort: "Pass Thurn", land: "AUT", disziplin: "Slalom", kategorie: "Nationales Juniorenrennen", platz: 1, punkte: null },
  { datum: "2023-03-17", ort: "La Thuile", land: "ITA", disziplin: "Alpine Kombination", kategorie: "Nationale Juniorenmeisterschaft", platz: 3, punkte: null },
  { datum: "2023-01-08", ort: "Rosskopf", land: "ITA", disziplin: "Slalom", kategorie: "Nationales Juniorenrennen", platz: 1, punkte: null },
  { datum: "2023-01-07", ort: "Rosskopf", land: "ITA", disziplin: "Slalom", kategorie: "Nationales Juniorenrennen", platz: 2, punkte: null },
  { datum: "2022-12-20", ort: "Alleghe", land: "ITA", disziplin: "Riesenslalom", kategorie: "Nationales Juniorenrennen", platz: 1, punkte: null },
  { datum: "2022-12-08", ort: "Furkelpass", land: "ITA", disziplin: "Slalom", kategorie: "Nationales Juniorenrennen", platz: 3, punkte: null },
];

