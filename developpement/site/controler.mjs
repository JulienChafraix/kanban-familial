/**
 * Contrôle le site construit : pages attendues, liens et ancres, ressources
 * extérieures, textes de remplacement, vidéos et taille.
 *
 *   node controler.mjs   lit dist/ et videos-liste.json
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BASE, listerPages, SITE } from "./plan.mjs";
import { fichiersVideos } from "./preparation.mjs";

const ICI = path.dirname(fileURLToPath(import.meta.url));
/** GitHub Pages accepte 1 Go ; on veut être averti bien avant. */
export const TAILLE_MAX = 300 * 1024 * 1024;

const ENTITES = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">" };
const decoder = (texte) =>
  texte
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(Number.parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&(amp|quot|apos|lt|gt);/g, (_, n) => ENTITES[n]);

/** Les balises d'une page, avec leurs attributs. Le contenu des scripts est ignoré. */
export function balises(html) {
  const propre = html.replace(/<!--[\s\S]*?-->/g, "").replace(/(<(script|style)\b[^>]*>)[\s\S]*?<\/\2>/gi, "$1</$2>");
  return [...propre.matchAll(/<([a-z][a-z0-9-]*)((?:\s+[^\s=>"'/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*\/?>/gi)].map(
    ([, nom, attributs]) => ({
      nom: nom.toLowerCase(),
      attributs: Object.fromEntries(
        [...attributs.matchAll(/([^\s=>"'/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)].map(([, cle, a, b, c]) => [
          cle.toLowerCase(),
          decoder(a ?? b ?? c ?? ""),
        ]),
      ),
    }),
  );
}

/** Le contenu des balises <style> d'une page, hors commentaires et scripts. */
export function styles(html) {
  return [...html.matchAll(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>([\s\S]*?)<\/\1>/gi)]
    .filter(([, nom]) => nom?.toLowerCase() === "style")
    .map(([, , css]) => css);
}

/** Une feuille de style qui charge une ressource d'un autre site. */
const CSS_EXTERIEUR = /(?:url\(\s*|@import\s*)["']?(?:https?:)?\/\//i;

/** Les attributs qui font charger une ressource dès l'affichage de la page. */
const CHARGES = {
  script: ["src"],
  img: ["src", "srcset"],
  video: ["src", "poster"],
  audio: ["src"],
  source: ["src", "srcset"],
  track: ["src"],
  iframe: ["src"],
  embed: ["src"],
  object: ["data"],
};
const RELS_CHARGES = /\b(?:stylesheet|icon|preload|modulepreload|prefetch|preconnect|dns-prefetch|manifest)\b/i;
const EXTERIEUR = /^(?:[a-z]+:)?\/\//i;

const adresses = (cle, valeur) =>
  cle === "srcset" ? valeur.split(",").map((v) => v.trim().split(/\s+/)[0]) : [valeur];

function fichiersDe(dossier) {
  return fs
    .readdirSync(dossier, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => path.relative(dossier, path.join(e.parentPath, e.name)).replaceAll("\\", "/"));
}

/** Rend { erreurs, pages, liens, taille }. */
export function controler({ dist, pages, videos, obligatoires = false, tailleMax = TAILLE_MAX }) {
  const erreurs = [];
  const fichiers = new Set(fichiersDe(dist));
  const htmls = [...fichiers].filter((f) => f.endsWith(".html"));
  const textes = new Map(htmls.map((f) => [f, fs.readFileSync(path.join(dist, f), "utf8")]));
  const lus = new Map([...textes].map(([f, html]) => [f, balises(html)]));
  const ids = new Map([...lus].map(([f, liste]) => [f, new Set(liste.map((b) => b.attributs.id).filter(Boolean))]));

  // Les pages attendues, et elles seules.
  const attendues = new Map(
    pages.map((p) => [path.posix.join(p.langue === "en" ? "en" : "", p.adresse, "index.html"), p]),
  );
  for (const [fichier, page] of attendues) {
    const liste = lus.get(fichier);
    if (!liste) {
      erreurs.push(`page manquante : ${fichier}`);
      continue;
    }
    // Starlight marque un repli : la page est en anglais, son contenu en français.
    const langue = liste.find((b) => b.nom === "html")?.attributs.lang;
    const contenu = liste.find((b) => b.nom === "main")?.attributs.lang;
    if (langue !== page.langue) erreurs.push(`${fichier} : langue ${langue}, attendue ${page.langue}`);
    const repli = contenu !== langue;
    if (repli && !page.repli) erreurs.push(`${fichier} : page de repli inattendue, la traduction manque`);
    if (!repli && page.repli) erreurs.push(`${fichier} : repli attendu, absent`);
  }
  if (!fichiers.has("404.html")) erreurs.push("page manquante : 404.html");
  for (const f of htmls) if (f !== "404.html" && !attendues.has(f)) erreurs.push(`page inattendue : ${f}`);

  // Liens, ancres, ressources.
  let liens = 0;
  const verifier = (depuis, brute) => {
    let url = brute;
    if (url.startsWith(SITE + BASE)) url = url.slice(SITE.length);
    if (EXTERIEUR.test(url) || /^(?:mailto|data|tel):/i.test(url)) return;
    liens += 1;
    const [chemin, ancre = ""] = url.split("#");
    let cible = depuis;
    if (chemin) {
      if (!chemin.startsWith(BASE)) {
        erreurs.push(`${depuis} : adresse hors de ${BASE} : ${brute}`);
        return;
      }
      cible = decodeURIComponent(chemin.slice(BASE.length).split("?")[0]);
      if (cible === "" || cible.endsWith("/")) cible += "index.html";
    }
    if (!fichiers.has(cible)) {
      erreurs.push(`${depuis} : cible introuvable : ${brute}`);
    } else if (ancre && ids.has(cible) && !ids.get(cible).has(decodeURIComponent(ancre))) {
      erreurs.push(`${depuis} : ancre introuvable : ${brute}`);
    }
  };
  for (const [fichier, liste] of lus) {
    for (const { nom, attributs } of liste) {
      const charges = CHARGES[nom] ?? (nom === "link" && RELS_CHARGES.test(attributs.rel ?? "") ? ["href"] : []);
      for (const cle of charges) {
        if (!attributs[cle]) continue;
        for (const url of adresses(cle, attributs[cle])) {
          if (EXTERIEUR.test(url)) erreurs.push(`${fichier} : ressource chargée d'un autre site : ${url}`);
          else verifier(fichier, url);
        }
      }
      if (["a", "link", "area"].includes(nom) && attributs.href && !charges.length) verifier(fichier, attributs.href);
      if (nom === "img" && !("alt" in attributs)) erreurs.push(`${fichier} : image sans attribut alt : ${attributs.src}`);
      if (/url\(\s*["']?(?:https?:)?\/\//i.test(attributs.style ?? "")) {
        erreurs.push(`${fichier} : style qui charge une ressource d'un autre site`);
      }
    }
  }
  for (const [f, html] of textes) {
    if (styles(html).some((css) => CSS_EXTERIEUR.test(css))) {
      erreurs.push(`${f} : balise <style> qui charge une ressource d'un autre site`);
    }
  }
  for (const f of fichiers) {
    if (!f.endsWith(".css")) continue;
    if (CSS_EXTERIEUR.test(fs.readFileSync(path.join(dist, f), "utf8"))) {
      erreurs.push(`${f} : feuille de style qui charge une ressource d'un autre site`);
    }
  }

  // Vidéos et sous-titres : les fichiers sont là, et chaque MP4 a son lecteur.
  if (obligatoires) {
    const lues = new Set(
      [...lus.values()].flat().filter((b) => ["video", "source"].includes(b.nom)).map((b) => b.attributs.src),
    );
    for (const { tag, fichier } of fichiersVideos(videos)) {
      const f = `videos/${tag}/${fichier}`;
      if (!fichiers.has(f) || fs.statSync(path.join(dist, f)).size === 0) erreurs.push(`vidéo manquante : ${f}`);
      else if (f.endsWith(".mp4") && !lues.has(BASE + f)) erreurs.push(`vidéo sans lecteur, sur aucune page : ${f}`);
    }
  }

  const taille = [...fichiers].reduce((total, f) => total + fs.statSync(path.join(dist, f)).size, 0);
  if (taille > tailleMax) {
    erreurs.push(`site trop lourd : ${enMo(taille)} Mo, limite ${enMo(tailleMax)} Mo`);
  }
  return { erreurs: [...new Set(erreurs)], pages: htmls.length, liens, taille };
}

const enMo = (octets) => (octets / 1024 / 1024).toFixed(1);

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const resultat = controler({
    dist: path.join(ICI, "dist"),
    pages: listerPages(),
    videos: JSON.parse(fs.readFileSync(path.join(ICI, "videos-liste.json"), "utf8")),
    obligatoires: process.env.VIDEOS === "obligatoires",
  });
  console.log(`${resultat.pages} pages, ${resultat.liens} liens internes, ${enMo(resultat.taille)} Mo.`);
  if (resultat.erreurs.length) {
    console.error(`Contrôle refusé, ${resultat.erreurs.length} erreur(s) :`);
    for (const erreur of resultat.erreurs.slice(0, 100)) console.error(`  - ${erreur}`);
    process.exit(1);
  }
  console.log("Contrôle réussi.");
}
