/* Kleiner Webserver für diesen Computer und für Handys im selben WLAN. Start: npm start */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { networkInterfaces } from "node:os";
import { extname, join, normalize, sep } from "node:path";

const WURZEL = join(__dirname, "..");
const PORT = Number(process.env.PORT) || 3000;
const TYPEN: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

/** Nur die Dateien der Website sind erreichbar, nicht der ganze Ordner. */
function erlaubt(pfad: string): boolean {
  return ["index.html", join("en", "index.html"), join("it", "index.html"), "stil.css", "robots.txt", "sitemap.xml"].includes(pfad) || ["js", "bilder", "schrift"].some((ordner) => pfad.startsWith(ordner + sep));
}

/** Antwort bekommen nur dieser Computer und Geräte im eigenen Netz, niemand aus dem Internet. */
function eigenesNetz(ip: string): boolean {
  return /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
}

const server = createServer(async (anfrage, antwort) => {
  try {
    if (!eigenesNetz(anfrage.socket.remoteAddress ?? "")) throw new Error("fremdes Netz");
    const adresse = decodeURIComponent((anfrage.url ?? "/").split("?")[0] ?? "/");
    if (adresse === "/en" || adresse === "/it") {
      antwort.writeHead(301, { Location: `${adresse}/` });
      antwort.end();
      return;
    }
    const pfad = normalize(adresse.endsWith("/") ? `${adresse.slice(1)}index.html` : adresse.slice(1));
    const typ = TYPEN[extname(pfad).toLowerCase()];
    if (!typ || !erlaubt(pfad)) throw new Error("nicht erlaubt");
    const inhalt = await readFile(join(WURZEL, pfad));
    antwort.writeHead(200, { "Content-Type": typ, "Cache-Control": "no-cache" });
    antwort.end(inhalt);
  } catch {
    antwort.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    antwort.end("Nicht gefunden");
  }
});

server.on("error", (fehler: NodeJS.ErrnoException) => {
  console.error(fehler.code === "EADDRINUSE" ? `Port ${PORT} ist schon belegt. Wahrscheinlich ist die Website schon gestartet: http://localhost:${PORT}` : fehler.message);
  process.exit(1);
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Auf diesem Computer: http://localhost:${PORT}`);
  for (const adressen of Object.values(networkInterfaces())) {
    for (const a of adressen ?? []) {
      // 192.168.56.x ist das Netz von VirtualBox, dort ist nie ein Handy
      if (a.family !== "IPv4" || a.internal || !eigenesNetz(a.address) || a.address.startsWith("192.168.56.")) continue;
      console.log(`Am Handy im selben WLAN: http://${a.address}:${PORT}`);
    }
  }
});
