/**
 * Les prises des modes opératoires des enfants, lot c (lot P4-c, analyse
 * 5.10 à 5.13) : E1 à E4, sur la carte murale de la tablette (compte
 * Tablette, disposition « un enfant à la fois »).
 *
 * Une prise par mode, du même nom ; une étape = etape("<id>"), le geste
 * (avec { etape } : le texte du bouton et l'image de la page écrite), et une
 * vérification côté serveur avant l'étape suivante.
 */
import { expect, test } from "@playwright/test";
import { attendre, clientClaire, type ClientHA } from "../../outils/ha.ts";
import { texteDe } from "../outils/geste.ts";
import { JEU, etat, fixerEtoiles, preparer, ticketDe } from "../preparer.ts";
import { arreter, carteTablette, configurer, demarrer, ecran, etape, finDEtape, nettoyer, prise } from "./commun.ts";

test.describe.configure({ mode: "default" });

let claire: ClientHA;

test.beforeAll(async () => {
  configurer(8);
  await preparer({ modes: true });
  claire = await clientClaire();
});

test.afterAll(() => claire?.fermer());
test.afterEach(nettoyer);

// ---------------------------------------------------------------------------
// E1 · Dire qui tu es

test("enfants-01-qui-es-tu", async ({ browser }) => {
  const { page, gestes } = await ecran(browser, "tablette", "tablette");
  const carte = await carteTablette(page);
  const qui = carte.locator("kf-qui-es-tu");
  await demarrer("enfants-01-qui-es-tu", [["tablette", page]]);

  await gestes.pause(800);
  await etape("qui");
  prise()?.noterBouton("qui", await texteDe(qui.locator("#kf-titre-qui")));
  await gestes.pause(1800);
  await gestes.toucher(qui.locator('button.bouton-enfant[data-membre="ines"]'), 1500, {
    etape: "qui",
    sansBouton: true,
    zone: qui.locator(".enfants"),
  });
  const entete = carte.locator("kf-entete");
  const toi = entete.locator(".qui");
  await expect(toi).toBeVisible({ timeout: 20000 });
  await etape("toi");
  await gestes.capture("toi", entete);
  await gestes.pause(1000);
  await etape("pas_moi");
  await gestes.toucher(entete.locator(".qui + button.bouton"), 1500, { etape: "pas_moi", zone: entete });
  await expect(qui).toBeVisible({ timeout: 20000 });
  await etape("encore");
  await gestes.toucher(qui.locator('button.bouton-enfant[data-membre="lea"]'), 1200, {
    etape: "encore",
    sansBouton: true,
    zone: qui.locator(".enfants"),
  });
  await expect(toi).toBeVisible({ timeout: 20000 });
  await gestes.pause(1500);
  await arreter();
});

// ---------------------------------------------------------------------------
// E2 · Prendre une tâche et la finir

test("enfants-02-prendre-une-tache", async ({ browser }) => {
  const chat = await ticketDe(claire, "chat");
  const { page, gestes } = await ecran(browser, "tablette", "tablette");
  const carte = await carteTablette(page);
  const qui = carte.locator("kf-qui-es-tu");
  await demarrer("enfants-02-prendre-une-tache", [["tablette", page]]);

  await gestes.pause(800);
  await etape("qui");
  await gestes.toucher(qui.locator('button.bouton-enfant[data-membre="lea"]'), 1500, {
    etape: "qui",
    sansBouton: true,
    zone: qui.locator(".enfants"),
  });
  const vue = carte.locator("kf-vue-un-enfant");
  const tache = vue.locator(`[data-ticket="${chat.id}"]`).first();
  await expect(tache).toBeVisible({ timeout: 20000 });
  await etape("cest_moi");
  await gestes.toucher(tache.locator("button.preneur").first(), 2000, { etape: "cest_moi", zone: tache });
  await attendre("chat pris par Léa", () => ticketDe(claire, "chat"), (t) => t.assignes.includes("lea"));
  const prise1 = vue.locator(`[data-ticket="${chat.id}"]`).first();
  await etape("commencer");
  // L'image part du titre « Mes tâches » : cadrée sur la seule tâche, elle
  // coupait le titre en haut (relecture).
  await gestes.toucher(prise1.locator('button[data-action="commencer"]').first(), 2000, {
    etape: "commencer",
    zone: [vue.locator(".tete-mes-taches"), prise1],
  });
  await attendre("chat commencé", async () => (await ticketDe(claire, "chat")).statut, (s) => s === "en_cours");
  const enCours = vue.locator(`[data-ticket="${chat.id}"]`).first();
  await etape("finir");
  // La bulle « Bravo ! » ne dure que 4 s : le toucher tombe à la fin de
  // l'étape, pour que la bulle soit à l'écran pendant l'étape suivante.
  const fini = enCours.locator('button[data-action="finir"]').first();
  await gestes.survoler(fini, 1000);
  await finDEtape(1);
  await gestes.toucher(fini, 300, { etape: "finir", zone: [vue.locator(".tete-mes-taches"), enCours] });
  const bravo = carte.locator("kf-felicitation .felicitation").first();
  await expect(bravo).toBeVisible({ timeout: 5000 });
  const texteBravo = await texteDe(bravo);
  await etape("bravo");
  prise()?.noterBouton("bravo", texteBravo);
  // L'avatar et le prénom avec la bulle : cadrée sur la seule bulle, l'image
  // coupait l'avatar et le prénom à gauche (relecture).
  await gestes.capture("bravo", [vue.locator(".tete-un-enfant kf-avatar"), bravo]);
  await attendre("chat fait", async () => (await ticketDe(claire, "chat")).statut, (s) => s === "fait");
  await gestes.pause(2500);
  await arreter();
});

// ---------------------------------------------------------------------------
// E3 · Proposer une idée

test("enfants-03-proposer-une-idee", async ({ browser }) => {
  const { page, gestes } = await ecran(browser, "tablette", "tablette");
  const carte = await carteTablette(page);
  const qui = carte.locator("kf-qui-es-tu");
  await demarrer("enfants-03-proposer-une-idee", [["tablette", page]]);

  await gestes.pause(800);
  await etape("qui");
  await gestes.toucher(qui.locator('button.bouton-enfant[data-membre="ines"]'), 1500, {
    etape: "qui",
    sansBouton: true,
    zone: qui.locator(".enfants"),
  });
  const bouton = carte.locator("kf-entete button.creer.idee-enfant");
  await expect(bouton).toBeVisible({ timeout: 20000 });
  await etape("idee");
  await gestes.toucher(bouton, 1500, { etape: "idee", zone: carte.locator("kf-entete") });
  const idee = carte.locator("kf-idee-enfant");
  const tuiles = idee.locator(".tuiles-idee");
  await expect(tuiles).toBeVisible({ timeout: 20000 });
  await etape("picto");
  await gestes.pause(1200);
  await gestes.toucher(idee.locator('button.tuile-idee[data-picto="🎲"]'), 1500, { etape: "picto", zone: tuiles });
  const champ = idee.locator(".raconter-idee input.champ");
  await expect(champ).toBeVisible({ timeout: 20000 });
  await etape("raconter");
  await gestes.ecrire(champ, JEU.modes.ideeRacontee, 1200);
  await gestes.capture("raconter", idee.locator(".raconter-idee"));
  await etape("envoyer");
  await gestes.toucher(idee.locator("button.envoyer-idee"), 300, { etape: "envoyer", zone: idee.locator(".raconter-idee") });
  const partie = idee.locator(".idee-partie");
  await expect(partie).toBeVisible({ timeout: 20000 });
  await attendre(
    "idée d'Inès reçue",
    async () => (await etat(claire)).tickets.some((t) => t.statut === "idee" && t.titre.includes(JEU.modes.ideeRacontee)),
    (ok) => ok,
  );
  await etape("partie");
  await gestes.pause(600);
  await gestes.capture("partie", partie);
  await gestes.pause(2600);
  await gestes.toucher(partie.locator(".boutons-idee button.primaire"), 1500);
  await arreter();
});

// ---------------------------------------------------------------------------
// E4 · Voir ses étoiles et demander une envie

test("enfants-04-mes-etoiles", async ({ browser }) => {
  // Léa a 7 étoiles et aucune demande en attente pour le film.
  await fixerEtoiles(claire, "lea", 7);
  const envies = ((await etat(claire)).envies_proposees ?? [])
    .filter((e) => !e.archive)
    .sort((a, b) => a.ordre - b.ordre);
  const film = envies[2];
  if (!film) throw new Error("envie « film » introuvable");

  const { page, gestes } = await ecran(browser, "tablette", "tablette");
  const carte = await carteTablette(page);
  const qui = carte.locator("kf-qui-es-tu");
  await demarrer("enfants-04-mes-etoiles", [["tablette", page]]);

  await gestes.pause(800);
  await etape("qui");
  await gestes.toucher(qui.locator('button.bouton-enfant[data-membre="lea"]'), 1500, {
    etape: "qui",
    sansBouton: true,
    zone: qui.locator(".enfants"),
  });
  const pastille = carte.locator("kf-vue-un-enfant button.pastille-etoiles");
  await expect(pastille).toBeVisible({ timeout: 20000 });
  await etape("etoiles");
  // L'avatar, le prénom et la pastille : la tête entière fait toute la
  // largeur, et l'étoile y était minuscule (relecture).
  await gestes.toucher(pastille, 1500, {
    etape: "etoiles",
    sansBouton: true,
    zone: [carte.locator("kf-vue-un-enfant .tete-un-enfant kf-avatar"), pastille],
  });
  const mes = carte.locator("kf-mes-etoiles");
  await expect(mes.locator(".grille-etoiles")).toBeVisible({ timeout: 20000 });
  await etape("mes_etoiles");
  prise()?.noterBouton("mes_etoiles", await texteDe(mes.locator("#kf-titre-mes-etoiles")));
  await gestes.survoler(mes.locator(".grille-etoiles"), 1500);
  await gestes.capture("mes_etoiles", mes.locator("section.mes-etoiles"));
  const choisir = mes.locator("button.bouton-envie.vers-liste");
  await etape("choisir");
  await gestes.toucher(choisir, 1500, { etape: "choisir", zone: choisir });
  const choix = carte.locator("kf-choix-envie");
  const tuile = choix.locator(`.tuile-envie[data-envie="${film.id}"]`);
  await expect(tuile).toBeVisible({ timeout: 20000 });
  await etape("envie");
  await gestes.pause(1500);
  await gestes.toucher(tuile, 1500, { etape: "envie", sansBouton: true, zone: tuile.locator("xpath=..") });
  const dialogue = choix.locator("dialog.confirmer-envie");
  const demander = dialogue.locator("button.je-la-demande");
  await expect(demander).toBeVisible({ timeout: 20000 });
  await etape("demander");
  await gestes.toucher(demander, 300, { etape: "demander", zone: dialogue });
  const retour = dialogue.locator("button.retour-envies");
  await expect(retour).toBeVisible({ timeout: 20000 });
  await attendre("demande de Léa", async () => (await etat(claire)).etoiles?.lea?.disponible ?? 99, (n) => n === 7 - film.prix);
  await etape("demande");
  prise()?.noterBouton("demande", await texteDe(dialogue.locator("h2, h1").first()));
  await gestes.pause(600);
  await gestes.capture("demande", dialogue);
  await gestes.pause(2800);
  await gestes.toucher(retour, 1200);
  await arreter();
});
