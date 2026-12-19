/**
 * Lot P3-k, CA31 (analyse, sections 6 et 8) : la limite d'envies par jour dans
 * une vraie Home Assistant. Claire laisse une seule envie à Léa pour
 * aujourd'hui ; sur la tablette, Léa en demande une, puis l'écran dit « C'est
 * tout pour aujourd'hui ». Une seconde demande, envoyée directement à l'API par
 * le compte de la tablette, est refusée par le serveur (code `limite_envies`,
 * aucune étoile mise de côté). Claire dit « Pas maintenant » : la place est
 * libérée, et la nouvelle demande passe.
 *
 * Tourne avec la fumée, après le parcours. La limite est « le compte du jour,
 * plus une », pour ne pas dépendre des demandes des autres scénarios. En fin
 * de test, même en échec : réglage, envies, tickets et solde remis ; une
 * erreur du ménage ne cache jamais celle du test.
 */
import { expect, test } from "@playwright/test";
import { attendre, clientClaire, ClientHA, lireComptes } from "../outils/ha.ts";
import { contexte, ouvrirPanneau } from "../outils/navigateur.ts";

const PREFIXE = "Bout en bout P3-k";
const TITRES = [`${PREFIXE} : crêpes au goûter`, `${PREFIXE} : partie de cartes`];
const PRIX = 2;
const CREDIT = 10;
/** Marge avant minuit (heure de HA) : le compte du jour repart de zéro. */
const MARGE_MINUIT_MS = 4 * 60 * 1000;

interface Envie {
  id: string;
  titre: string;
  version: number;
  archive: boolean;
}
interface Ticket {
  id: string;
  titre: string;
  projet: string;
  statut: string;
  version: number;
  archive_le: string | null;
  envie: { membre: string; proposee?: string | null } | null;
}
interface Compte {
  disponible: number;
  reserve: number;
  envies_jour: { faites: number; limite: number | "aucune"; fin: string };
}
interface Tableau {
  membres: { id: string; limite_envies_jour?: string | number }[];
  tickets: Ticket[];
  envies_proposees?: Envie[];
  etoiles?: Record<string, Compte>;
}

test("P3-k : une envie par jour, refusée au-delà, rendue par « Pas maintenant »", async ({ browser }) => {
  test.setTimeout(MARGE_MINUIT_MS + 5 * 60 * 1000);
  const claire = await clientClaire();
  const lire = () => claire.envoyer<Tableau>("kanban_familial/tableau");
  const lea = async (): Promise<Compte> => {
    const compte = (await lire()).etoiles?.lea;
    if (!compte) throw new Error("compte d'étoiles de Léa absent");
    return compte;
  };
  const demandeDe = async (envieId: string) =>
    (await lire()).tickets.find((t) => t.envie?.proposee === envieId && !t.archive_le);
  const regler = async (limite: string | number) => {
    const membre = (await lire()).membres.find((m) => m.id === "lea");
    if (!membre) throw new Error("Léa absente du tableau");
    if (membre.limite_envies_jour === limite) return;
    await claire.envoyer("kanban_familial/membre/modifier", {
      membre_id: "lea",
      limite_envies_jour: limite,
    });
  };

  // Trop près de minuit, on laisse passer le changement de jour.
  const avantMinuit = Date.parse((await lea()).envies_jour.fin) - Date.now();
  if (avantMinuit < MARGE_MINUIT_MS) await new Promise((r) => setTimeout(r, Math.max(0, avantMinuit) + 5000));

  const soldeAvant = (await lea()).disponible;
  const reglageAvant = (await lire()).membres.find((m) => m.id === "lea")?.limite_envies_jour ?? "famille";
  let tablette: ClientHA | null = null;
  let reussi = false;
  try {
    await claire.envoyer("kanban_familial/etoiles/corriger", { membre_id: "lea", montant: CREDIT, motif: PREFIXE });
    for (const titre of TITRES) {
      await claire.envoyer("kanban_familial/envie_proposee/creer", {
        titre,
        picto: "🎈",
        prix: PRIX,
        pour: "tous",
        une_seule_fois: false,
      });
    }
    const proposees = (await lire()).envies_proposees ?? [];
    const [premiere, seconde] = TITRES.map((titre) => proposees.find((e) => e.titre === titre && !e.archive)?.id ?? "");
    expect(premiere).not.toBe("");
    expect(seconde).not.toBe("");

    // 1. Une seule place pour aujourd'hui, réglée par Claire pour Léa.
    const dejaFaites = (await lea()).envies_jour.faites;
    const limite = dejaFaites + 1;
    await regler(limite);
    expect((await lea()).envies_jour).toMatchObject({ faites: dejaFaites, limite });

    // Le panneau de Claire est ouvert d'avance : la tablette oublie Léa après
    // deux minutes sans geste, et l'étape 4 ne doit pas attendre une page.
    const ctxNon = await contexte(browser, "claire");
    const ctxTablette = await contexte(browser, "tablette");
    try {
      const panneauClaire = await ouvrirPanneau(await ctxNon.newPage());
      const page = await ctxTablette.newPage();
      const panneau = await ouvrirPanneau(page);
      await panneau.locator('kf-qui-es-tu button.bouton-enfant[data-membre="lea"]').click();
      await panneau.locator("kf-tirelire button.bouton-envie").click();
      const choix = panneau.locator("kf-choix-envie");
      await expect(choix.locator("h1")).toHaveText("Choisis une envie", { timeout: 30000 });
      const jetons = choix.locator(".jetons-envies");
      await expect(jetons).toHaveAttribute("aria-label", /^Encore 1\senvie aujourd'hui/);

      // 2. Léa demande la première : acceptée, puis l'écran dit « fini ».
      const tuile1 = choix.locator(`.tuile-envie[data-envie="${premiere}"]`);
      const tuile2 = choix.locator(`.tuile-envie[data-envie="${seconde}"]`);
      await expect(tuile2).toHaveAttribute("aria-disabled", "false");
      await tuile1.click();
      const dialogue = choix.locator("dialog.confirmer-envie");
      await dialogue.getByRole("button", { name: "Je la demande !" }).click();
      await expect(dialogue.locator("h2")).toHaveText("Demandé !", { timeout: 30000 });
      await dialogue.getByRole("button", { name: "Retour à mes envies" }).click();
      await expect(choix.locator(".rangee-limite .bandeau-fini")).toHaveText("C'est tout pour aujourd'hui, reviens demain !");
      await expect(tuile2).toHaveAttribute("aria-disabled", "true");

      const demande = await demandeDe(premiere ?? "");
      // 3. Seconde demande, sans passer par l'écran : le serveur la refuse.
      tablette = await ClientHA.ouvrir(lireComptes().comptes.tablette.jetons.access_token);
      const avantRefus = await lea();
      const refus = await tablette
        .envoyer("kanban_familial/envie/proposer", {
          envie_proposee_id: seconde,
          projet: demande?.projet,
          au_nom_de: "lea",
        })
        .then(() => null)
        .catch((e: unknown) => e);
      expect(refus).toMatchObject({ code: "limite_envies" });
      expect(await demandeDe(seconde ?? "")).toBeUndefined();
      expect(await lea()).toMatchObject({ disponible: avantRefus.disponible, reserve: avantRefus.reserve });

      // 4. « Pas maintenant » dans « Idées à valider » : la place est libérée.
      expect(demande).toMatchObject({ titre: TITRES[0], statut: "idee", envie: { membre: "lea" } });
      // Un geste sans effet sur la tablette : ses deux minutes repartent.
      await choix.locator("h1").click();
      await panneauClaire.locator("kf-entete .a-valider-entete:not(.a-verifier-entete)").click();
      const ligne = panneauClaire.locator(
        `kf-idees-a-valider .ligne-valider-enfant[data-ticket="${demande?.id}"]`,
      );
      await ligne.getByRole("button", { name: "Pas maintenant", exact: true }).click();
      // « Pas maintenant » se confirme dans la ligne.
      await ligne.getByRole("button", { name: "Oui, écarter", exact: true }).click();
      await expect(ligne).toHaveCount(0, { timeout: 30000 });
      await attendre("place libérée", lea, (c) => c.envies_jour.faites === dejaFaites);

      // 5. La tablette, restée ouverte, le voit ; la nouvelle demande passe.
      await expect(tuile2).toHaveAttribute("aria-disabled", "false", { timeout: 30000 });
      await tuile2.click();
      await dialogue.getByRole("button", { name: "Je la demande !" }).click();
      await expect(dialogue.locator("h2")).toHaveText("Demandé !", { timeout: 30000 });
      expect(await demandeDe(seconde ?? "")).toMatchObject({ titre: TITRES[1], statut: "idee" });
      expect((await lea()).envies_jour.faites).toBe(limite);
      reussi = true;
    } finally {
      // Fermer une page ne doit ni cacher l'erreur du test, ni empêcher l'autre.
      await Promise.allSettled([ctxNon.close(), ctxTablette.close()]);
    }
  } finally {
    // Ménage : chaque étape est tentée, même si la précédente échoue.
    const erreurs: unknown[] = [];
    const tenter = async <T>(geste: () => Promise<T>): Promise<T | undefined> => {
      try {
        return await geste();
      } catch (e) {
        erreurs.push(e);
        return undefined;
      }
    };
    await tenter(async () => tablette?.fermer());
    await tenter(() => regler(reglageAvant));
    const etat = await tenter(lire);
    for (const e of etat?.envies_proposees ?? []) {
      if (TITRES.includes(e.titre) && !e.archive) {
        await tenter(() =>
          claire.envoyer("kanban_familial/envie_proposee/archiver", {
            envie_proposee_id: e.id,
            version: e.version,
            archive: true,
          }),
        );
      }
    }
    for (const t of etat?.tickets ?? []) {
      if (TITRES.includes(t.titre) && !t.archive_le) {
        await tenter(() => claire.envoyer("kanban_familial/ticket/archiver", { ticket_id: t.id, version: t.version }));
      }
    }
    await tenter(async () => {
      const soldeApres = (await lea()).disponible;
      if (soldeApres === soldeAvant) return;
      await claire.envoyer("kanban_familial/etoiles/corriger", {
        membre_id: "lea",
        montant: soldeAvant - soldeApres,
        motif: PREFIXE,
      });
    });
    await tenter(async () => claire.fermer());
    // Le test a déjà échoué : son erreur l'emporte, celles du ménage s'affichent.
    if (reussi) expect(erreurs).toEqual([]);
    else if (erreurs.length) console.error("P3-k, ménage incomplet :", erreurs);
  }
});
