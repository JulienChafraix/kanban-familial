/**
 * Les prises des modes opératoires des parents, lot b (lot P4-c, analyse 5.5
 * à 5.9) : P5 à P9, à l'ordinateur (compte de Claire), avec la tablette pour
 * P5 et le téléphone Android (émulateur « kanban-video », app Companion)
 * pour les notifications de P6 et P8.
 *
 * Sans émulateur, P6 et P8 se replient comme T5 (P4-b) : la vraie
 * notification est reçue par le téléphone d'essai, et le montage pose la
 * carte de son texte réel avec le sous-titre de repli. Ces médias-là ne se
 * commitent pas (CA14).
 */
import { expect, test, type Locator } from "@playwright/test";
import { attendre, clientClaire, lireComptes, type ClientHA } from "../../outils/ha.ts";
import { preparerAndroid, type TelephoneAndroid } from "../android/telephone.ts";
import { texteDe, type Gestes } from "../outils/geste.ts";
import type { EnregistreurExterne } from "../outils/prise.ts";
import { ecouterTelephone, type NotificationRecue } from "../outils/telephone.ts";
import {
  JEU,
  TABLEAU_TABLETTE,
  configurerCarteTablette,
  etat,
  finTablette,
  fixerEtoiles,
  inesFinitChaussures,
  leaDemandeEnvie,
  miseEnPlaceTablette,
  miseEnPlaceValider,
  notificationsDeClaire,
  preparer,
  ticketDe,
  ticketParTitre,
  type TicketHA,
} from "../preparer.ts";
import {
  LANGUE,
  arreter,
  carteTablette,
  configurer,
  demarrer,
  ecran,
  etape,
  globale,
  nettoyer,
  panneauPret,
  prise,
} from "./commun.ts";

test.describe.configure({ mode: "default" });

let claire: ClientHA;
let android: TelephoneAndroid | null = null;

test.beforeAll(async () => {
  configurer(12);
  await preparer({ modes: true });
  claire = await clientClaire();
  const comptes = lireComptes();
  const mdp = comptes.comptes.claire.mot_de_passe;
  const resultat = mdp
    ? await preparerAndroid({ langue: LANGUE, identifiant: "claire", motDePasse: mdp, jeton: comptes.longue_duree })
    : { raison: "mot de passe de Claire absent" };
  if ("telephone" in resultat) {
    android = resultat.telephone;
    console.log("Android : app Companion connectée, les notifications seront filmées.");
  } else {
    console.warn(`Android : repli sur la carte du texte réel (${resultat.raison}).`);
  }
});

test.afterAll(() => claire?.fermer());
test.afterEach(nettoyer);

/** Coup de main dans Fait et plus rien à vérifier (P3-g). */
function valide(ticket: TicketHA | undefined): boolean {
  return ticket?.statut === "fait" && !ticket.verification;
}

/** Le téléphone Android prêt pour une prise, ou null (repli). */
async function telephonePret(): Promise<TelephoneAndroid | null> {
  if (!android) return null;
  try {
    await android.preparerPrise();
    return android;
  } catch (erreur) {
    console.warn(`Android : téléphone pas prêt (${String(erreur)}), repli.`);
    await android.terminer().catch(() => undefined);
    return null;
  }
}

/** Le haut du film du téléphone : là où le volet montre la notification. */
function captureTelephone(etapeId: string): void {
  prise()?.noterCapture(etapeId, {
    t: Date.now(),
    ecran: "telephone",
    x: 0,
    y: 0,
    largeur: 780,
    hauteur: 760,
    vue: { largeur: 780, hauteur: 1688 },
    densite: 1,
  });
}

async function parametres(gestes: Gestes, panneau: Locator): Promise<void> {
  await etape("parametres");
  await gestes.toucher(panneau.locator("kf-entete button.roue"), 1500, {
    etape: "parametres",
    zone: panneau.locator("kf-entete"),
  });
  await expect(panneau.locator("kf-parametres")).toBeVisible({ timeout: 20000 });
}

// ---------------------------------------------------------------------------
// P5 · Préparer la tablette des enfants

test("parents-05-tablette", async ({ browser }) => {
  await miseEnPlaceTablette(claire);
  const tabletteId = lireComptes().comptes.tablette.utilisateur_id;
  const { page, gestes } = await ecran(browser, "claire", "ordinateur");
  const tablette = await ecran(browser, "tablette", "tablette");
  await tablette.page.goto("about:blank");
  const panneau = await panneauPret(page);
  await globale(panneau);
  try {
    await demarrer("parents-05-tablette", [
      ["ordinateur", page],
      ["tablette", tablette.page],
    ]);
    await gestes.pause(800);
    await parametres(gestes, panneau);

    const ecrans = panneau.locator("section.ecrans");
    await ecrans.scrollIntoViewIfNeeded();
    const caseTablette = ecrans.locator(`button.case-ecran[data-compte="${tabletteId}"]`);
    await expect(caseTablette).toBeVisible({ timeout: 20000 });
    await etape("ecran");
    await gestes.survoler(ecrans, 800);
    await gestes.toucher(caseTablette, 1200, { etape: "ecran", sansBouton: true, zone: ecrans });
    const confirmer = ecrans.locator("kf-confirmation-inline button.confirmer");
    await expect(confirmer).toBeVisible({ timeout: 20000 });
    await etape("confirmer");
    await gestes.toucher(confirmer, 1500, { etape: "confirmer", zone: ecrans });
    await expect(caseTablette).toHaveAttribute("aria-checked", "true", { timeout: 20000 });

    await gestes.toucher(panneau.locator(".tete-parametres button.retour"), 800);
    const interrupteur = panneau.locator("kf-entete button.interrupteur-enfants");
    await expect(interrupteur).toBeVisible({ timeout: 20000 });
    await etape("mode_enfants");
    await gestes.toucher(interrupteur, 3000, { etape: "mode_enfants", zone: panneau.locator("kf-entete") });
    await etape("mode_parent");
    await gestes.toucher(interrupteur, 1500, { etape: "mode_parent", sansBouton: true, zone: panneau.locator("kf-entete") });

    // L'éditeur de la carte, sur le tableau de bord de la tablette.
    await page.goto(`/${TABLEAU_TABLETTE}/kanban?edit=1`);
    const carte = page.locator("kanban-familial-card").first();
    await expect(carte).toBeAttached({ timeout: 30000 });
    await page.waitForTimeout(1500);
    await etape("editeur");
    await gestes.survoler(carte, 600);
    await carte.click({ force: true });
    const editeur = page.locator("kanban-familial-card-editor");
    if (!(await editeur.isVisible({ timeout: 8000 }).catch(() => false))) {
      const modifier = page.getByRole("button", { name: /^(Modifier|Edit)$/ }).first();
      await gestes.toucher(modifier, 800);
    }
    await expect(editeur).toBeVisible({ timeout: 20000 });
    await gestes.pause(1200);
    await gestes.capture("editeur", editeur);
    await etape("reglages");
    const auto = editeur.locator('label.case:has(input[name="mode_enfants"][value="auto"])');
    await auto.scrollIntoViewIfNeeded();
    await gestes.toucher(auto, 1000);
    const couloirs = editeur.locator('label.case:has(input[name="disposition_enfants"][value="couloirs"])');
    await gestes.toucher(couloirs, 1500, { etape: "reglages", zone: couloirs.locator("xpath=../../..") });
    await etape("enregistrer");
    const dialogue = page.locator("hui-dialog-edit-card");
    const enregistrer = dialogue.getByRole("button", { name: JEU.modes.ha.enregistrer, exact: true }).first();
    // Le bouton de HA porte son texte dans un slot : innerText est vide, on
    // lit celui de l'hôte (ha-button), sinon le nom accessible.
    const texteEnregistrer = await enregistrer
      .evaluate((el) => {
        const racine = el.getRootNode();
        const hote = racine instanceof ShadowRoot ? (racine.host as HTMLElement) : (el as HTMLElement);
        return ((el as HTMLElement).innerText || hote.innerText || "").trim();
      })
      .catch(() => "");
    prise()?.noterBouton("enregistrer", texteEnregistrer || JEU.modes.ha.enregistrer);
    await gestes.toucher(enregistrer, 1500, { etape: "enregistrer", sansBouton: true });
    await expect(editeur).toBeHidden({ timeout: 20000 });

    // La tablette : « Qui es-tu ? », puis Inès touche sa tête.
    const carteMurale = await carteTablette(tablette.page);
    const qui = carteMurale.locator("kf-qui-es-tu");
    await etape("qui");
    prise()?.noterBouton("qui", await texteDe(qui.locator("#kf-titre-qui")));
    await tablette.gestes.pause(2000);
    await tablette.gestes.capture("qui", qui);
    await etape("premier");
    await tablette.gestes.toucher(qui.locator('button.bouton-enfant[data-membre="ines"]'), 1500);
    const premier = carteMurale.locator('div.couloir-enfant[data-membre="ines"]').first();
    await expect(premier).toBeVisible({ timeout: 20000 });
    await tablette.gestes.pause(800);
    await tablette.gestes.capture("premier", carteMurale.locator("kf-vue-enfants"));
    await tablette.gestes.pause(2000);
    await arreter();
  } finally {
    await finTablette(claire);
  }
});

// ---------------------------------------------------------------------------
// P6 · Valider les idées et les coups de main

test("parents-06-valider", async ({ browser }) => {
  await miseEnPlaceValider(claire);
  const idee = await ticketParTitre(claire, JEU.idee.titre);
  const table = await ticketDe(claire, "table");
  const chaussures = await ticketParTitre(claire, JEU.modes.chaussures);
  if (!idee || !chaussures) throw new Error("mise en place de P6 incomplète");
  const { page, gestes } = await ecran(browser, "claire", "ordinateur");
  const panneau = await panneauPret(page);
  await globale(panneau);
  const telephone = await telephonePret();
  const externes: EnregistreurExterne[] = telephone ? [telephone.enregistreur()] : [];
  const ecoute = await ecouterTelephone();
  try {
    await demarrer("parents-06-valider", [["ordinateur", page]], externes);
    await gestes.pause(800);

    // Les idées.
    const entete = panneau.locator("kf-entete");
    await etape("a_valider");
    await gestes.toucher(entete.locator(".a-valider-entete:not(.a-verifier-entete)"), 1500, { etape: "a_valider", zone: entete });
    const ligneIdee = panneau.locator(`.ligne-valider-enfant[data-ticket="${idee.id}"]`).first();
    await expect(ligneIdee).toBeVisible({ timeout: 20000 });
    await etape("nature");
    await gestes.toucher(ligneIdee.locator('.nature-valider [role="radio"][data-valeur="coup_de_main"]'), 1500, {
      etape: "nature",
      zone: ligneIdee,
    });
    await etape("valider_idee");
    await gestes.toucher(ligneIdee.locator("button.valider"), 1500, { etape: "valider_idee", zone: ligneIdee });
    await attendre("idée validée", async () => (await ticketParTitre(claire, JEU.idee.titre))?.statut, (s) => s === "a_faire");

    // Les coups de main à vérifier : « Pas encore » pour la table.
    await etape("a_verifier");
    await gestes.toucher(entete.locator(".a-verifier-entete"), 1500, { etape: "a_verifier", zone: entete });
    const ligneTable = panneau.locator(`.ligne-verifier[data-ticket="${table.id}"]`).first();
    await expect(ligneTable).toBeVisible({ timeout: 20000 });
    await etape("pas_encore");
    await gestes.toucher(ligneTable.locator("button.pas-encore"), 1200, { etape: "pas_encore", zone: ligneTable });
    const mot = ligneTable.locator(".mot-verifier");
    await expect(mot).toBeVisible({ timeout: 20000 });
    await etape("mot");
    await gestes.ecrire(mot, JEU.modes.motPasEncore, 800);
    await gestes.capture("mot", ligneTable);
    await etape("renvoyer");
    await gestes.toucher(ligneTable.locator("button.renvoyer"), 1200, { etape: "renvoyer", zone: ligneTable });
    await attendre("table renvoyée", async () => (await ticketDe(claire, "table")).statut, (s) => s === "a_faire");

    // Inès finit les chaussures (hors champ) : la notification arrive.
    await etape("notification");
    await inesFinitChaussures(claire);
    const ligneChaussures = panneau.locator(`.ligne-verifier[data-ticket="${chaussures.id}"]`).first();
    await expect(ligneChaussures).toBeVisible({ timeout: 20000 });
    await gestes.capture("notification", ligneChaussures);
    const recue = telephone ? await telephone.attendreNotification(15000) : null;
    let texte: NotificationRecue | null = null;
    try {
      await attendre("notification du téléphone d'essai", async () => ecoute.recues.length, (n) => n > 0, 15000);
      texte = ecoute.recues.find((r) => r.boutons.length > 0) ?? ecoute.recues[0] ?? null;
    } catch {
      console.warn("Aucune notification reçue par le téléphone d'essai.");
    }
    await gestes.pause(1500);

    let filmee = false;
    await etape("volet");
    prise()?.noterBouton("volet", recue?.titre ?? texte?.titre ?? "");
    if (telephone && recue) {
      await telephone.masquerLesAutres();
      await telephone.ouvrirVolet();
      captureTelephone("volet");
    } else {
      await gestes.capture("volet", ligneChaussures);
    }
    const bouton = telephone && recue ? await telephone.trouverAction(texte?.boutons[0]) : null;
    await gestes.pause(2000);
    await etape("valider_notif");
    if (telephone && recue) {
      prise()?.noterBouton("valider_notif", bouton?.texte || texte?.boutons[0] || "");
      filmee = await telephone.toucherAction(bouton);
      if (filmee) captureTelephone("valider_notif");
      if (filmee) {
        filmee = await attendre(
          "chaussures validées depuis la notification",
          async () => valide(await ticketParTitre(claire, JEU.modes.chaussures)),
          (v) => v,
          12000,
        )
          .then(() => true)
          .catch(() => false);
      }
    }
    if (!filmee) {
      // Repli : la validation dans la liste « À vérifier », sur l'ordinateur.
      // Le ticket est déjà dans Fait : c'est la vérification qui attend.
      if (!valide(await ticketParTitre(claire, JEU.modes.chaussures))) {
        await gestes.toucher(ligneChaussures.locator("button.valider-verif"), 1200, {
          etape: "valider_notif",
          zone: ligneChaussures,
        });
      }
    }
    prise()?.ecrireJson(
      "notification.json",
      filmee && recue
        ? { recue: true, filmee: true, titre: recue.titre, message: recue.message, boutons: texte?.boutons ?? [], lien: texte?.lien ?? null }
        : texte
          ? { recue: true, ...texte }
          : { recue: false },
    );
    await attendre("chaussures validées", async () => valide(await ticketParTitre(claire, JEU.modes.chaussures)), (v) => v);
    await etape("fait");
    if (telephone) await telephone.fermerVolet().catch(() => undefined);
    const liste = panneau.locator("kf-coups-a-verifier").first();
    await gestes.survoler(liste, 1200);
    await gestes.capture("fait", liste);
    await gestes.pause(2000);
    await arreter();
  } finally {
    ecoute.fermer();
    if (telephone) await telephone.terminer().catch(() => undefined);
  }
});

// ---------------------------------------------------------------------------
// P7 · Proposer des envies et répondre aux demandes

/** Le prix affiché par le stepper du formulaire d'envie. */
async function prixAffiche(formulaire: Locator): Promise<number> {
  const champ = formulaire.locator(".stepper-prix input").first();
  if (await champ.count()) return Number(await champ.inputValue());
  return Number(((await formulaire.locator(".stepper-prix").first().innerText()).match(/\d+/) ?? ["0"])[0]);
}

test("parents-07-envies", async ({ browser }) => {
  await fixerEtoiles(claire, "lea", 10);
  const { page, gestes } = await ecran(browser, "claire", "ordinateur");
  const panneau = await panneauPret(page);
  await globale(panneau);
  await demarrer("parents-07-envies", [["ordinateur", page]]);
  await gestes.pause(800);
  await parametres(gestes, panneau);

  const envies = panneau.locator("section.param-envies").first();
  await envies.scrollIntoViewIfNeeded();
  await etape("envies");
  await gestes.survoler(envies, 1500);
  await gestes.capture("envies", envies);
  await etape("ajouter");
  await gestes.toucher(envies.locator("button.ajouter-envie").first(), 1200, { etape: "ajouter", zone: envies });
  const formulaire = panneau.locator("kf-formulaire-envie").first();
  await expect(formulaire.locator("button.enregistrer-envie")).toBeVisible({ timeout: 20000 });
  await etape("titre");
  await gestes.toucher(formulaire.locator("button.bouton-picto-envie"), 800);
  const picto = formulaire.locator("kf-selecteur-picto button.picto-choix").nth(1);
  if (await picto.isVisible({ timeout: 5000 }).catch(() => false)) await gestes.toucher(picto, 600);
  const titre = formulaire.locator('input.champ:not([type="number"])').first();
  await gestes.ecrire(titre, JEU.modes.envie.titre, 800);
  await gestes.capture("titre", formulaire);
  await etape("prix");
  const plus = formulaire.locator(".stepper-prix button").last();
  const moins = formulaire.locator(".stepper-prix button").first();
  for (let i = 0; i < 50 && (await prixAffiche(formulaire)) !== JEU.modes.envie.prix; i += 1) {
    const prix = await prixAffiche(formulaire);
    await gestes.toucher(prix < JEU.modes.envie.prix ? plus : moins, 500);
  }
  await gestes.capture("prix", formulaire.locator(".stepper-prix").first().locator("xpath=.."));
  await etape("pour_qui");
  await gestes.toucher(formulaire.locator('[data-pour="certains"]'), 800, { etape: "pour_qui", zone: formulaire });
  // Léa seule : les enfants peuvent être cochés d'avance.
  const enfantsEnvie = formulaire.locator(".enfant-envie[data-membre]");
  await expect(enfantsEnvie.first()).toBeVisible({ timeout: 20000 });
  for (let i = 0; i < (await enfantsEnvie.count()); i += 1) {
    const bouton = enfantsEnvie.nth(i);
    const voulu = (await bouton.getAttribute("data-membre")) === "lea";
    if (((await bouton.getAttribute("aria-pressed")) === "true") !== voulu) await gestes.toucher(bouton, 1000);
  }
  await expect(formulaire.locator('.enfant-envie[data-membre="lea"]')).toHaveAttribute("aria-pressed", "true");
  await etape("une_fois");
  await gestes.toucher(formulaire.locator("label.case-une-fois"), 1200, { etape: "une_fois", zone: formulaire });
  await etape("ajouter_envie");
  await gestes.toucher(formulaire.locator("button.enregistrer-envie"), 1200, { etape: "ajouter_envie", zone: formulaire });
  await attendre(
    "envie ajoutée",
    async () => ((await etat(claire)).envies_proposees ?? []).some((e) => !e.archive && e.titre === JEU.modes.envie.titre),
    (ok) => ok,
  );

  // Léa la demande, sur la tablette (hors champ).
  await gestes.toucher(panneau.locator(".tete-parametres button.retour"), 800);
  await etape("demande");
  await leaDemandeEnvie(claire);
  const entete = panneau.locator("kf-entete");
  const aValider = entete.locator(".a-valider-entete:not(.a-verifier-entete)");
  await expect(aValider).toBeVisible({ timeout: 20000 });
  await gestes.survoler(aValider, 1200);
  await gestes.capture("demande", entete);
  await etape("envies_parents");
  await gestes.toucher(aValider, 1000);
  await gestes.toucher(panneau.locator("button.bouton-envies-parents"), 1500, { etape: "envies_parents" });
  const oui = panneau.locator("kf-envies-parents .a-repondre button.oui").first();
  await expect(oui).toBeVisible({ timeout: 20000 });
  await etape("oui");
  await gestes.toucher(oui, 600, { etape: "oui", zone: oui.locator("xpath=ancestor::*[contains(@class,'a-repondre')][1]") });
  await attendre(
    "étoiles dépensées",
    async () => (await etat(claire)).etoiles?.lea?.disponible ?? 99,
    (n) => n === 10 - JEU.modes.envie.prix,
  );
  await gestes.pause(2500);
  await arreter();
});

// ---------------------------------------------------------------------------
// P8 · Recevoir les notifications sur son téléphone

test("parents-08-notifications", async ({ browser }) => {
  await notificationsDeClaire(claire);
  const { page, gestes } = await ecran(browser, "claire", "ordinateur");
  const panneau = await panneauPret(page);
  await globale(panneau);
  const telephone = await telephonePret();
  const externes: EnregistreurExterne[] = telephone ? [telephone.enregistreur()] : [];
  const ecoute = await ecouterTelephone();
  try {
    await demarrer("parents-08-notifications", [["ordinateur", page]], externes);
    await gestes.pause(800);
    await parametres(gestes, panneau);

    const ligne = panneau.locator('kf-param-membres .ligne-param[data-membre="claire"]').first();
    await expect(ligne).toBeVisible({ timeout: 20000 });
    await etape("telephone");
    await gestes.survoler(ligne.locator(".notif-membre"), 1500);
    await gestes.capture("telephone", ligne);
    await etape("lien");
    await gestes.toucher(ligne.locator("button").first(), 1000);
    const form = panneau.locator("kf-param-membres form.formulaire-param");
    const compte = form.locator("#kf-membre-compte");
    await expect(compte).toBeVisible({ timeout: 20000 });
    await compte.scrollIntoViewIfNeeded();
    await gestes.survoler(form.locator("#kf-membre-personne"), 1000);
    await gestes.survoler(compte, 1000);
    await gestes.capture("lien", compte.locator("xpath=../.."));
    // « Annuler » : rien n'est changé.
    await gestes.toucher(form.locator('.boutons button[type="button"].bouton:not(.texte-erreur):not(.archiver)').last(), 600);
    await expect(form).toBeHidden({ timeout: 20000 });

    const notifs = panneau.locator("kf-param-notifications").first();
    await notifs.scrollIntoViewIfNeeded();
    await etape("types");
    await gestes.survoler(notifs, 1500);
    await gestes.capture("types", notifs);
    const ligneClaire = notifs.locator('.ligne-notif-parent[data-parent="claire"]');
    await etape("perso");
    await gestes.toucher(ligneClaire.locator('.case-notif[data-type="relance"]'), 1500, {
      etape: "perso",
      sansBouton: true,
      zone: ligneClaire,
    });
    await etape("tester");
    await gestes.toucher(ligneClaire.locator("button.tester"), 1200, { etape: "tester", zone: ligneClaire });

    const recue = telephone ? await telephone.attendreNotification(15000, /tag=kanban_familial_test/) : null;
    let texte: NotificationRecue | null = null;
    try {
      await attendre("test reçu par le téléphone d'essai", async () => ecoute.recues.length, (n) => n > 0, 15000);
      texte = ecoute.recues[0] ?? null;
    } catch {
      console.warn("Aucune notification de test reçue par le téléphone d'essai.");
    }
    await etape("recue");
    prise()?.noterBouton("recue", recue?.titre ?? texte?.titre ?? "");
    let filmee = false;
    if (telephone && recue) {
      await telephone.masquerLesAutres();
      await telephone.ouvrirVolet();
      captureTelephone("recue");
      filmee = true;
    } else {
      await gestes.capture("recue", ligneClaire);
    }
    prise()?.ecrireJson(
      "notification.json",
      filmee && recue
        ? { recue: true, filmee: true, titre: recue.titre, message: recue.message, boutons: [], lien: null }
        : texte
          ? { recue: true, ...texte }
          : { recue: false },
    );
    await gestes.pause(4500);
    if (telephone) await telephone.fermerVolet().catch(() => undefined);
    await arreter();
  } finally {
    ecoute.fermer();
    if (telephone) await telephone.terminer().catch(() => undefined);
    await notificationsDeClaire(claire).catch(() => undefined);
  }
});

// ---------------------------------------------------------------------------
// P9 · Changer la langue

test("parents-09-langue", async ({ browser }) => {
  const { page, gestes } = await ecran(browser, "claire", "ordinateur");
  const panneau = await panneauPret(page);
  await globale(panneau);
  const autre = LANGUE === "fr" ? "en" : "fr";
  try {
    await demarrer("parents-09-langue", [["ordinateur", page]]);
    await gestes.pause(800);
    await parametres(gestes, panneau);
    const choix = panneau.locator(".options [role=radiogroup].choix-langue");
    await choix.scrollIntoViewIfNeeded();
    await etape("langue");
    await gestes.survoler(choix, 1500);
    await gestes.capture("langue", choix.locator("xpath=.."));
    const libelle = await panneau.locator("#kf-lbl-langue").textContent();
    await etape("bascule");
    await gestes.toucher(choix.locator(`[role=radio][data-langue="${autre}"]`), 300, { etape: "bascule", zone: choix });
    await expect(panneau.locator("#kf-lbl-langue")).not.toHaveText(libelle ?? "", { timeout: 20000 });
    await gestes.pause(2000);
    await etape("tableau");
    await gestes.toucher(panneau.locator(".tete-parametres button.retour"), 1500);
    await gestes.capture("tableau", panneau.locator("kf-entete"));
    await gestes.pause(1500);
    await etape("retour");
    await gestes.toucher(panneau.locator("kf-entete button.roue"), 1000);
    await choix.scrollIntoViewIfNeeded();
    await gestes.toucher(choix.locator('[role=radio][data-langue="auto"]'), 300, { etape: "retour", zone: choix });
    await expect(panneau.locator("#kf-lbl-langue")).toHaveText(libelle ?? "", { timeout: 20000 });
    await gestes.pause(2000);
    await arreter();
  } finally {
    await claire.envoyer("kanban_familial/reglages/modifier", { langue: "auto" }).catch(() => undefined);
  }
});

// Réglage de la carte de la tablette pour les modes enfants (lot c), au cas
// où P5 s'est arrêtée avant son « finally ».
test.afterAll(async () => {
  const client = await clientClaire();
  try {
    await configurerCarteTablette(client, {});
  } finally {
    client.fermer();
  }
});
