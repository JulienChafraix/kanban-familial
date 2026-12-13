/**
 * Les prises des modes opératoires des parents, lot a (lot P4-c, analyse 5.1
 * à 5.4) : P1 (premier réglage, sur la HA vierge), puis P2 à P4, à
 * l'ordinateur, avec le compte de Claire.
 *
 * P1 a besoin d'une HA où l'intégration n'est pas encore ajoutée : c'est le
 * premier mode du lot a, et `refaire.sh` part toujours d'une HA neuve. La
 * préparation du jeu (`preparer({ modes: true })`) vient après lui.
 */
import { expect, test, type Locator, type Page } from "@playwright/test";
import { attendre, clientClaire, lireComptes, rest, type ClientHA } from "../../outils/ha.ts";
import type { Gestes } from "../outils/geste.ts";
import { JEU, etat, jour, miseEnPlaceRecurrente, preparer, ticketDe, ticketParTitre } from "../preparer.ts";
import { arreter, configurer, demarrer, ecran, etape, globale, nettoyer, panneauPret, prise } from "./commun.ts";
import { texteDe } from "../outils/geste.ts";

test.describe.configure({ mode: "default" });

let claire: ClientHA | null = null;

/** Le jeu, préparé une fois, après le premier réglage. */
async function pret(): Promise<ClientHA> {
  if (!claire) {
    await preparer({ modes: true });
    claire = await clientClaire();
  }
  return claire;
}

test.beforeAll(() => configurer(8));
test.afterAll(() => claire?.fermer());
test.afterEach(nettoyer);

async function entrees(): Promise<{ state: string }[]> {
  return rest<{ state: string }[]>("/api/config/config_entries/entry?domain=kanban_familial", {
    jeton: lireComptes().longue_duree,
  });
}

/**
 * Les réparations en attente (une alerte de Home Assistant Alerts, par
 * exemple) sont ignorées : elles s'afficheraient en tête des Paramètres.
 */
async function ignorerReparations(): Promise<void> {
  const client = await clientClaire();
  try {
    const { issues } = await client.envoyer<{ issues: { domain: string; issue_id: string; ignored: boolean }[] }>(
      "repairs/list_issues",
    );
    for (const probleme of issues.filter((i) => !i.ignored)) {
      await client
        .envoyer("repairs/ignore_issue", { domain: probleme.domain, issue_id: probleme.issue_id, ignore: true })
        .catch(() => undefined);
    }
  } finally {
    client.fermer();
  }
}

/** Le premier bouton visible dont le nom correspond. */
async function boutonVisible(zone: Locator | Page, nom: RegExp): Promise<Locator | null> {
  const boutons = zone.getByRole("button", { name: nom });
  const n = await boutons.count();
  for (let i = 0; i < n; i += 1) {
    if (await boutons.nth(i).isVisible().catch(() => false)) return boutons.nth(i);
  }
  return null;
}

/** Un membre, au rythme d'une étape à part ou de l'étape « autres ». */
async function membre(
  gestes: Gestes,
  panneau: Locator,
  m: { prenom: string; role: "parent" | "enfant"; kawaii: string; compte?: string; personne?: string },
  rapide: boolean,
): Promise<void> {
  const param = panneau.locator("kf-param-membres");
  const form = param.locator("form.formulaire-param");
  const pause = rapide ? 500 : 1000;
  if (rapide) await gestes.toucher(param.locator(".tete-param button.bouton.petit"), pause);
  await expect(form.locator("#kf-membre-prenom")).toBeVisible({ timeout: 20000 });
  await gestes.ecrire(form.locator("#kf-membre-prenom"), m.prenom, pause);
  await gestes.toucher(form.locator(`[role="radio"][data-valeur="${m.role}"]`), pause);
  await gestes.toucher(form.locator(`button.kawaii-choix[data-kawaii="${m.kawaii}"]`), pause);
  if (!rapide) await etape("compte");
  if (m.personne) {
    const personne = form.locator("#kf-membre-personne");
    await gestes.survoler(personne, 300);
    const tag = await personne.evaluate((el) => el.tagName.toLowerCase());
    if (tag === "select") await personne.selectOption(m.personne);
    else await personne.fill(m.personne);
    await gestes.pause(pause);
  }
  if (m.compte) {
    const compte = form.locator("#kf-membre-compte");
    await gestes.survoler(compte, 300);
    await compte.selectOption(m.compte);
    await gestes.pause(pause);
    if (!rapide) await gestes.capture("compte", compte.locator("xpath=.."));
  }
  if (!rapide) {
    await gestes.pause(1500);
    await etape("enregistrer");
  }
  await gestes.toucher(form.locator('button[type="submit"]'), pause, rapide ? {} : { etape: "enregistrer", zone: form });
  await expect(form).toBeHidden({ timeout: 20000 });
}

// ---------------------------------------------------------------------------
// P1 · Premier réglage (HA vierge)

test("parents-01-premier-reglage", async ({ browser }) => {
  if ((await entrees()).length > 0) {
    throw new Error("Le premier réglage demande une HA vierge (intégration déjà ajoutée) : down -v, puis recommencer.");
  }
  const comptes = lireComptes().comptes;
  await ignorerReparations();
  const { page, gestes } = await ecran(browser, "claire", "ordinateur");
  await page.goto("/config/dashboard");
  const barre = page.locator("ha-sidebar");
  await expect(barre).toBeVisible({ timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await demarrer("parents-01-premier-reglage", [["ordinateur", page]]);

  // 1. Paramètres › Appareils et services.
  await gestes.pause(800);
  await etape("config");
  const appareils = page.getByText(JEU.modes.ha.appareils, { exact: true }).first();
  await gestes.toucher(appareils, 1500, { etape: "config" });

  // 2. Ajouter une intégration.
  const ajouter = page.getByRole("button", { name: JEU.modes.ha.ajouterIntegration }).first();
  await expect(ajouter).toBeVisible({ timeout: 30000 });
  await etape("ajouter");
  await gestes.toucher(ajouter, 1500, { etape: "ajouter" });

  // 3. Chercher « Kanban », choisir « Kanban familial ».
  const dialogue = page.locator("dialog-add-integration");
  const champ = dialogue.locator("input").first();
  await expect(champ).toBeVisible({ timeout: 20000 });
  await etape("chercher");
  await gestes.ecrire(champ, JEU.modes.ha.recherche, 800);
  const kanban = dialogue.getByText("Kanban familial", { exact: true }).first();
  await expect(kanban).toBeVisible({ timeout: 20000 });
  await gestes.toucher(kanban, 1500, { etape: "chercher", zone: dialogue.locator("ha-dialog, ha-md-dialog, ha-wa-dialog").first().or(dialogue).first() });

  // 4. Le flux : valider, puis « Terminer ». Le bouton de validation n'est
  // pas cité (son texte change d'une version de HA à l'autre).
  const flux = page.locator("dialog-data-entry-flow");
  await expect(flux).toBeAttached({ timeout: 30000 });
  await etape("valider");
  // HA 2026.11 : « Ignorer et terminer » (« Skip and finish ») quand aucune
  // pièce n'est choisie ; « Terminer » sinon.
  const terminer = new RegExp(`(^|\\s)${JEU.modes.ha.terminer}$`, "i");
  const limite = Date.now() + 60000;
  let fin: Locator | null = null;
  while (Date.now() < limite) {
    fin = await boutonVisible(flux, terminer);
    if (fin) break;
    const valider = await boutonVisible(flux, /^(Valider|Soumettre|Envoyer|Suivant|Submit|Next|OK)$/i);
    if (valider) await gestes.toucher(valider, 1500, { etape: "valider", sansBouton: true, sansCapture: true });
    else await gestes.pause(800);
  }
  if (!fin) throw new Error("flux de configuration : pas de bouton de fin");
  await attendre("entrée chargée", entrees, (l) => l.length === 1 && l[0].state === "loaded");
  await gestes.toucher(fin, 1200, { etape: "valider", zone: flux.locator("ha-dialog, ha-md-dialog, ha-wa-dialog").first().or(flux).first() });

  // 5. Le panneau « Kanban » dans la barre latérale.
  const lien = barre.locator('[href="/kanban-familial"]').first();
  if (!(await lien.isVisible({ timeout: 8000 }).catch(() => false))) {
    await page.reload();
    await expect(lien).toBeVisible({ timeout: 30000 });
  }
  await etape("panneau");
  await gestes.toucher(lien, 300, { etape: "panneau" });
  const panneau = page.locator("kanban-familial-panel");
  await expect(panneau).toBeAttached({ timeout: 30000 });
  await expect
    .poll(() => panneau.evaluate((el) => (el as unknown as { _etat: unknown })._etat !== null), { timeout: 30000 })
    .toBe(true);
  await gestes.pause(1500);

  // 6. Paramètres.
  await etape("parametres");
  await gestes.toucher(panneau.locator("kf-entete button.roue"), 1500, { etape: "parametres", zone: panneau.locator("kf-entete") });

  // 7 à 9. Claire : prénom, rôle, avatar ; son compte ; enregistrer.
  const membres = panneau.locator("kf-param-membres");
  await expect(membres).toBeVisible({ timeout: 20000 });
  await etape("membre");
  await gestes.toucher(membres.locator(".tete-param button.bouton.petit"), 1000, { etape: "membre", zone: membres.locator(".tete-param") });
  await membre(
    gestes,
    panneau,
    { prenom: "Claire", role: "parent", kawaii: "hibou", personne: "person.claire", compte: comptes.claire.utilisateur_id },
    false,
  );

  // 10. Les autres, plus vite.
  await etape("autres");
  await membre(gestes, panneau, { prenom: "Marc", role: "parent", kawaii: "panda", compte: comptes.marc.utilisateur_id }, true);
  await membre(gestes, panneau, { prenom: "Léa", role: "enfant", kawaii: "renard" }, true);
  await membre(gestes, panneau, { prenom: "Inès", role: "enfant", kawaii: "lapin" }, true);
  await gestes.capture("autres", membres);

  // 11. Un groupe libre : Léa et Inès.
  const groupes = panneau.locator("kf-param-groupes");
  await groupes.scrollIntoViewIfNeeded();
  await etape("groupes");
  await gestes.toucher(groupes.locator(".tete-param button.bouton.petit"), 1000, { etape: "groupes", zone: groupes });
  const formGroupe = groupes.locator("form.formulaire-param");
  await gestes.ecrire(formGroupe.locator("#kf-groupe-nom"), JEU.modes.groupe, 600);
  for (const prenom of ["Léa", "Inès"]) {
    await gestes.toucher(formGroupe.locator("label.case-membre").filter({ hasText: prenom }).locator("input"), 500);
  }
  await gestes.toucher(formGroupe.locator('button[type="submit"]'), 800);
  await expect(formGroupe).toBeHidden({ timeout: 20000 });

  // 12. Un projet : nom, icône, couleur, coup de main par défaut.
  const projets = panneau.locator("kf-param-projets");
  await projets.scrollIntoViewIfNeeded();
  await etape("projet");
  await gestes.toucher(projets.locator(".tete-param button.bouton.petit"), 1000, { etape: "projet", zone: projets });
  const formProjet = projets.locator("form.formulaire-param");
  await gestes.ecrire(formProjet.locator("#kf-projet-nom"), JEU.modes.projet.nom, 600);
  await gestes.toucher(formProjet.locator(".ligne-icone button"), 600);
  const recherche = formProjet.locator("kf-recherche-icone input").first();
  await gestes.ecrire(recherche, JEU.modes.projet.recherche, 600);
  const icone = formProjet
    .locator("kf-recherche-icone button.icone-choix")
    .filter({ has: page.locator(".nom-icone", { hasText: new RegExp(`^${JEU.modes.projet.recherche}$`) }) })
    .first();
  await gestes.toucher(icone, 600);
  await gestes.toucher(formProjet.locator("button.pastille-couleur").nth(3), 500);
  await gestes.toucher(formProjet.locator('[role="radio"][data-valeur="coup_de_main"]'), 600);
  await gestes.toucher(formProjet.locator('button[type="submit"]'), 800);
  await expect(formProjet).toBeHidden({ timeout: 20000 });

  // 13. Retour au tableau.
  await etape("pret");
  await gestes.toucher(panneau.locator(".tete-parametres button.retour"), 2500, { etape: "pret", zone: panneau.locator(".tete-parametres") });
  await arreter();

  // Le contrôle côté serveur : quatre membres, le groupe et le projet.
  const client = await clientClaire();
  try {
    const courant = await etat(client);
    expect(courant.membres.map((m) => m.prenom).sort()).toEqual(["Claire", "Inès", "Léa", "Marc"]);
    expect((courant.groupes ?? []).some((g) => g.nom === JEU.modes.groupe)).toBe(true);
    expect(courant.projets.some((p) => p.nom === JEU.modes.projet.nom)).toBe(true);
  } finally {
    client.fermer();
  }
});

// ---------------------------------------------------------------------------
// P2 · Créer un ticket

test("parents-02-creer-un-ticket", async ({ browser }) => {
  const client = await pret();
  const { page, gestes } = await ecran(browser, "claire", "ordinateur");
  const panneau = await panneauPret(page);
  await globale(panneau);
  await demarrer("parents-02-creer-un-ticket", [["ordinateur", page]]);

  await gestes.pause(800);
  await etape("nouveau");
  await gestes.toucher(panneau.locator("kf-entete button.creer"), 1200, { etape: "nouveau", zone: panneau.locator("kf-entete") });
  const fiche = panneau.locator("kf-fiche");
  const titre = fiche.locator('input[name="titre"]');
  await expect(titre).toBeVisible({ timeout: 20000 });
  await etape("titre");
  await gestes.ecrire(titre, JEU.nouveauTicket.titre, 800);
  await gestes.capture("titre", titre.locator("xpath=.."));
  await etape("projet");
  const projet = fiche.locator("select#kf-fiche-projet");
  await gestes.survoler(projet, 300);
  await projet.selectOption("maison");
  await gestes.capture("projet", projet.locator("xpath=.."));
  await gestes.pause(1000);
  await etape("assigne");
  const lea = fiche.locator('button.puce.membre[data-membre="lea"]');
  await gestes.toucher(lea, 1200, { etape: "assigne", zone: lea.locator("xpath=..") });
  await etape("echeance");
  const echeance = fiche.locator("#kf-fiche-echeance");
  await gestes.survoler(echeance, 300);
  await echeance.fill(jour(1));
  await gestes.pause(800);
  const heure = fiche.locator('input[data-champ="heure"]');
  if (await heure.isVisible().catch(() => false)) {
    await gestes.survoler(heure, 300);
    await heure.focus();
    await heure.pressSequentially("1800", { delay: 220 });
    if ((await heure.inputValue()) !== "18:00") await heure.fill("18:00");
  }
  await gestes.pause(800);
  await gestes.capture("echeance", echeance.locator("xpath=../.."));
  await etape("picto");
  const picto = fiche.locator("kf-selecteur-picto button.picto-choix", { hasText: JEU.nouveauTicket.picto }).first();
  await gestes.toucher(picto, 1200, { etape: "picto", zone: fiche.locator("kf-selecteur-picto") });
  await etape("nature");
  await gestes.toucher(fiche.locator('.bloc-nature [role="radio"][data-valeur="coup_de_main"]'), 1500, {
    etape: "nature",
    zone: fiche.locator(".bloc-nature"),
  });
  await etape("enregistrer");
  await gestes.toucher(fiche.locator("button.enregistrer"), 600, { etape: "enregistrer" });
  await expect(fiche).toBeHidden({ timeout: 15000 });
  const cree = await attendre(
    "ticket créé",
    async () => (await etat(client)).tickets.find((t) => t.titre === JEU.nouveauTicket.titre),
    (t) => Boolean(t),
  );
  const carte = panneau.locator(`[data-ticket="${cree?.id}"]`).first();
  await expect(carte).toBeVisible({ timeout: 20000 });
  await etape("carte");
  await gestes.survoler(carte, 600);
  await gestes.capture("carte", carte);
  await gestes.pause(2000);
  await arreter();
});

// ---------------------------------------------------------------------------
// P3 · Une tâche récurrente

test("parents-03-tache-recurrente", async ({ browser }) => {
  const client = await pret();
  await miseEnPlaceRecurrente(client);
  const arroser = await ticketDe(client, "arroser");
  const { page, gestes } = await ecran(browser, "claire", "ordinateur");
  const panneau = await panneauPret(page);
  await globale(panneau);
  await demarrer("parents-03-tache-recurrente", [["ordinateur", page]]);

  await gestes.pause(800);
  await etape("ouvrir");
  const carte = panneau.locator(`section.colonne [data-ticket="${arroser.id}"]`).first();
  await gestes.toucher(carte.locator(".titre"), 1200, { etape: "ouvrir", zone: carte });
  const repeter = panneau.locator("kf-fiche kf-repeter");
  await expect(repeter).toBeVisible({ timeout: 20000 });
  await repeter.scrollIntoViewIfNeeded();
  await etape("frequence");
  await gestes.toucher(repeter.locator('.frequences [role="radio"][data-valeur="semaine"]'), 1200, {
    etape: "frequence",
    zone: repeter.locator(".frequences"),
  });
  await etape("jours");
  const jours = repeter.locator("button.jour");
  for (let i = 0; i < 7; i += 1) {
    const j = jours.nth(i);
    const presse = (await j.getAttribute("aria-pressed")) === "true";
    if (presse !== (i === 5)) await gestes.toucher(j, 700);
  }
  await gestes.capture("jours", jours.first().locator("xpath=.."));
  await etape("rotation");
  await gestes.toucher(repeter.locator('.modes-qui [role="radio"][data-valeur="tour_de_role"]'), 800, {
    etape: "rotation",
    zone: repeter.locator(".modes-qui"),
  });
  for (const id of ["claire", "marc", "lea", "ines"]) {
    const puce = repeter.locator(`button.puce.membre[data-membre="${id}"]`);
    if (!(await puce.isVisible().catch(() => false))) continue;
    const presse = (await puce.getAttribute("aria-pressed")) === "true";
    if (presse !== (id === "lea" || id === "ines")) await gestes.toucher(puce, 700);
  }
  await etape("apparition");
  const jourMeme = repeter.locator('.choix-apparitions [role="radio"][data-valeur="le_jour_meme"]');
  await gestes.toucher(jourMeme, 1200, { etape: "apparition", zone: repeter.locator(".choix-apparitions") });
  const heure = repeter.locator("#kf-repeter-heure-apparition");
  await expect(heure).toBeVisible({ timeout: 20000 });
  await etape("heure");
  await gestes.survoler(heure, 300);
  await heure.focus();
  await heure.pressSequentially("1730", { delay: 220 });
  if ((await heure.inputValue()) !== "17:30") await heure.fill("17:30");
  await expect(heure).toHaveValue("17:30");
  await gestes.pause(800);
  await gestes.capture("heure", heure.locator("xpath=.."));
  await etape("apercu");
  const resume = repeter.locator(".resume-repeter");
  await gestes.survoler(resume, 1500);
  await gestes.capture("apercu", resume);
  await etape("enregistrer");
  await gestes.toucher(panneau.locator("kf-fiche button.enregistrer"), 600, { etape: "enregistrer" });
  await expect(panneau.locator("kf-fiche")).toBeHidden({ timeout: 20000 });
  await gestes.pause(800);
  await etape("parametres");
  await gestes.toucher(panneau.locator("kf-entete button.roue"), 1000, { etape: "parametres", zone: panneau.locator("kf-entete") });
  const recurrences = panneau.locator("kf-param-recurrences").first();
  await expect(recurrences).toBeVisible({ timeout: 20000 });
  const regle = recurrences.locator("li.ligne-regle").filter({ hasText: JEU.recurrente.titre }).first();
  await regle.scrollIntoViewIfNeeded();
  await gestes.survoler(regle, 1200);
  const modifier = regle.locator("button.modifier-regle");
  await expect(modifier).toBeVisible({ timeout: 20000 });
  await etape("modifier");
  await gestes.toucher(modifier, 1200, { etape: "modifier", zone: regle });
  const heureRegle = panneau.locator("#kf-repeter-heure-apparition");
  await expect(heureRegle).toBeVisible({ timeout: 20000 });
  await heureRegle.scrollIntoViewIfNeeded();
  await etape("regle");
  await gestes.survoler(heureRegle, 300);
  await heureRegle.focus();
  await heureRegle.pressSequentially("1800", { delay: 220 });
  if ((await heureRegle.inputValue()) !== "18:00") await heureRegle.fill("18:00");
  await expect(heureRegle).toHaveValue("18:00");
  await gestes.pause(800);
  await gestes.capture("regle", heureRegle.locator("xpath=.."));
  await etape("enregistrer_regle");
  await gestes.toucher(panneau.locator("kf-fiche button.enregistrer"), 600, { etape: "enregistrer_regle" });
  await expect(panneau.locator("kf-fiche")).toBeHidden({ timeout: 20000 });
  await gestes.pause(2000);
  await arreter();
});

// ---------------------------------------------------------------------------
// P4 · Les modèles de tâches

test("parents-04-modeles", async ({ browser }) => {
  const client = await pret();
  const linge = JEU.tickets.find((t) => t.picto === "🧺" && t.groupe === "enfants");
  if (!linge) throw new Error("ticket du linge introuvable dans le jeu");
  const ticket = await ticketParTitre(client, linge.titre);
  if (!ticket) throw new Error("ticket du linge introuvable");
  const avant = (await etat(client)).tickets.filter((t) => t.titre === linge.titre).length;
  const { page, gestes } = await ecran(browser, "claire", "ordinateur");
  const panneau = await panneauPret(page);
  await globale(panneau);
  await demarrer("parents-04-modeles", [["ordinateur", page]]);

  await gestes.pause(800);
  await etape("ouvrir");
  const carte = panneau.locator(`section.colonne [data-ticket="${ticket.id}"]`).first();
  await gestes.toucher(carte.locator(".titre"), 1200, { etape: "ouvrir", zone: carte });
  const fiche = panneau.locator("kf-fiche");
  const commeModele = fiche.locator("button.enregistrer-comme-modele");
  await expect(commeModele).toBeVisible({ timeout: 20000 });
  await etape("comme_modele");
  await gestes.toucher(commeModele, 1200, { etape: "comme_modele" });
  const formModele = panneau.locator("kf-fiche-modele");
  await expect(formModele.locator(".segments-modele").first()).toBeVisible({ timeout: 20000 });
  await etape("pour_qui");
  const chacun = formModele.locator('.segments-modele [data-valeur="chacun"]');
  await gestes.toucher(chacun, 800, { etape: "pour_qui", zone: chacun.locator("xpath=../..") });
  for (const id of ["lea", "ines"]) {
    const puce = formModele.locator(`button.puce.membre[data-membre="${id}"]`);
    if (!(await puce.isVisible().catch(() => false))) continue;
    if ((await puce.getAttribute("aria-pressed")) !== "true") await gestes.toucher(puce, 700);
  }
  await etape("echeance");
  const echeance = formModele.locator("select#kf-modele-echeance");
  await echeance.scrollIntoViewIfNeeded();
  await gestes.survoler(echeance, 300);
  await echeance.selectOption("aujourd_hui");
  await gestes.pause(800);
  await gestes.capture("echeance", echeance.locator("xpath=.."));
  await etape("clair");
  const clair = formModele.locator(".encadre-clair");
  await clair.scrollIntoViewIfNeeded();
  await gestes.survoler(clair, 1500);
  await gestes.capture("clair", clair);
  await etape("enregistrer");
  await gestes.toucher(formModele.locator("button.enregistrer-modele"), 1000, { etape: "enregistrer" });
  await expect(formModele).toBeHidden({ timeout: 20000 });
  // La fiche du ticket revient après l'enregistrement du modèle : « Annuler ».
  await gestes.pause(800);
  const annulerFiche = fiche.locator("button.bouton.annuler");
  if (await annulerFiche.isVisible().catch(() => false)) {
    await gestes.toucher(annulerFiche, 300);
    await expect(fiche).toBeHidden({ timeout: 10000 });
  }
  await etape("menu");
  await gestes.toucher(panneau.locator("kf-entete button.bouton-modeles-entete"), 1200, {
    etape: "menu",
    zone: panneau.locator("kf-entete"),
  });
  const menu = panneau.locator("kf-menu-modeles");
  const ligne = menu.locator("li.ligne-modele").filter({ hasText: linge.titre }).first();
  await expect(ligne).toBeVisible({ timeout: 20000 });
  await etape("appliquer");
  await gestes.toucher(ligne.locator("button.appliquer-modele"), 300, { etape: "appliquer", zone: menu });
  const message = panneau.locator(".notification").first();
  await expect(message).toBeVisible({ timeout: 20000 });
  await attendre(
    "un ticket chacun",
    async () => (await etat(client)).tickets.filter((t) => t.titre === linge.titre).length,
    (n) => n >= avant + 2,
  );
  await etape("message");
  await gestes.pause(500);
  await gestes.capture("message", message);
  prise()?.noterBouton("message", await texteDe(message));
  await gestes.pause(2500);
  await arreter();
});
