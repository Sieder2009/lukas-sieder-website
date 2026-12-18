import type { Gebiet } from "./typen";

/* Bilder der Galerie: Skigebiete, in denen Lukas Rennen gefahren ist, das neueste Ergebnis zuerst.
   "ort" muss genau so heißen wie in ERGEBNISSE (daten.ts). Platz, Disziplin und Datum kommen von dort.
   Eigenes Foto einsetzen: als "gebiet-….webp" in den Ordner "bilder" legen,
   quer 1600 x 1143 und "-klein" mit 1100 x 786, hoch 1080 x 1500 und "-klein" mit 720 x 1000, dazu "-mini" mit 264 x 188 für das Podest.
   Name und Lizenz der Fotografen müssen auf der Seite stehen bleiben, sie erscheinen im Bildnachweis (rechtliches.ts). */

const BY = { name: "CC BY 4.0", link: "https://creativecommons.org/licenses/by/4.0/" };
const BY3 = { name: "CC BY 3.0", link: "https://creativecommons.org/licenses/by/3.0/" };
const BYSA = { name: "CC BY-SA 4.0", link: "https://creativecommons.org/licenses/by-sa/4.0/" };
const BYSA3 = { name: "CC BY-SA 3.0", link: "https://creativecommons.org/licenses/by-sa/3.0/" };
const FREI = { name: "CC0", link: "https://creativecommons.org/publicdomain/zero/1.0/" };
const UNSPLASH = { name: "Unsplash", link: "https://unsplash.com/license" };
const datei = (name: string): string => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(name.replace(/ /g, "_"))}`;

export const GEBIETE: Gebiet[] = [
  {
    ort: "Gsies", bild: "gebiet-gsies",
    alt: { de: "Verschneites Gsieser Tal zwischen Fichtenwäldern und weißen Gipfeln", en: "Snowy Valle di Casies between spruce forests and white peaks", it: "La Valle di Casies innevata tra boschi di abeti e cime bianche" },
    foto: { von: "Llorenzi", seite: datei("Panorama invernale Val di Casies 7.jpg"), lizenz: BYSA3 },
  },
  {
    ort: "Prali", bild: "gebiet-prali", mitte: "62%",
    alt: { de: "Verschneite, tief gefurchte Bergkette über dem Skigebiet", en: "Snowy, deeply furrowed mountain ridge above the ski area", it: "Catena di montagne innevate e solcate sopra la stazione sciistica" },
    foto: { von: "luigi27111967", seite: datei("Bric rond 2008 - panoramio.jpg"), lizenz: BY3 },
  },
  {
    ort: "Chiesa Valmalenco", bild: "gebiet-malenco", mitte: "38%",
    alt: { de: "Blick aus dem Skigebiet auf den spitzen Pizzo Scalino und verschneite Wälder", en: "View from the ski area to the pointed Pizzo Scalino and snowy forests", it: "Vista dalla stazione sciistica sul Pizzo Scalino e sui boschi innevati" },
    foto: { von: "Gaggi Luca 76", seite: datei("Sciare al motta sognando il pizzo scalino - panoramio.jpg"), lizenz: BY3 },
  },
  {
    ort: "Sestriere", bild: "gebiet-sestriere", hoch: true,
    alt: { de: "Skifahrer auf der Piste am Monte Motta, unten Wolken im Tal", en: "Skiers on the piste at Monte Motta with clouds in the valley below", it: "Sciatori sulla pista del Monte Motta, sotto le nuvole nella valle" },
    foto: { von: "ChiaVB", seite: datei("Sestriere MonteMotta.jpg"), lizenz: BYSA3 },
  },
  {
    ort: "Pozza di Fassa", bild: "gebiet-pozza", mitte: "45%",
    alt: { de: "Breite Piste am Buffaure zwischen verschneiten Fichten vor einer Felswand", en: "Wide piste at Buffaure between snowy spruces below a rock face", it: "Ampia pista al Buffaure tra abeti innevati sotto una parete di roccia" },
    foto: { von: "Lorenzo Marucchi", seite: "https://unsplash.com/photos/l-FAvqrxFjY", lizenz: UNSPLASH },
  },
  {
    ort: "Soriška planina", bild: "gebiet-soriska", hoch: true,
    alt: { de: "Dick verschneite Fichte im Nebel, dahinter eine Piste", en: "Spruce heavy with snow in the mist, a piste behind it", it: "Abete carico di neve nella nebbia, dietro una pista" },
    foto: { von: "Dreamy Pixel", seite: datei("Winter at Soriška Planina.jpg"), lizenz: BY },
  },
  {
    ort: "Kronplatz", bild: "gebiet-kronplatz", mitte: "62%",
    alt: { de: "Skifahrer vor einer Bergstation, dahinter die Dolomiten", en: "Skiers in front of a top station with the Dolomites behind", it: "Sciatori davanti a una stazione a monte, dietro le Dolomiti" },
    foto: { von: "Draceane", seite: datei("Kronplatz, 2025 (11).jpg"), lizenz: BYSA },
  },
  {
    ort: "Gröden", bild: "gebiet-groeden", mitte: "56%",
    alt: { de: "Sonne auf dem Ciampinoi, darunter zieht sich die Piste Saslong durch den Wald", en: "Sunlight on Ciampinoi, below it the Saslong piste runs through the forest", it: "Il sole sul Ciampinoi, sotto la pista Saslong attraversa il bosco" },
    foto: { von: "Wolfgang Moroder", seite: datei("Ciampinoi and the Saslong downhill race track.jpg"), lizenz: BYSA3 },
  },
  {
    ort: "Jochgrimm", bild: "gebiet-jochgrimm", mitte: "52%",
    alt: { de: "Sessellift und Pisten am Jochgrimm, darüber das Schwarzhorn", en: "Chairlift and pistes at Passo Oclini below the Corno Nero", it: "Seggiovia e piste al Passo Oclini sotto il Corno Nero" },
    foto: { von: "fabian", seite: datei("Jochgrimm mit Schwarzhorn.jpg"), lizenz: BYSA3 },
  },
  {
    ort: "Seiser Alm", bild: "gebiet-seiseralm", mitte: "30%",
    alt: { de: "Verschneite Seiser Alm mit Langkofel und Plattkofel", en: "Snowy Alpe di Siusi with Sassolungo and Sassopiatto", it: "L'Alpe di Siusi innevata con il Sassolungo e il Sassopiatto" },
    foto: { von: "Holger Uwe Schmitt", seite: datei("An einem sonnigen Februar-Tag auf der Seiser Alm. 08.jpg"), lizenz: BYSA },
  },
  {
    ort: "Sulden", bild: "gebiet-sulden", mitte: "78%",
    alt: { de: "Skifahrer auf einer Piste in Sulden, dahinter ein felsiger Gipfel im Schnee", en: "Skier on a piste in Solda with a rocky, snowy peak behind", it: "Sciatore su una pista a Solda, dietro una cima rocciosa innevata" },
    foto: { von: "Holger Uwe Schmitt", seite: datei("Das Skigebiet Sulden am Ortler in Südtirol. 14.jpg"), lizenz: BYSA },
  },
  {
    ort: "Sexten", bild: "gebiet-sexten", mitte: "32%",
    alt: { de: "Spuren im Tiefschnee unter dem Gipfel des Helm", en: "Tracks in deep snow below the summit of Monte Elmo", it: "Tracce nella neve fresca sotto la cima del Monte Elmo" },
    foto: { von: "Studio L'Innominato", seite: datei("Monte Elmo - panoramio (1).jpg"), lizenz: BY3 },
  },
  {
    ort: "Ratschings", bild: "gebiet-ratschings", mitte: "48%",
    alt: { de: "Verschneiter Gipfel am Jaufenpass, vom Skigebiet aus gesehen", en: "Snowy peak at the Jaufen Pass seen from the ski area", it: "Cima innevata al Passo di Monte Giovo vista dalla stazione sciistica" },
    foto: { von: "Jensibua", seite: datei("Jaufenpass Skigebiet.jpg"), lizenz: FREI },
  },
  {
    ort: "Ahrntal", bild: "gebiet-ahrntal", mitte: "42%",
    alt: { de: "Rennpiste mit roten Fangnetzen am Klausberg", en: "Race piste with red safety nets at Klausberg", it: "Pista da gara con reti rosse al Klausberg" },
    foto: { von: "-wuppertaler", seite: datei("ITA Valle Aurina, Cadipietra, Klausberg 003.jpg"), lizenz: BY },
  },
  {
    ort: "Pass Thurn", bild: "gebiet-thurn", hoch: true,
    alt: { de: "Rote Gondeln über der verschneiten Resterhöhe", en: "Red gondolas above the snowy Resterhöhe", it: "Cabine rosse sopra la Resterhöhe innevata" },
    foto: { von: "Wald1siedel", seite: datei("Panoramabahn Kitzbüheler Alpen.JPG"), lizenz: BYSA3 },
  },
  {
    ort: "La Thuile", bild: "gebiet-lathuile", mitte: "78%",
    alt: { de: "Sessellifte über einer weiten Piste vor verschneiten Bergen", en: "Chairlifts above a wide piste in front of snowy mountains", it: "Seggiovie sopra un'ampia pista davanti a montagne innevate" },
    foto: { von: "DimiTalen", seite: datei("TSF La Combe and TSD Chaz Dura Express, La Thuile, 2024.jpg"), lizenz: FREI },
  },
  {
    ort: "Rosskopf", bild: "gebiet-rosskopf", mitte: "40%",
    alt: { de: "Piste am Rosskopf mit frischen Spuren unter dichten Wolken", en: "Piste on Monte Cavallo with fresh tracks under heavy clouds", it: "Pista a Monte Cavallo con tracce fresche sotto nuvole dense" },
    foto: { von: "Fanvonangelie", seite: datei("Roßkopf Skigebiet Stocklift.jpg"), lizenz: BYSA3 },
  },
  {
    ort: "Alleghe", bild: "gebiet-alleghe", mitte: "42%",
    alt: { de: "Skihütte am Col dei Baldi vor dem Monte Pelmo", en: "Ski hut at Col dei Baldi in front of Monte Pelmo", it: "Rifugio al Col dei Baldi davanti al Monte Pelmo" },
    foto: { von: "Stipy, Airin (Wikivoyage)", seite: datei("RifugioCoiDeiBaldi.jpg"), lizenz: BYSA3 },
  },
];
