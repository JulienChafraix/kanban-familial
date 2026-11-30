/**
 * De la configuration de la carte à la vue affichée (lot P3-c, analyse
 * 3.4.2) : fonctions pures.
 *
 * Les identifiants inconnus ou archivés à l'affichage sont ignorés (comme
 * ouvrirVue, P1-c) ; si plus rien ne reste, le filtre tombe. La configuration
 * ne choisit jamais l'enfant au nom duquel la tablette agit : elle filtre
 * l'affichage, elle ne remplit pas au_nom_de.
 */
import type { Moi } from "../api/types.ts";
import type { EtatTableau } from "../etat/tableau.ts";
import type { Vue } from "../etat/vues.ts";
import {
  groupeEnfants,
  groupesFiltres,
  projetsActifs,
  vueDeDepart,
  vueGlobale,
  vueGroupe,
  vueMesTaches,
  vueProjet,
} from "../etat/vues.ts";
import type { ConfigCarte } from "./config.ts";

type Reference = Pick<ConfigCarte, "projets" | "membres" | "groupe">;

/** Projets de la configuration encore actifs ; null : tous (absent, ou plus aucun). */
export function projetsDeLaCarte(c: Pick<ConfigCarte, "projets">, etat: EtatTableau): string[] | null {
  if (!c.projets) return null;
  const connus = c.projets.filter((id) => {
    const p = etat.projets.get(id);
    return p !== undefined && !p.archive;
  });
  return connus.length ? connus : null;
}

function membresDeLaCarte(c: Pick<ConfigCarte, "membres">, etat: EtatTableau): string[] | null {
  if (!c.membres) return null;
  const connus = c.membres.filter((id) => {
    const m = etat.membres.get(id);
    return m !== undefined && !m.archive;
  });
  return connus.length ? connus : null;
}

function groupeDeLaCarte(c: Pick<ConfigCarte, "groupe">, etat: EtatTableau): string | null {
  if (!c.groupe) return null;
  const g = etat.groupes.get(c.groupe);
  return g && !g.archive ? g.id : null;
}

/** Vue affichée par la carte pour cet utilisateur (au premier instantané et au retour automatique). */
export function vueDeLaCarte(c: ConfigCarte, moi: Moi, etat: EtatTableau): Vue {
  const projets = projetsDeLaCarte(c, etat);
  switch (c.vue) {
    case "globale":
      return { ...vueGlobale(), projets, regroupement: c.regroupement };
    case "projet": {
      // Les projets donnés (actifs et connus), sinon le premier projet actif.
      const premier = projets?.[0] ?? projetsActifs(etat)[0]?.id ?? null;
      return vueProjet(premier);
    }
    case "personne": {
      const groupe = groupeDeLaCarte(c, etat);
      const membres = membresDeLaCarte(c, etat);
      let vue: Vue;
      if (groupe) vue = vueGroupe(groupe);
      else if (membres) vue = { ...vueGroupe(null), membres };
      else if ((moi.profil === "parent" || moi.profil === "enfant") && moi.membre_id) {
        vue = vueMesTaches(moi.membre_id);
      } else {
        vue = vueGroupe(groupeEnfants(etat)?.id ?? groupesFiltres(etat)[0]?.id ?? null);
      }
      return { ...vue, projets };
    }
    default:
      // « Comme le panneau » : Mes tâches, le groupe Enfants sur l'écran
      // partagé, la vue globale sinon ; les projets s'appliquent en plus.
      return { ...vueDeDepart(moi, etat).vue, projets };
  }
}

/** Un identifiant de la configuration est-il inconnu ou archivé ? (bandeau des parents) */
export function referencesIntrouvables(c: Reference, etat: EtatTableau): boolean {
  const absent = <T extends { archive?: boolean }>(m: ReadonlyMap<string, T>, id: string) => {
    const x = m.get(id);
    return x === undefined || Boolean(x.archive);
  };
  return (
    (c.projets ?? []).some((id) => absent(etat.projets, id)) ||
    (c.membres ?? []).some((id) => absent(etat.membres, id)) ||
    (c.groupe !== null && absent(etat.groupes, c.groupe))
  );
}
