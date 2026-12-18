/* Was im <head> steht: Titel, Beschreibung, Vorschau beim Teilen und die Angaben für Suchmaschinen. */
import { ERGEBNISSE, SPORTLER } from "./daten";
import { bisPlatz, sicher } from "./inhalt";
import { LISTEN } from "./listen";
import { SPRACHEN, sprache, t, wort } from "./texte";
import type { Sprache } from "./typen";

/** Die deutsche Seite liegt im Hauptordner, die anderen in "en" und "it". */
export const ordner = (s: Sprache): string => (s === "de" ? "" : `${s}/`);

/** Adresse der Website mit einem "/" am Ende, oder leer, solange sie noch nicht im Internet ist */
export function adresse(): string {
  const a = SPORTLER.adresse.trim();
  if (!a) return "";
  if (!/^https:\/\/[^/\s]+\.[^/\s]+/.test(a)) throw new Error(`Die Adresse in src/daten.ts muss mit https:// beginnen: ${a}`);
  return a.replace(/\/*$/, "/");
}

/** Dieselben Angaben wie im Steckbrief, so geschrieben, dass Suchmaschinen sie verstehen (schema.org) */
function angaben(): object {
  const basis = adresse();
  const fakt = (name: string): string => wort(SPORTLER.fakten.find(([n]) => (typeof n === "string" ? n : n.de) === name)?.[1] ?? "");
  const [vorname = "", ...nachname] = SPORTLER.name.split(" ");
  const seite = basis + ordner(sprache());
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    ...(basis ? { "@id": seite, url: seite } : {}),
    name: t("seitentitel"),
    inLanguage: sprache(),
    dateModified: SPORTLER.stand,
    mainEntity: {
      "@type": "Person",
      ...(basis ? { "@id": `${basis}#lukas`, url: seite } : {}),
      name: SPORTLER.name,
      givenName: vorname,
      familyName: nachname.join(" "),
      jobTitle: t("berufWort"),
      description: wort(SPORTLER.beruf),
      birthDate: SPORTLER.geboren,
      nationality: { "@type": "Country", name: fakt("Nation") },
      homeLocation: { "@type": "Place", name: fakt("Wohnort") },
      affiliation: { "@type": "SportsTeam", name: fakt("Verein"), sport: t("sportart") },
      sponsor: SPORTLER.sponsoren.map((s) => ({ "@type": "Organization", name: wort(s.name), url: wort(s.link) })),
      identifier: { "@type": "PropertyValue", propertyID: "FIS", value: fakt("FIS-Code") },
      ...(basis && SPORTLER.portrait ? { image: basis + SPORTLER.portrait } : {}),
      sameAs: [SPORTLER.fisProfil, ...SPORTLER.kontakt.flatMap((k) => (k.link?.startsWith("http") ? [k.link] : []))],
    },
  };
}

const GEBIET: Record<Sprache, string> = { de: "de_DE", en: "en_GB", it: "it_IT" };

export function kopf(): string {
  const s = sprache();
  const basis = adresse();
  const slalom = LISTEN.flatMap((l) => l.werte.filter((w) => w?.disziplin === "Slalom").map((w) => w?.rang ?? Infinity));
  const titel = t("seitentitel");
  const text = t("beschreibung", { n: bisPlatz(ERGEBNISSE, 3).length, r: Math.min(...slalom) });
  const meta = (art: "name" | "property", name: string, wert: string): string => `<meta ${art}="${name}" content="${sicher(wert)}">`;
  return [
    `<title>${sicher(titel)}</title>`,
    meta("name", "description", text),
    meta("name", "robots", "max-image-preview:large"),
    // Ab hier brauchen manche Angaben die volle Adresse, ohne sie wären sie falsch
    ...(basis ? [
      `<link rel="canonical" href="${sicher(basis + ordner(s))}">`,
      ...SPRACHEN.map((x) => `<link rel="alternate" hreflang="${x}" href="${sicher(basis + ordner(x))}">`),
      `<link rel="alternate" hreflang="x-default" href="${sicher(`${basis}en/`)}">`,
      meta("property", "og:url", basis + ordner(s)),
      meta("property", "og:image", `${basis}bilder/vorschau.jpg`),
      meta("property", "og:image:width", "1200"),
      meta("property", "og:image:height", "630"),
      meta("property", "og:image:alt", t("altVorschau")),
      meta("name", "twitter:card", "summary_large_image"),
    ] : []),
    meta("property", "og:type", "profile"),
    meta("property", "og:site_name", SPORTLER.name),
    meta("property", "og:title", titel),
    meta("property", "og:description", text),
    meta("property", "og:locale", GEBIET[s]),
    ...SPRACHEN.filter((x) => x !== s).map((x) => meta("property", "og:locale:alternate", GEBIET[x])),
    `<script type="application/ld+json">${JSON.stringify(angaben()).replace(/</g, "\\u003c")}</script>`,
  ].join("\n");
}

/** Liste aller Seiten für Suchmaschinen; sie verlangen dort volle Adressen. */
export function sitemap(): string {
  const basis = adresse();
  const andere = SPRACHEN.map((x) => `<xhtml:link rel="alternate" hreflang="${x}" href="${sicher(basis + ordner(x))}"/>`).join("") + `<xhtml:link rel="alternate" hreflang="x-default" href="${sicher(`${basis}en/`)}"/>`;
  const seiten = SPRACHEN.map((s) => `<url><loc>${sicher(basis + ordner(s))}</loc><lastmod>${SPORTLER.stand}</lastmod>${andere}</url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${seiten.join("\n")}\n</urlset>\n`;
}
export const robots = (): string => `User-agent: *\nAllow: /\n${adresse() ? `\nSitemap: ${adresse()}sitemap.xml\n` : ""}`;
