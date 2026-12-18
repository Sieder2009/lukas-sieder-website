/* Schreibt die fertigen Seiten: index.html, en/index.html und it/index.html.
   Läuft bei "npm run build". Geändert wird nur src/seite.html, nie die fertigen Dateien. */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SPORTLER } from "./daten";
import { alles, SAISONS, setzeWurzel } from "./inhalt";
import { adresse, kopf, ordner, robots, sitemap } from "./kopf";
import { setzeSprache, SPRACHEN, t, type Schluessel } from "./texte";
import type { Sprache } from "./typen";

const ziel = process.argv[2] ?? ".";
const vorlage = readFileSync("src/seite.html", "utf8").replace(/\r\n/g, "\n");

/** Ersetzt genau eine Stelle. Fehlt sie oder gibt es sie doppelt, bricht der Bau ab. */
function genauEinmal(html: string, stelle: RegExp, neu: (...teile: string[]) => string): string {
  let treffer = 0;
  const fertig = html.replace(stelle, (...teile) => { treffer++; return neu(...(teile as string[])); });
  if (treffer !== 1) throw new Error(`${treffer} Treffer statt 1 in src/seite.html: ${stelle.source}`);
  return fertig;
}

function seite(s: Sprache): string {
  setzeSprache(s);
  const wurzel = s === "de" ? "" : "../";
  setzeWurzel(wurzel);

  let html = vorlage
    .replace(/(["',]\s*)(?=(?:bilder|js|schrift)\/|stil\.css)/g, `$1${wurzel}`)
    .replace(/(<([a-z0-9]+)\b[^>]*\bdata-t="(\w+)"[^>]*>)[^<]*(<\/\2>)/g, (_, auf: string, __, k: string, zu: string) => auf + t(k as Schluessel) + zu)
    .replace(/aria-label="[^"]*" data-a="(\w+)"/g, (_, k: string) => `aria-label="${t(k as Schluessel)}" data-a="${k}"`)
    .replace(/alt="" data-alt="(\w+)"/g, (_, k: string) => `alt="${t(k as Schluessel)}"`)
    .replace(/href="" (hreflang="(\w+)")/g, (_, rest: string, x: string) => `href="${wurzel + ordner(x as Sprache) || "./"}" ${rest}${x === s ? ' aria-current="page"' : ""}`);
  html = genauEinmal(html, /<html lang="de">/g, () => `<html lang="${s}" data-wurzel="${wurzel}">`);
  html = genauEinmal(html, /<!-- KOPF -->/g, kopf);
  html = genauEinmal(html, /--n:0/g, () => `--n:${SAISONS.length}`);
  if (SPORTLER.portrait) html = genauEinmal(html, /(id="portrait") hidden/g, (_, id = "") => id);
  // Eine gemerkte Sprache gilt nur für die Startadresse. Ein Link zu einer bestimmten Sprache bleibt, wie er ist.
  if (s !== "de") html = html.replace(/<script>.*?<\/script>\n/s, "");
  for (const [id, inhalt] of Object.entries(alles())) {
    html = genauEinmal(html, new RegExp(`(<([a-z0-9]+)\\b[^>]*\\bid="${id}"[^>]*>)[^<]*(</\\2>)`, "g"), (_, auf = "", __, zu = "") => auf + inhalt + zu);
  }
  return html.replace("<!DOCTYPE html>\n", "<!DOCTYPE html>\n<!-- Erzeugt aus src/seite.html und src/daten.ts mit \"npm run build\" -->\n");
}

for (const s of SPRACHEN) {
  mkdirSync(join(ziel, ordner(s)), { recursive: true });
  writeFileSync(join(ziel, ordner(s), "index.html"), seite(s));
}
writeFileSync(join(ziel, "robots.txt"), robots());
if (adresse()) writeFileSync(join(ziel, "sitemap.xml"), sitemap());
else {
  rmSync(join(ziel, "sitemap.xml"), { force: true });
  console.log("Seiten fertig. Sobald die Website eine Adresse hat, sie in src/daten.ts bei \"adresse\" eintragen.");
}
