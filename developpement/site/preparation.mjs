/**
 * Fonctions de la préparation : découper les guides, réécrire leurs liens,
 * convertir leurs vidéos. Aucune écriture ici (voir preparer.mjs).
 *
 * Le dépôt est lu par un objet `depot` : `lire(chemin)` rend le texte,
 * `genre(chemin)` rend "fichier", "dossier" ou null. Les tests en donnent un
 * faux. Une erreur ne s'arrête pas à la première : tout est noté dans
 * `erreurs`, puis affiché ensemble.
 */
import path from "node:path";
import Slugger from "github-slugger";
import { adresseSite, BASE, GITHUB, GUIDES, MODES, SECTIONS_GUIDE } from "./plan.mjs";

const P = path.posix;
const MEDIA = /\.(webp|png|jpe?g|gif|svg|pdf)$/i;

/** Sommaire et lien de langue : les motifs que la préparation doit trouver. */
const LIEN_LANGUE = /\[(?:English version|Version française)\]\([^()\s]+\)/;
const AVERTISSEMENT_CAPTURES = /^\*\*.*The screenshots still show the French interface.*$/m;

// ---------------------------------------------------------------------------
// Lecture du Markdown

/** Un bloc de code peut s'ouvrir sur la ligne d'une puce ou d'un numéro de liste, mais pas s'y refermer. */
const OUVERTURE = /^[\s>]*(?:(?:[-*+]|\d{1,9}[.)])\s[\s>]*)*(`{3,}|~{3,})(.*)$/;
const FERMETURE = /^[\s>]*(`{3,}|~{3,})\s*$/;

/**
 * Coupe un Markdown en morceaux de texte et de code (blocs ``` et ~~~).
 * `ouvert` marque un bloc jamais refermé, forcément le dernier morceau.
 */
export function morceaux(md) {
  const suite = [];
  let courant = { code: false, lignes: [] };
  let cloture = null;
  const pousser = (code) => {
    if (courant.lignes.length) suite.push(courant);
    courant = { code, lignes: [] };
  };
  for (const ligne of md.split("\n")) {
    const barriere = (cloture ? FERMETURE : OUVERTURE).exec(ligne);
    if (!cloture && barriere && !(barriere[1][0] === "`" && barriere[2].includes("`"))) {
      pousser(true);
      cloture = barriere[1];
      courant.lignes.push(ligne);
    } else if (cloture && barriere && barriere[1][0] === cloture[0] && barriere[1].length >= cloture.length) {
      courant.lignes.push(ligne);
      cloture = null;
      pousser(false);
    } else {
      courant.lignes.push(ligne);
    }
  }
  if (courant.lignes.length) suite.push({ ...courant, ouvert: cloture !== null });
  return suite.map(({ code, lignes, ouvert = false }) => ({ code, texte: lignes.join("\n"), ouvert }));
}

/** La ligne, comptée à partir de 1, où s'ouvre un bloc de code jamais refermé, ou null. */
export function blocOuvert(md) {
  const dernier = morceaux(md).at(-1);
  return dernier?.ouvert ? md.split("\n").length - dernier.texte.split("\n").length + 1 : null;
}

/** Applique `f` au texte, jamais aux blocs de code. */
export function horsBlocs(md, f) {
  return morceaux(md)
    .map((m) => (m.code ? m.texte : f(m.texte)))
    .join("\n");
}

/** Le texte lu d'un titre : sans code, lien, gras ni italique. */
export function texteTitre(brut) {
  return brut
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/`/g, "")
    .replace(/\*+/g, "")
    .trim();
}

/** Les titres d'un Markdown, avec leur ancre de GitHub. */
export function titres(md) {
  const slugs = new Slugger();
  const trouves = [];
  let numero = 0;
  for (const { code, texte } of morceaux(md)) {
    for (const ligne of texte.split("\n")) {
      const m = !code && /^(#{1,6})\s+(.+?)\s*#*$/.exec(ligne);
      if (m) {
        const lu = texteTitre(m[2]);
        trouves.push({ ligne: numero, niveau: m[1].length, texte: lu, ancre: slugs.slug(lu) });
      }
      numero += 1;
    }
  }
  return trouves;
}

/**
 * Découpe un guide à ses titres de niveau 2, qui doivent être exactement
 * numérotés de 1 à `attendues`.
 */
export function decouper(md, attendues = SECTIONS_GUIDE.length) {
  const lignes = md.split("\n");
  const tous = titres(md);
  const h2 = tous.filter((t) => t.niveau === 2);
  const numeros = h2.map((t) => Number(/^(\d+)\. /.exec(t.texte)?.[1] ?? NaN));
  const voulus = Array.from({ length: attendues }, (_, i) => i + 1);
  if (numeros.join() !== voulus.join()) {
    throw new Error(
      `sections attendues : 1 à ${attendues} ; trouvées : ${h2.map((t) => `« ${t.texte} »`).join(", ") || "aucune"}`,
    );
  }
  return {
    tete: lignes.slice(0, h2[0].ligne).join("\n"),
    sections: h2.map((h, i) => {
      const fin = h2[i + 1]?.ligne ?? lignes.length;
      return {
        numero: numeros[i],
        titre: h.texte.replace(/^\d+\. /, ""),
        ancre: h.ancre,
        titres: tous.filter((t) => t.ligne > h.ligne && t.ligne < fin),
        md: lignes.slice(h.ligne + 1, fin).join("\n").trim(),
      };
    }),
  };
}

/**
 * Le titre d'une section devient celui de la page : ses sous-titres montent
 * d'un niveau (### devient ##). Leur texte et leur ancre ne changent pas.
 */
export function monterTitres(md) {
  return horsBlocs(md, (t) => t.replace(/^#(#{2,5}\s)/gm, "$1"));
}

// ---------------------------------------------------------------------------
// Nettoyage

function retirer(md, motif, nom) {
  if (!motif.test(md)) throw new Error(`motif introuvable : ${nom}`);
  return md.replace(motif, "");
}

const sansCommentaires = (md) => horsBlocs(md, (t) => t.replace(/<!--[\s\S]*?-->\n?/g, ""));

/** Sépare le titre de niveau 1, obligatoire et en tête, du reste. */
function separerTitre(md) {
  const propre = sansCommentaires(md).trim();
  const m = /^#\s+(.+)\n/.exec(propre);
  if (!m) throw new Error("titre de niveau 1 introuvable en tête du fichier");
  return { titre: texteTitre(m[1]), md: propre.slice(m[0].length).trim() };
}

/** Un mode opératoire ou leur liste : sans titre ni lien de langue. */
export function nettoyerMode(md) {
  const { titre, md: corps } = separerTitre(md);
  return {
    titre,
    md: retirer(corps, new RegExp(`^${LIEN_LANGUE.source} · `), "lien vers l'autre langue").trim(),
  };
}

/** Le guide des assistants : sans titre, ligne de liens en tête ni sommaire. */
export function nettoyerAssistants(md) {
  let { titre, md: corps } = separerTitre(md);
  corps = retirer(corps, new RegExp(`^${LIEN_LANGUE.source} · \\[[^\\]]+\\]\\([^()\\s]+\\)\\n`), "ligne de liens en tête");
  corps = retirer(corps, /^\*\*(?:Sommaire|Contents)\*\*\n\n(?:\d+\. .*\n)+/m, "sommaire");
  return { titre, md: corps.trim() };
}

export function nettoyerJournal(md) {
  return separerTitre(md);
}

/** L'avertissement anglais « captures en français », pris en tête du guide. */
export function avertissementCaptures(tete) {
  const m = AVERTISSEMENT_CAPTURES.exec(tete);
  if (!m) throw new Error("motif introuvable : avertissement sur les captures en français");
  return m[0];
}

/** Le premier paragraphe de texte, en une description sans Markdown. */
export function premierParagraphe(md) {
  for (const bloc of md.split(/\n\s*\n/)) {
    const texte = bloc.trim();
    if (/^(?:[#>|!<-]|\[|\*\*|\d+\. )/.test(texte) || /^[^\n]*\]\([^)]*\.md/.test(texte)) continue;
    return texteTitre(texte.replace(/\s+/g, " "));
  }
  return "";
}

// ---------------------------------------------------------------------------
// Vidéos

const VIDEO = new RegExp(
  `^${GITHUB.replaceAll(".", "\\.")}/releases/download/(v\\d+\\.\\d+\\.\\d+)/([a-z0-9-]+)-(fr|en)\\.(mp4|vtt)$`,
);
export const NOM_FICHIER = /^[a-z0-9-]+-(?:fr|en)\.(?:mp4|vtt)$/;
export const NOM_TAG = /^v\d+\.\d+\.\d+$/;

const TITRE_VIDEO = /^(?:Vidéo|Video) \(([^)]+)\) ?: (.+)$/;
const LIEN_IMAGE = /\[!\[([^\]]*)\]\(([^()\s]+)\)\]\(([^()\s]+)\)/g;
const LIEN_TEXTE = /(?<!!)\[([^\][]*)\]\(([^()\s]+)\)/g;

const TITRES_GENERAUX = {
  presentation: { fr: "La présentation", en: "The presentation" },
  accroche: { fr: "L'accroche", en: "The teaser" },
};
/** La présentation et l'accroche n'ont pas d'image fixe : deux captures du guide. */
const AFFICHES_GENERALES = {
  presentation: "docs/guide/images/01-01-vue-globale.webp",
  accroche: "docs/guide/images/01-02-tablette-carte.webp",
};

const majuscule = (texte) => texte.charAt(0).toUpperCase() + texte.slice(1);

function groupeVideo(id) {
  if (id in TITRES_GENERAUX) return id;
  return { clip: "clip", mode: "mode" }[id.split("-")[0]] ?? null;
}

/**
 * La liste des vidéos, tirée des liens des documents (analyse 4.5). `pages`
 * est l'index des pages : il donne la page et l'ancre où chaque clip est cité.
 */
export function listerVideos(sources, depot, index, erreurs) {
  const videos = new Map();
  const vtts = new Map();
  for (const source of sources) {
    const md = depot.lire(source);
    let ancre = "";
    const noter = (url, texte, affiche) => {
      const m = VIDEO.exec(url);
      if (!m) return;
      const [, tag, id, langue, extension] = m;
      const fichier = `${id}-${langue}.${extension}`;
      if (extension === "vtt") {
        vtts.set(fichier, { tag, source });
        return;
      }
      const groupe = groupeVideo(id);
      if (!groupe) {
        erreurs.push(`${source} : vidéo d'un genre inconnu : ${fichier}`);
        return;
      }
      const video = videos.get(fichier) ?? { fichier, id, tag, langue, groupe };
      if (video.tag !== tag) erreurs.push(`${source} : ${fichier} est cité avec deux tags, ${video.tag} et ${tag}`);
      if (groupe in TITRES_GENERAUX) {
        video.titre = TITRES_GENERAUX[groupe][langue];
        video.affiche = AFFICHES_GENERALES[groupe];
        video.duree ??= /\((\d+ (?:s|min))\)$/.exec(texte)?.[1];
      } else if (affiche) {
        const t = TITRE_VIDEO.exec(texte);
        if (!t) erreurs.push(`${source} : texte de vidéo inattendu : « ${texte} »`);
        else {
          video.duree = t[1];
          video.titre = majuscule(t[2]);
          video.affiche = P.join(P.dirname(source), affiche);
          const page = index.page(source, ancre);
          video.page = page ? adresseSite(page.langue, page.adresse, page.ancre).slice(BASE.length - 1) : undefined;
        }
      }
      videos.set(fichier, video);
    };
    const parLigne = titres(md);
    let numero = 0;
    for (const { code, texte } of morceaux(md)) {
      for (const ligne of texte.split("\n")) {
        const titre = parLigne.find((t) => t.ligne === numero);
        if (titre) ancre = titre.ancre;
        numero += 1;
        if (code) continue;
        for (const [, alt, affiche, url] of ligne.matchAll(LIEN_IMAGE)) noter(url, alt, affiche);
        for (const [, texteLien, url] of ligne.matchAll(LIEN_TEXTE)) noter(url, texteLien, null);
      }
    }
  }

  for (const video of videos.values()) {
    const vtt = video.fichier.replace(/mp4$/, "vtt");
    const trouve = vtts.get(vtt);
    video.vtt = trouve ? vtt : null;
    if (trouve && trouve.tag !== video.tag) erreurs.push(`${trouve.source} : ${vtt} n'a pas le tag de sa vidéo`);
    if (video.groupe === "mode" && !trouve) erreurs.push(`${video.fichier} : pas de sous-titres VTT cités`);
    for (const champ of ["titre", "duree", "affiche"]) {
      if (!video[champ]) erreurs.push(`${video.fichier} : pas de ${champ} dans les documents`);
    }
    vtts.delete(vtt);
  }
  for (const [vtt, { source }] of vtts) erreurs.push(`${source} : ${vtt} n'a pas de vidéo`);

  const liste = [...videos.values()];
  const noms = (langue) => new Set(liste.filter((v) => v.langue === langue).map((v) => v.id));
  for (const [une, autre] of [["fr", "en"], ["en", "fr"]]) {
    for (const id of noms(une).difference(noms(autre))) erreurs.push(`vidéo ${id} : présente en ${une}, absente en ${autre}`);
  }
  const rangs = ["presentation", "accroche", "clip", "mode"];
  const rang = (v) => [rangs.indexOf(v.groupe), v.id.startsWith("mode-enfants") ? 1 : 0];
  return liste.sort((a, b) => {
    const [ga, ea] = rang(a);
    const [gb, eb] = rang(b);
    // Les clips gardent l'ordre du guide ; les modes suivent leur numéro.
    const parNom = a.groupe === "mode" ? a.id.localeCompare(b.id) : 0;
    return a.langue.localeCompare(b.langue) * -1 || ga - gb || ea - eb || parNom;
  });
}

const echapper = (texte) =>
  texte.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

const TEXTES_VIDEO = {
  fr: { video: (d, t) => `Vidéo (${d}) : ${t}`, telecharger: (d) => `Télécharger la vidéo (${d})`, piste: "Français" },
  en: { video: (d, t) => `Video (${d}): ${t}`, telecharger: (d) => `Download the video (${d})`, piste: "English" },
};

export const adresseRelease = (tag, fichier) => `${GITHUB}/releases/download/${tag}/${fichier}`;
export const adresseVideo = (tag, fichier) => `${BASE}videos/${tag}/${fichier}`;

/**
 * Le lecteur d'une vidéo, ou son image fixe et un lien si le MP4 n'a pas été
 * téléchargé. `present(tag, fichier)` dit si un fichier est dans public/videos.
 */
export function htmlVideo(video, present) {
  const textes = TEXTES_VIDEO[video.langue];
  const nom = echapper(textes.video(video.duree, video.titre));
  const affiche = `${BASE}medias/${video.affiche}`;
  if (!present(video.tag, video.fichier)) {
    return [
      '<div class="kf-video kf-video-absente">',
      `<img src="${affiche}" alt="${nom}">`,
      `<a href="${adresseRelease(video.tag, video.fichier)}">${textes.telecharger(video.duree)}</a>`,
      "</div>",
    ].join("\n");
  }
  return [
    '<div class="kf-video">',
    `<video controls preload="none" playsinline width="1280" height="720" poster="${affiche}" aria-label="${nom}">`,
    `<source src="${adresseVideo(video.tag, video.fichier)}" type="video/mp4">`,
    ...(video.vtt && present(video.tag, video.vtt)
      ? [`<track kind="captions" srclang="${video.langue}" label="${textes.piste}" src="${adresseVideo(video.tag, video.vtt)}">`]
      : []),
    "</video>",
    "</div>",
  ].join("\n");
}

/** Les fichiers attendus dans public/videos : `tag/fichier`. */
export function fichiersVideos(videos) {
  return videos.flatMap((v) => [v.fichier, v.vtt].filter(Boolean).map((f) => ({ tag: v.tag, fichier: f })));
}

// ---------------------------------------------------------------------------
// Index des pages et liens

/**
 * Où mène chaque fichier publié, et chacune de ses ancres. Une page découpée
 * recompte ses ancres : « -1 » d'un titre répété peut disparaître.
 */
export function indexer(pages, depot) {
  const fichiers = new Map();
  for (const source of new Set(pages.map((p) => p.source).filter(Boolean))) {
    const md = depot.lire(source);
    const page = pages.find((p) => p.source === source);
    const ancres = new Map();
    const sections = new Map();
    if (page.type === "guide") {
      for (const s of decouper(md).sections) {
        const { adresse } = SECTIONS_GUIDE.find((x) => x.numero === s.numero);
        const vers = adresse === null ? "assistants" : adresse;
        const slugs = new Slugger();
        ancres.set(s.ancre, { adresse: vers, ancre: "" });
        sections.set(String(s.numero), ancres.get(s.ancre));
        for (const t of s.titres) {
          ancres.set(t.ancre, { adresse: vers, ancre: adresse === null ? "" : slugs.slug(t.texte) });
          const numero = /^(\d+\.\d+) /.exec(t.texte)?.[1];
          if (numero) sections.set(numero, ancres.get(t.ancre));
        }
      }
      ancres.set("", { adresse: SECTIONS_GUIDE[0].adresse, ancre: "" });
    } else {
      const slugs = new Slugger();
      for (const t of titres(md)) {
        // Le titre de niveau 1 devient celui de la page : il n'a plus d'ancre.
        const enTete = t.niveau === 1;
        ancres.set(t.ancre, { adresse: page.adresse, ancre: enTete ? "" : slugs.slug(t.texte) });
      }
      ancres.set("", { adresse: page.adresse, ancre: "" });
    }
    // Le journal est partagé par les deux langues : il n'en a pas une à lui.
    const langues = new Set(pages.filter((p) => p.source === source).map((p) => p.langue));
    const langue = langues.size > 1 ? null : page.langue;
    fichiers.set(source, { langue, ancres, sections });
  }
  return {
    fichiers,
    /** La page et l'ancre d'un titre d'un fichier publié, ou null. */
    page(source, ancre) {
      const fichier = fichiers.get(source);
      const cible = fichier?.ancres.get(ancre) ?? fichier?.ancres.get("");
      return cible ? { langue: fichier.langue, ...cible } : null;
    },
  };
}

/**
 * Traduit une cible de lien du dépôt en adresse du site ou de GitHub.
 * `contexte` : { source, langue }. Rend null, après avoir noté l'erreur, si la
 * cible n'existe pas.
 */
export function resoudre(cible, contexte, { index, depot, videos, present, medias, erreurs }) {
  const refuser = (raison) => {
    erreurs.push(`${contexte.source} : ${raison} : ${cible}`);
    return null;
  };
  const video = VIDEO.exec(cible);
  if (video) {
    const [, tag, id, langue, extension] = video;
    const fichier = `${id}-${langue}.${extension}`;
    if (langue !== contexte.langue) return refuser("vidéo de l'autre langue");
    if (extension === "vtt") return present(tag, fichier) ? adresseVideo(tag, fichier) : cible;
    if (!videos.some((v) => v.fichier === fichier)) return refuser("vidéo absente de la liste");
    return adresseSite(langue, "videos", id);
  }
  if (/^(?:https?:|mailto:)/.test(cible)) return cible;
  if (/^[a-z][a-z0-9+.-]*:|^\//i.test(cible)) return refuser("lien d'un genre inattendu");

  const [chemin, brute = ""] = cible.split("#");
  const ancre = decodeURIComponent(brute);
  const fichier = chemin ? P.normalize(P.join(P.dirname(contexte.source), decodeURIComponent(chemin))) : contexte.source;
  if (fichier.startsWith("..")) return refuser("cible hors du dépôt");

  // L'accueil bilingue des modes n'est pas publié : la liste de la même langue.
  if (fichier === `${MODES}/README.md`) return adresseSite(contexte.langue, "pas-a-pas");

  const publie = index.fichiers.get(fichier);
  if (publie) {
    // Le journal, commun aux deux langues, cite les guides de l'une et de l'autre.
    const autre = publie.langue && publie.langue !== contexte.langue;
    if (autre && contexte.type !== "journal") return refuser("lien vers l'autre langue");
    const page = publie.ancres.get(ancre);
    if (!page) return refuser("ancre introuvable");
    return adresseSite(publie.langue ?? contexte.langue, page.adresse, page.ancre);
  }

  const genre = depot.genre(fichier);
  if (!genre) return refuser("fichier introuvable");
  if (genre === "fichier" && MEDIA.test(fichier)) {
    medias.add(fichier);
    return `${BASE}medias/${encodeURI(fichier)}`;
  }
  if (ancre) {
    if (!fichier.endsWith(".md")) return refuser("ancre dans un fichier qui n'est pas du Markdown");
    if (!titres(depot.lire(fichier)).some((t) => t.ancre === ancre)) return refuser("ancre introuvable");
  }
  const vue = genre === "dossier" ? "tree" : "blob";
  return `${GITHUB}/${vue}/main/${encodeURI(fichier.replace(/\/$/, ""))}${ancre ? `#${encodeURIComponent(ancre)}` : ""}`;
}

const BADGE = /\[!\[([^\]]*)\]\(https:\/\/my\.home-assistant\.io\/badges\/[^()\s]+\)\]\((https:\/\/my\.home-assistant\.io\/[^()\s]+)\)/g;
const LIENS_COMPLETS = /\[!\[[^\]]*\]\([^()]*\)\]\([^()]*\)|!?\[[^\][]*\]\([^()]*\)|<[^>]+>/g;
const RENVOI = /\b([Ss]ection) (\d+(?:\.\d+)?)(?![\d.]*\d)/g;

/** Met de côté ce que `motif` trouve, applique `f`, puis remet tout en place. */
function proteger(texte, motif, f, marque) {
  const gardes = [];
  const cache = texte.replace(motif, (m) => `${marque}${gardes.push(m) - 1}${marque}`);
  return f(cache).replace(new RegExp(`${marque}(\\d+)${marque}`, "g"), (_, i) => gardes[Number(i)]);
}

/** Réécrit les liens, images et vidéos d'une page. */
export function reecrire(md, contexte, outils) {
  const { index, videos, present, erreurs } = outils;
  const lien = (cible) => resoudre(cible, contexte, outils) ?? cible;
  const image = (cible) => {
    if (/^https?:/.test(cible)) {
      erreurs.push(`${contexte.source} : image chargée d'un autre site : ${cible}`);
      return cible;
    }
    return lien(cible);
  };

  const ligne = (brute) => {
    // Une vidéo, seule sur sa ligne : le lecteur.
    const seule = /^\s*\[!\[[^\]]*\]\([^()\s]+\)\]\(([^()\s]+\.mp4)\)\s*$/.exec(brute);
    const trouvee = seule && VIDEO.exec(seule[1]);
    if (trouvee) {
      const video = videos.find((v) => v.fichier === `${trouvee[2]}-${trouvee[3]}.mp4`);
      if (video?.affiche && video.langue === contexte.langue) {
        outils.medias.add(video.affiche);
        return htmlVideo(video, present);
      }
      erreurs.push(`${contexte.source} : vidéo inconnue ou de l'autre langue : ${seule[1]}`);
      return brute;
    }
    // Le code en ligne ne bouge pas.
    return proteger(brute, /(`+)(?!`).*?(?<!`)\1(?!`)/g, (texte) => {
      let t = texte.replace(BADGE, (_, alt, url) => `[${alt.replace(/\.$/, "")}](${url})`);
      if (/^\s*\[[^\]]+\]:\s/.test(t)) erreurs.push(`${contexte.source} : lien par référence non pris en charge : ${t.trim()}`);
      let lus = 0;
      t = t.replace(/(!?)\[([^\][]*)\]\(([^()\s]+)\)/g, (_, img, nom, url) => {
        lus += 1;
        // Une image déjà réécrite peut être le contenu d'un lien (plus bas).
        return `${img}\u0001${nom}\u0002(${img ? image(url) : lien(url)})`;
      });
      t = t.replace(/\[(!\u0001[^\u0002]*\u0002\([^()]*\))\]\(([^()\s]+)\)/g, (_, dedans, url) => {
        lus += 1;
        return `[${dedans}](${lien(url)})`;
      });
      t = t.replaceAll("\u0001", "[").replaceAll("\u0002", "]");
      if (lus !== (t.match(/\]\(/g) ?? []).length) {
        erreurs.push(`${contexte.source} : lien illisible : ${brute.trim().slice(0, 120)}`);
      }
      t = t.replace(/(<img\b[^>]*?\bsrc=")([^"]+)(")/g, (_, a, url, b) => a + image(url) + b);
      t = t.replace(/(<a\b[^>]*?\bhref=")([^"]+)(")/g, (_, a, url, b) => a + lien(url) + b);
      if (contexte.type !== "guide" || /^#{1,6}\s/.test(t)) return t;
      return proteger(t, LIENS_COMPLETS, (reste) =>
        reste.replace(RENVOI, (renvoi, _, numero) => {
          const page = index.fichiers.get(GUIDES[contexte.langue]).sections.get(numero);
          if (!page) {
            erreurs.push(`${contexte.source} : renvoi vers une section introuvable : ${renvoi}`);
            return renvoi;
          }
          return `[${renvoi}](${adresseSite(contexte.langue, page.adresse, page.ancre)})`;
        }),
        "\u0004",
      );
    }, "\u0003");
  };
  return horsBlocs(md, (texte) => texte.split("\n").map(ligne).join("\n"));
}

// ---------------------------------------------------------------------------
// Écriture d'une page

/** Une page Markdown avec l'en-tête attendu par Starlight (JSON, permis en YAML). */
export function ecrirePage(donnees, md = "") {
  const lignes = Object.entries(donnees)
    .filter(([, v]) => v !== undefined && v !== "")
    .map(([cle, valeur]) => `${cle}: ${JSON.stringify(valeur)}`);
  return `---\n${lignes.join("\n")}\n---\n${md ? `\n${md.trim()}\n` : ""}`;
}

const TEXTES_PAGE_VIDEOS = {
  fr: {
    intro: "Chaque vidéo se lit ici, sans quitter le site. Aucune ne démarre seule.",
    clips: "Une fonction, un clip",
    parents: "Pas à pas, pour les parents",
    enfants: "Pas à pas, pour les enfants",
    clip: "Lire la page du guide",
    mode: "Voir les étapes en images",
  },
  en: {
    intro: "Each video plays here, without leaving the site. None starts on its own.",
    clips: "One feature, one clip",
    parents: "Step by step, for parents",
    enfants: "Step by step, for children",
    clip: "Read the guide page",
    mode: "See the steps in pictures",
  },
};

/** La page « Toutes les vidéos » d'une langue. */
export function pageVideos(videos, langue, present) {
  const textes = TEXTES_PAGE_VIDEOS[langue];
  const siennes = videos.filter((v) => v.langue === langue);
  const carte = (v, niveau) =>
    [
      '<section class="kf-carte-video">',
      `<h${niveau} id="${v.id}">${echapper(v.titre)}</h${niveau}>`,
      htmlVideo(v, present),
      `<p>${v.duree}${v.page ? ` · <a href="${BASE.slice(0, -1)}${v.page}">${textes[v.groupe]}<span class="sr-only">, ${echapper(v.titre)}</span></a>` : ""}</p>`,
      "</section>",
    ].join("\n");
  const grille = (liste, niveau = 3) => `<div class="kf-grille-videos">\n${liste.map((v) => carte(v, niveau)).join("\n")}\n</div>`;
  const de = (f) => siennes.filter(f);
  return [
    textes.intro,
    grille(de((v) => v.groupe in TITRES_GENERAUX), 2),
    `## ${textes.clips}`,
    grille(de((v) => v.groupe === "clip")),
    `## ${textes.parents}`,
    grille(de((v) => v.id.startsWith("mode-parents-"))),
    `## ${textes.enfants}`,
    grille(de((v) => v.id.startsWith("mode-enfants-"))),
  ].join("\n\n");
}
