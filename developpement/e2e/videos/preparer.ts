/**
 * Préparation de la HA jetable des vidéos, par l'API (lot P4-b, analyse 4.3).
 *
 * Une HA neuve par langue (matrice du workflow). On ne lance ni le parcours
 * ni la fumée : leurs tickets de test se verraient à l'image. Dans l'ordre :
 * 1. l'intégration, par le flux de configuration REST ;
 * 2. la famille fictive (Claire et Marc, parents liés à leurs comptes ;
 *    Léa et Inès, enfants), la tablette en écran partagé ;
 * 3. en anglais, les projets et les groupes renommés (créés en français à
 *    l'installation) ;
 * 4. les tickets, l'idée de Léa, la tâche récurrente, le modèle, les envies
 *    proposées et leurs prix, les étoiles, Inès cochée « à vérifier » ;
 * 5. le tableau de bord de la tablette (carte murale, retour_auto 30 min) ;
 * 6. le téléphone d'essai de Claire (videos/outils/telephone.ts).
 *
 * Une seule fois : un ticket témoin dit que le jeu existe déjà.
 */
import { ClientHA, attendre, clientClaire, lireComptes, rest } from "../outils/ha.ts";
import { JEU_EN } from "./donnees/en.ts";
import { JEU_FR } from "./donnees/fr.ts";
import type { JeuDemo, TicketDemo } from "./donnees/types.ts";
import { LANGUE } from "./outils/prise.ts";
import { enregistrerTelephone } from "./outils/telephone.ts";

export const JEU: JeuDemo = LANGUE === "en" ? JEU_EN : JEU_FR;
export const TABLEAU_TABLETTE = "tablette-kanban";

const DOMAINE = "kanban_familial";
const JOUR = 86_400_000;

export interface TicketHA {
  id: string;
  titre: string;
  statut: string;
  version: number;
  assignes: string[];
}

export interface EtatHA {
  membres: { id: string; prenom: string }[];
  projets: { id: string; nom: string }[];
  groupes?: { id: string; nom: string }[];
  tickets: TicketHA[];
  etoiles?: Record<string, { disponible: number }>;
  envies_proposees?: { id: string; titre: string; prix: number; ordre: number; version: number; archive: boolean }[];
  modeles?: { id: string; nom: string }[];
}

export function jour(decalage: number): string {
  const d = new Date(Date.now() + decalage * JOUR);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function prochainLundiOuJeudi(): string {
  for (let decalage = 0; decalage < 7; decalage += 1) {
    const j = new Date(Date.now() + decalage * JOUR).getDay();
    if (j === 1 || j === 4) return jour(decalage);
  }
  return jour(0);
}

export async function etat(client: ClientHA): Promise<EtatHA> {
  return client.envoyer<EtatHA>("kanban_familial/tableau");
}

/** L'identifiant d'un ticket du jeu, par sa clé. */
export async function ticketDe(client: ClientHA, cle: NonNullable<TicketDemo["cle"]>): Promise<TicketHA> {
  const titre = JEU.tickets.find((t) => t.cle === cle)?.titre;
  const t = (await etat(client)).tickets.find((x) => x.titre === titre);
  if (!t) throw new Error(`ticket du jeu introuvable : ${cle}`);
  return t;
}

/** Ramène le disponible d'un enfant à une valeur (correction tracée). */
export async function fixerEtoiles(client: ClientHA, membre: string, cible: number): Promise<void> {
  const actuel = (await etat(client)).etoiles?.[membre]?.disponible ?? 0;
  if (actuel === cible) return;
  await client.envoyer("kanban_familial/etoiles/corriger", {
    membre_id: membre,
    montant: cible - actuel,
    motif: JEU.motifEtoiles,
  });
}

async function ajouterIntegration(jeton: string): Promise<void> {
  const entrees = () => rest<{ state: string }[]>(`/api/config/config_entries/entry?domain=${DOMAINE}`, { jeton });
  if ((await entrees()).length === 0) {
    const flux = await rest<{ flow_id: string }>("/api/config/config_entries/flow", { jeton, corps: { handler: DOMAINE } });
    await rest(`/api/config/config_entries/flow/${flux.flow_id}`, { jeton, corps: {} });
  }
  await attendre("intégration chargée", entrees, (l) => l.length === 1 && l[0].state === "loaded", 60000);
}

async function creerTicket(client: ClientHA, t: TicketDemo): Promise<TicketHA> {
  const { ticket } = await client.envoyer<{ ticket: TicketHA }>("kanban_familial/ticket/creer", {
    titre: t.titre,
    projet: t.projet,
    statut: t.fini ? "a_faire" : t.statut,
    ...(t.assignes ? { assignes: t.assignes } : {}),
    ...(t.groupe ? { groupe: t.groupe } : {}),
    ...(t.picto ? { picto: t.picto } : {}),
    ...(t.nature ? { nature: t.nature } : {}),
    ...(t.priorite ? { priorite: t.priorite } : {}),
    ...(t.description ? { description: t.description } : {}),
    ...(t.echeance !== undefined ? { echeance: { date: jour(t.echeance), heure: t.heure ?? null } } : {}),
    ...(t.attente ? { attente: { motif: t.attente, relance_le: jour(6) } } : {}),
  });
  if (!t.fini) return ticket;
  await client.envoyer("kanban_familial/ticket/deplacer", {
    ticket_id: ticket.id,
    version: ticket.version,
    statut: "fait",
  });
  return ticket;
}

export async function preparer(): Promise<void> {
  const comptes = lireComptes();
  await ajouterIntegration(comptes.longue_duree);
  const claire = await clientClaire();
  try {
    const temoin = JEU.tickets[0].titre;
    if ((await etat(claire)).tickets.some((t) => t.titre === temoin)) return;

    // 2. La famille, puis l'écran partagé.
    const membres: Record<string, unknown>[] = [
      {
        prenom: "Claire",
        role: "parent",
        couleur: "#7c3aed",
        avatar_kawaii: "hibou",
        utilisateur_id: comptes.comptes.claire.utilisateur_id,
        person: "person.claire",
      },
      { prenom: "Marc", role: "parent", couleur: "#0f766e", avatar_kawaii: "panda", utilisateur_id: comptes.comptes.marc.utilisateur_id },
      { prenom: "Léa", role: "enfant", couleur: "#ea580c", avatar_kawaii: "renard" },
      { prenom: "Inès", role: "enfant", couleur: "#db2777", avatar_kawaii: "lapin" },
    ];
    for (const m of membres) {
      try {
        await claire.envoyer("kanban_familial/membre/creer", m);
      } catch (erreur) {
        // person.claire absente (version de HA) : on crée Claire sans elle.
        if (m.person) {
          const { person: _sans, ...reste } = m;
          await claire.envoyer("kanban_familial/membre/creer", reste);
        } else {
          throw erreur;
        }
      }
    }
    await claire.envoyer("kanban_familial/ecrans/modifier", { ecrans_partages: [comptes.comptes.tablette.utilisateur_id] });

    // 3. Projets et groupes dans la langue de la vidéo.
    for (const [id, nom] of Object.entries(JEU.projets)) {
      await claire.envoyer("kanban_familial/projet/modifier", { projet_id: id, nom });
    }
    for (const [id, nom] of Object.entries(JEU.groupes)) {
      try {
        await claire.envoyer("kanban_familial/groupe/modifier", { groupe_id: id, nom });
      } catch (erreur) {
        console.warn(`Groupe ${id} non renommé : ${JSON.stringify(erreur)}`);
      }
    }

    // 4. Les tickets (le témoin d'abord), l'idée, la tâche récurrente.
    for (const t of JEU.tickets) await creerTicket(claire, t);
    const tablette = await ClientHA.ouvrir(comptes.comptes.tablette.jetons.access_token);
    try {
      await tablette.envoyer("kanban_familial/ticket/creer", {
        titre: JEU.idee.titre,
        projet: JEU.idee.projet,
        statut: "idee",
        picto: JEU.idee.picto,
        au_nom_de: "lea",
      });
    } finally {
      tablette.fermer();
    }
    // P3-d : le ticket d'abord, puis rattaché comme carte n° 1 : une carte
    // existe quel que soit le jour.
    const { ticket } = await claire.envoyer<{ ticket: TicketHA }>("kanban_familial/ticket/creer", {
      titre: JEU.recurrente.titre,
      projet: "quotidien",
      statut: "a_faire",
      assignes: ["lea"],
      echeance: { date: prochainLundiOuJeudi(), heure: "20:00" },
      picto: JEU.recurrente.picto,
    });
    await claire.envoyer("kanban_familial/recurrence/creer", {
      ticket_id: ticket.id,
      version: ticket.version,
      regle: "FREQ=WEEKLY;BYDAY=MO,TH",
      base: "dates_fixes",
      qui: { mode: "tour_de_role", membres: ["lea", "ines"] },
      modele: { titre: JEU.recurrente.titre, projet: "quotidien", heure: "20:00", picto: JEU.recurrente.picto },
    });

    // Le modèle : pour chacun (Léa et Inès), aujourd'hui, coup de main.
    await claire.envoyer("kanban_familial/modele/creer", {
      nom: JEU.modele.nom,
      contenu: { titre: JEU.modele.titre, projet: "quotidien", picto: JEU.modele.picto, nature: "coup_de_main" },
      pour: "chacun",
      membres: ["lea", "ines"],
      echeance: { type: "aujourd_hui" },
    });

    // Les envies proposées : les quatre préremplies à leur prix, plus deux.
    const envies = ((await etat(claire)).envies_proposees ?? [])
      .filter((e) => !e.archive)
      .sort((a, b) => a.ordre - b.ordre);
    for (const [i, e] of envies.entries()) {
      const prix = JEU.envies.prix[i];
      if (prix === undefined || prix === e.prix) continue;
      await claire.envoyer("kanban_familial/envie_proposee/modifier", {
        envie_proposee_id: e.id,
        version: e.version,
        prix,
      });
    }
    for (const a of JEU.envies.ajouts) {
      await claire.envoyer("kanban_familial/envie_proposee/creer", { titre: a.titre, picto: a.picto, prix: a.prix });
    }

    // Les étoiles, puis Inès cochée « à vérifier » (après ses étoiles).
    await fixerEtoiles(claire, "lea", 7);
    await fixerEtoiles(claire, "ines", 2);
    await claire.envoyer("kanban_familial/membre/modifier", { membre_id: "ines", coups_de_main_a_verifier: true });

    // 5. Le tableau de bord de la tablette.
    await claire.envoyer("lovelace/dashboards/create", {
      url_path: TABLEAU_TABLETTE,
      title: JEU.tablette.tableau,
      icon: "mdi:tablet",
      require_admin: false,
      show_in_sidebar: true,
    });
    await claire.envoyer("lovelace/config/save", {
      url_path: TABLEAU_TABLETTE,
      config: {
        title: JEU.tablette.tableau,
        views: [
          {
            title: "Kanban",
            path: "kanban",
            type: "panel",
            cards: [{ type: "custom:kanban-familial-card", titre: JEU.tablette.carte, retour_auto: 30 }],
          },
        ],
      },
    });

    // 6. Le téléphone d'essai de Claire.
    try {
      await enregistrerTelephone(JEU.telephone);
    } catch (erreur) {
      console.warn(`Téléphone d'essai non enregistré : ${String(erreur)}`);
    }
  } finally {
    claire.fermer();
  }
}
