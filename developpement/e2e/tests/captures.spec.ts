/**
 * Captures du guide utilisateur dans une vraie Home Assistant (lot P4,
 * analyse 3.2.7 et section 7, CA20).
 *
 * Projet « captures », lancé à part (e2e.yml, job de référence, étape non
 * bloquante) après le parcours et la fumée, sur la même instance : la
 * famille d'exemple, le projet Jardin et le tableau de bord de la tablette
 * existent déjà. Ce fichier complète le jeu de démonstration par l'API
 * (tickets des maquettes, étoiles, envie libre de Léa, envies proposées par
 * les parents et leurs prix, tâches récurrentes), puis
 * photographie chaque écran du guide dans captures/ (PNG). La conversion en
 * WebP est faite ensuite par developpement/outils/images_guide.py.
 *
 * Chaque capture est un test indépendant : une capture ratée n'empêche pas
 * les autres. Les écrans du panneau sont amenés par ses réglages internes
 * (comme la page de démonstration), plus stables qu'une suite de clics.
 * Seuls les prénoms d'exemple apparaissent ; la page est photographiée sans
 * barre d'adresse ni fenêtre.
 */
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";
import { tableau, type Ticket } from "../donnees/exemple.ts";
import { ClientHA, attendre, brancherServeurMcp, clientClaire, lireComptes, masquer, rest, type NomCompte } from "../outils/ha.ts";
import { brancherMcp } from "../outils/mcp.ts";
import { contexte, type OptionsContexte } from "../outils/navigateur.ts";

const DOSSIER = fileURLToPath(new URL("../captures/", import.meta.url));
const TABLEAU_TABLETTE = "tablette-kanban";
const TABLEAU_MAISON = "kanban-maison";
/** Ticket témoin : s'il existe, le jeu de démonstration est déjà créé. */
const TEMOIN = "Réserver le gîte en Bretagne";

const JOUR = 86_400_000;

function jour(decalage: number): string {
  const d = new Date(Date.now() + decalage * JOUR);
  const mois = String(d.getMonth() + 1).padStart(2, "0");
  const j = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mois}-${j}`;
}

/** Prochain samedi (aujourd'hui si c'est samedi). */
function prochainSamedi(): string {
  const ecart = (6 - new Date().getDay() + 7) % 7;
  return jour(ecart);
}

/** Prochain lundi ou jeudi (aujourd'hui si c'en est un). */
function prochainLundiOuJeudi(): string {
  for (let decalage = 0; decalage < 7; decalage += 1) {
    const j = new Date(Date.now() + decalage * JOUR).getDay();
    if (j === 1 || j === 4) return jour(decalage);
  }
  return jour(0);
}

/** Une écriture de préparation : une erreur est notée, sans arrêter la suite. */
async function essayer(quoi: string, action: () => Promise<unknown>): Promise<void> {
  try {
    await action();
  } catch (erreur) {
    console.warn(`Préparation des captures : ${quoi} : ${JSON.stringify(erreur)}`);
  }
}

async function preparer(): Promise<void> {
  const claire = await clientClaire();
  const comptes = lireComptes();
  const tablette = await ClientHA.ouvrir(comptes.comptes.tablette.jetons.access_token);
  try {
    if ((await tableau(claire)).tickets.some((t) => t.titre === TEMOIN)) return;

    // Avatars kawaii des parents (ceux des enfants viennent du parcours).
    await essayer("avatar de Claire", () =>
      claire.envoyer("kanban_familial/membre/modifier", { membre_id: "claire", avatar_kawaii: "hibou" }),
    );
    await essayer("avatar de Marc", () =>
      claire.envoyer("kanban_familial/membre/modifier", { membre_id: "marc", avatar_kawaii: "panda" }),
    );

    const creer = (titre: string, champs: Record<string, unknown>) =>
      essayer(titre, () => claire.envoyer("kanban_familial/ticket/creer", { titre, ...champs }));

    // À faire.
    await creer(TEMOIN, {
      projet: "vacances",
      statut: "a_faire",
      assignes: ["claire"],
      priorite: "haute",
      echeance: { date: jour(17), heure: null },
      etiquettes: ["été"],
      description: "Comparer deux ou trois gîtes près de la mer.\n\nAcompte de 30 %.",
    });
    await creer("Étendre le linge", {
      projet: "quotidien",
      statut: "a_faire",
      groupe: "enfants",
      picto: "🧺",
      echeance: { date: jour(0), heure: null },
    });
    await creer("Ranger la chambre", {
      projet: "quotidien",
      statut: "a_faire",
      groupe: "enfants",
      picto: "🧸",
      echeance: { date: prochainSamedi(), heure: null },
    });
    await creer("Nourrir le chat", {
      projet: "quotidien",
      statut: "a_faire",
      groupe: "enfants",
      picto: "🐱",
      echeance: { date: jour(0), heure: "18:00" },
    });
    await creer("Préparer les jeux pour la route", {
      projet: "vacances",
      statut: "a_faire",
      groupe: "enfants",
      picto: "🎲",
    });
    await creer("Arroser les plantes", {
      projet: "maison",
      statut: "a_faire",
      groupe: "tout_le_monde",
      picto: "🌱",
    });
    await creer("Changer l'ampoule du garage", {
      projet: "maison",
      statut: "a_faire",
      groupe: "parents",
      picto: "mdi:lightbulb-outline",
    });
    await creer("Repeindre le portail", {
      projet: "maison",
      statut: "a_faire",
      assignes: ["marc"],
      picto: "mdi:format-paint",
    });
    await creer("Liste des fournitures pour janvier", {
      projet: "ecole",
      statut: "a_faire",
      assignes: ["lea"],
      picto: "🎒",
      echeance: { date: jour(38), heure: null },
    });
    await creer("Jouer du piano 10 minutes", {
      projet: "quotidien",
      statut: "a_faire",
      assignes: ["lea"],
      picto: "🎹",
      nature: "obligatoire",
    });
    await creer("Se brosser les dents", {
      projet: "quotidien",
      statut: "a_faire",
      assignes: ["ines"],
      picto: "🪥",
      nature: "obligatoire",
      echeance: { date: jour(0), heure: "20:00" },
    });
    await creer("Lire une histoire", {
      projet: "quotidien",
      statut: "a_faire",
      assignes: ["tom"],
      picto: "📖",
    });

    // En cours (Léa arrive à sa limite de 3).
    await creer("Exposé sur les volcans", {
      projet: "ecole",
      statut: "en_cours",
      assignes: ["lea"],
      picto: "📚",
      echeance: { date: jour(-1), heure: null },
    });
    await creer("Trier les jouets pour le vide-grenier", {
      projet: "maison",
      statut: "en_cours",
      assignes: ["lea", "ines"],
      picto: "🧸",
    });
    await creer("Comparer les billets de train", {
      projet: "vacances",
      statut: "en_cours",
      assignes: ["marc"],
      picto: "mdi:train",
    });
    await creer("Prendre rendez-vous chez le dentiste", {
      projet: "quotidien",
      statut: "en_cours",
      assignes: ["claire"],
      echeance: { date: jour(4), heure: null },
    });

    // En attente.
    await creer("Réparer la fuite du lavabo", {
      projet: "maison",
      statut: "en_attente",
      assignes: ["marc"],
      picto: "🔧",
      priorite: "haute",
      echeance: { date: jour(7), heure: null },
      etiquettes: ["plomberie"],
      description: "Le joint sous le lavabo de la **salle de bain** fuit.\n\n- [x] Couper l'arrivée d'eau\n- [ ] Acheter un joint",
      attente: { motif: "Le plombier passe jeudi", relance_le: jour(6) },
    });
    await creer("Appeler le chauffagiste", {
      projet: "maison",
      statut: "en_attente",
      assignes: ["claire"],
      picto: "🔥",
      attente: { motif: "Devis promis pour lundi", relance_le: jour(0) },
    });
    await creer("Renouveler les passeports", {
      projet: "vacances",
      statut: "en_attente",
      assignes: ["claire"],
      attente: { motif: "Rendez-vous à la mairie", relance_le: null },
    });

    // Fait : des coups de main finis par les enfants (étoiles gagnées).
    for (const [titre, qui, picto] of [
      ["Mettre la table", "ines", "🍽️"],
      ["Nourrir le chat ce matin", "lea", "🐱"],
      ["Vider le lave-vaisselle", "lea", "🍽️"],
      ["Plier le linge", "lea", "👕"],
      ["Ranger ses chaussures", "tom", "👟"],
    ] as const) {
      await creer(titre, { projet: "quotidien", statut: "a_faire", assignes: [qui], picto, nature: "coup_de_main" });
      await essayer(`${titre} : fait`, async () => {
        const t = (await tableau(claire)).tickets.find((x) => x.titre === titre);
        if (t) {
          await claire.envoyer("kanban_familial/ticket/deplacer", {
            ticket_id: t.id,
            version: t.version,
            statut: "fait",
          });
        }
      });
    }
    await creer("Commander les chaussures de foot", { projet: "quotidien", statut: "fait", assignes: ["claire"] });
    await creer("Poser les congés d'été", { projet: "vacances", statut: "fait", assignes: ["claire"] });
    await essayer("étoiles de Léa", () =>
      claire.envoyer("kanban_familial/etoiles/corriger", { membre_id: "lea", montant: 4, motif: "Bonus de la semaine" }),
    );

    // Idées et envie, proposées depuis la tablette au nom des enfants.
    await essayer("idée de Léa", () =>
      tablette.envoyer("kanban_familial/ticket/creer", {
        titre: "Construire une cabane au fond du jardin",
        projet: "maison",
        statut: "idee",
        picto: "🌳",
        au_nom_de: "lea",
      }),
    );
    await essayer("idée d'Inès", () =>
      tablette.envoyer("kanban_familial/ticket/creer", {
        titre: "Soirée jeux de société le vendredi",
        projet: "quotidien",
        statut: "idee",
        picto: "🎲",
        au_nom_de: "ines",
      }),
    );
    await essayer("envie de Léa", () =>
      tablette.envoyer("kanban_familial/envie/proposer", {
        titre: "Choisir le film du vendredi",
        picto: "🎬",
        projet: "quotidien",
        au_nom_de: "lea",
      }),
    );

    // P4-b (capture 05-05, « Choisis une envie ») : les envies proposées par
    // les parents, à leur prix, plus deux trop chères pour Léa ; Léa en a
    // demandé une (« Demandée »). Son envie libre ci-dessus reste.
    await essayer("envies proposées", async () => {
      type Proposee = { id: string; prix: number; ordre: number; version: number; archive: boolean };
      const etat = await claire.envoyer<{ envies_proposees?: Proposee[] }>("kanban_familial/tableau");
      const proposees = (etat.envies_proposees ?? []).filter((e) => !e.archive).sort((a, b) => a.ordre - b.ordre);
      for (const [i, e] of proposees.entries()) {
        const prix = [3, 4, 5, 6][i];
        if (prix === undefined || prix === e.prix) continue;
        await claire.envoyer("kanban_familial/envie_proposee/modifier", {
          envie_proposee_id: e.id,
          version: e.version,
          prix,
        });
      }
      await claire.envoyer("kanban_familial/envie_proposee/creer", { titre: "Soirée pizza", picto: "🍕", prix: 10 });
      await claire.envoyer("kanban_familial/envie_proposee/creer", { titre: "Inviter une copine", picto: "🧸", prix: 12 });
      // Léa a mis 5 étoiles de côté pour son envie libre : de quoi en
      // demander une proposée, et en voir deux autres à portée.
      await claire.envoyer("kanban_familial/etoiles/corriger", { membre_id: "lea", montant: 6, motif: "Bonus des vacances" });
      const premiere = proposees[0];
      if (premiere) {
        await tablette.envoyer("kanban_familial/envie/proposer", {
          envie_proposee_id: premiere.id,
          projet: "quotidien",
          au_nom_de: "lea",
        });
      }
    });

    // Tâches récurrentes. P3-d : en « le jour même » (le défaut), une règle
    // qui commence un autre jour que le lundi ou le jeudi n'a pas encore de
    // carte. Le ticket est donc créé d'abord, puis rattaché comme carte n° 1 :
    // la carte existe quel que soit le jour, et la fiche montre le mode par défaut.
    await essayer("poubelles", async () => {
      const { ticket } = await claire.envoyer<{ ticket: Ticket }>("kanban_familial/ticket/creer", {
        titre: "Sortir les poubelles",
        projet: "quotidien",
        statut: "a_faire",
        assignes: ["lea"],
        echeance: { date: prochainLundiOuJeudi(), heure: "20:00" },
        picto: "🗑️",
      });
      await claire.envoyer("kanban_familial/recurrence/creer", {
        ticket_id: ticket.id,
        version: ticket.version,
        regle: "FREQ=WEEKLY;BYDAY=MO,TH",
        base: "dates_fixes",
        qui: { mode: "tour_de_role", membres: ["lea", "ines"] },
        modele: { titre: "Sortir les poubelles", projet: "quotidien", heure: "20:00", picto: "🗑️" },
        // P3-i : la capture 06-01 du guide montre « À partir de » rempli.
        heure_apparition: "18:00",
      });
    });
    await essayer("draps", () =>
      claire.envoyer("kanban_familial/recurrence/creer", {
        regle: "FREQ=WEEKLY;INTERVAL=2",
        base: "apres_fin",
        qui: { mode: "ensemble", membres: ["lea", "ines"] },
        modele: { titre: "Changer les draps", projet: "maison", picto: "🛏️" },
      }),
    );

    // La carte de la tablette en pleine largeur (vue « panneau »), comme sur
    // une tablette murale en mode kiosque.
    await essayer("tableau de bord de la tablette", () =>
      claire.envoyer("lovelace/config/save", {
        url_path: TABLEAU_TABLETTE,
        config: {
          title: "Tablette",
          views: [
            {
              title: "Kanban",
              path: "kanban",
              type: "panel",
              cards: [{ type: "custom:kanban-familial-card", titre: "Nos tâches", retour_auto: 30 }],
            },
          ],
        },
      }),
    );

    // Tableau de bord d'un parent, avec une carte compacte rangée par projet.
    await essayer("tableau de bord Maison", async () => {
      await claire.envoyer("lovelace/dashboards/create", {
        url_path: TABLEAU_MAISON,
        title: "Maison",
        icon: "mdi:home",
        require_admin: false,
        show_in_sidebar: true,
      });
      await claire.envoyer("lovelace/config/save", {
        url_path: TABLEAU_MAISON,
        config: {
          title: "Maison",
          views: [
            {
              title: "Kanban",
              path: "kanban",
              type: "panel",
              cards: [
                {
                  type: "custom:kanban-familial-card",
                  titre: "Maison",
                  vue: "globale",
                  projets: ["maison", "quotidien"],
                  regroupement: "projet",
                  colonnes: ["a_faire", "en_cours", "fait"],
                  mode_enfants: "non",
                  taille: "compacte",
                },
              ],
            },
            // Une vue « sections », où l'éditeur de la carte s'ouvre d'un clic
            // en mode édition (capture 07-01).
            {
              title: "Sections",
              path: "sections",
              type: "sections",
              sections: [{ type: "grid", cards: [{ type: "custom:kanban-familial-card", titre: "Maison", vue: "globale", projets: ["maison", "quotidien"], taille: "compacte" }] }],
            },
          ],
        },
      });
    });

    // Rechargement de l'entrée : le travail du démarrage relance « Appeler le
    // chauffagiste » (s'il est plus de 8 h), qui passe en tête « à relancer ».
    await essayer("rechargement", async () => {
      const [entree] = await rest<{ entry_id: string }[]>(
        "/api/config/config_entries/entry?domain=kanban_familial",
        { jeton: comptes.longue_duree },
      );
      await rest(`/api/config/config_entries/entry/${entree.entry_id}/reload`, {
        jeton: comptes.longue_duree,
        corps: {},
      });
      await attendre(
        "entrée rechargée",
        () => rest<{ state: string }[]>("/api/config/config_entries/entry?domain=kanban_familial", {
          jeton: comptes.longue_duree,
        }),
        (l) => l[0]?.state === "loaded",
      );
    });
  } finally {
    claire.fermer();
    tablette.fermer();
  }
}

test.beforeAll(async () => {
  mkdirSync(DOSSIER, { recursive: true });
  test.setTimeout(5 * 60 * 1000);
  await preparer();
});

// ---------------------------------------------------------------------------
// Outils

const contextes: BrowserContext[] = [];

test.afterEach(async () => {
  for (const c of contextes.splice(0)) await c.close();
});

async function ouvrir(browser: Browser, nom: NomCompte, options: OptionsContexte = {}): Promise<Page> {
  const ctx = await contexte(browser, nom, options);
  contextes.push(ctx);
  return ctx.newPage();
}

/** Le panneau chargé (instantané reçu). */
async function panneauPret(page: Page): Promise<Locator> {
  await page.goto("/kanban-familial");
  const panneau = page.locator("kanban-familial-panel");
  await expect(panneau).toBeAttached({ timeout: 30000 });
  await expect
    .poll(() => panneau.evaluate((el) => (el as unknown as { _etat: unknown })._etat !== null), { timeout: 30000 })
    .toBe(true);
  return panneau;
}

type Interne = Record<string, unknown>;

/** Appelle une méthode interne du panneau (ou de la carte). */
async function appeler(element: Locator, methode: string, ...args: unknown[]): Promise<void> {
  await element.evaluate(
    (el, [m, a]) => {
      const fonction = (el as unknown as Interne)[m as string] as (...x: unknown[]) => unknown;
      fonction.call(el, ...(a as unknown[]));
    },
    [methode, args] as const,
  );
}

/** Pose une propriété interne du panneau. */
async function poser(element: Locator, propriete: string, valeur: unknown): Promise<void> {
  await element.evaluate(
    (el, [p, v]) => {
      (el as unknown as Interne)[p as string] = v;
    },
    [propriete, valeur] as const,
  );
}

async function idDe(titre: string): Promise<string> {
  const claire = await clientClaire();
  try {
    const t = (await tableau(claire)).tickets.find((x: Ticket) => x.titre === titre);
    if (!t) throw new Error(`ticket introuvable : ${titre}`);
    return t.id;
  } finally {
    claire.fermer();
  }
}

/** Photographie la page (sans barre d'adresse), une fois les icônes dessinées. */
async function photographier(page: Page, nom: string): Promise<void> {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${DOSSIER}${nom}.png`, animations: "disabled", caret: "hide" });
}

/** Ouvre les Paramètres du panneau, avec une ouverture initiale (membre:<id>…). */
async function parametres(panneau: Locator, ouvrirSur = ""): Promise<void> {
  await poser(panneau, "ouvrirParametres", ouvrirSur);
  await appeler(panneau, "_ouvrirParametres");
  await expect(panneau.locator("kf-parametres h1")).toHaveText("Paramètres du Kanban");
}

const GLOBALE = { type: "globale", projets: null, membres: null, groupe: null, regroupement: "aucun", recherche: "" };

// ---------------------------------------------------------------------------
// 1. Ce que fait l'intégration

test("01-01 vue globale d'un parent", async ({ browser }) => {
  const page = await ouvrir(browser, "claire");
  const panneau = await panneauPret(page);
  await poser(panneau, "_vue", GLOBALE);
  await expect(panneau.locator('section.colonne[data-zone=":a_faire"]')).toBeVisible();
  await photographier(page, "01-01-vue-globale");
});

test("01-02 carte murale de la tablette, un enfant à la fois", async ({ browser }) => {
  const page = await ouvrir(browser, "tablette", { sansBarreLaterale: true });
  await page.goto(`/${TABLEAU_TABLETTE}/kanban`);
  const carte = page.locator("kanban-familial-card kf-carte-murale");
  await expect(carte.locator("kf-qui-es-tu h1")).toHaveText("Qui es-tu ?", { timeout: 30000 });
  await carte.locator('kf-qui-es-tu button.bouton-enfant[data-membre="lea"]').click();
  await expect(carte.locator("kf-vue-un-enfant")).toBeVisible();
  await photographier(page, "01-02-tablette-carte");
});

test("01-03 téléphone d'un parent, colonne En cours", async ({ browser }) => {
  const page = await ouvrir(browser, "claire", { telephone: true });
  const panneau = await panneauPret(page);
  await poser(panneau, "_vue", GLOBALE);
  await poser(panneau, "_onglet", "en_cours");
  await photographier(page, "01-03-telephone-mes-taches");
});

// 1.6.0 : l'en-tête du téléphone (titre réduit à « K », roue collée au bord
// droit). Contrôle seul, sans capture, à 360, 390 et 412 px.
test("01-03 téléphone, en-tête sans débordement", async ({ browser }) => {
  const page = await ouvrir(browser, "claire", { telephone: true });
  for (const largeur of [360, 390, 412]) {
    await page.setViewportSize({ width: largeur, height: 844 });
    const panneau = await panneauPret(page);
    await poser(panneau, "_vue", GLOBALE);
    const entete = panneau.locator("kf-entete header");
    await expect(entete.locator(".liste-vues")).toBeVisible();
    const m = await entete.evaluate((h) => {
      const rect = (s: string) => (h.querySelector(s) as HTMLElement).getBoundingClientRect();
      const visibles = [...h.children].filter((c) => !c.classList.contains("visuellement-cache"));
      return {
        fenetre: window.innerWidth,
        defile: h.scrollWidth - h.clientWidth,
        titre: rect("h1").width,
        // Marge gauche : celle de l'en-tête (le menu ☰ y commence).
        gauche: h.getBoundingClientRect().left,
        droite: window.innerWidth - rect("button.roue").right,
        maxDroite: Math.max(...visibles.map((c) => c.getBoundingClientRect().right)),
      };
    });
    expect(m.fenetre, `largeur ${largeur}`).toBe(largeur);
    expect(m.defile, `largeur ${largeur}`).toBeLessThanOrEqual(0);
    expect(m.titre, `largeur ${largeur}`).toBeLessThanOrEqual(1);
    expect(Math.abs(m.droite - m.gauche), `largeur ${largeur}`).toBeLessThanOrEqual(1);
    expect(m.maxDroite, `largeur ${largeur}`).toBeLessThanOrEqual(largeur - m.gauche + 0.5);
  }
});

// ---------------------------------------------------------------------------
// 2. L'installation

test("02-01 ajouter l'intégration", async ({ browser }) => {
  const page = await ouvrir(browser, "claire");
  await page.goto("/config/integrations/dashboard");
  await page.getByRole("button", { name: /Ajouter une intégration/i }).first().click();
  const champ = page.locator("dialog-add-integration input").first();
  await expect(champ).toBeVisible({ timeout: 15000 });
  await champ.fill("Kanban");
  await expect(page.locator("dialog-add-integration").getByText("Kanban familial").first()).toBeVisible();
  await photographier(page, "02-01-ajouter-integration");
});

// ---------------------------------------------------------------------------
// 3. La première configuration

test("03-01 Paramètres", async ({ browser }) => {
  const page = await ouvrir(browser, "claire");
  await parametres(await panneauPret(page));
  await photographier(page, "03-01-parametres");
});

// 1.6.0 : au téléphone, les Paramètres débordaient à droite (lignes des
// envies proposées sans retour à la ligne, « Supprimer » coupé). Contrôle
// seul, sans capture. Les tâches récurrentes aussi, à 360, 390 et 412 px,
// avec une règle au titre long qui attend sa carte (créée pour le contrôle,
// puis supprimée : les captures suivantes ne la montrent pas). P3-i (Q5) :
// cette règle s'ouvre par « Modifier la règle ». P3-m : les blocs sont
// réduits au départ ; on les mesure ainsi, puis tous ouverts.
test("03-01 téléphone, Paramètres sans débordement à droite", async ({ browser }) => {
  const claire = await clientClaire();
  const { recurrence } = await claire.envoyer<{ recurrence: { id: string; version: number } }>(
    "kanban_familial/recurrence/creer",
    {
      regle: "FREQ=WEEKLY",
      base: "dates_fixes",
      debut: jour(9),
      qui: { mode: "tour_de_role", membres: ["lea", "ines"] },
      modele: {
        titre: "Fermer les volets du salon, de la cuisine et des chambres avant la nuit",
        projet: "maison",
        picto: "🪟",
      },
    },
  );
  try {
    const page = await ouvrir(browser, "claire", { telephone: true });
    for (const largeur of [360, 390, 412]) {
      await page.setViewportSize({ width: largeur, height: 844 });
      const panneau = await panneauPret(page);
      await parametres(panneau);
      const tout = panneau.locator("kf-parametres button.tout-replier");
      // Le choix reste d'une largeur à l'autre : on repart des blocs réduits.
      if ((await tout.textContent())?.trim() === "Tout réduire") await tout.click();
      await expect(tout).toHaveText("Tout ouvrir");
      await expect(panneau.locator('kf-parametres [data-replier][aria-expanded="true"]')).toHaveCount(0);
      const reduits = await panneau.locator("kf-parametres").evaluate((el) =>
        Math.max(...[...el.querySelectorAll(".tete-param, .tete-param *")].map((c) => c.getBoundingClientRect().right)),
      );
      expect(Math.ceil(reduits), `blocs réduits, largeur ${largeur}`).toBeLessThanOrEqual(largeur);
      await tout.click();
      await expect(panneau.locator("kf-param-envies .ligne-param-envie").first()).toBeVisible();
      const ligne = panneau.locator(`kf-param-recurrences [data-regle="${recurrence.id}"]`);
      await expect(ligne.locator(".prochaine-regle")).toBeVisible();
      await expect(ligne.locator("button.modifier-regle")).toHaveText("Modifier la règle");
      const mesures = await panneau.locator("kf-parametres").evaluate((el) => {
        const grille = el.querySelector(".grille-parametres") as HTMLElement;
        const droites = [...grille.children].map((c) => Math.ceil(c.getBoundingClientRect().right));
        // Tâches récurrentes : chaque ligne et ses boutons (« Supprimer »)
        // restent dans la carte.
        const section = el.querySelector("kf-param-recurrences section") as HTMLElement;
        const bord = section.getBoundingClientRect().right - parseFloat(getComputedStyle(section).paddingRight);
        const lignes = [...section.querySelectorAll<HTMLElement>("[data-regle]")];
        const boutons = lignes.flatMap((l) => [...l.querySelectorAll("button")]);
        return {
          fenetre: window.innerWidth,
          parametres: el.scrollWidth,
          grille: grille.scrollWidth,
          droite: Math.max(...droites),
          recurrences: section.scrollWidth - section.clientWidth,
          lignes: Math.max(...lignes.map((l) => l.scrollWidth - l.clientWidth)),
          boutons: Math.max(...boutons.map((b) => Math.floor(b.getBoundingClientRect().right))) - Math.ceil(bord),
          supprimer: lignes.every((l) => l.querySelector("button.supprimer")),
        };
      });
      expect(mesures.fenetre, `largeur ${largeur}`).toBe(largeur);
      expect(mesures.parametres, `largeur ${largeur}`).toBeLessThanOrEqual(mesures.fenetre);
      expect(mesures.grille, `largeur ${largeur}`).toBeLessThanOrEqual(mesures.fenetre);
      expect(mesures.droite, `largeur ${largeur}`).toBeLessThanOrEqual(mesures.fenetre);
      expect(mesures.recurrences, `largeur ${largeur}`).toBeLessThanOrEqual(0);
      expect(mesures.lignes, `largeur ${largeur}`).toBeLessThanOrEqual(0);
      expect(mesures.boutons, `largeur ${largeur}`).toBeLessThanOrEqual(0);
      expect(mesures.supprimer, `largeur ${largeur}`).toBe(true);
    }
    // P3-i (Q5) : la règle sans carte s'ouvre, par-dessus les Paramètres.
    const panneau = page.locator("kanban-familial-panel");
    await panneau.locator(`kf-param-recurrences [data-regle="${recurrence.id}"] button.modifier-regle`).click();
    const fiche = panneau.locator("kf-fiche");
    await expect(fiche.locator("h2#kf-fiche-titre")).toContainText("Règle de la tâche");
    await expect(fiche.locator("input[name=titre]")).toHaveValue(
      "Fermer les volets du salon, de la cuisine et des chambres avant la nuit",
    );
    await expect(fiche.locator("kf-repeter")).toBeVisible();
    await fiche.locator("button.annuler").click();
    await expect(fiche).toHaveCount(0);
  } finally {
    // Rien ne l'a modifiée (la fiche est fermée par « Annuler ») : sa version est celle de la création.
    await essayer("règle du contrôle", () =>
      claire.envoyer("kanban_familial/recurrence/supprimer", {
        recurrence_id: recurrence.id,
        version: recurrence.version,
      }),
    );
    claire.fermer();
  }
});

test("03-02 formulaire d'un membre", async ({ browser }) => {
  const page = await ouvrir(browser, "claire");
  const panneau = await panneauPret(page);
  await parametres(panneau, "membre:claire");
  await expect(panneau.locator("kf-param-membres form.formulaire-param")).toBeVisible();
  await panneau.locator("kf-param-membres form.formulaire-param").scrollIntoViewIfNeeded();
  await photographier(page, "03-02-membre");
});

test("03-03 formulaire d'un projet", async ({ browser }) => {
  const page = await ouvrir(browser, "claire");
  const panneau = await panneauPret(page);
  await parametres(panneau, "projet:jardin");
  const form = panneau.locator("kf-param-projets form");
  await expect(form).toBeVisible();
  await form.scrollIntoViewIfNeeded();
  await photographier(page, "03-03-projet");
});

test("03-04 confirmation de l'écran partagé", async ({ browser }) => {
  const page = await ouvrir(browser, "claire");
  const panneau = await panneauPret(page);
  await parametres(panneau, "confirmer-ecran");
  const confirmation = panneau.locator("kf-param-options .confirmation-inline");
  await expect(confirmation).toBeVisible({ timeout: 15000 });
  await confirmation.scrollIntoViewIfNeeded();
  await photographier(page, "03-04-ecran-partage");
});

test("03-05 options de l'intégration, écrans partagés", async ({ browser }) => {
  const page = await ouvrir(browser, "claire");
  await page.goto("/config/integrations/integration/kanban_familial");
  await page.getByRole("button", { name: /^Configurer$/ }).first().click();
  await expect(page.locator("dialog-data-entry-flow")).toBeAttached({ timeout: 15000 });
  await page.waitForTimeout(1500);
  await photographier(page, "03-05-options-integration");
});

// ---------------------------------------------------------------------------
// 4. Le quotidien

test("04-01 vue par projet", async ({ browser }) => {
  const page = await ouvrir(browser, "claire");
  const panneau = await panneauPret(page);
  await poser(panneau, "_vue", { ...GLOBALE, type: "projet", projets: ["maison"], regroupement: "personne" });
  await photographier(page, "04-01-vue-par-projet");
});

test("04-02 fiche en création", async ({ browser }) => {
  const page = await ouvrir(browser, "claire");
  const panneau = await panneauPret(page);
  await poser(panneau, "_vue", GLOBALE);
  await appeler(panneau, "_ouvrirCreation", "a_faire");
  const fiche = panneau.locator("kf-fiche");
  await expect(fiche.locator('input[name="titre"]')).toBeVisible();
  await fiche.locator('input[name="titre"]').fill("Tailler la haie");
  await fiche.locator("select#kf-fiche-projet").selectOption("jardin");
  await photographier(page, "04-02-fiche-creation");
});

test("04-03 glisser une carte", async ({ browser }) => {
  const page = await ouvrir(browser, "claire");
  const panneau = await panneauPret(page);
  await poser(panneau, "_vue", GLOBALE);
  const id = await idDe(TEMOIN);
  const carte = panneau.locator(`section.colonne[data-zone=":a_faire"] [data-ticket="${id}"]`);
  const cible = panneau.locator('section.colonne[data-zone=":en_cours"]');
  await expect(carte).toBeVisible();
  const depart = await carte.boundingBox();
  const arrivee = await cible.boundingBox();
  if (!depart || !arrivee) throw new Error("carte ou colonne invisible");
  const x = depart.x + depart.width / 2;
  const y = depart.y + Math.min(depart.height / 2, 20);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 12, y + 12, { steps: 3 });
  await page.mouse.move(arrivee.x + arrivee.width / 2, arrivee.y + 160, { steps: 12 });
  await photographier(page, "04-03-glisser");
  // On revient au départ avant de lâcher : le ticket ne bouge pas.
  await page.mouse.move(x, y, { steps: 12 });
  await page.keyboard.press("Escape");
  await page.mouse.up();
});

test("04-04 Mes tâches, ticket de groupe à prendre", async ({ browser }) => {
  const page = await ouvrir(browser, "claire");
  const panneau = await panneauPret(page);
  const zone = panneau.getByText("À prendre par le groupe Parents").first();
  await expect(zone).toBeVisible();
  await zone.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await photographier(page, "04-04-c-est-moi");
});

test("04-05 mettre en attente", async ({ browser }) => {
  const page = await ouvrir(browser, "claire");
  const panneau = await panneauPret(page);
  await poser(panneau, "_vue", GLOBALE);
  const id = await idDe("Repeindre le portail");
  await panneau.evaluate((el, ticketId) => {
    const p = el as unknown as { _etat: { tickets: Map<string, unknown> }; _attente: unknown };
    p._attente = { ticket: p._etat.tickets.get(ticketId), statut: "en_attente" };
  }, id);
  const dialogue = panneau.locator("kf-dialogue-attente");
  await expect(dialogue.getByRole("button", { name: "Mettre en attente" })).toBeVisible();
  await dialogue.locator('input:not([type="date"])').first().fill("Le peintre passe samedi");
  await dialogue.locator('input[type="date"]').fill(jour(5));
  await photographier(page, "04-05-attente");
});

test("04-06 téléphone, fiche en plein écran", async ({ browser }) => {
  const page = await ouvrir(browser, "claire", { telephone: true });
  const panneau = await panneauPret(page);
  await appeler(panneau, "_ouvrirTicket", await idDe("Réparer la fuite du lavabo"));
  await expect(panneau.locator('kf-fiche input[name="titre"]')).toBeVisible();
  await photographier(page, "04-06-telephone-fiche");
});

test("04-07 téléphone, feuille « Filtrer »", async ({ browser }) => {
  const page = await ouvrir(browser, "claire", { telephone: true });
  const panneau = await panneauPret(page);
  await poser(panneau, "_vue", GLOBALE);
  await panneau.locator("[data-filtrer]").click();
  const feuille = panneau.locator("dialog.feuille-filtres");
  await expect(feuille).toBeVisible();
  await feuille.locator('[data-critere="priorite"] [data-valeur="haute"]').click();
  await feuille.locator('[data-critere="echeance"] [data-valeur="sept_jours"]').click();
  await photographier(page, "04-07-telephone-filtrer");
});

test("04-08 colonnes réduites", async ({ browser }) => {
  const page = await ouvrir(browser, "claire");
  const panneau = await panneauPret(page);
  await poser(panneau, "_vue", GLOBALE);
  for (const statut of ["idee", "fait"]) {
    const bouton = panneau.locator(`[data-replier="colonne:${statut}"]`);
    await bouton.click();
    await expect(bouton).toHaveAttribute("aria-expanded", "false");
  }
  await photographier(page, "04-08-colonnes-reduites");
});

// ---------------------------------------------------------------------------
// 5. Les enfants

async function tablettePour(browser: Browser, enfant?: string): Promise<{ page: Page; panneau: Locator }> {
  const page = await ouvrir(browser, "tablette", { sansBarreLaterale: true });
  const panneau = await panneauPret(page);
  if (enfant) {
    await appeler(panneau, "_choisirEnfant", enfant);
    await expect(panneau.locator("kf-vue-enfants")).toBeVisible();
  }
  return { page, panneau };
}

test("05-01 Qui es-tu ?", async ({ browser }) => {
  const { page, panneau } = await tablettePour(browser);
  await expect(panneau.locator("kf-qui-es-tu h1")).toHaveText("Qui es-tu ?");
  await photographier(page, "05-01-qui-es-tu");
});

test("05-02 tableau des enfants", async ({ browser }) => {
  const { page } = await tablettePour(browser, "ines");
  await photographier(page, "05-02-tableau-enfants");
});

test("05-03 limite atteinte et bravo", async ({ browser }) => {
  const { page, panneau } = await tablettePour(browser, "lea");
  await appeler(panneau, "_feliciter", "lea", await idDe("Plier le linge"), -1);
  await panneau
    .locator("kf-vue-enfants .tableau-enfants")
    .evaluate((el) => el.scrollIntoView({ block: "start" }));
  await photographier(page, "05-03-limite-bravo");
});

test("05-04 J'ai une idée", async ({ browser }) => {
  const { page, panneau } = await tablettePour(browser, "lea");
  await appeler(panneau, "_ouvrirEcranEnfant", { type: "idee", envie: false });
  await expect(panneau.locator("kf-idee-enfant")).toBeAttached();
  await photographier(page, "05-04-idee-pictos");
});

// P4-b : depuis la 1.5.0, la tirelire et les envies proposées sont sur
// « Choisis une envie » ; la capture garde son nom de fichier.
test("05-05 Choisis une envie", async ({ browser }) => {
  const { page, panneau } = await tablettePour(browser, "lea");
  await appeler(panneau, "_ouvrirEcranEnfant", { type: "envies", membreId: "lea" });
  await expect(panneau.locator("kf-choix-envie h1")).toBeVisible();
  await photographier(page, "05-05-mes-etoiles");
});

test("05-06 téléphone d'un parent, idées à valider", async ({ browser }) => {
  const page = await ouvrir(browser, "claire", { telephone: true });
  const panneau = await panneauPret(page);
  await appeler(panneau, "_ouvrirEcranEnfant", { type: "a-valider" });
  await expect(panneau.locator("kf-idees-a-valider")).toBeAttached();
  await photographier(page, "05-06-idees-a-valider");
});

test("05-07 Paramètres, tirelires", async ({ browser }) => {
  const page = await ouvrir(browser, "claire");
  await parametres(await panneauPret(page), "tirelires");
  await photographier(page, "05-07-tirelires");
});

// ---------------------------------------------------------------------------
// 6. Les tâches récurrentes

test("06-01 fiche, section Répéter", async ({ browser }) => {
  const page = await ouvrir(browser, "claire");
  const panneau = await panneauPret(page);
  await appeler(panneau, "_ouvrirTicket", await idDe("Sortir les poubelles"));
  const repeter = panneau.locator("kf-fiche kf-repeter");
  await expect(repeter).toBeVisible();
  await repeter.scrollIntoViewIfNeeded();
  await photographier(page, "06-01-repeter");
});

test("06-02 aperçu d'une carte récurrente", async ({ browser }) => {
  const page = await ouvrir(browser, "claire");
  const panneau = await panneauPret(page);
  await poser(panneau, "_vue", GLOBALE);
  await poser(panneau, "_apercu", await idDe("Sortir les poubelles"));
  await expect(panneau.locator("kf-apercu").getByRole("button", { name: "Fermer" }).last()).toBeVisible();
  await photographier(page, "06-02-carte-recurrente");
});

test("06-03 Paramètres, tâches récurrentes", async ({ browser }) => {
  const page = await ouvrir(browser, "claire");
  await parametres(await panneauPret(page), "recurrences");
  await photographier(page, "06-03-taches-recurrentes");
});

// ---------------------------------------------------------------------------
// 7. La carte murale

test("07-01 éditeur visuel de la carte", async ({ browser }) => {
  const page = await ouvrir(browser, "claire");
  await page.goto(`/${TABLEAU_MAISON}/sections?edit=1`);
  const carte = page.locator("kanban-familial-card").first();
  await expect(carte).toBeAttached({ timeout: 30000 });
  await page.waitForTimeout(1500);
  await carte.click({ force: true });
  await expect(page.locator("kanban-familial-card-editor")).toBeAttached({ timeout: 15000 });
  await photographier(page, "07-01-editeur-carte");
});

test("07-02 carte d'un parent, compacte", async ({ browser }) => {
  const page = await ouvrir(browser, "claire");
  await page.goto(`/${TABLEAU_MAISON}/kanban`);
  await expect(page.locator("kanban-familial-card kf-carte-murale")).toBeAttached({ timeout: 30000 });
  await photographier(page, "07-02-carte-parent");
});

// ---------------------------------------------------------------------------
// 8. Home Assistant

test("08-01 appareil Kanban et ses entités", async ({ browser }) => {
  const claire = await clientClaire();
  let appareil: string | undefined;
  try {
    const appareils = await claire.envoyer<{ id: string; identifiers: [string, string][] }[]>(
      "config/device_registry/list",
    );
    appareil = appareils.find((a) => a.identifiers.some(([domaine]) => domaine === "kanban_familial"))?.id;
  } finally {
    claire.fermer();
  }
  if (!appareil) throw new Error("appareil Kanban introuvable");
  const page = await ouvrir(browser, "claire");
  await page.goto(`/config/devices/device/${appareil}`);
  await expect(page.getByText("Kanban").first()).toBeVisible({ timeout: 30000 });
  await photographier(page, "08-01-entites");
});

test("08-02 liste de tâches Kanban Maison", async ({ browser }) => {
  const page = await ouvrir(browser, "claire");
  await page.goto("/todo?entity_id=todo.kanban_maison");
  await expect(page.getByText("Repeindre le portail").first()).toBeVisible({ timeout: 30000 });
  await photographier(page, "08-02-liste-todo");
});

test("08-03 calendrier des échéances", async ({ browser }) => {
  const page = await ouvrir(browser, "claire");
  await page.goto("/calendar");
  await expect(page.getByText("Kanban Échéances").first()).toBeVisible({ timeout: 30000 });
  // La vue liste, si HA la propose : les échéances à venir, lisibles.
  const liste = page.getByRole("button", { name: /Liste/ }).first();
  if (await liste.isVisible().catch(() => false)) await liste.click();
  await photographier(page, "08-03-calendrier");
});

test("08-04 Paramètres, notifications aux parents", async ({ browser }) => {
  const page = await ouvrir(browser, "claire");
  await parametres(await panneauPret(page), "notifications");
  await photographier(page, "08-04-notifications");
});

test("08-05 ticket à relancer en tête de colonne", async ({ browser }) => {
  const page = await ouvrir(browser, "claire");
  const panneau = await panneauPret(page);
  await poser(panneau, "_vue", { ...GLOBALE, projets: ["maison"] });
  await expect(panneau.locator('section.colonne[data-zone=":en_attente"]')).toBeVisible();
  await photographier(page, "08-05-a-relancer");
});

// ---------------------------------------------------------------------------
// 9. Les droits

test("09-01 refus du serveur", async ({ browser }) => {
  const { page, panneau } = await tablettePour(browser, "lea");
  // Léa a déjà 3 tickets en cours : le serveur refuse le quatrième.
  await appeler(panneau, "_agir", { type: "deplacer", ticketId: await idDe("Jouer du piano 10 minutes"), statut: "en_cours" });
  await page.waitForTimeout(1000);
  await photographier(page, "09-01-refus");
});

// ---------------------------------------------------------------------------
// 10. Parler au Kanban avec un assistant (lot P3-n)
//
// Le bloc « Assistants IA » des Paramètres, puis les écrans de HA qui le
// complètent. L'adresse montrée est celle d'exemple (URL externe posée par
// l'API) ; les gestes du journal sont faits par Marc avec un vrai client MCP.

const ADRESSE_EXEMPLE = "https://kanban.example.com";

interface ReglagesAssistants {
  actif: boolean;
  version: number;
}

async function reglerAssistants(champs: Record<string, unknown>): Promise<void> {
  const claire = await clientClaire();
  try {
    const { reglages } = await claire.envoyer<{ reglages: ReglagesAssistants }>("kanban_familial/assistants/etat");
    const utiles = Object.entries(champs).filter(([cle, v]) => (reglages as unknown as Record<string, unknown>)[cle] !== v);
    if (!utiles.length) return;
    await claire.envoyer("kanban_familial/assistants/modifier", { version: reglages.version, ...Object.fromEntries(utiles) });
  } finally {
    claire.fermer();
  }
}

/** Le bloc « Assistants IA », ouvert et amené à l'écran. */
async function blocAssistants(page: Page): Promise<Locator> {
  const panneau = await panneauPret(page);
  await parametres(panneau, "assistants");
  const bloc = panneau.locator("kf-param-assistants");
  await bloc.scrollIntoViewIfNeeded();
  return bloc;
}

async function photographierBloc(page: Page, bloc: Locator, nom: string): Promise<void> {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);
  await bloc.screenshot({ path: `${DOSSIER}${nom}.png`, animations: "disabled", caret: "hide" });
}

test("10-01 assistants éteints", async ({ browser }) => {
  await reglerAssistants({ actif: false });
  const page = await ouvrir(browser, "claire");
  const bloc = await blocAssistants(page);
  await expect(bloc.locator('[data-reglage="actif"] [role=switch]')).toHaveAttribute("aria-checked", "false");
  await photographierBloc(page, bloc, "10-01-assistants-eteints");
});

test("10-02 assistants allumés, serveur MCP trouvé, journal", async ({ browser }) => {
  const claire = await clientClaire();
  try {
    await claire.envoyer("config/core/update", { external_url: ADRESSE_EXEMPLE });
  } finally {
    claire.fermer();
  }
  await reglerAssistants({ actif: true, mode: "agir" });
  await brancherServeurMcp();
  // Quelques gestes de Marc, pour le journal, avec un jeton longue durée
  // nommé comme le client (le journal montre ce nom). Révoqué avec tous les
  // jetons de Marc à la fin (outils/revoquer.ts).
  const ws = await ClientHA.ouvrir(lireComptes().comptes.marc.jetons.access_token);
  let jeton: string;
  try {
    // Un nom de jeton est unique : celui d'un passage précédent est retiré.
    const anciens = await ws.envoyer<{ id: string; client_name: string | null }[]>("auth/refresh_tokens");
    for (const ancien of anciens.filter((r) => r.client_name === "Claude Desktop")) {
      await ws.envoyer("auth/delete_refresh_token", { refresh_token_id: ancien.id });
    }
    jeton = await ws.envoyer<string>("auth/long_lived_access_token", { client_name: "Claude Desktop", lifespan: 1 });
    masquer(jeton);
  } finally {
    ws.fermer();
  }
  const marc = await brancherMcp(jeton);
  try {
    await marc.appeler("mes_taches", { when: "today" });
    const cree = await marc.appeler("creer", { title: "Racheter du papier cadeau", confirm: true });
    const id = (cree.donnees.tache as { ticket: string } | undefined)?.ticket;
    if (id) {
      const apercu = await marc.appeler("deplacer", { ticket: id, column: "doing" });
      await marc.appeler("deplacer", { ticket: id, column: "doing", version: apercu.donnees.version, confirm: true });
    }
    await marc.appeler("chercher", { text: "potager" });
  } finally {
    await marc.client.close();
  }
  const page = await ouvrir(browser, "claire");
  const bloc = await blocAssistants(page);
  await expect(bloc.locator(".etat-mcp.ok")).toBeVisible();
  await photographierBloc(page, bloc, "10-02-assistants-allumes");
  await photographierBloc(page, bloc.locator(".section-assistants").filter({ has: page.locator(".journal-assistants") }), "10-03-journal");
});

test("10-04 avertissement pour un parent non administrateur", async ({ browser }) => {
  await brancherServeurMcp({ require_admin: true });
  try {
    const page = await ouvrir(browser, "claire");
    const bloc = await blocAssistants(page);
    await expect(bloc.locator(".etat-mcp.alerte").first()).toBeVisible();
    await photographierBloc(page, bloc.locator(".section-assistants").filter({ has: page.locator(".adresse-assistants") }), "10-04-non-admin");
  } finally {
    await brancherServeurMcp();
  }
});

test("10-05 téléphone d'un parent, Assistants IA", async ({ browser }) => {
  const page = await ouvrir(browser, "claire", { telephone: true });
  await blocAssistants(page);
  await photographier(page, "10-05-telephone");
});

test("10-06 options du serveur MCP de Home Assistant", async ({ browser }) => {
  await brancherServeurMcp();
  const page = await ouvrir(browser, "claire");
  await page.goto("/config/integrations/integration/mcp_server");
  await page.getByRole("button", { name: /^Configurer$/ }).first().click();
  await expect(page.locator("dialog-data-entry-flow")).toBeAttached({ timeout: 15000 });
  await page.waitForTimeout(1500);
  await photographier(page, "10-06-serveur-mcp-options");
});

test("10-07 ajouter l'intégration Model Context Protocol", async ({ browser }) => {
  const page = await ouvrir(browser, "claire");
  await page.goto("/config/integrations/dashboard");
  await page.getByRole("button", { name: /Ajouter une intégration/i }).first().click();
  const champ = page.locator("dialog-add-integration input").first();
  await expect(champ).toBeVisible({ timeout: 15000 });
  await champ.fill("Model Context");
  await expect(page.locator("dialog-add-integration").getByText(/Model Context Protocol/).first()).toBeVisible();
  await photographier(page, "10-07-ajouter-mcp");
});
