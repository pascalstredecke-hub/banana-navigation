// Erzeugt PNG-App-Icons und iOS-Splash-Screens aus public/icons/icon.svg.
// Benötigt rsvg-convert (librsvg) und ImageMagick ("convert") im PATH.
// Aufruf: npm run icons
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const SRC = "public/icons/icon.svg";
mkdirSync("public/icons", { recursive: true });
mkdirSync("public/splash", { recursive: true });

const png = (size, out) => execFileSync("rsvg-convert", ["-w", String(size), "-h", String(size), SRC, "-o", out]);

for (const s of [192, 512]) png(s, `public/icons/icon-${s}.png`);
png(180, "public/icons/apple-touch-icon.png");
png(32, "public/icons/favicon-32.png");

// Maskable: Motiv auf 80 % verkleinert (Safe Zone)
png(410, "/tmp/banana-mask-inner.png");
execFileSync("convert", ["-size", "512x512", "xc:#080B14", "/tmp/banana-mask-inner.png", "-gravity", "center", "-composite", "public/icons/icon-maskable-512.png"]);

// iOS-Splash-Screens (Hochformat)
const splash = [[1290, 2796], [1179, 2556], [1170, 2532], [1284, 2778], [1125, 2436], [750, 1334]];
execFileSync("rsvg-convert", ["-w", "420", "-h", "420", "public/icons/logo-transparent.svg", "-o", "/tmp/banana-splash-logo.png"]);
for (const [w, h] of splash) {
  execFileSync("convert", [
    "-size", `${w}x${h}`, "radial-gradient:#1d1240-#080B14",
    "(", "/tmp/banana-splash-logo.png", "-resize", `${Math.round(w * 0.5)}x`, ")", "-gravity", "center", "-geometry", `+0-${Math.round(h * 0.04)}`, "-composite",
    "-fill", "#FFFFFF", "-font", "DejaVu-Sans-Bold", "-pointsize", String(Math.round(w / 14)),
    "-gravity", "center", "-annotate", `+0+${Math.round(h * 0.14)}`, "BANANA NAV",
    "-fill", "#00E5D4", "-pointsize", String(Math.round(w / 34)),
    "-annotate", `+0+${Math.round(h * 0.19)}`, "DRIVE DIFFERENT.",
    `public/splash/splash-${w}x${h}.png`,
  ]);
}
console.log("Icons & Splash-Screens erzeugt.");
