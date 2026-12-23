/** Tests du contrôle du site construit, sur de petits sites factices. */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { controler } from "../controler.mjs";

const PAGES = [
  { langue: "fr", adresse: "" },
  { langue: "fr", adresse: "a" },
  { langue: "en", adresse: "" },
  { langue: "en", adresse: "a", repli: true },
];
const page = (langue, corps = "", contenu = langue) => `<!DOCTYPE html><html lang="${langue}"><body><main lang="${contenu}">${corps}</main></body></html>`;
const SAIN = {
  "index.html": page("fr", '<a href="/kanban-familial/a/#là">a</a><img src="/kanban-familial/i.png" alt="">'),
  "a/index.html": page("fr", '<h2 id="là">x</h2><a href="#là">x</a><a href="https://exemple.fr/">x</a>'),
  "en/index.html": page("en"),
  "en/a/index.html": page("en", "", "fr"),
  "404.html": page("fr"),
  "i.png": "x",
};

function essayer(t, changements = {}, options = {}) {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), "kf-dist-"));
  t.after(() => fs.rmSync(dist, { recursive: true }));
  for (const [nom, texte] of Object.entries({ ...SAIN, ...changements })) {
    if (texte === null) continue;
    fs.mkdirSync(path.dirname(path.join(dist, nom)), { recursive: true });
    fs.writeFileSync(path.join(dist, nom), texte);
  }
  return controler({ dist, pages: PAGES, videos: [], ...options }).erreurs;
}

test("un site sain passe", (t) => assert.deepEqual(essayer(t), []));

const VIDEOS = [{ tag: "v1.0.0", fichier: "clip-x-fr.mp4", vtt: "clip-x-fr.vtt" }];
const LECTEUR = { "en/index.html": page("en", '<video controls><source src="/kanban-familial/videos/v1.0.0/clip-x-fr.mp4" type="video/mp4"></video>') };
const refus = [
  ["page manquante", { "a/index.html": null, "index.html": page("fr") }, /^page manquante : a\/index\.html$/],
  ["404 manquante", { "404.html": null }, /page manquante : 404\.html/],
  ["page inattendue", { "b/index.html": page("fr") }, /page inattendue : b/],
  ["repli inattendu", { "en/index.html": page("en", "", "fr") }, /repli inattendue/],
  ["repli attendu absent", { "en/a/index.html": page("en") }, /repli attendu, absent/],
  ["lien cassé", { "en/index.html": page("en", '<a href="/kanban-familial/b/">b</a>') }, /en\/index\.html : cible introuvable : \/kanban-familial\/b\//],
  ["lien sans la base", { "en/index.html": page("en", '<a href="/a/">b</a>') }, /adresse hors de/],
  ["ancre cassée", { "en/index.html": page("en", '<a href="/kanban-familial/a/#non">b</a>') }, /ancre introuvable/],
  ["image absente", { "en/index.html": page("en", '<img alt="" src="/kanban-familial/z.png">') }, /cible introuvable/],
  ["image sans alt", { "en/index.html": page("en", '<img src="/kanban-familial/i.png">') }, /sans attribut alt/],
  ["script extérieur", { "en/index.html": page("en", '<script src="https://exemple.fr/x.js"></script>') }, /autre site/],
  ["police extérieure", { "x.css": "@font-face{src:url(https://exemple.fr/f.woff2)}" }, /x\.css/],
  ["@import extérieur dans une balise style", { "en/index.html": page("en", "<style>@import 'https://exemple.fr/a.css';</style>") }, /en\/index\.html : balise <style>/],
  ["@import extérieur sans espace", { "en/index.html": page("en", '<style>@import"https://exemple.fr/a.css";</style>') }, /en\/index\.html : balise <style>/],
  ["police extérieure dans une balise style", { "en/index.html": page("en", '<style media="all">@font-face{src:url("//exemple.fr/f.woff2")}</style>') }, /en\/index\.html : balise <style>/],
  ["affiche extérieure", { "en/index.html": page("en", '<video poster="//exemple.fr/x.png"></video>') }, /autre site/],
];
for (const [nom, changements, motif] of refus) {
  test(`refusé : ${nom}`, (t) => {
    const erreurs = essayer(t, changements);
    assert.equal(erreurs.length, 1, erreurs.join("\n"));
    assert.match(erreurs[0], motif);
  });
}

test("une balise style sans ressource extérieure passe, comme celle d'un commentaire ou d'un script", (t) => {
  const css = "@import 'https://exemple.fr/a.css';";
  const corps = `<style>a{background:url(/kanban-familial/i.png)}</style><!-- <style>${css}</style> --><script>"<style>${css}</style>"</script>`;
  assert.deepEqual(essayer(t, { "en/index.html": page("en", corps) }), []);
});

test("vidéos : exigées seulement si elles sont obligatoires", (t) => {
  assert.deepEqual(essayer(t, {}, { videos: VIDEOS }), []);
  const partiel = { ...LECTEUR, "videos/v1.0.0/clip-x-fr.mp4": "x", "videos/v1.0.0/clip-x-fr.vtt": "" };
  assert.deepEqual(essayer(t, partiel, { videos: VIDEOS, obligatoires: true }), ["vidéo manquante : videos/v1.0.0/clip-x-fr.vtt"]);
});

test("vidéos obligatoires : chaque MP4 est la source d'un lecteur, sur une page au moins", (t) => {
  const presentes = { "videos/v1.0.0/clip-x-fr.mp4": "x", "videos/v1.0.0/clip-x-fr.vtt": "WEBVTT" };
  const options = { videos: VIDEOS, obligatoires: true };
  assert.deepEqual(essayer(t, { ...presentes, ...LECTEUR }, options), []);
  // Un simple lien vers le fichier n'est pas un lecteur.
  const lien = { "en/index.html": page("en", '<a href="/kanban-familial/videos/v1.0.0/clip-x-fr.mp4">x</a>') };
  assert.deepEqual(essayer(t, { ...presentes, ...lien }, options), ["vidéo sans lecteur, sur aucune page : videos/v1.0.0/clip-x-fr.mp4"]);
  assert.deepEqual(essayer(t, { ...presentes, ...lien }, { videos: VIDEOS }), []);
});

test("refusé : site trop lourd", (t) => assert.match(essayer(t, {}, { tailleMax: 10 }).join(), /trop lourd/));
