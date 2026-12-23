/**
 * Télécharge les vidéos et les sous-titres des releases dans
 * public/videos/<tag>/, d'après videos-liste.json (écrit par preparer.mjs).
 *
 * Un dossier par tag : une vidéo refaite garde son nom, et l'ancienne ne doit
 * pas passer pour la nouvelle. Demande `gh`, connecté.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DEPOT } from "./plan.mjs";
import { fichiersVideos, NOM_FICHIER, NOM_TAG } from "./preparation.mjs";
import { presentDans } from "./preparer.mjs";

const ICI = path.dirname(fileURLToPath(import.meta.url));

const lancerGh = (args) => spawnSync("gh", args, { stdio: "inherit" }).status === 0;

/** Rend la liste des erreurs. `lancer` est remplacé dans les tests. */
export function telecharger(videos, dossier, lancer = lancerGh) {
  const attendus = fichiersVideos(videos);
  for (const { tag, fichier } of attendus) {
    if (!NOM_TAG.test(tag) || !NOM_FICHIER.test(fichier)) return [`nom refusé : ${tag}/${fichier}`];
  }
  fs.mkdirSync(dossier, { recursive: true });

  // Ce qui n'est plus cité ne reste pas dans le site.
  const gardes = new Set(attendus.map((a) => `${a.tag}/${a.fichier}`));
  for (const tag of fs.readdirSync(dossier)) {
    const sous = path.join(dossier, tag);
    if (!attendus.some((a) => a.tag === tag)) {
      fs.rmSync(sous, { recursive: true });
      continue;
    }
    for (const f of fs.readdirSync(sous)) if (!gardes.has(`${tag}/${f}`)) fs.rmSync(path.join(sous, f), { recursive: true });
  }

  const present = presentDans(dossier);
  const erreurs = [];
  for (const [tag, liste] of Map.groupBy(attendus, (a) => a.tag)) {
    const absents = liste.filter((a) => !present(tag, a.fichier));
    if (!absents.length) continue;
    console.log(`${tag} : ${absents.length} fichier(s) à télécharger`);
    const motifs = absents.flatMap((a) => ["-p", a.fichier]);
    if (!lancer(["release", "download", tag, "--repo", DEPOT, ...motifs, "-D", path.join(dossier, tag), "--clobber"])) {
      erreurs.push(`gh release download ${tag} a échoué`);
    }
    for (const a of absents) if (!present(tag, a.fichier)) erreurs.push(`absent ou vide : ${tag}/${a.fichier}`);
  }
  return erreurs;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const videos = JSON.parse(fs.readFileSync(path.join(ICI, "videos-liste.json"), "utf8"));
  const erreurs = telecharger(videos, path.join(ICI, "public/videos"));
  if (erreurs.length) {
    console.error(`Téléchargement incomplet :\n${erreurs.map((e) => `  - ${e}`).join("\n")}`);
    process.exit(1);
  }
  console.log(`${fichiersVideos(videos).length} fichiers vidéo présents.`);
}
