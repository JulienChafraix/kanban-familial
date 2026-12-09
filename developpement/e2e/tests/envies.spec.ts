/**
 * Lot P3-h, CA24 (analyse, sections 8 et 10.3) : Claire ajoute dans les
 * Paramètres une envie à 3 étoiles, cochée « Une seule fois » ; sur la
 * tablette, Léa la choisit dans « Choisis une envie » et la demande ; Claire
 * dit « Oui » dans « Idées à valider ». Le ticket porte le titre et le prix
 * de l'envie proposée, et son identifiant ; les 3 étoiles sont débitées et
 * l'envie sort de la liste (archivée).
 *
 * Tourne avec la fumée, après le parcours (la tablette est déjà un écran
 * partagé). En fin de test, même en échec : l'envie est retirée, le ticket
 * archivé et le solde de Léa remis comme avant.
 */
import { expect, test } from "@playwright/test";
import { attendre, clientClaire } from "../outils/ha.ts";
import { contexte, ouvrirPanneau } from "../outils/navigateur.ts";

const TITRE = "Bout en bout P3-h : vélo au parc";

interface Envie {
  id: string;
  titre: string;
  prix: number;
  une_seule_fois: boolean;
  version: number;
  archive: boolean;
}
interface TicketEnvie {
  id: string;
  titre: string;
  statut: string;
  version: number;
  archive_le: string | null;
  envie: { membre: string; prix: number; etat: string; proposee?: string | null } | null;
}
interface Tableau {
  tickets: TicketEnvie[];
  envies_proposees?: Envie[];
  etoiles?: Record<string, { disponible: number }>;
}

test("P3-h : une envie proposée, demandée sur la tablette, accordée par un parent", async ({ browser }) => {
  const claire = await clientClaire();
  const lire = () => claire.envoyer<Tableau>("kanban_familial/tableau");
  const soldeAvant = (await lire()).etoiles?.lea?.disponible ?? 0;
  // De quoi payer l'envie, quel que soit le solde laissé par le parcours.
  const CREDIT = 5;
  await claire.envoyer("kanban_familial/etoiles/corriger", { membre_id: "lea", montant: CREDIT, motif: "Bout en bout P3-h" });
  try {
    // 1. Claire ajoute l'envie dans Paramètres › Options (prix 3, par − depuis
    // le prix d'une envie écrite ; « Une seule fois » cochée).
    const ctxClaire = await contexte(browser, "claire");
    try {
      const page = await ctxClaire.newPage();
      const panneau = await ouvrirPanneau(page);
      await panneau.locator("kf-entete button.roue").click();
      const section = panneau.locator("kf-param-envies .param-envies");
      await expect(section).toBeVisible({ timeout: 30000 });
      await expect(panneau.locator(".prix-envie-param")).toContainText("Prix d'une envie écrite par un enfant");
      await section.locator("button.ajouter-envie").click();
      const form = section.locator("form.formulaire-envie");
      await form.locator("input[name=titre-envie]").fill(TITRE);
      const valeur = form.locator("output.valeur-prix");
      const moins = form.locator('.stepper-prix [aria-label="Moins cher"]');
      const plus = form.locator('.stepper-prix [aria-label="Plus cher"]');
      for (let i = 0; i < 50 && !/^3 /.test((await valeur.textContent())?.trim() ?? ""); i++) {
        const n = Number.parseInt((await valeur.textContent()) ?? "0", 10);
        await (n > 3 ? moins : plus).click();
      }
      await expect(valeur).toHaveText("3 étoiles");
      const uneFois = form.locator("input[name=une-seule-fois]");
      await uneFois.check();
      await expect(uneFois).toBeChecked();
      await form.locator("button.enregistrer-envie").click();
      await expect(section.locator(".ligne-param-envie", { hasText: TITRE })).toBeVisible({ timeout: 30000 });
    } finally {
      await ctxClaire.close();
    }
    const envie = (await lire()).envies_proposees?.find((e) => e.titre === TITRE && !e.archive);
    expect(envie).toMatchObject({ prix: 3, une_seule_fois: true });

    // 2. Sur la tablette, Léa la choisit et la demande.
    const ctxTablette = await contexte(browser, "tablette");
    try {
      const page = await ctxTablette.newPage();
      const panneau = await ouvrirPanneau(page);
      await panneau.locator('kf-qui-es-tu button.bouton-enfant[data-membre="lea"]').click();
      await panneau.locator("kf-tirelire button.bouton-envie").click();
      const choix = panneau.locator("kf-choix-envie");
      await expect(choix.locator("h1")).toHaveText("Choisis une envie", { timeout: 30000 });
      const tuile = choix.locator(`.tuile-envie[data-envie="${envie?.id}"]`);
      await expect(tuile).toHaveAttribute("aria-disabled", "false");
      await tuile.click();
      const dialogue = choix.locator("dialog.confirmer-envie");
      await expect(dialogue.locator("h2")).toHaveText(TITRE);
      await dialogue.getByRole("button", { name: "Je la demande !" }).click();
      await expect(dialogue.locator("h2")).toHaveText("Demandé !", { timeout: 30000 });
      await dialogue.getByRole("button", { name: "Retour à mes envies" }).click();
      await expect(tuile).toHaveClass(/demandee/);
    } finally {
      await ctxTablette.close();
    }
    const demande = await attendre(
      "demande de Léa",
      async () => (await lire()).tickets.find((t) => t.envie?.proposee === envie?.id && !t.archive_le),
      (t) => Boolean(t),
    );
    expect(demande).toMatchObject({
      titre: TITRE,
      statut: "idee",
      envie: { membre: "lea", prix: 3, etat: "reservee", proposee: envie?.id },
    });

    // 3. Claire dit « Oui » dans « Idées à valider ».
    const ctxOui = await contexte(browser, "claire");
    try {
      const page = await ctxOui.newPage();
      const panneau = await ouvrirPanneau(page);
      // P3-g ajoute « À vérifier » avec la même classe de base : on l'écarte.
      await panneau.locator("kf-entete .a-valider-entete:not(.a-verifier-entete)").click();
      const ligne = panneau.locator(`kf-idees-a-valider .ligne-valider-enfant[data-ticket="${demande?.id}"]`);
      await expect(ligne).toContainText("3 étoiles", { timeout: 30000 });
      await ligne.getByRole("button", { name: "Oui", exact: true }).click();
      await expect(ligne).toHaveCount(0, { timeout: 30000 });
    } finally {
      await ctxOui.close();
    }
    const accordee = await attendre(
      "envie accordée",
      async () => (await lire()).tickets.find((t) => t.id === demande?.id),
      (t) => t?.statut !== "idee",
    );
    expect(accordee?.envie).toMatchObject({ prix: 3, etat: "debitee", proposee: envie?.id });
    // Le solde de Léa : celui d'avant, plus le crédit du test, moins les 3 étoiles.
    const apres = await lire();
    expect(apres.etoiles?.lea?.disponible).toBe(soldeAvant + CREDIT - 3);
    // « Une seule fois » : l'envie sort de la liste dans la même écriture que le débit.
    expect(apres.envies_proposees?.find((e) => e.id === envie?.id)?.archive).toBe(true);
  } finally {
    // Ménage : l'envie retirée, le ticket archivé, le solde de Léa remis.
    const etat = await lire();
    for (const e of etat.envies_proposees ?? []) {
      if (e.titre === TITRE && !e.archive) {
        await claire.envoyer("kanban_familial/envie_proposee/archiver", {
          envie_proposee_id: e.id,
          version: e.version,
          archive: true,
        });
      }
    }
    for (const t of etat.tickets) {
      if (t.titre === TITRE && !t.archive_le) {
        await claire.envoyer("kanban_familial/ticket/archiver", { ticket_id: t.id, version: t.version });
      }
    }
    const soldeApres = (await lire()).etoiles?.lea?.disponible ?? 0;
    if (soldeApres !== soldeAvant) {
      await claire.envoyer("kanban_familial/etoiles/corriger", {
        membre_id: "lea",
        montant: soldeAvant - soldeApres,
        motif: "Bout en bout P3-h",
      });
    }
    claire.fermer();
  }
});
