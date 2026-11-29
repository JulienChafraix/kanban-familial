// CA19, CA20, CA25, CA27, CA28 : fiche en édition par un parent.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Ticket } from "../src/api/types.ts";
import { ENFANT_1, instantane, MOI_ADMIN, PARENT_A, ticket } from "./outils/donnees.ts";
import { enregistrer, fiche, radio, saisir, tableauGlobal } from "./outils/fiche.ts";
import { PERTE_CONNEXION } from "./outils/fausse-connexion.ts";
import { bouton, carte, nettoyer, stabiliser, texte } from "./outils/monter.ts";

afterEach(nettoyer);

const lavabo = (): Ticket =>
  ticket({
    id: "lavabo",
    titre: "Réparer le lavabo",
    projet: "maison",
    statut: "en_attente",
    assignes: [PARENT_A],
    attente: { motif: "Plombier", relance_le: null },
    nature: "coup_de_main",
    picto: "🔧",
    version: 4,
  });

async function ouvrirFiche(t: Ticket, moi = instantane().moi) {
  const monte = await tableauGlobal(instantane({ moi, tickets: [t] }));
  (carte(monte.racine, t.id) as HTMLElement).dispatchEvent(
    new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
  );
  await stabiliser(monte.panneau);
  return { ...monte, f: fiche(monte.racine) };
}

describe("fiche : édition", () => {
  it("un parent (même admin non lié) ouvre la fiche remplie ; rien changé, rien envoyé", async () => {
    for (const moi of [instantane().moi, MOI_ADMIN]) {
      const { panneau, racine, connexion, f } = await ouvrirFiche(lavabo(), moi);
      expect((f.querySelector("input[name=titre]") as HTMLInputElement).value).toBe("Réparer le lavabo");
      expect((f.querySelector("#kf-fiche-motif") as HTMLInputElement).value).toBe("Plombier");
      expect(radio(f, "kf-fiche-lbl-nature", "coup_de_main").getAttribute("aria-checked")).toBe("true");
      expect(texte(f.querySelector(".historique"))).toMatch(/Créé (par Parent A )?le/);
      enregistrer(racine);
      await stabiliser(panneau);
      expect(connexion.commandes()).toEqual([]);
      expect(racine.querySelector("kf-fiche")).toBeNull();
      nettoyer();
    }
  });

  it("« Enregistrer » envoie la différence et la version d'ouverture ; le ticket renvoyé est appliqué", async () => {
    const { panneau, racine, connexion, f } = await ouvrirFiche(lavabo());
    saisir(f.querySelector("input[name=titre]"), "Réparer le lavabo vite");
    radio(f, "kf-fiche-lbl-colonne", "en_cours").click();
    (f.querySelector(".grille-pictos .aucun") as HTMLButtonElement).click();
    await stabiliser(panneau);
    // Projet changé : la nature d'un ticket existant ne change pas.
    expect(radio(f, "kf-fiche-lbl-nature", "coup_de_main").getAttribute("aria-checked")).toBe("true");
    enregistrer(racine);
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([
      {
        type: "kanban_familial/ticket/modifier",
        ticket_id: "lavabo",
        version: 4,
        titre: "Réparer le lavabo vite",
        statut: "en_cours",
        picto: null,
      },
    ]);
    connexion.resoudre({ ticket: { ...lavabo(), titre: "Réparer le lavabo vite", statut: "en_cours", attente: null, picto: null, version: 5 } });
    await stabiliser(panneau);
    expect(racine.querySelector("kf-fiche")).toBeNull();
    expect(texte(carte(racine, "lavabo")?.querySelector(".titre"))).toBe("Réparer le lavabo vite");
    // Le focus revient à la carte.
    expect(racine.activeElement).toBe(carte(racine, "lavabo"));
  });

  it("idée : nature du projet « appliquée à la validation » ; Valider envoie la différence puis ticket/valider", async () => {
    const idee = ticket({ id: "idee", statut: "idee", cree_par: ENFANT_1, projet: "maison", nature: "obligatoire", version: 2 });
    const { panneau, racine, connexion, f } = await ouvrirFiche(idee);
    expect(radio(f, "kf-fiche-lbl-nature", "coup_de_main").getAttribute("aria-checked")).toBe("true");
    expect(texte(f.querySelector(".aide-nature"))).toBe("Valeur du projet, appliquée à la validation. Réservé aux parents.");
    expect(bouton(f, "Écarter")).toBeDefined();
    expect(bouton(f, "Archiver")).toBeUndefined();
    saisir(f.querySelector("input[name=titre]"), "Grande cabane");
    radio(f, "kf-fiche-lbl-nature", "obligatoire").click();
    await stabiliser(panneau);
    bouton(f, "Valider")?.click();
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([
      { type: "kanban_familial/ticket/modifier", ticket_id: "idee", version: 2, titre: "Grande cabane" },
    ]);
    connexion.resoudre({ ticket: { ...idee, titre: "Grande cabane", version: 3 } });
    await stabiliser(panneau);
    expect(connexion.commandes()[1]).toEqual({
      type: "kanban_familial/ticket/valider",
      ticket_id: "idee",
      version: 3,
      nature: "obligatoire",
    });
    // Échec de la seconde commande : fiche ouverte, message en tête.
    connexion.rejeter({ code: "unauthorized", message: "Seul un parent peut valider une idée." });
    await stabiliser(panneau);
    expect(racine.querySelector("kf-fiche")).not.toBeNull();
    expect(texte(f.querySelector(".erreur-globale"))).toContain("Seul un parent peut valider une idée.");
    // Nouvel essai : la différence n'est pas renvoyée.
    bouton(f, "Valider")?.click();
    await stabiliser(panneau);
    expect(connexion.commandes()[2]).toEqual({
      type: "kanban_familial/ticket/valider",
      ticket_id: "idee",
      version: 3,
      nature: "obligatoire",
    });
  });

  it("Écarter, Archiver, Supprimer : confirmation dans la page, jamais window.confirm", async () => {
    const espion = vi.spyOn(window, "confirm");
    const { panneau, racine, connexion, f } = await ouvrirFiche(lavabo());
    bouton(f, "Supprimer")?.click();
    await stabiliser(panneau);
    const bloc = f.querySelector("[role=alertdialog]") as HTMLElement;
    expect(texte(bloc)).toContain("Supprimer définitivement ce ticket ? Préférez Archiver pour garder l'historique.");
    expect(racine.activeElement).toBe(bloc.querySelector("button.annuler"));
    // Échap annule la confirmation sans fermer la fiche.
    f.querySelector("dialog")?.dispatchEvent(new Event("cancel", { cancelable: true }));
    await stabiliser(panneau);
    expect(f.querySelector("[role=alertdialog]")).toBeNull();
    expect(racine.querySelector("kf-fiche")).not.toBeNull();
    bouton(f, "Archiver")?.click();
    await stabiliser(panneau);
    expect(texte(f.querySelector("[role=alertdialog]"))).toContain("Archiver ce ticket ? Il quitte le tableau et reste dans l'historique.");
    (f.querySelector("[role=alertdialog] button.confirmer") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([{ type: "kanban_familial/ticket/archiver", ticket_id: "lavabo", version: 4 }]);
    connexion.resoudre({ ticket: { ...lavabo(), version: 5, archive_le: "2026-11-29T10:00:00+00:00" } });
    await stabiliser(panneau);
    expect(racine.querySelector("kf-fiche")).toBeNull();
    expect(espion).not.toHaveBeenCalled();
  });

  it("supprimer : ticket/supprimer avec la version d'ouverture", async () => {
    const { panneau, connexion, f } = await ouvrirFiche(lavabo());
    bouton(f, "Supprimer")?.click();
    await stabiliser(panneau);
    expect(texte(f.querySelector("[role=alertdialog] button.confirmer"))).toBe("Supprimer définitivement");
    (f.querySelector("[role=alertdialog] button.confirmer") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([{ type: "kanban_familial/ticket/supprimer", ticket_id: "lavabo", version: 4 }]);
  });

  it("erreur du serveur au bon champ (aria-invalid, focus) ; sinon en tête ; saisie gardée", async () => {
    const { panneau, racine, connexion, f } = await ouvrirFiche(lavabo());
    saisir(f.querySelector("#kf-fiche-motif"), "Nouveau motif");
    enregistrer(racine);
    await stabiliser(panneau);
    connexion.rejeter({ code: "invalid_format", message: "attente.motif : texte obligatoire", champs: ["attente.motif"] });
    await stabiliser(panneau);
    const motif = f.querySelector("#kf-fiche-motif") as HTMLInputElement;
    expect(texte(f.querySelector("#kf-fiche-erreur-motif"))).toBe("attente.motif : texte obligatoire");
    expect(motif.getAttribute("aria-invalid")).toBe("true");
    expect(racine.activeElement).toBe(motif);
    expect(motif.value).toBe("Nouveau motif");
    // Sans champs : en tête de la fiche.
    enregistrer(racine);
    await stabiliser(panneau);
    connexion.rejeter({ code: "unauthorized", message: "Seul un parent peut modifier un ticket." });
    await stabiliser(panneau);
    expect(texte(f.querySelector(".erreur-globale"))).toContain("Action refusée");
    // Perte de connexion.
    enregistrer(racine);
    await stabiliser(panneau);
    connexion.rejeter(PERTE_CONNEXION);
    await stabiliser(panneau);
    expect(texte(f.querySelector(".erreur-globale"))).toContain("Connexion perdue : le ticket n'a pas été enregistré.");
    expect(racine.querySelector("kf-fiche")).not.toBeNull();
  });

  it("version_conflict : bandeau « Recharger », qui reprend l'état actuel sans rien envoyer", async () => {
    const { panneau, racine, connexion, f } = await ouvrirFiche(lavabo());
    saisir(f.querySelector("#kf-fiche-description"), "Mon texte");
    enregistrer(racine);
    await stabiliser(panneau);
    connexion.rejeter({ code: "version_conflict", message: "Ce ticket a été modifié entre-temps." });
    connexion.emettreChangements([
      { collection: "ticket", action: "modifie", id: "lavabo", objet: { ...lavabo(), titre: "Lavabo (tablette)", version: 5 } },
    ]);
    await stabiliser(panneau);
    const bandeau = f.querySelector(".conflit-fiche") as HTMLElement;
    expect(texte(bandeau)).toContain("Ce ticket vient d'être modifié sur un autre écran.");
    expect(texte(bandeau)).toContain("Vos changements n'ont pas été enregistrés.");
    const envoyes = connexion.commandes().length;
    bouton(bandeau, "Recharger")?.click();
    await stabiliser(panneau);
    expect(connexion.commandes()).toHaveLength(envoyes);
    expect((f.querySelector("input[name=titre]") as HTMLInputElement).value).toBe("Lavabo (tablette)");
    expect((f.querySelector(".texte-sauve textarea") as HTMLTextAreaElement).value).toBe("Mon texte");
    expect(f.querySelector(".conflit-fiche")).toBeNull();
    // Le prochain enregistrement part de la nouvelle version.
    saisir(f.querySelector("input[name=titre]"), "Lavabo");
    enregistrer(racine);
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toMatchObject({ version: 5, titre: "Lavabo" });
  });

  it("version plus récente reçue pendant l'édition : bandeau ; ticket disparu : Enregistrer désactivé", async () => {
    const { panneau, connexion, f } = await ouvrirFiche(lavabo());
    connexion.emettreChangements([
      { collection: "ticket", action: "modifie", id: "lavabo", objet: { ...lavabo(), version: 5 } },
    ]);
    await stabiliser(panneau);
    expect(texte(f.querySelector(".conflit-fiche"))).toContain("Ce ticket vient d'être modifié sur un autre écran.");
    connexion.emettreChangements([{ collection: "ticket", action: "supprime", id: "lavabo", objet: null }]);
    await stabiliser(panneau);
    expect(texte(f.querySelector(".bandeau.erreur"))).toContain("Ce ticket n'est plus sur le tableau.");
    expect(f.querySelector("button.enregistrer")).toBeNull();
    expect(bouton(f, "Fermer")).toBeDefined();
  });
});
