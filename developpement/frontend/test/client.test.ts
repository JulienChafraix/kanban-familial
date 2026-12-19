// CA19 : abonnement, reconnexion, délais, détachement, relecture de moi.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EtatClient, ObservateurClient } from "../src/api/client.ts";
import { ClientKanban } from "../src/api/client.ts";
import { champsErreur } from "../src/api/erreurs.ts";
import { appliquerChangements, depuisInstantane } from "../src/etat/tableau.ts";
import { vueGlobale } from "../src/etat/vues.ts";
import { ENFANT_1, groupes, instantane, membres, MOI_ENFANT, MOI_PARENT, ticket } from "./outils/donnees.ts";
import { FausseConnexion, PERTE_CONNEXION } from "./outils/fausse-connexion.ts";
import { carte, monterPanneau, nettoyer, stabiliser, texte } from "./outils/monter.ts";

function observateur() {
  const etats: EtatClient[] = [];
  const obs = {
    surEtat: vi.fn((e: EtatClient) => etats.push(e)),
    surInstantane: vi.fn(),
    surChangements: vi.fn(),
    surMoi: vi.fn(),
    surTicket: vi.fn(),
  } satisfies ObservateurClient;
  return { obs, etats };
}

const tick = () => Promise.resolve().then(() => Promise.resolve());

describe("client WebSocket", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("s'abonne avec resubscribe: false et passe à abonne à l'instantané", async () => {
    const c = new FausseConnexion();
    const { obs, etats } = observateur();
    const client = new ClientKanban(c, obs);
    client.demarrer();
    await tick();
    expect(c.abonnements[0].message).toEqual({ type: "kanban_familial/subscribe" });
    expect(c.abonnements[0].options).toEqual({ resubscribe: false });
    expect(etats).toEqual(["connexion"]);
    c.emettreInstantane(instantane());
    expect(obs.surInstantane).toHaveBeenCalledOnce();
    expect(obs.surInstantane.mock.calls[0][0]).not.toHaveProperty("type");
    expect(client.etat).toBe("abonne");
  });

  it("disconnected puis ready : nouvel abonnement, l'ancien est ignoré", async () => {
    const c = new FausseConnexion();
    const { obs } = observateur();
    const client = new ClientKanban(c, obs);
    client.demarrer();
    await tick();
    c.emettreInstantane(instantane());
    c.declencher("disconnected");
    expect(client.etat).toBe("deconnecte");
    const ancien = c.abonnements[0];
    c.declencher("ready");
    await tick();
    expect(c.abonnements).toHaveLength(2);
    // Un message tardif de l'ancien abonnement est ignoré.
    ancien.rappel({ type: "changements", origine: null, changements: [] });
    expect(obs.surChangements).not.toHaveBeenCalled();
    expect(ancien.desabonner).not.toHaveBeenCalled();
    expect(client.etat).toBe("deconnecte");
    c.emettreInstantane(instantane());
    expect(client.etat).toBe("abonne");
    expect(obs.surInstantane).toHaveBeenCalledTimes(2);
  });

  it("fin : l'abonnement est désabonné avant d'être oublié", async () => {
    const c = new FausseConnexion();
    const { obs } = observateur();
    const client = new ClientKanban(c, obs);
    client.demarrer();
    await tick();
    c.emettreInstantane(instantane());
    c.abonnements[0].desabonner.mockRejectedValueOnce({ code: "not_found" });
    c.emettre({ type: "fin", raison: "dechargement" });
    expect(c.abonnements[0].desabonner).toHaveBeenCalledOnce();
    await tick();
    expect(client.etat).toBe("indisponible");
    // Arrêter ensuite ne désabonne pas une seconde fois.
    client.arreter();
    expect(c.abonnements[0].desabonner).toHaveBeenCalledOnce();
  });

  it("fin et not_loaded : nouvel essai après 1, 2, 5, 10 puis 30 s", async () => {
    const c = new FausseConnexion();
    const { obs } = observateur();
    const client = new ClientKanban(c, obs);
    client.demarrer();
    await tick();
    c.emettreInstantane(instantane());
    c.echecsAbonnement = Array(6).fill({ code: "not_loaded", message: "pas chargé" });
    c.emettre({ type: "fin", raison: "dechargement" });
    expect(client.etat).toBe("indisponible");
    const attendus = [1000, 2000, 5000, 10000, 30000, 30000];
    for (const [i, delai] of attendus.entries()) {
      const avant = c.abonnements.length;
      await vi.advanceTimersByTimeAsync(delai - 1);
      expect(c.abonnements.length, `essai ${i}`).toBe(avant);
      await vi.advanceTimersByTimeAsync(1);
      expect(c.abonnements.length, `essai ${i}`).toBe(avant + 1);
    }
    expect(client.etat).toBe("indisponible");
    // L'intégration revient : abonnement réussi au prochain essai.
    await vi.advanceTimersByTimeAsync(30000);
    c.emettreInstantane(instantane());
    expect(client.etat).toBe("abonne");
  });

  it("perte de connexion pendant l'abonnement : on attend ready", async () => {
    const c = new FausseConnexion();
    const { obs } = observateur();
    const client = new ClientKanban(c, obs);
    c.echecsAbonnement = [PERTE_CONNEXION];
    client.demarrer();
    await tick();
    expect(client.etat).toBe("deconnecte");
    await vi.advanceTimersByTimeAsync(60000);
    expect(c.abonnements).toHaveLength(1);
    c.declencher("ready");
    await tick();
    expect(c.abonnements).toHaveLength(2);
  });

  it("reconnect-error : session expirée, sans nouvel essai", async () => {
    const c = new FausseConnexion();
    const { obs } = observateur();
    const client = new ClientKanban(c, obs);
    client.demarrer();
    await tick();
    c.declencher("reconnect-error");
    expect(client.etat).toBe("session_expiree");
    c.declencher("ready");
    await vi.advanceTimersByTimeAsync(60000);
    expect(c.abonnements).toHaveLength(1);
  });

  it("arrêter désabonne et retire les écouteurs", async () => {
    const c = new FausseConnexion();
    const { obs } = observateur();
    const client = new ClientKanban(c, obs);
    client.demarrer();
    await tick();
    expect(c.nombreEcouteurs("ready")).toBe(1);
    client.arreter();
    expect(c.abonnements[0].desabonner).toHaveBeenCalledOnce();
    expect(c.nombreEcouteurs("ready")).toBe(0);
    expect(client.etat).toBe("arrete");
  });

  it("relit moi après un changement de membre", async () => {
    const c = new FausseConnexion();
    c.reponses["kanban_familial/tableau"] = () => ({ ...instantane({ moi: MOI_ENFANT }) });
    const { obs } = observateur();
    const client = new ClientKanban(c, obs);
    client.demarrer();
    await tick();
    c.emettreInstantane(instantane());
    c.emettreChangements([{ collection: "ticket", action: "modifie", id: "x", objet: ticket() }]);
    await tick();
    expect(obs.surMoi).not.toHaveBeenCalled();
    c.emettreChangements([{ collection: "membre", action: "modifie", id: ENFANT_1, objet: {} }]);
    await tick();
    expect(obs.surMoi).toHaveBeenCalledWith(MOI_ENFANT);
  });

  it("P3-k (R5) : un enfant devenu parent se réabonne, l'ancien abonnement est fermé", async () => {
    const devenu = { ...MOI_ENFANT, profil: "parent" as const };
    const c = new FausseConnexion();
    c.reponses["kanban_familial/tableau"] = () => ({ ...instantane({ moi: devenu }) });
    const { obs, etats } = observateur();
    const client = new ClientKanban(c, obs);
    client.demarrer();
    await tick();
    c.emettreInstantane(instantane({ moi: MOI_ENFANT }));
    const ancien = c.abonnements[0];
    c.emettreChangements([{ collection: "membre", action: "modifie", id: ENFANT_1, objet: {} }]);
    await vi.advanceTimersByTimeAsync(0);
    expect(c.abonnements).toHaveLength(2);
    expect(ancien.desabonner).toHaveBeenCalledOnce();
    // Sans repasser par « connexion » : l'écran reste utilisable.
    expect(etats).toEqual(["connexion", "abonne"]);
    // Un message tardif de l'ancien abonnement est ignoré.
    obs.surChangements.mockClear();
    ancien.rappel({ type: "changements", origine: null, changements: [] });
    expect(obs.surChangements).not.toHaveBeenCalled();
    c.emettreInstantane(instantane({ moi: devenu }));
    expect(obs.surInstantane).toHaveBeenCalledTimes(2);
    // Le profil est connu : un autre changement de membre ne réabonne pas.
    c.emettreChangements([{ collection: "membre", action: "modifie", id: ENFANT_1, objet: {} }]);
    await vi.advanceTimersByTimeAsync(0);
    expect(c.abonnements).toHaveLength(2);
    expect(client.etat).toBe("abonne");
  });

  it("P3-k (R5) : même profil, ou client arrêté entre-temps : pas de nouvel abonnement", async () => {
    const c = new FausseConnexion();
    c.reponses["kanban_familial/tableau"] = () => ({ ...instantane({ moi: MOI_PARENT }) });
    const { obs } = observateur();
    const client = new ClientKanban(c, obs);
    client.demarrer();
    await tick();
    c.emettreInstantane(instantane({ moi: MOI_PARENT }));
    c.emettreChangements([{ collection: "membre", action: "modifie", id: ENFANT_1, objet: {} }]);
    await vi.advanceTimersByTimeAsync(0);
    expect(c.abonnements).toHaveLength(1);
    c.reponses["kanban_familial/tableau"] = () => ({ ...instantane({ moi: MOI_ENFANT }) });
    c.emettreChangements([{ collection: "membre", action: "modifie", id: ENFANT_1, objet: {} }]);
    client.arreter();
    await vi.advanceTimersByTimeAsync(0);
    expect(c.abonnements).toHaveLength(1);
    expect(client.etat).toBe("arrete");
  });

  it("P3-k (R5) : réabonnement refusé (intégration rechargée) : nouvel essai plus tard", async () => {
    const c = new FausseConnexion();
    c.reponses["kanban_familial/tableau"] = () => ({ ...instantane({ moi: MOI_ENFANT }) });
    const { obs } = observateur();
    const client = new ClientKanban(c, obs);
    client.demarrer();
    await tick();
    c.emettreInstantane(instantane({ moi: MOI_PARENT }));
    c.echecsAbonnement = [{ code: "not_loaded", message: "pas chargé" }];
    c.emettreChangements([{ collection: "membre", action: "modifie", id: ENFANT_1, objet: {} }]);
    await vi.advanceTimersByTimeAsync(0);
    expect(client.etat).toBe("indisponible");
    await vi.advanceTimersByTimeAsync(1000);
    c.emettreInstantane(instantane({ moi: MOI_ENFANT }));
    expect(client.etat).toBe("abonne");
  });

  it.each(["pendant la lecture de moi", "pendant le nouvel abonnement"])(
    "P3-k (R5) : déconnexion %s : un seul abonnement au retour, sur un instantané neuf",
    async (moment) => {
      const c = new FausseConnexion();
      const { obs } = observateur();
      const client = new ClientKanban(c, obs);
      client.demarrer();
      await tick();
      c.emettreInstantane(instantane({ moi: MOI_PARENT }));
      const premier = c.abonnements[0];
      const lue = { ...instantane({ moi: MOI_ENFANT }) };
      let perdre: (erreur: unknown) => void = () => undefined;
      const abonner = vi.spyOn(c, "subscribeMessage");
      c.emettreChangements([{ collection: "membre", action: "modifie", id: ENFANT_1, objet: {} }]);
      if (moment === "pendant la lecture de moi") {
        // La réponse est traitée juste après la coupure : rien à réabonner ici.
        c.declencher("disconnected");
        c.resoudre(lue);
        await vi.advanceTimersByTimeAsync(0);
        expect(abonner).not.toHaveBeenCalled();
      } else {
        // Le réabonnement est parti ; la coupure le fait échouer.
        abonner.mockImplementationOnce(() => new Promise((_ok, ko) => (perdre = ko)));
        premier.desabonner.mockRejectedValueOnce(PERTE_CONNEXION);
        c.resoudre(lue);
        await vi.advanceTimersByTimeAsync(0);
        expect(abonner).toHaveBeenCalledOnce();
        c.declencher("disconnected");
        perdre(PERTE_CONNEXION);
        await vi.advanceTimersByTimeAsync(0);
      }
      expect(client.etat).toBe("deconnecte");
      // Aucun essai programmé pendant la coupure.
      abonner.mockClear();
      await vi.advanceTimersByTimeAsync(60_000);
      expect(abonner).not.toHaveBeenCalled();
      c.declencher("ready");
      await vi.advanceTimersByTimeAsync(0);
      expect(abonner).toHaveBeenCalledOnce();
      c.emettreInstantane(instantane({ moi: MOI_ENFANT }));
      expect(client.etat).toBe("abonne");
      expect(obs.surInstantane).toHaveBeenCalledTimes(2);
      // Un message tardif du premier abonnement est ignoré.
      obs.surChangements.mockClear();
      premier.rappel({ type: "changements", origine: null, changements: [] });
      expect(obs.surChangements).not.toHaveBeenCalled();
    },
  );

  it("commandes : au_nom_de seulement s'il est défini, ticket appliqué", async () => {
    const c = new FausseConnexion();
    const { obs } = observateur();
    const client = new ClientKanban(c, obs);
    const t = ticket({ version: 4 });
    void client.prendre(t);
    expect(c.envoyes[0]).toEqual({ type: "kanban_familial/ticket/prendre", ticket_id: t.id, version: 4 });
    client.auNomDe = ENFANT_1;
    const p = client.deplacer(t, "en_attente", 2.5, { motif: "m", relance_le: null });
    expect(c.envoyes[1]).toEqual({
      type: "kanban_familial/ticket/deplacer",
      ticket_id: t.id,
      version: 4,
      statut: "en_attente",
      ordre: 2.5,
      attente: { motif: "m", relance_le: null },
      au_nom_de: ENFANT_1,
    });
    c.resoudre({ ticket: { ...t, version: 5 } });
    await p;
    expect(obs.surTicket).toHaveBeenCalledWith({ ...t, version: 5 });
  });
  it("P3-g (CA15) : mode_enfants seulement s'il est vrai ; ticket/verifier applique le ticket", async () => {
    const c = new FausseConnexion();
    const { obs } = observateur();
    const client = new ClientKanban(c, obs);
    const t = ticket({ version: 4 });
    void client.deplacer(t, "fait", undefined, undefined, { modeEnfants: true });
    expect(c.envoyes[0]).toEqual({ type: "kanban_familial/ticket/deplacer", ticket_id: t.id, version: 4, statut: "fait", mode_enfants: true });
    void client.deplacer(t, "fait", undefined, undefined, { modeEnfants: false });
    expect(c.envoyes[1]).not.toHaveProperty("mode_enfants");
    const p = client.verifier(t, "pas_encore", "  il manque les verres ");
    expect(c.envoyes[2]).toEqual({
      type: "kanban_familial/ticket/verifier",
      ticket_id: t.id,
      version: 4,
      decision: "pas_encore",
      mot: "il manque les verres",
    });
    c.resoudre({ ticket: { ...t, version: 5 }, gagnants: [] });
    expect(await p).toEqual({ ticket: { ...t, version: 5 }, gagnants: [] });
    expect(obs.surTicket).toHaveBeenCalledWith({ ...t, version: 5 });
    // Valider : le mot n'est jamais envoyé ; un mot vide non plus.
    void client.verifier(t, "valider", "ignoré");
    expect(c.envoyes[3]).toEqual({ type: "kanban_familial/ticket/verifier", ticket_id: t.id, version: 4, decision: "valider" });
    void client.verifier(t, "pas_encore", "   ");
    expect(c.envoyes[4]).not.toHaveProperty("mot");
  });
});

describe("reconnexion dans le panneau", () => {
  afterEach(nettoyer);

  it("indicateur, actions désactivées, surcouches annulées, puis nouvel instantané", async () => {
    const t = ticket({ statut: "a_faire", assignes: [] });
    const { panneau, racine, connexion } = await monterPanneau({
      instantane: instantane({ moi: MOI_PARENT, tickets: [t] }),
    });
    panneau["_vue"] = vueGlobale();
    await stabiliser(panneau);
    // Déplacement en cours d'envoi.
    panneau._deposer(t.id, {
      zone: { id: ":en_cours", statut: "en_cours", couloir: "", autorisee: true, rect: { left: 0, top: 0, right: 0, bottom: 0 }, cartes: [] },
      index: 0,
    });
    await stabiliser(panneau);
    expect(racine.querySelector('section[aria-label="En cours"] [data-carte]')).not.toBeNull();
    connexion.declencher("disconnected");
    await stabiliser(panneau);
    expect(texte(racine.querySelector(".puce-etat"))).toBe("Connexion perdue · reconnexion…");
    expect(racine.querySelector(".hors-ligne")).not.toBeNull();
    // La carte revient à l'état connu et ne se glisse plus.
    expect(racine.querySelector('section[aria-label="À faire"] [data-carte]')).not.toBeNull();
    expect(racine.querySelectorAll("[data-glisser]").length).toBe(0);
    // La commande perdue est rejetée par la bibliothèque : message.
    connexion.rejeter(PERTE_CONNEXION);
    await stabiliser(panneau);
    expect(texte(racine.querySelector(".notification"))).toContain("Connexion perdue");
    // ready : nouvel abonnement ; la puce reste jusqu'au nouvel instantané.
    connexion.declencher("ready");
    await stabiliser(panneau);
    expect(connexion.abonnements).toHaveLength(2);
    expect(texte(racine.querySelector(".puce-etat"))).toBe("Connexion perdue · reconnexion…");
    const change = { ...t, statut: "fait" as const, version: 2, fait_le: new Date().toISOString() };
    connexion.emettreInstantane(instantane({ tickets: [change, ticket({ titre: "Nouveau" })] }));
    await stabiliser(panneau);
    expect(texte(racine.querySelector(".puce-etat"))).toBe("");
    expect(carte(racine, t.id)?.closest("section")?.getAttribute("aria-label")).toBe("Fait");
    expect(texte(racine.querySelector("kf-tableau"))).toContain("Nouveau");
    expect(racine.querySelectorAll("[data-glisser]").length).toBe(2);
  });

  it("détacher le panneau le désabonne, le rattacher le réabonne", async () => {
    const { panneau, connexion } = await monterPanneau({ instantane: instantane() });
    panneau.remove();
    expect(connexion.abonnements[0].desabonner).toHaveBeenCalledOnce();
    document.body.appendChild(panneau);
    await stabiliser(panneau);
    expect(connexion.abonnements).toHaveLength(2);
  });

  it("intégration non chargée au démarrage : message dédié", async () => {
    const connexion = new FausseConnexion();
    connexion.echecsAbonnement = [{ code: "not_loaded", message: "x" }];
    const { racine } = await monterPanneau({ connexion });
    expect(texte(racine.querySelector(".message-central"))).toBe(
      "Le Kanban familial n'est pas chargé dans Home Assistant.",
    );
    expect(texte(racine.querySelector(".puce-etat"))).toBe("Kanban indisponible");
  });
});

describe("client : P1-d", () => {
  it("appel : au_nom_de ajouté ; lecture : jamais ; résultats de gestion non appliqués", async () => {
    const c = new FausseConnexion();
    const { obs } = observateur();
    const client = new ClientKanban(c, obs);
    client.auNomDe = ENFANT_1;
    void client.appel("ticket/creer", { titre: "x", projet: "maison" });
    expect(c.envoyes[0]).toEqual({ type: "kanban_familial/ticket/creer", titre: "x", projet: "maison", au_nom_de: ENFANT_1 });
    void client.lecture("utilisateurs");
    expect(c.envoyes[1]).toEqual({ type: "kanban_familial/utilisateurs" });
    client.auNomDe = null;
    const p = client.appel("membre/modifier", { membre_id: ENFANT_1, couleur: "#123456" });
    c.resoudre({ membre: { id: ENFANT_1 } });
    await p;
    expect(obs.surChangements).not.toHaveBeenCalled();
    expect(obs.surTicket).not.toHaveBeenCalled();
  });

  it("modifier, archiver, supprimer, valider avec nature", async () => {
    const c = new FausseConnexion();
    const { obs } = observateur();
    const client = new ClientKanban(c, obs);
    const t = ticket({ id: "t", version: 3 });
    void client.modifier("t", 3, { titre: "y" });
    void client.archiver(t);
    void client.supprimer(t);
    void client.valider(t, "coup_de_main");
    void client.valider(t);
    expect(c.envoyes).toEqual([
      { type: "kanban_familial/ticket/modifier", ticket_id: "t", version: 3, titre: "y" },
      { type: "kanban_familial/ticket/archiver", ticket_id: "t", version: 3 },
      { type: "kanban_familial/ticket/supprimer", ticket_id: "t", version: 3 },
      { type: "kanban_familial/ticket/valider", ticket_id: "t", version: 3, nature: "coup_de_main" },
      { type: "kanban_familial/ticket/valider", ticket_id: "t", version: 3 },
    ]);
    c.resoudre(null, 2);
    c.resoudre({ ticket: { ...t, version: 4 } }, 0);
    await tick();
    expect(obs.surTicket).toHaveBeenCalledWith({ ...t, version: 4 });
  });

  it("P2-a : archiverMembre et archiverGroupe, résultat non appliqué", async () => {
    const c = new FausseConnexion();
    const { obs } = observateur();
    const client = new ClientKanban(c, obs);
    const p1 = client.archiverMembre(ENFANT_1);
    const p2 = client.archiverGroupe("grands", false);
    expect(c.envoyes).toEqual([
      { type: "kanban_familial/membre/archiver", membre_id: ENFANT_1, archive: true },
      { type: "kanban_familial/groupe/archiver", groupe_id: "grands", archive: false },
    ]);
    c.resoudre({ groupe: { id: "grands" } }, 1);
    c.resoudre({ membre: { id: ENFANT_1 } }, 0);
    await Promise.all([p1, p2]);
    expect(obs.surChangements).not.toHaveBeenCalled();
    expect(obs.surTicket).not.toHaveBeenCalled();
  });

  it("P2-a : événements archive et desarchive appliqués par le réducteur", () => {
    const etat = depuisInstantane(instantane());
    const membre = { ...membres()[2], archive: true };
    const archive = appliquerChangements(etat, [
      { collection: "membre", action: "archive", id: ENFANT_1, objet: membre },
      { collection: "groupe", action: "archive", id: "enfants", objet: { ...groupes()[1], archive: true } },
    ]);
    expect(archive.membres.get(ENFANT_1)?.archive).toBe(true);
    expect(archive.groupes.get("enfants")?.archive).toBe(true);
    const retour = appliquerChangements(archive, [
      { collection: "membre", action: "desarchive", id: ENFANT_1, objet: { ...membre, archive: false } },
    ]);
    expect(retour.membres.get(ENFANT_1)?.archive).toBe(false);
  });

  it("changement « ecrans » : relecture de moi", async () => {
    const c = new FausseConnexion();
    c.reponses["kanban_familial/tableau"] = () => ({ ...instantane({ moi: MOI_ENFANT }) });
    const { obs } = observateur();
    const client = new ClientKanban(c, obs);
    client.demarrer();
    await tick();
    c.emettreInstantane(instantane());
    c.emettreChangements([{ collection: "ecrans", action: "modifie", id: null, objet: null }]);
    await tick();
    expect(obs.surMoi).toHaveBeenCalledWith(MOI_ENFANT);
  });

  it("champsErreur : niveau haut et forme imbriquée", () => {
    expect(champsErreur({ code: "invalid_format", champs: ["picto"] })).toEqual(["picto"]);
    expect(champsErreur({ type: "result", success: false, error: { code: "invalid_format", champs: ["a", 3] } })).toEqual(["a"]);
    expect(champsErreur({ code: "unauthorized" })).toEqual([]);
    expect(champsErreur(3)).toEqual([]);
  });
});
