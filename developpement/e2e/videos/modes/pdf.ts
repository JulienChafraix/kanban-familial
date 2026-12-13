/**
 * Les fiches A4 des modes enfants (lot P4-c, analyse 4.6) : chaque page HTML
 * écrite par `modes.py fiches` (SORTIE/travail/fiches/<id>-<l>.html) est
 * imprimée par Chromium, celui du studio, en un PDF d'une page :
 * SORTIE/medias/modes-operatoires/fiches/<id>-<l>.pdf.
 *
 *   node videos/modes/pdf.ts <SORTIE>
 *
 * Aucune ressource extérieure : les images sont à côté de la page.
 */
import { mkdirSync, readdirSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const sortie = resolve(process.argv[2] ?? "");
if (!process.argv[2]) {
  console.error("Usage : node videos/modes/pdf.ts <SORTIE>");
  process.exit(2);
}
const pages = join(sortie, "travail", "fiches");
const destination = join(sortie, "medias", "modes-operatoires", "fiches");
mkdirSync(destination, { recursive: true });

const fichiers = readdirSync(pages).filter((f) => f.endsWith(".html")).sort();
if (fichiers.length === 0) {
  console.error(`Aucune fiche dans ${pages}`);
  process.exit(1);
}

const navigateur = await chromium.launch(process.env.PW_CANAL ? { channel: process.env.PW_CANAL } : { channel: "chromium" });
try {
  const page = await navigateur.newPage();
  for (const fichier of fichiers) {
    await page.goto(pathToFileURL(join(pages, fichier)).href);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
    const pdf = join(destination, `${basename(fichier, ".html")}.pdf`);
    await page.pdf({ path: pdf, format: "A4", printBackground: true, preferCSSPageSize: true });
    console.log(`Fiche : ${pdf}`);
  }
} finally {
  await navigateur.close();
}
