/** Tests de la préparation (analyse P4-d, section 5) : `npm test`. */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { BASE, listerModes, listerPages, RACINE } from "../plan.mjs";
import * as prep from "../preparation.mjs";
import { calculer, ecrire } from "../preparer.mjs";
import { TEXTES_ACCUEIL } from "../src/composants/textes-accueil.mjs";
import { telecharger } from "../telecharger.mjs";

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RELEASE = "https://github.com/JulienChafraix/kanban-familial/releases/download";
const FR = "docs/guide/guide-utilisateur.md";
const EN = "docs/guide/user-guide.md";

/** Un petit dépôt : deux guides de dix sections, un autre document, des images. */
function fauxDepot(ajouts = {}) {
  const guide = (sections) =>
    `# Guide\n\nTête.\n\n${Array.from({ length: 10 }, (_, i) => `## ${i + 1}. Partie ${i + 1}\n\n${sections[i + 1] ?? "Texte."}`).join("\n\n")}\n`;
  const fichiers = {
    [FR]: guide({ 4: "### 4.1 Les vues\n\nVues.\n\n### 4.2 Détail\n\nA.", 8: "### 8.4 Les notifications\n\nN.", 10: "### 10.1 Activer\n\nA." }),
    [EN]: guide({ 4: "### 4.1 Views\n\nV." }),
    "docs/guide/assistants.md": "# Assistants\n\n## Claude\n\nC.\n",
    "docs/guide/assistants-en.md": "# Assistants\n\n## Claude\n\nC.\n",
    "docs/modes-operatoires/fr/README.md": "# Modes\n",
    "docs/modes-operatoires/en/README.md": "# Modes\n",
    "CHANGELOG.md": "# Journal\n\n## [1.0.0]\n",
    "README.md": "# Dépôt\n\n## Désinstallation\n",
    "docs/guide/images/a.webp": "",
    LICENSE: "MIT",
    ...ajouts,
  };
  return {
    lire: (f) => fichiers[f],
    genre: (f) => (f in fichiers ? "fichier" : Object.keys(fichiers).some((x) => x.startsWith(`${f}/`)) ? "dossier" : null),
  };
}

function reecrire(md, { source = FR, langue = "fr", type = "guide", videos = [], present = () => false, ajouts } = {}) {
  const depot = fauxDepot(ajouts);
  const erreurs = [];
  const medias = new Set();
  const index = prep.indexer(listerPages([]), depot);
  const texte = prep.reecrire(md, { source, langue, type }, { index, depot, videos, present, medias, erreurs });
  return { texte, erreurs, medias };
}

describe("découpage (CA3)", () => {
  const guide = [
    "# Guide",
    "",
    "## 1. Un",
    "",
    "```yaml",
    "## 2. pas un titre",
    "```",
    "",
    "~~~",
    "# non plus",
    "```",
    "## 3. ni ici",
    "~~~",
    "",
    "### 1.1 Détail",
    "",
    "## 2. Deux `code` et [lien](x.md)",
    "",
    "Fin.",
  ].join("\n");

  test("coupe aux titres de niveau 2, hors blocs de code", () => {
    const { sections } = prep.decouper(guide, 2);
    assert.deepEqual(sections.map((s) => s.titre), ["Un", "Deux code et lien"]);
    assert.match(sections[0].md, /## 2\. pas un titre/);
    assert.match(sections[0].md, /## 3\. ni ici/);
    assert.deepEqual(sections[0].titres.map((t) => t.texte), ["1.1 Détail"]);
    assert.equal(sections[1].md, "Fin.");
  });

  test("refuse une section manquante, ou de trop", () => {
    assert.throws(() => prep.decouper(guide, 3), /sections attendues : 1 à 3/);
    assert.throws(() => prep.decouper(guide, 1), /sections attendues : 1 à 1/);
    assert.throws(() => prep.decouper("# Rien", 1), /aucune/);
  });

  test("les ancres suivent celles de GitHub, doublons compris", () => {
    const ancres = prep.titres("## L'été : « oui »\n\n## Même\n\n## Même").map((t) => t.ancre);
    assert.deepEqual(ancres, ["lété---oui-", "même", "même-1"]);
  });

  test("les sous-titres montent d'un niveau, sauf dans le code", () => {
    assert.equal(prep.monterTitres("### 4.1 A\n```\n### b\n```\n#### C"), "## 4.1 A\n```\n### b\n```\n### C");
  });
});

describe("blocs de code dans une liste", () => {
  for (const puce of ["- ", "* ", "+ ", "1. ", "12) ", "> - ", "- 1. ", "-   "]) {
    test(`ouvert sur la ligne d'une puce : « ${puce} »`, () => {
      const bloc = `${puce}\`\`\`yaml\n  # section 4\n  \`\`\``;
      assert.deepEqual(prep.morceaux(`Avant.\n${bloc}\nAprès.`), [
        { code: false, texte: "Avant.", ouvert: false },
        { code: true, texte: bloc, ouvert: false },
        { code: false, texte: "Après.", ouvert: false },
      ]);
      const { texte, erreurs } = reecrire(`${bloc}\n\nVoir la section 4.`);
      assert.deepEqual(erreurs, []);
      assert.equal(texte, `${bloc}\n\nVoir la [section 4](/kanban-familial/guide/quotidien/).`);
    });
  }

  test("une puce ne referme pas un bloc ; du code en ligne après une puce n'en ouvre pas", () => {
    assert.equal(prep.morceaux("```\n- ```\n# a\n```\nb").length, 2);
    assert.deepEqual(prep.morceaux("- ```a``` b").map((m) => m.code), [false]);
  });

  test("un bloc jamais refermé est repéré, avec sa ligne", () => {
    assert.equal(prep.blocOuvert("a\n\n- ```yaml\n  b\n"), 3);
    assert.equal(prep.blocOuvert("```\na\n```\n\n~~~~\nb\n~~~"), 5);
    assert.equal(prep.blocOuvert("```\na\n```"), null);
    assert.equal(prep.blocOuvert("```\na\n```\n"), null);
    assert.equal(prep.blocOuvert(""), null);
  });

  test("la préparation refuse un document dont un bloc n'est pas refermé, et le nomme", (t) => {
    const racine = fs.mkdtempSync(path.join(os.tmpdir(), "kf-racine-"));
    t.after(() => fs.rmSync(racine, { recursive: true }));
    for (const f of ["docs", "README.md", "CHANGELOG.md"]) {
      fs.cpSync(path.join(RACINE, f), path.join(racine, f), {
        recursive: true,
        filter: (s) => fs.statSync(s).isDirectory() || s.endsWith(".md"),
      });
    }
    const guide = path.join(racine, FR);
    const lignes = fs.readFileSync(guide, "utf8").split("\n");
    fs.writeFileSync(guide, [...lignes, "- ```yaml", "  a: 1", ""].join("\n"));
    assert.deepEqual(calculer({ racine }).erreurs, [`${FR} : bloc de code jamais refermé, ouvert à la ligne ${lignes.length + 1}`]);
  });
});

describe("nettoyage (CA3)", () => {
  test("assistants : liens de tête et sommaire retirés", () => {
    const md = "# T\n\n[English version](a.md) · [Guide](b.md#10)\n\nIntro.\n\n**Sommaire**\n\n1. [A](#a)\n2. [B](#b)\n\n## A\n";
    assert.deepEqual(prep.nettoyerAssistants(md), { titre: "T", md: "Intro.\n\n\n## A" });
  });

  test("mode opératoire : commentaire et lien de langue retirés, le reste gardé", () => {
    const md = "<!-- Généré -->\n# Titre\n\n[Version française](../fr/x.md) · [Tous](README.md)\n\nTexte.\n";
    assert.deepEqual(prep.nettoyerMode(md), { titre: "Titre", md: "[Tous](README.md)\n\nTexte." });
  });

  test("un motif absent est refusé", () => {
    assert.throws(() => prep.nettoyerMode("# T\n\nTexte.\n"), /motif introuvable : lien vers l'autre langue/);
    assert.throws(() => prep.nettoyerAssistants("# T\n\n[English version](a.md) · [G](b.md)\n\nTexte.\n"), /sommaire/);
    assert.throws(() => prep.avertissementCaptures("# T\n\nRien."), /captures/);
    assert.throws(() => prep.nettoyerJournal("Sans titre"), /niveau 1/);
  });
});

describe("liens (CA4)", () => {
  const cas = {
    "ancre d'une section : sa page": ["[a](#4-partie-4)", "[a](/kanban-familial/guide/quotidien/)"],
    "ancre d'un sous-titre": ["[a](#42-détail)", "[a](/kanban-familial/guide/quotidien/#42-détail)"],
    "section 10 : les assistants": ["[a](#10-partie-10)", "[a](/kanban-familial/assistants/)"],
    "sous-titre de la section 10": ["[a](#101-activer)", "[a](/kanban-familial/assistants/)"],
    "autre page du site": ["[a](assistants.md#claude)", "[a](/kanban-familial/assistants/#claude)"],
    "journal": ["[a](../../CHANGELOG.md)", "[a](/kanban-familial/versions/)"],
    "accueil bilingue des modes": ["[a](../modes-operatoires/README.md)", "[a](/kanban-familial/pas-a-pas/)"],
    "autre fichier : GitHub": [
      "[a](../../README.md#désinstallation)",
      "[a](https://github.com/JulienChafraix/kanban-familial/blob/main/README.md#d%C3%A9sinstallation)",
    ],
    "dossier : GitHub": ["[a](images)", "[a](https://github.com/JulienChafraix/kanban-familial/tree/main/docs/guide/images)"],
    "site extérieur": ["[a](https://exemple.fr/x)", "[a](https://exemple.fr/x)"],
    "renvoi écrit": [
      "Voir (section 8.4). Section 4, fin.",
      "Voir ([section 8.4](/kanban-familial/guide/home-assistant/#84-les-notifications)). [Section 4](/kanban-familial/guide/quotidien/), fin.",
    ],
    "renvoi déjà lié": ["[section 4](#4-partie-4)", "[section 4](/kanban-familial/guide/quotidien/)"],
    "renvoi vers un autre document, avec un lien explicite : gardé": [
      "Voir [la section 3 de la documentation de Home Assistant](https://exemple.fr/doc#3) et [la section 8 du guide des assistants](assistants.md#claude).",
      "Voir [la section 3 de la documentation de Home Assistant](https://exemple.fr/doc#3) et [la section 8 du guide des assistants](/kanban-familial/assistants/#claude).",
    ],
    "code en ligne et code gardé à côté d'un renvoi": [
      "`section 4 [a](b.md)` et `x` (section 4)",
      "`section 4 [a](b.md)` et `x` ([section 4](/kanban-familial/guide/quotidien/))",
    ],
    "bloc de code": ["```\n[a](b.md) section 4\n```", "```\n[a](b.md) section 4\n```"],
    "image dans un lien": ["[![x](images/a.webp)](#4-partie-4)", "[![x](/kanban-familial/medias/docs/guide/images/a.webp)](/kanban-familial/guide/quotidien/)"],
  };
  for (const [nom, [avant, apres]] of Object.entries(cas)) {
    test(nom, () => {
      const { texte, erreurs } = reecrire(avant);
      assert.deepEqual(erreurs, []);
      assert.equal(texte, apres);
    });
  }

  test("la page anglaise reste en anglais", () => {
    const { texte } = reecrire("[a](../../CHANGELOG.md) [b](#41-views)", { source: EN, langue: "en" });
    assert.equal(texte, "[a](/kanban-familial/en/versions/) [b](/kanban-familial/en/guide/quotidien/#41-views)");
  });

  test("un renvoi des assistants reste du texte", () => {
    const options = { source: "docs/guide/assistants.md", type: "assistants" };
    assert.equal(reecrire("(section 4)", options).texte, "(section 4)");
  });

  test("une image citée est copiée, balise HTML comprise", () => {
    const { texte, medias } = reecrire('<img src="images/a.webp" alt="A">');
    assert.equal(texte, '<img src="/kanban-familial/medias/docs/guide/images/a.webp" alt="A">');
    assert.deepEqual([...medias], ["docs/guide/images/a.webp"]);
  });

  const refus = {
    "fichier introuvable": "[a](absent.md)",
    "ancre introuvable": "[a](#absente)",
    "fichier introuvable ": "![a](images/absente.webp)",
    "section introuvable": "Voir la section 4.9.",
    "lien vers l'autre langue": "[a](user-guide.md)",
    "lien illisible": "[a](b (c).md)",
    "hors du dépôt": "[a](../../../x.md)",
    "genre inattendu": "[a](/absolu)",
  };
  for (const [raison, md] of Object.entries(refus)) {
    test(`refuse : ${md}`, () => {
      const { erreurs } = reecrire(md);
      assert.equal(erreurs.length, 1, erreurs.join("\n"));
      assert.match(erreurs[0], new RegExp(raison.trim()));
      assert.ok(erreurs[0].startsWith(FR), "le message nomme le fichier");
      const cible = /\]\(([^ )]+)/.exec(md)?.[1];
      if (cible && raison !== "lien illisible") assert.ok(erreurs[0].includes(cible), "le message nomme la cible");
    });
  }
});

describe("images extérieures (CA11)", () => {
  test("le badge du Marketplace devient un lien texte", () => {
    const url = "https://my.home-assistant.io/redirect/marketplace_repository/?owner=x&repository=y";
    const { texte, erreurs } = reecrire(`[![Ouvrir.](https://my.home-assistant.io/badges/marketplace_repository.svg)](${url})`);
    assert.deepEqual(erreurs, []);
    assert.equal(texte, `[Ouvrir](${url})`);
  });
  for (const md of ["![a](https://exemple.fr/a.png)", '<img src="https://exemple.fr/a.png" alt="">']) {
    test(`refuse ${md}`, () => assert.match(reecrire(md).erreurs[0], /image chargée d'un autre site/));
  }
});

describe("vidéos (CA6, CA7)", () => {
  const mode = {
    fichier: "mode-parents-01-x-fr.mp4", id: "mode-parents-01-x", tag: "v1.6.0", langue: "fr", groupe: "mode",
    titre: "L'« essai »", duree: "33 s", affiche: "docs/guide/images/a.webp", vtt: "mode-parents-01-x-fr.vtt",
  };
  const ligne = `[![Vidéo (33 s) : essai](images/a.webp)](${RELEASE}/v1.6.0/${mode.fichier})`;

  test("avec le MP4 : un lecteur, sans lecture automatique", () => {
    const { texte, erreurs } = reecrire(ligne, { videos: [mode], present: () => true });
    assert.deepEqual(erreurs, []);
    assert.match(texte, /<video controls preload="none" playsinline/);
    assert.match(texte, /poster="\/kanban-familial\/medias\/docs\/guide\/images\/a\.webp"/);
    assert.match(texte, /<source src="\/kanban-familial\/videos\/v1\.6\.0\/mode-parents-01-x-fr\.mp4" type="video\/mp4">/);
    assert.match(texte, /<track kind="captions" srclang="fr" label="Français" src="[^"]+\.vtt">/);
    assert.doesNotMatch(texte, /autoplay|default/);
  });

  test("sans le MP4 : l'image fixe et un lien vers la release", () => {
    const { texte, erreurs } = reecrire(ligne, { videos: [mode] });
    assert.deepEqual(erreurs, []);
    assert.doesNotMatch(texte, /<video/);
    assert.match(texte, /<img src="[^"]+a\.webp" alt="Vidéo \(33 s\) : /);
    assert.ok(texte.includes(`<a href="${RELEASE}/v1.6.0/${mode.fichier}">Télécharger la vidéo (33 s)</a>`));
  });

  test("le lien des sous-titres mène au site s'ils sont là, sinon à la release", () => {
    const vtt = `[Sous-titres](${RELEASE}/v1.6.0/${mode.vtt})`;
    assert.equal(reecrire(vtt, { videos: [mode], present: () => true }).texte, `[Sous-titres](/kanban-familial/videos/v1.6.0/${mode.vtt})`);
    assert.equal(reecrire(vtt, { videos: [mode] }).texte, vtt);
  });

  test("obligatoires : toute absence est une erreur", () => {
    const { erreurs, absentes } = calculer({ obligatoires: true });
    assert.ok(absentes.length > 0);
    assert.equal(erreurs.filter((e) => e.startsWith("vidéo non téléchargée")).length, absentes.length);
  });

  const lister = (textes) => {
    const depot = fauxDepot(textes);
    const erreurs = [];
    prep.listerVideos(Object.keys(textes), depot, prep.indexer(listerPages([]), depot), erreurs);
    return erreurs.join("\n");
  };
  test("liste incohérente refusée", () => {
    const clip = (l, tag = "v1.6.0") => `[![${l === "fr" ? "Vidéo (5 s) : x" : "Video (5 s): x"}](a.webp)](${RELEASE}/${tag}/clip-x-${l}.mp4)`;
    assert.equal(lister({ "a.md": clip("fr"), "b.md": clip("en") }), "");
    assert.match(lister({ "a.md": clip("fr") }), /clip-x : présente en fr, absente en en/);
    assert.match(lister({ "a.md": clip("fr"), "b.md": clip("en"), "c.md": clip("fr", "v1.7.0") }), /deux tags/);
    assert.match(lister({ "a.md": clip("fr").replaceAll("clip-x", "mode-x") }), /pas de sous-titres VTT/);
  });

  test("téléchargement : seulement les absents, par tag, et rien de périmé ne reste", (t) => {
    const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "kf-videos-"));
    t.after(() => fs.rmSync(dossier, { recursive: true }));
    const poser = (f, texte) => {
      fs.mkdirSync(path.dirname(path.join(dossier, f)), { recursive: true });
      fs.writeFileSync(path.join(dossier, f), texte);
    };
    poser(`v1.6.0/${mode.vtt}`, "WEBVTT");
    poser("v1.6.0/ancien-fr.mp4", "x");
    poser("v1.0.0/clip-y-fr.mp4", "x");
    const appels = [];
    const erreurs = telecharger([mode], dossier, (args) => {
      appels.push(args);
      poser(`v1.6.0/${mode.fichier}`, "mp4");
      return true;
    });
    assert.deepEqual(erreurs, []);
    assert.equal(appels.length, 1);
    assert.deepEqual(appels[0].slice(0, 3), ["release", "download", "v1.6.0"]);
    assert.ok(appels[0].includes(mode.fichier) && !appels[0].includes(mode.vtt));
    assert.deepEqual(fs.readdirSync(dossier), ["v1.6.0"]);
    assert.deepEqual(fs.readdirSync(path.join(dossier, "v1.6.0")).sort(), [mode.fichier, mode.vtt].sort());

    poser(`v1.6.0/${mode.fichier}`, "");
    assert.match(telecharger([mode], dossier, () => true).join(), /absent ou vide/);
    assert.match(telecharger([{ ...mode, tag: "../x" }], dossier, () => assert.fail()).join(), /nom refusé/);
  });
});

describe("vraies sources", () => {
  test("préparation sans erreur, deux fois, même résultat et sans reste (CA2)", (t) => {
    const sortie = fs.mkdtempSync(path.join(os.tmpdir(), "kf-site-"));
    t.after(() => fs.rmSync(sortie, { recursive: true }));
    const lire = () =>
      Object.fromEntries(
        fs
          .readdirSync(sortie, { recursive: true, withFileTypes: true })
          .filter((e) => e.isFile())
          .map((e) => path.join(e.parentPath, e.name))
          .sort()
          .map((f) => [path.relative(sortie, f), fs.readFileSync(f).toString("base64")]),
      );
    const premier = calculer();
    assert.deepEqual(premier.erreurs, []);
    ecrire(premier, { sortie });
    const avant = lire();
    fs.writeFileSync(path.join(sortie, "src/content/docs/reste.md"), "reste");
    fs.writeFileSync(path.join(sortie, "public/medias/reste.webp"), "reste");
    ecrire(calculer(), { sortie });
    assert.deepEqual(Object.keys(lire()), Object.keys(avant));
    assert.deepEqual(lire(), avant);
  });

  const { pages, videos } = calculer();

  // Un mode opératoire ajouté plus tard entre seul dans le site : les nombres en dépendent.
  const nombreModes = listerModes().length;

  test("14 pages et une par mode dans chaque langue ; le journal anglais est un repli (CA1)", () => {
    const attendues = listerPages();
    const adresses = (l) => attendues.filter((p) => p.langue === l).map((p) => p.adresse);
    assert.ok(nombreModes >= 14);
    assert.equal(adresses("fr").length, 14 + nombreModes);
    assert.deepEqual(adresses("en"), adresses("fr"));
    assert.deepEqual(attendues.filter((p) => p.repli).map((p) => p.adresse), ["versions"]);
    assert.equal(pages.size, attendues.length - 1);
    assert.ok(!pages.has("en/versions.md"));
  });

  test("les mêmes vidéos dans les deux langues, des sous-titres pour chaque mode (CA6)", () => {
    const de = (l) => videos.filter((v) => v.langue === l).map((v) => v.id);
    assert.deepEqual(de("fr"), de("en"));
    assert.deepEqual(de("fr").slice(0, 2), ["presentation", "accroche"]);
    assert.ok(de("fr").filter((id) => id.startsWith("clip-")).length >= 8);
    assert.equal(videos.filter((v) => v.vtt).length, 2 * nombreModes);
    for (const v of videos.filter((x) => x.groupe === "clip" || x.groupe === "mode")) assert.ok(v.page, v.fichier);
  });

  test("ni sommaire ni lien de langue ; l'avertissement anglais est gardé (CA3)", () => {
    for (const [nom, texte] of pages) {
      assert.doesNotMatch(texte, /\*\*(?:Sommaire|Contents)\*\*|\[(?:English version|Version française)\]|<!--/, nom);
    }
    assert.match(pages.get("en/decouvrir.md"), /---\n\n\*\*The Kanban panel.*screenshots still show the French interface/);
  });

  test("les liens vers la section 10 mènent aux assistants (CA4)", () => {
    assert.ok(pages.get("pas-a-pas/parents-10-assistant.md").includes(`](${BASE}assistants/)`));
    assert.ok(pages.get("en/pas-a-pas/parents-10-assistant.md").includes(`](${BASE}en/assistants/)`));
  });
});

test("textes de l'accueil : mêmes clés en français et en anglais, toutes remplies (CA5)", () => {
  const cles = (valeur, chemin = "") =>
    valeur !== null && typeof valeur === "object"
      ? Object.entries(valeur).flatMap(([cle, v]) => cles(v, `${chemin}/${cle}`))
      : [chemin];
  const lire = (objet, chemin) => chemin.split("/").slice(1).reduce((o, cle) => o[cle], objet);
  assert.deepEqual(cles(TEXTES_ACCUEIL.fr), cles(TEXTES_ACCUEIL.en));
  for (const [langue, textes] of Object.entries(TEXTES_ACCUEIL)) {
    for (const chemin of cles(textes)) {
      // Seule exception : pas de légende sous les captures françaises.
      if (langue === "fr" && chemin === "/legende") continue;
      assert.ok(lire(textes, chemin)?.trim(), `${langue}${chemin}`);
    }
  }
});

test("package.json : versions exactes et verrou à jour (CA14)", () => {
  const lire = (f) => JSON.parse(fs.readFileSync(path.join(SITE, f), "utf8"));
  const { dependencies, devDependencies } = lire("package.json");
  const verrou = lire("package-lock.json").packages[""];
  for (const [nom, version] of Object.entries({ ...dependencies, ...devDependencies })) {
    assert.match(version, /^\d+\.\d+\.\d+$/, nom);
  }
  assert.deepEqual(verrou.dependencies, dependencies);
  assert.deepEqual(verrou.devDependencies, devDependencies);
});
