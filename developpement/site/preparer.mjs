/**
 * Écrit les pages du site à partir de docs/, du README et de CHANGELOG.md, qui
 * restent la seule source : rien de ce qui est écrit ici n'est commité.
 *
 *   node preparer.mjs                       sur le poste, vidéos facultatives
 *   VIDEOS=obligatoires node preparer.mjs   en CI : une vidéo absente est une erreur
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as prep from "./preparation.mjs";
import {
  adresseSite,
  ASSISTANTS,
  BASE,
  GITHUB,
  GUIDES,
  listerModes,
  listerPages,
  MODES,
  RACINE,
} from "./plan.mjs";
import { IMAGES_ACCUEIL, TEXTES_ACCUEIL } from "./src/composants/textes-accueil.mjs";

const ICI = path.dirname(fileURLToPath(import.meta.url));

/** Le dépôt, lu sur le disque. Les fins de ligne de Windows sont neutralisées. */
export function depotSurDisque(racine = RACINE) {
  const textes = new Map();
  return {
    lire(chemin) {
      if (!textes.has(chemin)) {
        textes.set(chemin, fs.readFileSync(path.join(racine, chemin), "utf8").replaceAll("\r\n", "\n"));
      }
      return textes.get(chemin);
    },
    genre(chemin) {
      const etat = fs.statSync(path.join(racine, chemin), { throwIfNoEntry: false });
      return etat ? (etat.isDirectory() ? "dossier" : "fichier") : null;
    },
  };
}

/** Les documents où sont citées les vidéos. */
export function sourcesVideos(modes) {
  return [
    "README.md",
    ...Object.values(GUIDES),
    ...Object.values(ASSISTANTS),
    ...["fr", "en"].flatMap((l) => modes.map((m) => `${MODES}/${l}/${m}.md`)),
  ];
}

/** Où corriger une page : son vrai fichier source. Les modes sont générés d'un TOML. */
function adresseEdition(page) {
  const source =
    page.type === "mode" || page.type === "modes"
      ? `developpement/outils/video/modes/${page.langue}.toml`
      : page.source;
  return `${GITHUB}/edit/main/${source}`;
}

/**
 * Calcule tout le site sans rien écrire : { pages, medias, videos, accueil,
 * absentes, erreurs }. `present` dit si une vidéo a été téléchargée.
 */
export function calculer({ racine = RACINE, present = () => false, obligatoires = false } = {}) {
  const erreurs = [];
  const medias = new Set();
  const ecrites = new Map();
  const depot = depotSurDisque(racine);
  const modes = listerModes(racine);
  const pages = listerPages(modes);
  // Un bloc jamais refermé fait prendre la suite du document pour du code : rien d'autre n'est fiable.
  for (const source of new Set([...pages.map((p) => p.source).filter(Boolean), ...sourcesVideos(modes)])) {
    const ligne = prep.blocOuvert(depot.lire(source));
    if (ligne) erreurs.push(`${source} : bloc de code jamais refermé, ouvert à la ligne ${ligne}`);
  }
  if (erreurs.length) return { pages: ecrites, medias, videos: [], accueil: {}, absentes: [], erreurs };
  const index = prep.indexer(pages, depot);
  const videos = prep.listerVideos(sourcesVideos(modes), depot, index, erreurs);
  const outils = { index, depot, videos, present, medias, erreurs };
  for (const video of videos) {
    if (!video.affiche) continue;
    if (depot.genre(video.affiche) === "fichier") medias.add(video.affiche);
    else erreurs.push(`${video.fichier} : image fixe introuvable : ${video.affiche}`);
  }

  const guides = {};
  for (const page of pages) {
    if (page.repli) continue; // Starlight sert la page française, avec un avis.
    const chemin = path.posix.join(page.langue === "en" ? "en" : "", page.adresse || "index");
    const donnees = { title: page.titre, description: page.description, editUrl: false };
    let md = "";
    try {
      if (page.type === "accueil") {
        Object.assign(donnees, { template: "splash", hero: { title: TEXTES_ACCUEIL[page.langue].titre } });
      } else if (page.type === "videos") {
        md = prep.pageVideos(videos, page.langue, present);
      } else if (page.type === "guide") {
        const guide = (guides[page.langue] ??= prep.decouper(depot.lire(page.source)));
        const section = guide.sections[page.section - 1];
        donnees.title = section.titre;
        md = prep.monterTitres(section.md);
        if (page.langue === "en" && page.section === 1) md = `${prep.avertissementCaptures(guide.tete)}\n\n${md}`;
      } else {
        const nettoyer = { assistants: prep.nettoyerAssistants, journal: prep.nettoyerJournal }[page.type] ?? prep.nettoyerMode;
        const propre = nettoyer(depot.lire(page.source));
        donnees.title = propre.titre;
        donnees.description ??= prep.premierParagraphe(propre.md);
        md = propre.md;
        // « Nouveautés » et « Corrigé » reviennent à chaque version.
        if (page.type === "journal") donnees.tableOfContents = { maxHeadingLevel: 2 };
      }
    } catch (erreur) {
      erreurs.push(`${page.source} : ${erreur.message}`);
      continue;
    }
    if (page.source) {
      donnees.editUrl = adresseEdition(page);
      md = prep.reecrire(md, page, outils);
    }
    const nom = page.type === "modes" ? `${chemin}/index.md` : `${chemin}.md`;
    ecrites.set(nom, prep.ecrirePage(donnees, md));
  }
  // L'accueil : ses liens passent par la même fonction que ceux des guides.
  const accueil = {};
  for (const [langue, textes] of Object.entries(TEXTES_ACCUEIL)) {
    const contexte = { source: "LISEZMOI", langue };
    const url = ({ texte, lien }) => {
      const adresse = prep.resoudre(lien, contexte, { ...outils, erreurs: noter });
      return { texte, url: adresse };
    };
    const noter = { push: (e) => erreurs.push(e.replace("LISEZMOI", `textes-accueil.mjs (${langue})`)) };
    const image = (chemin) => {
      if (depot.genre(chemin) !== "fichier") noter.push(`LISEZMOI : image introuvable : ${chemin}`);
      medias.add(chemin);
      return `${BASE}medias/${chemin}`;
    };
    const video = (id) => {
      const v = videos.find((x) => x.id === id && x.langue === langue);
      if (!v) noter.push(`LISEZMOI : vidéo introuvable : ${id}`);
      return v;
    };
    accueil[langue] = {
      ...textes,
      installer: url(textes.installer),
      video: { url: adresseSite(langue, "videos", "presentation"), duree: video("presentation")?.duree },
      images: { tablette: image(IMAGES_ACCUEIL.tablette), telephone: image(IMAGES_ACCUEIL.telephone) },
      chemins: textes.chemins.map((c) => ({
        ...c,
        avatar: image(IMAGES_ACCUEIL.avatar(c.avatar)),
        liens: c.liens.map(url),
      })),
      clipsToutes: { texte: textes.clipsToutes, url: adresseSite(langue, "videos") },
      clips: textes.clips.map(({ id, texte }) => ({
        texte,
        url: adresseSite(langue, "videos", id),
        image: `${BASE}medias/${video(id)?.affiche}`,
      })),
      donneesLien: url(textes.donneesLien),
      pied: textes.pied.map(url),
    };
  }

  const absentes = prep.fichiersVideos(videos).filter(({ tag, fichier }) => !present(tag, fichier));
  if (obligatoires) for (const { tag, fichier } of absentes) erreurs.push(`vidéo non téléchargée : ${tag}/${fichier}`);
  return { pages: ecrites, medias, videos, accueil, absentes, erreurs: [...new Set(erreurs)] };
}

/** Un fichier de public/videos/, présent et non vide. */
export const presentDans = (dossier) => (tag, fichier) =>
  (fs.statSync(path.join(dossier, tag, fichier), { throwIfNoEntry: false })?.size ?? 0) > 0;

/** Vide les dossiers générés (sauf les vidéos), puis écrit le site dans `sortie`. */
export function ecrire({ pages, medias, videos, accueil }, { sortie = ICI, racine = RACINE } = {}) {
  const contenu = path.join(sortie, "src/content/docs");
  const publies = path.join(sortie, "public/medias");
  const genere = path.join(sortie, "src/genere");
  for (const dossier of [contenu, publies, genere]) {
    fs.rmSync(dossier, { recursive: true, force: true });
    fs.mkdirSync(dossier, { recursive: true });
  }
  const ecrireTexte = (fichier, texte) => {
    fs.mkdirSync(path.dirname(fichier), { recursive: true });
    fs.writeFileSync(fichier, texte);
  };
  for (const [nom, texte] of pages) ecrireTexte(path.join(contenu, nom), texte);
  for (const media of medias) {
    fs.mkdirSync(path.dirname(path.join(publies, media)), { recursive: true });
    fs.copyFileSync(path.join(racine, media), path.join(publies, media));
  }
  fs.copyFileSync(path.join(racine, IMAGES_ACCUEIL.icone), path.join(sortie, "public/icone.png"));
  ecrireTexte(path.join(genere, "accueil.json"), `${JSON.stringify(accueil, null, 2)}\n`);
  ecrireTexte(path.join(sortie, "videos-liste.json"), `${JSON.stringify(videos, null, 2)}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const resultat = calculer({
    present: presentDans(path.join(ICI, "public/videos")),
    obligatoires: process.env.VIDEOS === "obligatoires",
  });
  if (resultat.erreurs.length) {
    console.error(`Préparation arrêtée, ${resultat.erreurs.length} erreur(s) :`);
    for (const erreur of resultat.erreurs) console.error(`  - ${erreur}`);
    process.exit(1);
  }
  ecrire(resultat);
  console.log(`${resultat.pages.size} pages, ${resultat.medias.size} médias, ${resultat.videos.length} vidéos.`);
  if (resultat.absentes.length) {
    console.warn(`${resultat.absentes.length} fichiers vidéo absents ; « npm run videos » les télécharge.`);
  }
}
