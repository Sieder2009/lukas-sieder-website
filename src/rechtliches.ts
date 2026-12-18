/* Häufige Fragen, Impressum, Datenschutz und Bildnachweis. Sie öffnen sich als Blatt über der Seite,
   jedes hat eine eigene Adresse, zum Beispiel …/#impressum. */
import { LUECKENLOS_AB, SPORTLER } from "./daten";
import { GEBIETE } from "./gebiete";
import { langesDatum, ort, sprache, t, wort } from "./texte";
import type { Sprache, Text } from "./typen";

export const BLAETTER = ["fragen", "impressum", "datenschutz", "bildnachweis"] as const;
export type Blatt = (typeof BLAETTER)[number];

const sicher = (wert: string): string => wert.replace(/[&<>"']/g, (z) => `&#${z.charCodeAt(0)};`);
const link = (adresse: string, text: string): string => `<a href="${sicher(adresse)}" target="_blank" rel="noopener">${sicher(text)}</a>`;
const absatz = (titel: string, inhalt: string): string => `<h3>${sicher(titel)}</h3><p>${inhalt}</p>`;

interface Abschnitt { titel: Text; text: Text }

const instagram = (): string => SPORTLER.kontakt.find((k) => k.name === "Instagram")?.link ?? "";

function fragen(): string {
  const liste: Abschnitt[] = [
    {
      titel: { de: "Für wen startet Lukas?", en: "Who does Lukas race for?", it: "Per chi gareggia Lukas?" },
      text: {
        de: "Für die Fiamme Gialle, die Sportgruppe der italienischen Finanzpolizei. Gefahren wird auf Atomic, Ski und Schuhe.",
        en: "For the Fiamme Gialle, the sports group of the Italian financial police. He races on Atomic skis and boots.",
        it: "Per le Fiamme Gialle, il gruppo sportivo della Guardia di Finanza. Gareggia con sci e scarponi Atomic.",
      },
    },
    {
      titel: { de: "Was sind FIS-Punkte?", en: "What are FIS points?", it: "Cosa sono i punti FIS?" },
      text: {
        de: "Sie zeigen, wie nah jemand an den Besten ist. Je kleiner der Rückstand und je stärker das Feld, desto weniger Punkte gibt es. Wenige Punkte sind also gut. Aus ihnen macht der Weltverband FIS mehrmals im Jahr eine neue Liste.",
        en: "They show how close a racer is to the best. The smaller the gap and the stronger the field, the fewer points you get, so low is good. The international federation FIS turns them into a new list several times a year.",
        it: "Mostrano quanto un atleta è vicino ai migliori. Più piccolo è il distacco e più forti sono gli avversari, meno punti si prendono: pochi punti sono un buon segno. Più volte all'anno la federazione FIS ne ricava una nuova lista.",
      },
    },
    {
      titel: { de: "Sind hier alle Rennen eingetragen?", en: "Are all his races listed here?", it: "Ci sono tutte le gare?" },
      text: {
        de: `Seit dem ${langesDatum(LUECKENLOS_AB)} ja. Davor stehen nur die Podestplätze da. Alle Rennen findest du im FIS-Profil.`,
        en: `Since ${langesDatum(LUECKENLOS_AB)}, yes. Before that only the podiums are listed. His FIS profile has every race.`,
        it: `${t("seitDem", { a: langesDatum(LUECKENLOS_AB) })} sì. Prima ci sono solo i podi. Nel profilo FIS trovi tutte le gare.`,
      },
    },
    {
      titel: { de: "Wie aktuell sind die Ergebnisse?", en: "How current are the results?", it: "Quanto sono aggiornati i risultati?" },
      text: {
        de: `Sie werden nach den Rennen von Hand eingetragen, zuletzt am ${langesDatum(SPORTLER.stand)}.`,
        en: `They are entered by hand after the races, most recently on ${langesDatum(SPORTLER.stand)}.`,
        it: `Vengono inseriti a mano dopo le gare. Ultimo aggiornamento: ${langesDatum(SPORTLER.stand)}.`,
      },
    },
    {
      titel: { de: "Wie erreiche ich Lukas?", en: "How can I reach Lukas?", it: "Come posso contattare Lukas?" },
      text: {
        de: "Am schnellsten mit einer Nachricht auf Instagram.",
        en: "The quickest way is a message on Instagram.",
        it: "Il modo più veloce è un messaggio su Instagram.",
      },
    },
  ];
  return liste.map((f, i) => `<details${i ? "" : " open"}><summary>${sicher(wort(f.titel))}</summary><p>${sicher(wort(f.text))}</p></details>`).join("")
    + `<p class="wege">${link(SPORTLER.fisProfil, t("fisProfil"))} ${link(instagram(), "Instagram")}</p>`;
}

function impressum(): string {
  const { anschrift, email, telefon, steuernummer } = SPORTLER.impressum;
  const wohnort = SPORTLER.fakten.find(([name]) => typeof name !== "string" && name.de === "Wohnort")?.[1] ?? "";
  const ueberschrift: Text = { de: "Verantwortlich für diese Seite", en: "Responsible for this website", it: "Responsabile del sito" };
  const zeilen = [
    sicher(SPORTLER.name),
    ...(anschrift ? [sicher(anschrift)] : []),
    sicher(`${wort(wohnort)}, ${wort({ de: "Südtirol, Italien", en: "South Tyrol, Italy", it: "Alto Adige, Italia" })}`),
    ...(email ? [`<a href="mailto:${sicher(email)}">${sicher(email)}</a>`] : []),
    ...(telefon ? [sicher(telefon)] : []),
    ...(steuernummer ? [sicher(`${wort({ de: "Steuernummer", en: "Tax number", it: "Codice fiscale" })}: ${steuernummer}`)] : []),
    `Instagram: ${link(instagram(), wort(SPORTLER.kontakt.find((k) => k.name === "Instagram")?.wert ?? ""))}`,
  ];
  const mehr: Abschnitt[] = [
    {
      titel: { de: "Ergebnisse", en: "Results", it: "Risultati" },
      text: {
        de: "Platzierungen, Punkte und Ranglisten stammen aus den veröffentlichten Daten des Weltverbands FIS. Fehler sind trotzdem möglich, es gilt die Angabe bei der FIS.",
        en: "Results, points and rankings come from the data published by the international federation FIS. Mistakes are still possible; the figures published by FIS apply.",
        it: "Risultati, punti e classifiche provengono dai dati pubblicati dalla federazione internazionale FIS. Errori sono comunque possibili: fanno fede i dati della FIS.",
      },
    },
    {
      titel: { de: "Links", en: "Links", it: "Link" },
      text: {
        de: "Für die Inhalte verlinkter Seiten sind deren Betreiber verantwortlich.",
        en: "The operators of linked websites are responsible for their content.",
        it: "Dei contenuti dei siti collegati rispondono i rispettivi gestori.",
      },
    },
    {
      titel: { de: "Namen und Marken", en: "Names and trademarks", it: "Nomi e marchi" },
      text: {
        de: "Atomic, Milchhof Sterzing, FIS und Fiamme Gialle gehören ihren Eigentümern.",
        en: "Atomic, Milchhof Sterzing, FIS and Fiamme Gialle belong to their owners.",
        it: "Atomic, Latteria Vipiteno, FIS e Fiamme Gialle appartengono ai rispettivi proprietari.",
      },
    },
  ];
  return absatz(wort(ueberschrift), zeilen.join("<br>")) + mehr.map((a) => absatz(wort(a.titel), sicher(wort(a.text)))).join("");
}

function datenschutz(): string {
  const liste: Abschnitt[] = [
    {
      titel: { de: "Kurz gesagt", en: "In short", it: "In breve" },
      text: {
        de: "Wir sammeln hier nichts über dich. Es gibt keine Cookies, keine Werbung, keine Statistik und kein Formular.",
        en: "We collect nothing about you here. There are no cookies, no ads, no analytics and no forms.",
        it: "Qui non raccogliamo nulla su di te. Non ci sono cookie, pubblicità, statistiche o moduli.",
      },
    },
    {
      titel: { de: "Wenn du die Seite öffnest", en: "When you open the site", it: "Quando apri il sito" },
      text: {
        de: "Die Seite liegt auf Servern der Firma Vercel (USA). Dein Gerät schickt ihnen die IP-Adresse und Angaben zum Browser, sonst könnten sie nicht antworten. Vercel führt damit Protokolle, für den Betrieb und die Sicherheit, und verarbeitet sie auch in den USA. Dafür ist Vercel nach dem EU-US Data Privacy Framework zertifiziert. Schriften und Bilder kommen von denselben Servern, beim Lesen geht nichts an weitere Firmen.",
        en: "The site is hosted on servers run by Vercel (USA). Your device sends them its IP address and details about the browser, otherwise they could not reply. Vercel keeps logs of this for operation and security and also processes them in the USA. Vercel is certified under the EU-US Data Privacy Framework. Fonts and pictures come from the same servers, so nothing goes to any other company while you read.",
        it: "Il sito si trova sui server dell'azienda Vercel (USA). Il tuo dispositivo invia loro l'indirizzo IP e alcuni dati sul browser, altrimenti non potrebbero rispondere. Vercel li registra per il funzionamento e la sicurezza e li tratta anche negli USA. Per questo Vercel è certificata secondo l'EU-US Data Privacy Framework. Caratteri e immagini arrivano dagli stessi server: durante la lettura nulla va ad altre aziende.",
      },
    },
    {
      titel: { de: "Was in deinem Browser bleibt", en: "What stays in your browser", it: "Cosa resta nel tuo browser" },
      text: {
        de: "Wählst du eine Sprache, merkt sich dein Browser diese Wahl. Sie bleibt auf deinem Gerät und verschwindet, wenn du die Websitedaten löschst.",
        en: "If you choose a language, your browser remembers it. The choice stays on your device and goes away when you clear the site data.",
        it: "Se scegli una lingua, il browser se la ricorda. La scelta resta sul tuo dispositivo e sparisce quando cancelli i dati del sito.",
      },
    },
    {
      titel: { de: "Links nach außen", en: "Links to other sites", it: "Link verso altri siti" },
      text: {
        de: "Öffnest du Instagram, die FIS, einen Sponsor oder eine Fotoquelle, gelten dort deren eigene Regeln. Vorher wird nichts übertragen.",
        en: "If you open Instagram, FIS, a sponsor or a photo source, their own rules apply there. Nothing is sent before you click.",
        it: "Se apri Instagram, la FIS, uno sponsor o la fonte di una foto, valgono le loro regole. Prima del clic non viene trasmesso nulla.",
      },
    },
    {
      titel: { de: "Deine Rechte", en: "Your rights", it: "I tuoi diritti" },
      text: {
        de: "Nach der Datenschutz-Grundverordnung kannst du Auskunft, Berichtigung oder Löschung deiner Daten verlangen und der Verarbeitung widersprechen. Beschweren kannst du dich bei der italienischen Datenschutzbehörde, dem Garante per la protezione dei dati personali.",
        en: "Under the General Data Protection Regulation you can ask for access, correction or deletion of your data and object to its use. Complaints go to the Italian data protection authority, the Garante per la protezione dei dati personali.",
        it: "In base al Regolamento generale sulla protezione dei dati puoi chiedere accesso, rettifica o cancellazione dei tuoi dati e opporti al trattamento. Puoi presentare reclamo al Garante per la protezione dei dati personali.",
      },
    },
  ];
  const wer: Text = { de: "Verantwortlich", en: "Responsible", it: "Titolare" };
  return `<p>${sicher(wort(wer))}: <a href="#impressum">${sicher(blattTitel("impressum"))}</a></p>`
    + liste.map((a) => absatz(wort(a.titel), sicher(wort(a.text)))).join("")
    + `<p class="wege">${link("https://vercel.com/legal/privacy-policy", wort({ de: "Datenschutz bei Vercel", en: "Privacy at Vercel", it: "Privacy di Vercel" }))} ${link("https://www.garanteprivacy.it/", "garanteprivacy.it")}</p>`;
}

function bildnachweis(): string {
  const eigene: Text = {
    de: "Tore, Podest, Zielraum und Zuschauer sind eigene 3D-Bilder. Die Schneestruktur stammt von ambientCG (CC0), die Schrift Archivo von Omnibus-Type (SIL Open Font License).",
    en: "The gates, podium, finish area and spectators are our own 3D images. The snow structure is from ambientCG (CC0), the typeface Archivo is by Omnibus-Type (SIL Open Font License).",
    it: "Porte, podio, zona d'arrivo e spettatori sono immagini 3D nostre. La struttura della neve è di ambientCG (CC0), il carattere Archivo è di Omnibus-Type (SIL Open Font License).",
  };
  return absatz(wort({ de: "Große Landschaften", en: "Large landscapes", it: "Grandi paesaggi" }), `Stefan Mercier, Lorenzo Marucchi, iuliu illes (${link("https://unsplash.com/license", "Unsplash")})`)
    + `<h3>${sicher(t("gebietfotos"))}</h3><ul>${GEBIETE.map(({ ort: name, foto }) => `<li>${link(foto.seite, ort(name))}<span>${sicher(foto.von)}, ${link(foto.lizenz.link, foto.lizenz.name)}</span></li>`).join("")}</ul>`
    + absatz(wort({ de: "3D-Bilder und Schrift", en: "3D images and typeface", it: "Immagini 3D e carattere" }), sicher(wort(eigene)));
}

const TITEL: Record<Blatt, Record<Sprache, string>> = {
  fragen: { de: "Häufige Fragen", en: "FAQ", it: "Domande frequenti" },
  impressum: { de: "Impressum", en: "Legal notice", it: "Note legali" },
  datenschutz: { de: "Datenschutz", en: "Privacy policy", it: "Privacy" },
  bildnachweis: { de: "Bildnachweis", en: "Picture credits", it: "Crediti fotografici" },
};
export const blattTitel = (b: Blatt): string => TITEL[b][sprache()];
export const blattInhalt = (b: Blatt): string => ({ fragen, impressum, datenschutz, bildnachweis })[b]();
