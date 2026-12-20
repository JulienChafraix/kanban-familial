/**
 * Les 9 prises des vidéos de présentation (lot P4-b, analyse 6.1).
 *
 * Une prise = un test. Elles s'enchaînent sur la même HA jetable, préparée
 * une fois par l'API (preparer.ts), dans la langue de la vidéo
 * (VIDEO_LANGUE). Chaque prise ouvre ses écrans (ordinateur, tablette,
 * téléphone), charge la page, puis démarre l'enregistrement : les
 * chargements ne se voient pas. Chaque geste est lent, suivi d'une pause, et
 * montre le curseur ou le point de toucher (outils/geste.ts, outils/curseur.ts).
 * Les repères posés ici (repere("…")) sont ceux que cite montage.toml.
 *
 * Les sélecteurs sont ceux des tests de bout en bout (data-*, classes) ;
 * aucun texte de l'interface n'est cherché, sauf les noms du jeu de
 * démonstration (donnees/<langue>.ts).
 */
import { chromium, expect, test, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";
import { ClientHA, attendre, clientClaire, lireComptes, type NomCompte } from "../outils/ha.ts";
import { contexte, lancementLangue, type OptionsContexte } from "../outils/navigateur.ts";
import { ajouterCurseur } from "./outils/curseur.ts";
import { Gestes } from "./outils/geste.ts";
import { LANGUE, Prise, type EnregistreurExterne, type NomEcran } from "./outils/prise.ts";
import { ecouterTelephone } from "./outils/telephone.ts";
import { preparerAndroid, type TelephoneAndroid } from "./android/telephone.ts";
import { JEU, TABLEAU_TABLETTE, etat, fixerEtoiles, preparer, ticketDe } from "./preparer.ts";

// Les prises s'enchaînent dans l'ordre (un seul worker), mais une prise
// ratée n'empêche pas les suivantes : le montage dit laquelle manque.
test.describe.configure({ mode: "default" });

let claire: ClientHA;
let courante: Prise | null = null;
const contextes: BrowserContext[] = [];
// Complément du 11/12/2026 : le téléphone Android de Claire (émulateur et
// app Companion), ou null et la raison du repli.
let android: TelephoneAndroid | null = null;
let repliAndroid = "";

test.beforeAll(async () => {
  test.setTimeout(12 * 60 * 1000);
  await preparer();
  claire = await clientClaire();
  const comptes = lireComptes();
  const mdp = comptes.comptes.claire.mot_de_passe;
  const resultat = mdp
    ? await preparerAndroid({ langue: LANGUE, identifiant: "claire", motDePasse: mdp, jeton: comptes.longue_duree })
    : { raison: "mot de passe de Claire absent" };
  if ("telephone" in resultat) {
    android = resultat.telephone;
    console.log("Android : app Companion connectée à la HA jetable, la vraie notification sera filmée.");
  } else {
    repliAndroid = resultat.raison;
    console.warn(`Android : repli sur la carte du texte réel (${repliAndroid}).`);
  }
});

test.afterAll(async () => {
  claire?.fermer();
  await navigateurTelephone?.close();
  navigateurTelephone = null;
});

test.afterEach(async () => {
  // Une prise interrompue par une erreur est tout de même arrêtée : ses
  // images et ses repères servent au diagnostic (et le montage la gèle).
  if (courante) {
    await courante.arreter().catch(() => undefined);
    courante = null;
  }
  for (const c of contextes.splice(0)) await c.close().catch(() => undefined);
});

const NOMS_PROJETS_FR = { quotidien: "Quotidien", maison: "Maison", vacances: "Vacances", ecole: "École" } as const;

function nomProjet(id: keyof typeof NOMS_PROJETS_FR): string {
  return JEU.projets[id] ?? NOMS_PROJETS_FR[id];
}

// Le navigateur du téléphone : densité de fenêtre 2 (780×1688), voir
// playwright.videos.config.ts.
let navigateurTelephone: Browser | null = null;

async function pourTelephone(): Promise<Browser> {
  const { args, env } = lancementLangue(LANGUE);
  navigateurTelephone ??= await chromium.launch({
    channel: process.env.PW_CANAL ?? "chromium",
    args: [...args, "--force-device-scale-factor=2"],
    env,
  });
  return navigateurTelephone;
}

/** Un écran de prise : contexte, page, gestes. */
async function ecran(
  navigateur: Browser,
  compte: NomCompte,
  type: NomEcran,
): Promise<{ page: Page; gestes: Gestes }> {
  const browser = type === "telephone" ? await pourTelephone() : navigateur;
  const options: OptionsContexte =
    type === "telephone"
      ? { telephone: true, langue: LANGUE, animations: true }
      : type === "tablette"
        ? { densite: 1.5, tactile: true, sansBarreLaterale: true, langue: LANGUE, animations: true }
        : { densite: 1.5, langue: LANGUE, animations: true };
  const ctx = await contexte(browser, compte, options);
  contextes.push(ctx);
  const tactile = type !== "ordinateur";
  await ajouterCurseur(ctx, tactile);
  const page = await ctx.newPage();
  return { page, gestes: new Gestes(page, tactile, () => courante) };
}

/** Le panneau chargé (instantané reçu, polices prêtes). */
async function panneauPret(page: Page, chemin = "/kanban-familial"): Promise<Locator> {
  await page.goto(chemin);
  const panneau = page.locator("kanban-familial-panel");
  await expect(panneau).toBeAttached({ timeout: 30000 });
  await expect
    .poll(() => panneau.evaluate((el) => (el as unknown as { _etat: unknown })._etat !== null), { timeout: 30000 })
    .toBe(true);
  await page.evaluate(() => document.fonts.ready);
  return panneau;
}

/** Vue globale (premier onglet), sans geste filmé. */
async function globale(panneau: Locator): Promise<void> {
  await panneau.locator("nav.onglets-vues button").first().click();
  await expect(panneau.locator('section.colonne[data-zone=":a_faire"]')).toBeVisible();
}

async function demarrer(
  nom: string,
  ecrans: [NomEcran, Page][],
  externes: EnregistreurExterne[] = [],
): Promise<Prise> {
  for (const [, page] of ecrans) await page.waitForTimeout(800);
  courante = await Prise.demarrer(nom, ecrans, externes);
  return courante;
}

async function arreter(): Promise<void> {
  const prise = courante;
  courante = null;
  await prise?.arreter();
}

/** La cible est entière à l'écran (ni coupée en haut, ni en bas). */
async function enEntier(page: Page, cible: Locator, quoi: string): Promise<void> {
  const boite = await cible.boundingBox();
  const vue = page.viewportSize();
  if (!boite || !vue) throw new Error(`${quoi} : invisible`);
  expect(boite.y, `${quoi} : coupé en haut`).toBeGreaterThanOrEqual(0);
  expect(boite.y + boite.height, `${quoi} : coupé en bas`).toBeLessThanOrEqual(vue.height);
}

async function statutDe(cle: Parameters<typeof ticketDe>[1]): Promise<string> {
  return (await ticketDe(claire, cle)).statut;
}

// ---------------------------------------------------------------------------
// T1 · La vue globale, et un ticket qu'on glisse

test("T1 globale", async ({ browser }) => {
  const { page, gestes } = await ecran(browser, "claire", "ordinateur");
  const panneau = await panneauPret(page);
  await globale(panneau);
  const gite = await ticketDe(claire, "gite");
  await demarrer("globale", [["ordinateur", page]]);

  await gestes.pause(1500);
  gestes.repere("colonnes");
  for (const zone of ["idee", "a_faire", "en_cours", "en_attente", "fait"]) {
    const colonne = panneau.locator(`section.colonne[data-zone=":${zone}"]`);
    const boite = await colonne.boundingBox();
    if (boite) await gestes.allerA(boite.x + boite.width / 2, boite.y + 24, 18, 500);
    await gestes.pause(450);
  }
  gestes.repere("projets");
  for (const id of ["maison", "vacances"] as const) {
    const puce = panneau.locator("kf-barre-filtres button.puce", { hasText: nomProjet(id) }).first();
    if (await puce.isVisible().catch(() => false)) await gestes.survoler(puce, 700);
  }
  const carte = panneau.locator(`section.colonne[data-zone=":a_faire"] [data-ticket="${gite.id}"]`);
  await gestes.glisser(carte, panneau.locator('section.colonne[data-zone=":en_cours"]'), async () => {
    try {
      await attendre("gîte en cours", () => statutDe("gite"), (s) => s === "en_cours", 6000);
      return true;
    } catch {
      return false;
    }
  });
  await expect(panneau.locator(`section.colonne[data-zone=":en_cours"] [data-ticket="${gite.id}"]`)).toBeVisible();
  await gestes.pause(2500);
  await arreter();
});

// ---------------------------------------------------------------------------
// T2 · Les vues par projet et par personne

test("T2 vues", async ({ browser }) => {
  const { page, gestes } = await ecran(browser, "claire", "ordinateur");
  const panneau = await panneauPret(page);
  await globale(panneau);
  await demarrer("vues", [["ordinateur", page]]);

  await gestes.pause(1000);
  const onglets = panneau.locator("nav.onglets-vues button");
  gestes.repere("par_projet");
  await gestes.toucher(onglets.nth(1));
  await gestes.toucher(panneau.locator('kf-vue-projet [role="tab"]', { hasText: nomProjet("maison") }).first());
  const couloirs = panneau.locator("kf-vue-projet .segment button").nth(1);
  if (await couloirs.isVisible().catch(() => false)) await gestes.toucher(couloirs);
  await gestes.pause(1800);

  // Par personne : d'abord « Mes tâches » (le parent), puis un enfant seul,
  // qui allume le mode enfants (le tableau des enfants).
  await gestes.toucher(onglets.nth(2));
  const afficher = panneau.locator("kf-vue-personne .filtres button.puce").filter({ visible: true });
  gestes.repere("mes_taches");
  const mesTaches = afficher.filter({ hasText: JEU.mesTaches }).first();
  if ((await mesTaches.getAttribute("aria-pressed")) === "true") await gestes.survoler(mesTaches, 1200);
  else await gestes.toucher(mesTaches);
  await gestes.pause(1800);
  gestes.repere("par_personne");
  await gestes.toucher(afficher.filter({ hasText: "Léa" }).first());
  await gestes.pause(2600);
  await arreter();
});

// ---------------------------------------------------------------------------
// T2 bis · Filtrer, puis réduire une colonne (1.8.2)

test("T2 bis filtrer", async ({ browser }) => {
  const { page, gestes } = await ecran(browser, "claire", "ordinateur");
  const panneau = await panneauPret(page);
  await globale(panneau);
  await demarrer("filtrer", [["ordinateur", page]]);

  await gestes.pause(800);
  gestes.repere("filtrer");
  await gestes.toucher(panneau.locator("[data-filtrer]"));
  const haute = panneau.locator('[data-critere="priorite"] [data-valeur="haute"]');
  await gestes.toucher(haute);
  await expect(haute).toHaveAttribute("aria-pressed", "true");
  await gestes.pause(1600);
  await gestes.toucher(panneau.locator("[data-filtrer]"));
  await gestes.toucher(panneau.locator(".tout-effacer").first());
  gestes.repere("reduire");
  for (const statut of ["idee", "fait"]) {
    const colonne = panneau.locator(`[data-replier="colonne:${statut}"]`);
    await gestes.toucher(colonne, 700);
    await expect(colonne).toHaveAttribute("aria-expanded", "false");
  }
  await gestes.pause(2000);
  await arreter();
});

// ---------------------------------------------------------------------------
// T3 · Créer un ticket dans la fiche

test("T3 fiche", async ({ browser }) => {
  const { page, gestes } = await ecran(browser, "claire", "ordinateur");
  const panneau = await panneauPret(page);
  await globale(panneau);
  await demarrer("fiche", [["ordinateur", page]]);

  await gestes.pause(800);
  await gestes.toucher(panneau.locator("kf-entete button.creer"));
  const fiche = panneau.locator("kf-fiche");
  gestes.repere("titre");
  await gestes.ecrire(fiche.locator('input[name="titre"]'), JEU.nouveauTicket.titre);
  const projet = fiche.locator("select#kf-fiche-projet");
  await gestes.survoler(projet, 300);
  await projet.selectOption("maison");
  await gestes.pause(1000);
  gestes.repere("echeance");
  const echeance = fiche.locator("#kf-fiche-echeance");
  await gestes.survoler(echeance, 300);
  const demain = new Date(Date.now() + 86_400_000);
  await echeance.fill(
    `${demain.getFullYear()}-${String(demain.getMonth() + 1).padStart(2, "0")}-${String(demain.getDate()).padStart(2, "0")}`,
  );
  await gestes.pause(1000);
  gestes.repere("assigne");
  await gestes.toucher(fiche.locator('button.puce.membre[data-membre="lea"]'));
  gestes.repere("picto");
  await gestes.toucher(fiche.locator("kf-selecteur-picto button.picto-choix", { hasText: JEU.nouveauTicket.picto }).first());
  gestes.repere("nature");
  await gestes.toucher(fiche.locator('.bloc-nature [role="radio"][data-valeur="coup_de_main"]'));
  gestes.repere("enregistre");
  await gestes.toucher(fiche.locator("button.enregistrer"), 600);
  await expect(fiche).toBeHidden({ timeout: 15000 });
  const cree = await attendre(
    "ticket créé",
    async () => (await etat(claire)).tickets.find((t) => t.titre === JEU.nouveauTicket.titre),
    (t) => Boolean(t),
  );
  const carte = panneau.locator(`[data-ticket="${cree?.id}"]`).first();
  await expect(carte).toBeVisible();
  await gestes.survoler(carte, 2500);
  await arreter();
});

// ---------------------------------------------------------------------------
// T4 · La tablette des enfants (carte murale)

test("T4 tablette", async ({ browser }) => {
  const { page, gestes } = await ecran(browser, "tablette", "tablette");
  const chat = await ticketDe(claire, "chat");
  await page.goto(`/${TABLEAU_TABLETTE}/kanban`);
  const carte = page.locator("kanban-familial-card");
  await expect(carte.locator("kf-qui-es-tu")).toBeVisible({ timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await demarrer("tablette", [["tablette", page]]);

  gestes.repere("qui_es_tu");
  await gestes.pause(2500);
  await gestes.toucher(carte.locator('kf-qui-es-tu button.bouton-enfant[data-membre="lea"]'));
  gestes.repere("choisi");
  await gestes.pause(2200);
  const vue = carte.locator("kf-vue-un-enfant");
  gestes.repere("cest_moi");
  await gestes.toucher(vue.locator(`[data-ticket="${chat.id}"] button.preneur`).first(), 2000);
  await attendre("chat pris par Léa", () => ticketDe(claire, "chat"), (t) => t.assignes.includes("lea"));
  gestes.repere("je_m_y_mets");
  await gestes.toucher(vue.locator(`[data-ticket="${chat.id}"] button[data-action="commencer"]`).first(), 2000);
  await attendre("chat commencé", () => statutDe("chat"), (s) => s === "en_cours");
  gestes.repere("fini");
  await gestes.toucher(vue.locator(`[data-ticket="${chat.id}"] button[data-action="finir"]`).first(), 300);
  gestes.repere("bravo");
  await attendre("chat fait", () => statutDe("chat"), (s) => s === "fait");
  await gestes.pause(4500);
  await arreter();
});

// ---------------------------------------------------------------------------
// T5 · L'étoile à vérifier : tablette et téléphone, côte à côte

test("T5 verification", async ({ browser }) => {
  const table = await ticketDe(claire, "table");
  const tablette = await ecran(browser, "tablette", "tablette");
  const pTablette = await panneauPret(tablette.page);
  await pTablette.locator('kf-qui-es-tu button.bouton-enfant[data-membre="ines"]').click();
  const couloir = pTablette.locator('div.couloir-enfant[data-membre="ines"]');
  const carteTable = couloir.locator(`[data-carte-enfant][data-ticket="${table.id}"]`);
  await expect(carteTable).toBeVisible({ timeout: 20000 });
  // La carte est en bas de la tablette (1280×800) : on fait défiler juste
  // assez pour la voir en entière, avec la place de « Papa ou maman va
  // vérifier », sans perdre la tirelire, où l'étoile arrive à la fin.
  await carteTable.evaluate((el) => {
    const carte = el as HTMLElement;
    carte.style.scrollMarginBottom = "48px";
    carte.scrollIntoView({ block: "end" });
    carte.style.scrollMarginBottom = "";
  });
  const tirelire = pTablette.locator('.tirelire[data-membre="ines"] .tirelire-total');
  await enEntier(tablette.page, carteTable, "carte « table »");
  await enEntier(tablette.page, tirelire, "tirelire d'Inès");
  // Le téléphone Android prêt (volet vidé, panneau du Kanban au premier
  // plan) ; sinon, repli sur la prise d'avant.
  const pret = android
    ? await android.preparerPrise().then(
        () => true,
        async (e: unknown) => {
          console.warn(`Android : téléphone pas prêt (${String(e)}), carte du texte réel (repli).`);
          await android?.terminer();
          return false;
        },
      )
    : false;
  if (android && pret) {
    await verificationAndroid(android, tablette, pTablette, carteTable, tirelire, table.id);
    return;
  }
  const telephone = await ecran(browser, "claire", "telephone");
  const pTelephone = await panneauPret(telephone.page);
  const ecoute = await ecouterTelephone();
  try {
    await demarrer("verification", [
      ["tablette", tablette.page],
      ["telephone", telephone.page],
    ]);
    await tablette.gestes.pause(1500);
    tablette.gestes.repere("fini");
    await tablette.gestes.toucher(carteTable.locator('button[data-action="finir"]'), 300);
    await expect(carteTable.locator(".boite-attente")).toBeVisible({ timeout: 20000 });
    await enEntier(tablette.page, carteTable, "carte « table » en attente");
    tablette.gestes.repere("attente");
    await tablette.gestes.pause(2200);

    // La vraie notification, reçue par le téléphone d'essai (15 s au plus).
    let recue = null as (typeof ecoute.recues)[number] | null;
    try {
      await attendre("notification reçue", async () => ecoute.recues.length, (n) => n > 0, 15000);
      recue = ecoute.recues.find((r) => r.boutons.length > 0) ?? ecoute.recues[0];
    } catch {
      console.warn("Aucune notification reçue par le téléphone d'essai : légende de repli.");
    }
    tablette.gestes.repere("notification");
    courante?.ecrireJson("notification.json", recue ? { recue: true, ...recue } : { recue: false });
    await tablette.gestes.pause(3800);

    // Le téléphone ouvre le chemin de la notification : la liste « À vérifier ».
    const lien = recue?.lien ?? "/kanban-familial/a-verifier";
    await telephone.page.evaluate((chemin) => {
      history.pushState(null, "", chemin);
      window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
    }, lien);
    const ligne = pTelephone.locator(`kf-coups-a-verifier .ligne-verifier[data-ticket="${table.id}"]`);
    if (!(await ligne.isVisible({ timeout: 6000 }).catch(() => false))) {
      await telephone.page.goto(lien);
    }
    await expect(ligne).toBeVisible({ timeout: 30000 });
    const retour = ligne.locator("button.retour-refus");
    if (await retour.isVisible().catch(() => false)) await retour.click();
    telephone.gestes.repere("liste");
    await telephone.gestes.pause(2200);
    telephone.gestes.repere("valide");
    await telephone.gestes.toucher(ligne.locator("button.valider-verif"), 300);
    await attendre("table validée", () => statutDe("table"), (s) => s === "fait");
    await expect(pTablette.locator(".tirelire .pastille-attente")).toHaveCount(0, { timeout: 20000 });
    await enEntier(tablette.page, tirelire, "tirelire d'Inès");
    await enEntier(tablette.page, carteTable, "carte « table » validée");
    tablette.gestes.repere("etoile");
    await tablette.gestes.pause(3500);
    await arreter();
  } finally {
    ecoute.fermer();
  }
});

/**
 * T5 avec le vrai téléphone (complément du 11/12/2026) : l'émulateur Android
 * filmé pendant la prise de la tablette. La notification « À vérifier »
 * arrive dans le volet de l'app Companion ; on l'ouvre d'un geste, puis on
 * touche Valider : l'étoile arrive sur la tablette.
 *
 * Repli dans la prise : si la notification n'arrive pas en 15 s ou que le
 * bouton reste introuvable, Claire valide par l'API, et le montage pose la
 * carte du texte réel (reçu par le téléphone d'essai) sur le téléphone.
 */
async function verificationAndroid(
  telephone: TelephoneAndroid,
  tablette: { page: Page; gestes: Gestes },
  pTablette: Locator,
  carteTable: Locator,
  tirelire: Locator,
  ticketId: string,
): Promise<void> {
  const ecoute = await ecouterTelephone();
  try {
    await demarrer("verification", [["tablette", tablette.page]], [telephone.enregistreur()]);
    await tablette.gestes.pause(1500);
    tablette.gestes.repere("fini");
    await tablette.gestes.toucher(carteTable.locator('button[data-action="finir"]'), 300);
    await expect(carteTable.locator(".boite-attente")).toBeVisible({ timeout: 20000 });
    await enEntier(tablette.page, carteTable, "carte « table » en attente");
    // Le temps de lire la première légende.
    await tablette.gestes.pause(1000);
    tablette.gestes.repere("attente");
    // La notification arrive vite : on laisse lire la légende de l'attente.
    await tablette.gestes.pause(3000);

    const recue = await telephone.attendreNotification(15000);
    tablette.gestes.repere("notification");
    const texte = ecoute.recues.find((r) => r.boutons.length > 0) ?? ecoute.recues[0] ?? null;
    let filmee = false;
    if (recue) {
      // L'icône dans la barre d'état, puis le volet, ouvert d'un geste. Ce
      // que l'app a publié entre-temps (mise à jour des capteurs après la
      // notification) est mis en sommeil pendant cette pause.
      const recueA = Date.now();
      await telephone.masquerLesAutres();
      await tablette.gestes.pause(Math.max(300, 2400 - (Date.now() - recueA)));
      tablette.gestes.repere("liste");
      const ouvert = Date.now();
      await telephone.ouvrirVolet();
      const bouton = await telephone.trouverAction(texte?.boutons[0]);
      await tablette.gestes.pause(Math.max(300, 3100 - (Date.now() - ouvert)));
      tablette.gestes.repere("valide");
      filmee = await telephone.toucherAction(bouton);
      if (filmee) {
        // Le toucher n'a pas validé (action perdue) : repli par l'API.
        filmee = await attendre("table validée depuis la notification", () => statutDe("table"), (s) => s === "fait", 12000)
          .then(() => true)
          .catch(() => false);
      }
    }
    if (!filmee) {
      console.warn(`Android : notification ${recue ? "sans bouton Valider" : "non reçue"}, validation par l'API (repli).`);
      tablette.gestes.repere("liste");
      tablette.gestes.repere("valide");
      // Le toucher a pu valider entre-temps : seulement si elle attend encore.
      const actuel = await ticketDe(claire, "table");
      if (actuel.statut !== "fait") {
        await claire.envoyer("kanban_familial/ticket/verifier", {
          ticket_id: ticketId,
          version: actuel.version,
          decision: "valider",
        });
      }
    }
    courante?.ecrireJson(
      "notification.json",
      filmee && recue
        ? { recue: true, filmee: true, titre: recue.titre, message: recue.message, boutons: texte?.boutons ?? [], lien: texte?.lien ?? null }
        : texte
          ? { recue: true, ...texte }
          : { recue: false },
    );
    await attendre("table validée", () => statutDe("table"), (s) => s === "fait");
    await expect(pTablette.locator(".tirelire .pastille-attente")).toHaveCount(0, { timeout: 20000 });
    await enEntier(tablette.page, tirelire, "tirelire d'Inès");
    await enEntier(tablette.page, carteTable, "carte « table » validée");
    tablette.gestes.repere("etoile");
    await tablette.gestes.pause(1800);
    await telephone.fermerVolet();
    await tablette.gestes.pause(1700);
    await arreter();
  } finally {
    ecoute.fermer();
    await telephone.terminer();
  }
}

// ---------------------------------------------------------------------------
// T6 · Les envies : tablette et téléphone, côte à côte

test("T6 envies", async ({ browser }) => {
  await fixerEtoiles(claire, "lea", 7);
  const envies = ((await etat(claire)).envies_proposees ?? [])
    .filter((e) => !e.archive)
    .sort((a, b) => a.ordre - b.ordre);
  const film = envies[2];
  if (!film) throw new Error("envie « film » introuvable");

  const tablette = await ecran(browser, "tablette", "tablette");
  const pTablette = await panneauPret(tablette.page);
  await pTablette.locator('kf-qui-es-tu button.bouton-enfant[data-membre="lea"]').click();
  const boutonEnvie = pTablette.locator("kf-tirelire button.bouton-envie");
  await expect(boutonEnvie).toBeVisible({ timeout: 20000 });
  const telephone = await ecran(browser, "claire", "telephone");
  const pTelephone = await panneauPret(telephone.page);
  await demarrer("envies", [
    ["tablette", tablette.page],
    ["telephone", telephone.page],
  ]);

  await tablette.gestes.pause(1200);
  // Le parent : « À valider », puis « Envies » (la liste et les prix).
  await telephone.gestes.toucher(pTelephone.locator("kf-entete .a-valider-entete:not(.a-verifier-entete)"), 1000);
  await telephone.gestes.toucher(pTelephone.locator("button.bouton-envies-parents"), 1000);
  telephone.gestes.repere("envies_parent");
  // L'enfant : « Choisis une envie ».
  await tablette.gestes.toucher(boutonEnvie, 1000);
  const choix = pTablette.locator("kf-choix-envie");
  await expect(choix.locator("h1")).toBeVisible({ timeout: 20000 });
  tablette.gestes.repere("liste");
  await tablette.gestes.pause(5000);
  tablette.gestes.repere("tuile");
  await tablette.gestes.toucher(choix.locator(`.tuile-envie[data-envie="${film.id}"]`));
  const dialogue = choix.locator("dialog.confirmer-envie");
  tablette.gestes.repere("demande");
  await tablette.gestes.toucher(dialogue.locator("button.je-la-demande"), 300);
  await expect(dialogue.locator("button.retour-envies")).toBeVisible({ timeout: 20000 });
  tablette.gestes.repere("demande_ok");
  await tablette.gestes.pause(2200);
  await tablette.gestes.toucher(dialogue.locator("button.retour-envies"), 1000);

  // Le parent dit oui.
  const oui = pTelephone.locator("kf-envies-parents .a-repondre button.oui").first();
  await expect(oui).toBeVisible({ timeout: 20000 });
  telephone.gestes.repere("oui");
  await telephone.gestes.toucher(oui, 300);
  await attendre("étoiles débitées", async () => (await etat(claire)).etoiles?.lea?.disponible ?? 0, (n) => n === 7 - film.prix);
  tablette.gestes.repere("debit");
  await tablette.gestes.pause(3500);
  await arreter();
});

// ---------------------------------------------------------------------------
// T7 · Une tâche récurrente, à tour de rôle, qui apparaît à 17:30 et
// disparaît le lendemain si elle n'est pas faite

test("T7 recurrente", async ({ browser }) => {
  const { page, gestes } = await ecran(browser, "claire", "ordinateur");
  const panneau = await panneauPret(page);
  await globale(panneau);
  const arroser = await ticketDe(claire, "arroser");
  await demarrer("recurrente", [["ordinateur", page]]);

  await gestes.pause(1000);
  await gestes.toucher(panneau.locator(`section.colonne [data-ticket="${arroser.id}"] .titre`).first());
  const repeter = panneau.locator("kf-fiche kf-repeter");
  await expect(repeter).toBeVisible({ timeout: 20000 });
  gestes.repere("repeter");
  await gestes.toucher(repeter.locator('.frequences [role="radio"][data-valeur="semaine"]'), 1000);
  // Le samedi seul. Un samedi, il est déjà choisi (jour du jour par défaut) :
  // la souris s'y pose, pour laisser le temps de lire la première légende.
  const jours = repeter.locator("button.jour");
  let touches = 0;
  for (let i = 0; i < 7; i += 1) {
    const jour = jours.nth(i);
    const presse = (await jour.getAttribute("aria-pressed")) === "true";
    if (presse === (i === 5)) continue;
    await gestes.toucher(jour, 1000);
    touches += 1;
  }
  if (!touches) await gestes.survoler(jours.nth(5), 3000);
  gestes.repere("rotation");
  await gestes.toucher(repeter.locator('.modes-qui [role="radio"][data-valeur="tour_de_role"]'), 1000);
  for (const id of ["claire", "marc", "lea", "ines"]) {
    const puce = repeter.locator(`button.puce.membre[data-membre="${id}"]`);
    if (!(await puce.isVisible().catch(() => false))) continue;
    const presse = (await puce.getAttribute("aria-pressed")) === "true";
    if (presse !== (id === "lea" || id === "ines")) await gestes.toucher(puce, 1000);
  }
  const jourMeme = repeter.locator('.choix-apparitions [role="radio"][data-valeur="le_jour_meme"]');
  if (await jourMeme.isVisible().catch(() => false)) await gestes.toucher(jourMeme, 1000);
  // L'heure d'apparition (1.6.0) : la carte n'apparaît qu'à 17:30. Le champ
  // prend le focus sur ses heures, puis la saisie lente remplit les minutes.
  const heure = repeter.locator("#kf-repeter-heure-apparition");
  await expect(heure).toBeVisible({ timeout: 20000 });
  gestes.repere("heure");
  await gestes.survoler(heure, 300);
  await heure.focus();
  await heure.pressSequentially("1730", { delay: 220 });
  if ((await heure.inputValue()) !== "17:30") await heure.fill("17:30");
  await expect(heure).toHaveValue("17:30");
  await gestes.pause(2000);
  // Pas faite à temps (1.7.0) : la carte disparaît le lendemain. La pause
  // laisse le temps de lire la légende.
  const disparait = repeter.locator('.choix-depassee [role="radio"][data-valeur="retirer"]');
  gestes.repere("depassee");
  await gestes.toucher(disparait, 2600);
  await expect(disparait).toHaveAttribute("aria-checked", "true");
  gestes.repere("apercu");
  await gestes.survoler(repeter.locator(".resume-repeter"), 3200);
  gestes.repere("enregistre");
  await gestes.toucher(panneau.locator("kf-fiche button.enregistrer"), 600);
  await expect(panneau.locator("kf-fiche")).toBeHidden({ timeout: 20000 });
  await gestes.pause(1000);
  await gestes.toucher(panneau.locator("kf-entete button.roue"), 1000);
  gestes.repere("parametres");
  await gestes.survoler(panneau.locator("kf-param-recurrences").first(), 3000);
  await arreter();
});

// ---------------------------------------------------------------------------
// T8 · Les modèles de tâches

test("T8 modeles", async ({ browser }) => {
  const { page, gestes } = await ecran(browser, "claire", "ordinateur");
  const panneau = await panneauPret(page);
  await globale(panneau);
  await demarrer("modeles", [["ordinateur", page]]);

  await gestes.pause(1000);
  gestes.repere("menu");
  await gestes.toucher(panneau.locator("kf-entete button.bouton-modeles-entete"));
  const menu = panneau.locator("kf-menu-modeles");
  const ligne = menu.locator("li.ligne-modele").first();
  await expect(ligne).toBeVisible({ timeout: 20000 });
  const choisir = ligne.locator("button.choisir-modele");
  if (await choisir.isVisible().catch(() => false)) await gestes.survoler(choisir, 900);
  gestes.repere("applique");
  await gestes.toucher(ligne.locator("button.appliquer-modele"), 300);
  await expect(panneau.locator(".notification").first()).toBeVisible({ timeout: 20000 });
  gestes.repere("message");
  await gestes.pause(3500);
  gestes.repere("parametres");
  await gestes.toucher(panneau.locator("kf-entete button.roue"), 1000);
  await gestes.toucher(panneau.locator("kf-parametres button.ligne-nav-modeles"), 1000);
  await gestes.toucher(panneau.locator("kf-param-modeles .choisir-param-modele").first(), 1000);
  const clair = panneau.locator("#kf-modele-clair");
  if (await clair.isVisible({ timeout: 10000 }).catch(() => false)) await gestes.survoler(clair, 3000);
  else await gestes.pause(3000);
  await arreter();
});

// ---------------------------------------------------------------------------
// T9 · La langue de l'interface

test("T9 langue", async ({ browser }) => {
  const { page, gestes } = await ecran(browser, "claire", "ordinateur");
  const panneau = await panneauPret(page);
  await globale(panneau);
  const autre = LANGUE === "fr" ? "en" : "fr";
  try {
    await demarrer("langue", [["ordinateur", page]]);
    await gestes.pause(1000);
    await gestes.toucher(panneau.locator("kf-entete button.roue"), 1000);
    const choix = panneau.locator(".options [role=radiogroup].choix-langue");
    await expect(choix).toBeAttached({ timeout: 20000 });
    gestes.repere("options");
    await gestes.survoler(choix, 1200);
    const libelle = await panneau.locator("#kf-lbl-langue").textContent();
    gestes.repere("bascule");
    await gestes.toucher(choix.locator(`[role=radio][data-langue="${autre}"]`), 300);
    await expect(panneau.locator("#kf-lbl-langue")).not.toHaveText(libelle ?? "", { timeout: 20000 });
    await gestes.pause(2000);
    await gestes.toucher(panneau.locator(".tete-parametres button.retour"), 300);
    gestes.repere("autre_langue");
    await gestes.pause(3000);
    await gestes.toucher(panneau.locator("kf-entete button.roue"), 1000);
    await gestes.survoler(choix, 600);
    gestes.repere("retour");
    await gestes.toucher(choix.locator('[role=radio][data-langue="auto"]'), 300);
    await expect(panneau.locator("#kf-lbl-langue")).toHaveText(libelle ?? "", { timeout: 20000 });
    await gestes.pause(1500);
    await gestes.toucher(panneau.locator(".tete-parametres button.retour"), 2000);
    await arreter();
  } finally {
    await claire.envoyer("kanban_familial/reglages/modifier", { langue: "auto" }).catch(() => undefined);
  }
});
