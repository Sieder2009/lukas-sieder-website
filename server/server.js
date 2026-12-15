"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/* Kleiner Webserver für diesen Computer und für Handys im selben WLAN. Start: npm start */
const node_http_1 = require("node:http");
const promises_1 = require("node:fs/promises");
const node_os_1 = require("node:os");
const node_path_1 = require("node:path");
const WURZEL = (0, node_path_1.join)(__dirname, "..");
const PORT = Number(process.env.PORT) || 3000;
const TYPEN = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".jpg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
};
/** Nur die Dateien der Website sind erreichbar, nicht der ganze Ordner. */
function erlaubt(pfad) {
    return pfad === "index.html" || pfad === "stil.css" || pfad.startsWith(`js${node_path_1.sep}`) || pfad.startsWith(`bilder${node_path_1.sep}`);
}
/** Antwort bekommen nur dieser Computer und Geräte im eigenen Netz, niemand aus dem Internet. */
function eigenesNetz(ip) {
    return /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
}
const server = (0, node_http_1.createServer)(async (anfrage, antwort) => {
    try {
        if (!eigenesNetz(anfrage.socket.remoteAddress ?? ""))
            throw new Error("fremdes Netz");
        const adresse = decodeURIComponent((anfrage.url ?? "/").split("?")[0] ?? "/");
        const pfad = (0, node_path_1.normalize)(adresse === "/" ? "index.html" : adresse.slice(1));
        const typ = TYPEN[(0, node_path_1.extname)(pfad).toLowerCase()];
        if (!typ || !erlaubt(pfad))
            throw new Error("nicht erlaubt");
        const inhalt = await (0, promises_1.readFile)((0, node_path_1.join)(WURZEL, pfad));
        antwort.writeHead(200, { "Content-Type": typ, "Cache-Control": "no-cache" });
        antwort.end(inhalt);
    }
    catch {
        antwort.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        antwort.end("Nicht gefunden");
    }
});
server.on("error", (fehler) => {
    console.error(fehler.code === "EADDRINUSE" ? `Port ${PORT} ist schon belegt. Wahrscheinlich ist die Website schon gestartet: http://localhost:${PORT}` : fehler.message);
    process.exit(1);
});
server.listen(PORT, "0.0.0.0", () => {
    console.log(`Auf diesem Computer: http://localhost:${PORT}`);
    for (const adressen of Object.values((0, node_os_1.networkInterfaces)())) {
        for (const a of adressen ?? []) {
            // 192.168.56.x ist das Netz von VirtualBox, dort ist nie ein Handy
            if (a.family !== "IPv4" || a.internal || !eigenesNetz(a.address) || a.address.startsWith("192.168.56."))
                continue;
            console.log(`Am Handy im selben WLAN: http://${a.address}:${PORT}`);
        }
    }
});
