// Lot P3-c, CA18 : test de non-fuite de la carte murale (analyse 6.3).
//
// Une mesure du tas dans jsdom ne dirait rien d'une tablette : on compte ce
// qui retient la mémoire (abonnements, écouteurs, minuteries, observateurs,
// collections de l'état, nœuds du DOM), avec une horloge simulée.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Changement, Ticket } from "../src/api/types.ts";
import type { KfCarteMurale } from "../src/carte/kf-carte-murale.ts";
import { PIERRES_TOMBALES_MAX } from "../src/etat/tableau.ts";
import { ENFANT_1, ENFANT_2, instantane, MOI_ECRAN, ticket } from "./outils/donnees.ts";
import { compte, mouvement } from "./outils/etoiles.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";
import { nettoyer, stabiliserFaux } from "./outils/monter.ts";
import { monterCarte } from "./outils/monter-carte.ts";
import {
  FauxIntersectionObserver,
  FauxResizeObserver,
  installerObservateurs,
  restaurerPage,
} from "./outils/visibilite.ts";

afterEach(() => {
  nettoyer();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  restaurerPage();
});

const EVENEMENTS = ["ready", "disconnected", "reconnect-error"] as const;

/** Compte les ajouts et retraits d'écouteurs d'une cible, par type. */
function compterEcouteurs(cible: EventTarget) {
  const ajouts = new Map<string, number>();
  const retraits = new Map<string, number>();
  const ajouter = cible.addEventListener.bind(cible);
  const retirer = cible.removeEventListener.bind(cible);
  vi.spyOn(cible, "addEventListener").mockImplementation((type, ecouteur, options) => {
    ajouts.set(type, (ajouts.get(type) ?? 0) + 1);
    ajouter(type, ecouteur, options);
  });
  vi.spyOn(cible, "removeEventListener").mockImplementation((type, ecouteur, options) => {
    retraits.set(type, (retraits.get(type) ?? 0) + 1);
    retirer(type, ecouteur, options);
  });
  return { ajouts, retraits };
}

function base(): Ticket[] {
  return [
    ticket({ id: "b1", statut: "a_faire", assignes: [ENFANT_1], projet: "quotidien" }),
    ticket({ id: "b2", statut: "a_faire", assignes: [ENFANT_2], projet: "quotidien" }),
    ticket({ id: "b3", statut: "a_faire", assignes: [], groupe: "enfants", projet: "maison" }),
    ticket({ id: "b4", statut: "en_cours", assignes: [ENFANT_2], projet: "maison" }),
    ticket({ id: "b5", statut: "idee", assignes: [ENFANT_1], projet: "maison" }),
  ];
}

describe("non-fuite de la carte murale (CA18)", () => {
  it("200 montages et démontages : ni abonnement, ni écouteur, ni minuterie, ni observateur restants", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    installerObservateurs();
    const doc = compterEcouteurs(document);
    const fen = compterEcouteurs(window);
    for (let i = 0; i < 200; i += 1) {
      const connexion = new FausseConnexion();
      const { carte } = await monterCarte({
        moi: MOI_ECRAN,
        tickets: base(),
        connexion,
        enfant: ENFANT_1,
        fauxTemps: true,
      });
      // Une interaction (retour automatique armé), puis l'aperçu d'un ticket.
      carte.dispatchEvent(new Event("pointerdown", { bubbles: true, composed: true }));
      carte._ouvrirTicket("b1");
      await stabiliserFaux(carte);
      expect(carte.shadowRoot?.querySelector("kf-apercu")).not.toBeNull();
      carte.remove();
      // Pas de stabiliserFaux ici : le rendu qui suit le détachement crée des
      // éléments hors du document, qui ne se mettent jamais à jour. On laisse
      // passer les promesses, puis 20 ms : jsdom arrête sa propre minuterie de
      // rendu (correction du focus après l'aperçu, 16 ms), qui n'est pas à nous.
      for (let k = 0; k < 5; k += 1) await Promise.resolve();
      vi.advanceTimersByTime(20);
      expect(connexion.abonnements).toHaveLength(1);
      expect(connexion.abonnements.every((a) => a.desabonner.mock.calls.length === 1)).toBe(true);
      for (const e of EVENEMENTS) expect(connexion.nombreEcouteurs(e)).toBe(0);
      expect(vi.getTimerCount()).toBe(0);
      expect(FauxIntersectionObserver.deconnexions).toBe(FauxIntersectionObserver.observes);
      expect(FauxResizeObserver.deconnexions).toBe(FauxResizeObserver.observes);
    }
    expect(FauxIntersectionObserver.observes).toBe(200);
    expect(FauxResizeObserver.observes).toBe(200);
    expect(doc.ajouts.get("visibilitychange")).toBe(200);
    expect(doc.retraits.get("visibilitychange")).toBe(200);
    for (const [type, n] of fen.ajouts) expect(fen.retraits.get(type) ?? 0, type).toBe(n);
    expect(document.body.children).toHaveLength(0);
  }, 120_000);

  it("une semaine simulée : abonnements, écouteurs, minuteries et collections restent bornés", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    vi.setSystemTime(new Date("2026-12-01T00:00:00Z"));
    installerObservateurs();
    const connexion = new FausseConnexion();
    // Faux serveur : les tickets font foi ; les abonnements d'une socket
    // coupée meurent avec elle.
    const serveur = new Map<string, Ticket>(base().map((t) => [t.id, t]));
    const morts = new Set<number>();
    const etoiles = { [ENFANT_1]: compte(ENFANT_1), [ENFANT_2]: compte(ENFANT_2) };
    const instantaneServeur = () => ({ ...instantane({ moi: MOI_ECRAN, tickets: [...serveur.values()] }), etoiles });
    const publier = (changements: Changement[]) => connexion.emettreChangements(changements);
    const ecrire = (t: Ticket, action: Changement["action"]) => {
      serveur.set(t.id, t);
      publier([{ collection: "ticket", action, id: t.id, objet: t }]);
    };
    const archiver = (id: string) => {
      const t = serveur.get(id);
      if (!t) return;
      serveur.delete(id);
      publier([{ collection: "ticket", action: "archive", id, objet: { ...t, version: t.version + 1, archive_le: new Date().toISOString() } }]);
    };
    const { carte, racine } = await monterCarte({ instantane: instantaneServeur(), connexion, fauxTemps: true });
    const c = carte as KfCarteMurale;
    const actifs = () => connexion.abonnements.filter((a, i) => !morts.has(i) && a.desabonner.mock.calls.length === 0).length;
    const toucher = () => c.dispatchEvent(new Event("pointerdown", { bubbles: true, composed: true }));
    let noeuds: number | null = null;
    let felicitations = 0;
    let maxNotifications = 0;
    let maxFelicitations = 0;
    let maxMinuteries = 0;

    for (let m = 0; m < 7 * 24 * 60; m += 1) {
      vi.advanceTimersByTime(60_000);
      const h = Math.floor(m / 60);
      // Un changement de ticket par minute (10 080 en tout).
      const b = serveur.get(`b${(m % 5) + 1}`) as Ticket;
      ecrire({ ...b, version: b.version + 1, titre: `Ticket ${m}` }, "modifie");
      // Tous les quarts d'heure, un ticket créé puis archivé 5 minutes plus tard.
      if (m % 15 === 3) ecrire(ticket({ id: `x${m}`, statut: "a_faire", assignes: [ENFANT_2] }), "cree");
      if (m % 15 === 8) archiver(`x${m - 5}`);
      // Chaque heure : un ticket en cours pour Enfant 1, qu'il finira.
      if (m % 60 === 0) ecrire(ticket({ id: `f${h}`, statut: "en_cours", assignes: [ENFANT_1] }), "cree");
      if (m % 60 === 30) archiver(`f${h}`);
      // Juste avant la coupure (qui remet les gains à zéro) : le ticket fini
      // de l'heure a été archivé, ses gains sont partis avec lui.
      if (m % 60 === 44) {
        const etat = c["_etat"]!;
        for (const cle of etat.gains.keys()) expect(etat.tickets.has(cle.split(":")[0]), `minute ${m}`).toBe(true);
      }
      // Une coupure et une reconnexion par heure (168).
      if (m % 60 === 45) {
        connexion.abonnements.forEach((_, i) => morts.add(i));
        connexion.declencher("disconnected");
      }
      if (m % 60 === 46) {
        connexion.declencher("ready");
        connexion.emettreInstantane(instantaneServeur());
      }
      // Toutes les 10 minutes, un enfant choisi ; le retour automatique (2 min) le renvoie.
      if (m % 10 === 0) {
        await stabiliserFaux(c);
        toucher();
        (racine.querySelector(`kf-qui-es-tu [data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
        await stabiliserFaux(c);
      }
      // Une minute après : « Fini ! » sur le ticket de l'heure, avec félicitation.
      if (m % 60 === 1) {
        toucher();
        const finir = racine.querySelector<HTMLButtonElement>(`[data-carte-enfant][data-ticket="f${h}"] button[data-action="finir"]`);
        expect(finir, `minute ${m}`).not.toBeNull();
        finir?.click();
        await stabiliserFaux(c);
        const commande = connexion.derniere();
        expect(commande?.message.type).toBe("kanban_familial/ticket/deplacer");
        const t = serveur.get(`f${h}`) as Ticket;
        const fait = { ...t, statut: "fait" as const, version: t.version + 1, fait_le: new Date().toISOString() };
        serveur.set(fait.id, fait);
        // La publication précède la réponse.
        publier([
          { collection: "ticket", action: "modifie", id: fait.id, objet: fait },
          { collection: "etoiles", action: "modifie", id: ENFANT_1, objet: compte(ENFANT_1), mouvements: [mouvement({ ticket_id: fait.id, membre: ENFANT_1 })] },
        ]);
        connexion.resoudre({ ticket: fait });
        await stabiliserFaux(c);
        if (c["_felicitations"].has(ENFANT_1)) felicitations += 1;
      }
      maxNotifications = Math.max(maxNotifications, c["_notifications"].length);
      maxFelicitations = Math.max(maxFelicitations, c["_felicitations"].size);
      maxMinuteries = Math.max(maxMinuteries, vi.getTimerCount());

      // Bilan toutes les 24 heures simulées (aucun ticket temporaire, sélecteur affiché).
      if (m % 1440 === 1439) {
        await stabiliserFaux(c);
        const etat = c["_etat"]!;
        expect(actifs()).toBe(1);
        for (const e of EVENEMENTS) expect(connexion.nombreEcouteurs(e)).toBe(1);
        expect(vi.getTimerCount()).toBeLessThanOrEqual(2);
        expect(etat.tickets.size).toBe(serveur.size);
        expect(serveur.size).toBe(5);
        for (const cle of etat.gains.keys()) expect(etat.tickets.has(cle.split(":")[0])).toBe(true);
        expect(etat.gains.size).toBeLessThanOrEqual(etat.tickets.size);
        expect(etat.pierresTombales.size).toBeLessThanOrEqual(10);
        expect(c["_notifications"].length).toBeLessThanOrEqual(3);
        expect(c["_felicitations"].size).toBeLessThanOrEqual(2);
        expect(racine.querySelector("kf-qui-es-tu")).not.toBeNull();
        const n = racine.querySelectorAll("*").length;
        if (noeuds === null) noeuds = n;
        else expect(n).toBe(noeuds);
      }
    }
    expect(connexion.abonnements).toHaveLength(1 + 168);
    expect(felicitations).toBe(168);
    expect(maxNotifications).toBeLessThanOrEqual(3);
    expect(maxFelicitations).toBeLessThanOrEqual(1);
    // « maintenant », le retour automatique, la félicitation : 3 au plus.
    expect(maxMinuteries).toBeLessThanOrEqual(3);
    expect(c.inactivite.armee).toBe(false);
  }, 300_000);

  it("une semaine simulée sans reconnexion : pierres tombales et gains restent bornés", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    vi.setSystemTime(new Date("2026-12-01T00:00:00Z"));
    installerObservateurs();
    const connexion = new FausseConnexion();
    const serveur = new Map<string, Ticket>(base().map((t) => [t.id, t]));
    const etoiles = { [ENFANT_1]: compte(ENFANT_1), [ENFANT_2]: compte(ENFANT_2) };
    const publier = (changements: Changement[]) => connexion.emettreChangements(changements);
    const ecrire = (t: Ticket, action: Changement["action"]) => {
      serveur.set(t.id, t);
      publier([{ collection: "ticket", action, id: t.id, objet: t }]);
    };
    const retirer = (id: string, supprimer: boolean) => {
      const t = serveur.get(id);
      if (!t) return;
      serveur.delete(id);
      if (supprimer) publier([{ collection: "ticket", action: "supprime", id, objet: null }]);
      else publier([{ collection: "ticket", action: "archive", id, objet: { ...t, version: t.version + 1, archive_le: new Date().toISOString() } }]);
    };
    const { carte, racine } = await monterCarte({
      instantane: { ...instantane({ moi: MOI_ECRAN, tickets: [...serveur.values()] }), etoiles },
      connexion,
      fauxTemps: true,
    });
    const c = carte as KfCarteMurale;
    let retraits = 0;
    let noeuds: number | null = null;

    for (let m = 0; m < 7 * 24 * 60; m += 1) {
      vi.advanceTimersByTime(60_000);
      const h = Math.floor(m / 60);
      const b = serveur.get(`b${(m % 5) + 1}`) as Ticket;
      ecrire({ ...b, version: b.version + 1, titre: `Ticket ${m}` }, "modifie");
      // Toutes les 5 minutes, un ticket créé puis retiré 3 minutes plus tard
      // (archivé, ou supprimé une fois sur trois) : 2 016 retraits.
      if (m % 5 === 0) ecrire(ticket({ id: `x${m}`, statut: "a_faire", assignes: [ENFANT_2] }), "cree");
      if (m % 5 === 3) {
        retirer(`x${m - 3}`, m % 15 === 3);
        retraits += 1;
      }
      // Chaque heure : un ticket fini par Enfant 1, avec son gain, puis archivé.
      if (m % 60 === 0) ecrire(ticket({ id: `f${h}`, statut: "en_cours", assignes: [ENFANT_1] }), "cree");
      if (m % 60 === 1) {
        const t = serveur.get(`f${h}`) as Ticket;
        const fait = { ...t, statut: "fait" as const, version: t.version + 1, fait_le: new Date().toISOString() };
        serveur.set(fait.id, fait);
        publier([
          { collection: "ticket", action: "modifie", id: fait.id, objet: fait },
          { collection: "etoiles", action: "modifie", id: ENFANT_1, objet: compte(ENFANT_1), mouvements: [mouvement({ ticket_id: fait.id, membre: ENFANT_1 })] },
        ]);
      }
      if (m % 60 === 30) {
        retirer(`f${h}`, false);
        retraits += 1;
      }

      // Bilan toutes les 24 heures simulées (aucun ticket temporaire).
      if (m % 1440 === 1439) {
        await stabiliserFaux(c);
        const etat = c["_etat"]!;
        expect(connexion.abonnements).toHaveLength(1);
        for (const e of EVENEMENTS) expect(connexion.nombreEcouteurs(e)).toBe(1);
        expect(vi.getTimerCount()).toBeLessThanOrEqual(2);
        expect(etat.tickets.size).toBe(serveur.size);
        expect(serveur.size).toBe(5);
        expect(etat.gains.size).toBeLessThanOrEqual(etat.tickets.size);
        for (const cle of etat.gains.keys()) expect(etat.tickets.has(cle.split(":")[0])).toBe(true);
        expect(etat.pierresTombales.size).toBe(Math.min(retraits, PIERRES_TOMBALES_MAX));
        const n = racine.querySelectorAll("*").length;
        if (noeuds === null) noeuds = n;
        else expect(n).toBe(noeuds);
      }
    }
    // La borne a bien servi : bien plus de retraits que de pierres gardées.
    expect(retraits).toBe(2016 + 168);
    const etat = c["_etat"]!;
    expect(etat.pierresTombales.size).toBe(PIERRES_TOMBALES_MAX);
    // Un résultat tardif d'un ticket récemment retiré reste écarté.
    const dernier = ticket({ id: `x${7 * 24 * 60 - 5}`, statut: "a_faire", assignes: [ENFANT_2] });
    publier([{ collection: "ticket", action: "modifie", id: dernier.id, objet: dernier }]);
    await stabiliserFaux(c);
    expect(c["_etat"]!.tickets.has(dernier.id)).toBe(false);
  }, 300_000);
});
