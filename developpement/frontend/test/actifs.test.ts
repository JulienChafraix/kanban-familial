// CA25 (P2-a) : membres et groupes archivés absents des choix.
import { afterEach, describe, expect, it } from "vitest";
import type { Groupe, Membre } from "../src/api/types.ts";
import { depuisInstantane } from "../src/etat/tableau.ts";
import { lireVue, vueVisible } from "../src/etat/vues-enregistrees.ts";
import {
  blocsAPrendre,
  couloirsParPersonne,
  groupesActifs,
  groupesFiltres,
  membresActifs,
  vueGlobale,
} from "../src/etat/vues.ts";
import { ENFANT_1, ENFANT_2, groupes, instantane, membres, MOI_ECRAN, ticket } from "./outils/donnees.ts";
import { monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

function avecArchives(): { membres: Membre[]; groupes: Groupe[] } {
  const liste = membres().map((m) => (m.id === ENFANT_2 ? { ...m, archive: true } : m));
  const actifs = liste.filter((m) => !m.archive);
  const base = groupes(actifs);
  return {
    membres: liste,
    groupes: [
      ...base,
      { id: "grands", nom: "Les grands", regle_auto: null, membres: [ENFANT_1], archive: true },
    ],
  };
}

describe("archivés : fonctions pures", () => {
  it("membresActifs, groupesActifs et groupesFiltres écartent les archivés", () => {
    const etat = depuisInstantane(instantane(avecArchives()));
    expect(membresActifs(etat).map((m) => m.id)).not.toContain(ENFANT_2);
    expect(groupesActifs(etat).map((g) => g.id)).toEqual(["parents", "enfants", "tout_le_monde"]);
    expect(groupesFiltres(etat).map((g) => g.id)).toEqual(["parents", "enfants"]);
  });

  it("couloirsParPersonne : un archivé n'a de couloir que s'il a des tickets visibles", () => {
    const sans = depuisInstantane(instantane(avecArchives()));
    const options = { membres: null, garderVides: true, complets: false };
    expect(couloirsParPersonne([], sans, options).map((c) => c.cle)).not.toContain(`membre:${ENFANT_2}`);
    const fait = ticket({ assignes: [ENFANT_2], statut: "fait", fait_le: new Date().toISOString() });
    const avec = depuisInstantane(instantane({ ...avecArchives(), tickets: [fait] }));
    const couloir = couloirsParPersonne([fait], avec, options).find((c) => c.cle === `membre:${ENFANT_2}`);
    expect(couloir?.titre).toBe("Enfant 2 (archivé)");
  });

  it("blocsAPrendre : pas de bloc pour un groupe archivé", () => {
    const t = ticket({ groupe: "grands", statut: "a_faire" });
    const etat = depuisInstantane(instantane({ ...avecArchives(), tickets: [t] }));
    expect(blocsAPrendre(etat, vueGlobale(), [t])).toEqual([]);
  });

  it("vues enregistrées : masquées si elles visent un archivé", () => {
    const etat = depuisInstantane(instantane(avecArchives()));
    const base = { id: "v", nom: "V", type: "personne", projets: null, regroupement: "aucun", epinglee: false };
    const surArchive = lireVue({ ...base, membres: [ENFANT_2], groupe: null });
    const surGroupe = lireVue({ ...base, membres: null, groupe: "grands" });
    const normale = lireVue({ ...base, membres: [ENFANT_1], groupe: "enfants" });
    expect(surArchive && vueVisible(surArchive, etat)).toBe(false);
    expect(surGroupe && vueVisible(surGroupe, etat)).toBe(false);
    expect(normale && vueVisible(normale, etat)).toBe(true);
  });
});

describe("archivés : panneau", () => {
  it("« Qui es-tu ? » ne propose pas un enfant archivé", async () => {
    const { racine } = await monterPanneau({ instantane: instantane({ moi: MOI_ECRAN, ...avecArchives() }) });
    expect(tous(racine, ".bouton-enfant").map(texte)).toEqual(["E1 Enfant 1 0 tâche"]);
  });

  it("filtres de la vue globale : ni membre ni groupe archivé", async () => {
    const { panneau, racine } = await monterPanneau({ instantane: instantane(avecArchives()) });
    await stabiliser(panneau);
    const filtres = texte(racine.querySelector(".filtres"));
    expect(filtres).toContain("Enfant 1");
    expect(filtres).not.toContain("Enfant 2");
    expect(filtres).not.toContain("Les grands");
  });
});
