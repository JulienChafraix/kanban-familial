// CA18 à CA20 (P3-b) : règles pures du mode enfants.
import { afterEach, describe, expect, it } from "vitest";
import type { Moi, Ticket } from "../src/api/types.ts";
import type { Acteur } from "../src/etat/droits.ts";
import { acteurEffectif } from "../src/etat/droits.ts";
import { afficheEtoile, repereNature } from "../src/etat/etoile.ts";
import {
  actionCarte,
  avatarsPrise,
  basculerModeEnfants,
  CLE_MODE_ENFANTS,
  ecrireModeEnfants,
  enfantsAffiches,
  enPauseRepliee,
  lireModeEnfants,
  modeEnfantsActif,
  peutDirePasMoi,
  ticketsAPrendre,
  ticketsDuCouloir,
  typeInterrupteur,
} from "../src/etat/mode-enfants.ts";
import { depuisInstantane } from "../src/etat/tableau.ts";
import { vueGlobale, vueGroupe, vueMesTaches, vueProjet } from "../src/etat/vues.ts";
import {
  ENFANT_1,
  ENFANT_2,
  instantane,
  membres,
  MOI_ECRAN,
  MOI_ENFANT,
  MOI_LECTEUR,
  MOI_PARENT,
  PARENT_A,
  PARENT_B,
  ticket,
} from "./outils/donnees.ts";

afterEach(() => localStorage.clear());

const etatDe = (tickets: Ticket[] = [], reglages = {}) => depuisInstantane(instantane({ tickets, reglages }));
const TABLETTE_ENFANT_1: Acteur = acteurEffectif(MOI_ECRAN, ENFANT_1);
const ENFANT_LIE: Acteur = acteurEffectif(MOI_ENFANT, null);
const PARENT: Acteur = acteurEffectif(MOI_PARENT, null);

describe("mémorisation par écran (CA18)", () => {
  it("absent, inconnu ou illisible : automatique ; allumé et éteint relus", () => {
    expect(lireModeEnfants(localStorage)).toBe("auto");
    localStorage.setItem(CLE_MODE_ENFANTS, "peut-etre");
    expect(lireModeEnfants(localStorage)).toBe("auto");
    ecrireModeEnfants(localStorage, "eteint");
    expect(localStorage.getItem(CLE_MODE_ENFANTS)).toBe("eteint");
    expect(lireModeEnfants(localStorage)).toBe("eteint");
    ecrireModeEnfants(localStorage, "allume");
    expect(lireModeEnfants(localStorage)).toBe("allume");
    ecrireModeEnfants(localStorage, "auto");
    expect(localStorage.getItem(CLE_MODE_ENFANTS)).toBeNull();
    expect(lireModeEnfants(null)).toBe("auto");
  });

  it("stockage qui refuse (navigation privée) : aucune exception", () => {
    const refuse = {
      getItem: () => {
        throw new Error("refusé");
      },
      setItem: () => {
        throw new Error("refusé");
      },
      removeItem: () => {
        throw new Error("refusé");
      },
    } as unknown as Storage;
    expect(lireModeEnfants(refuse)).toBe("auto");
    expect(() => ecrireModeEnfants(refuse, "eteint")).not.toThrow();
  });

  it("l'interrupteur mémorise l'inverse de l'état affiché", () => {
    expect(basculerModeEnfants(true)).toBe("eteint");
    expect(basculerModeEnfants(false)).toBe("allume");
  });
});

describe("règle automatique (CA18)", () => {
  const etat = etatDe();
  const actif = (moi: Moi, vue: ReturnType<typeof vueGlobale> | null, choix: "auto" | "allume" | "eteint" = "auto") =>
    modeEnfantsActif(choix, moi, vue, etat);

  it("écran partagé : toujours allumé", () => {
    expect(actif(MOI_ECRAN, vueGlobale())).toBe(true);
    expect(actif(MOI_ECRAN, null)).toBe(true);
  });

  it("vue par personne sur le groupe Enfants, ou sur des enfants seulement", () => {
    expect(actif(MOI_PARENT, vueGroupe("enfants"))).toBe(true);
    expect(actif(MOI_PARENT, vueMesTaches(ENFANT_1))).toBe(true);
    expect(actif(MOI_PARENT, { ...vueGroupe(null), membres: [ENFANT_1, ENFANT_2] })).toBe(true);
    expect(actif(MOI_ENFANT, vueMesTaches(ENFANT_1))).toBe(true);
  });

  it("vue mixte, parents, globale ou par projet : éteint", () => {
    expect(actif(MOI_PARENT, { ...vueGroupe(null), membres: [ENFANT_1, PARENT_A] })).toBe(false);
    expect(actif(MOI_PARENT, vueMesTaches(PARENT_A))).toBe(false);
    expect(actif(MOI_PARENT, vueGroupe("parents"))).toBe(false);
    expect(actif(MOI_PARENT, vueGroupe("tout_le_monde"))).toBe(false);
    expect(actif(MOI_PARENT, vueGlobale())).toBe(false);
    expect(actif(MOI_PARENT, vueProjet("maison"))).toBe(false);
    expect(actif(MOI_PARENT, { ...vueGroupe(null), membres: [] })).toBe(false);
  });

  it("allumé ou éteint l'emporte sur la vue (CL15, CL16)", () => {
    expect(actif(MOI_PARENT, vueGlobale(), "allume")).toBe(true);
    expect(actif(MOI_ECRAN, vueGroupe("enfants"), "eteint")).toBe(false);
  });

  it("interrupteur : simple pour un parent, maintenu pour éteindre la tablette, aucun pour un enfant lié", () => {
    expect(typeInterrupteur(MOI_PARENT, true)).toBe("simple");
    expect(typeInterrupteur(MOI_PARENT, false)).toBe("simple");
    expect(typeInterrupteur(MOI_ECRAN, true)).toBe("maintenu");
    expect(typeInterrupteur(MOI_ECRAN, false)).toBe("simple");
    expect(typeInterrupteur(MOI_ENFANT, true)).toBeNull();
    expect(typeInterrupteur(MOI_LECTEUR, false)).toBeNull();
  });
});

describe("couloirs et colonnes (CA19)", () => {
  it("tous les enfants actifs, ou les seuls enfants visés par la vue", () => {
    const etat = etatDe();
    expect(enfantsAffiches(etat, vueGroupe("enfants")).map((m) => m.id)).toEqual([ENFANT_1, ENFANT_2]);
    expect(enfantsAffiches(etat, vueMesTaches(ENFANT_2)).map((m) => m.id)).toEqual([ENFANT_2]);
    expect(enfantsAffiches(etat, vueGlobale()).map((m) => m.id)).toEqual([ENFANT_1, ENFANT_2]);
    const archive = depuisInstantane(
      instantane({ membres: membres().map((m) => (m.id === ENFANT_2 ? { ...m, archive: true } : m)) }),
    );
    expect(enfantsAffiches(archive, vueGroupe("enfants")).map((m) => m.id)).toEqual([ENFANT_1]);
  });

  it("couloir : ses tickets et ses idées sans assigné ; à prendre : groupes d'enfants sans assigné", () => {
    const a = ticket({ assignes: [ENFANT_1] });
    const idee = ticket({ statut: "idee", cree_par: ENFANT_1 });
    const autre = ticket({ assignes: [ENFANT_2] });
    const groupe = ticket({ groupe: "enfants" });
    const groupeFait = ticket({ groupe: "enfants", statut: "fait" });
    const parents = ticket({ groupe: "parents" });
    const tous = ticket({ groupe: "tout_le_monde", statut: "en_cours" });
    const liste = [a, idee, autre, groupe, groupeFait, parents, tous];
    expect(ticketsDuCouloir(liste, ENFANT_1).map((t) => t.id)).toEqual([a.id, idee.id]);
    expect(ticketsAPrendre(etatDe(liste), liste).map((t) => t.id)).toEqual([groupe.id, tous.id]);
  });

  it("« En pause » repliée sans ticket en attente, dépliée sinon", () => {
    expect(enPauseRepliee([ticket({ statut: "a_faire" })])).toBe(true);
    expect(enPauseRepliee([ticket({ statut: "en_attente", attente: { motif: "x", relance_le: null } })])).toBe(false);
  });

  it("repères : étoile sur un coup de main, épingle sinon ; rien sur une envie ni étoiles en pause", () => {
    const coup = ticket({ assignes: [ENFANT_1], nature: "coup_de_main" });
    const oblig = ticket({ assignes: [ENFANT_1], nature: "obligatoire" });
    const adulte = ticket({ assignes: [PARENT_B], nature: "coup_de_main" });
    const envie = ticket({
      statut: "idee",
      assignes: [ENFANT_1],
      nature: "coup_de_main",
      envie: { membre: ENFANT_1, prix: 5, etat: "reservee" },
    });
    const etat = etatDe([coup, oblig, adulte, envie]);
    expect(repereNature(coup, etat)).toBe("etoile");
    expect(repereNature(oblig, etat)).toBe("epingle");
    expect(repereNature(adulte, etat)).toBeNull();
    expect(afficheEtoile(envie, etat)).toBe(false);
    const pause = etatDe([coup], { etoiles_actives: false });
    expect(afficheEtoile(coup, pause)).toBe(false);
    expect(repereNature(oblig, pause)).toBeNull();
  });
});

describe("gros boutons (CA19, CA21)", () => {
  const aFaire = ticket({ assignes: [ENFANT_1], statut: "a_faire" });
  const enCours = ticket({ assignes: [ENFANT_1], statut: "en_cours" });
  const pause = ticket({ assignes: [ENFANT_1], statut: "en_attente", attente: { motif: "x", relance_le: null } });
  const idee = ticket({ assignes: [ENFANT_1], statut: "idee" });
  const fait = ticket({ assignes: [ENFANT_1], statut: "fait" });

  it("À faire : Je m'y mets ; Je m'y mets : Fini ! ; En pause : Je reprends ; Idées, Fait : rien", () => {
    const etat = etatDe([aFaire, enCours, pause, idee, fait]);
    expect(actionCarte(TABLETTE_ENFANT_1, aFaire, etat, ENFANT_1)).toEqual({ type: "commencer", statut: "en_cours", bloquee: false });
    expect(actionCarte(TABLETTE_ENFANT_1, enCours, etat, ENFANT_1)).toEqual({ type: "finir", statut: "fait", bloquee: false });
    expect(actionCarte(TABLETTE_ENFANT_1, pause, etat, ENFANT_1)).toEqual({ type: "reprendre", statut: "en_cours", bloquee: false });
    expect(actionCarte(TABLETTE_ENFANT_1, idee, etat, ENFANT_1)).toBeNull();
    expect(actionCarte(TABLETTE_ENFANT_1, fait, etat, ENFANT_1)).toBeNull();
  });

  it("seulement sur les couloirs permis : l'enfant choisi, l'enfant lié, tous pour un parent", () => {
    const sien = ticket({ assignes: [ENFANT_2], statut: "a_faire" });
    const etat = etatDe([aFaire, sien]);
    expect(actionCarte(TABLETTE_ENFANT_1, sien, etat, ENFANT_2)).toBeNull();
    expect(actionCarte(ENFANT_LIE, sien, etat, ENFANT_2)).toBeNull();
    expect(actionCarte(ENFANT_LIE, aFaire, etat, ENFANT_1)?.type).toBe("commencer");
    expect(actionCarte(PARENT, sien, etat, ENFANT_2)?.type).toBe("commencer");
    expect(actionCarte(acteurEffectif(MOI_LECTEUR, null), aFaire, etat, ENFANT_1)).toBeNull();
  });

  it("limite atteinte : bloqué pour l'enfant, jamais pour un parent", () => {
    const encours = [1, 2, 3].map(() => ticket({ assignes: [ENFANT_1], statut: "en_cours" }));
    const etat = etatDe([...encours, aFaire, pause]);
    expect(actionCarte(TABLETTE_ENFANT_1, aFaire, etat, ENFANT_1)?.bloquee).toBe(true);
    expect(actionCarte(TABLETTE_ENFANT_1, pause, etat, ENFANT_1)?.bloquee).toBe(true);
    expect(actionCarte(TABLETTE_ENFANT_1, encours[0], etat, ENFANT_1)?.bloquee).toBe(false);
    expect(actionCarte(PARENT, aFaire, etat, ENFANT_1)?.bloquee).toBe(false);
  });

  it("« Pas moi » : prise par cet enfant au groupe, pas commencée", () => {
    const pris = ticket({ assignes: [ENFANT_1], groupe: "enfants", pris_par: ENFANT_1, statut: "a_faire" });
    const commence = { ...pris, statut: "en_cours" as const };
    expect(peutDirePasMoi(TABLETTE_ENFANT_1, pris, ENFANT_1)).toBe(true);
    expect(peutDirePasMoi(TABLETTE_ENFANT_1, commence, ENFANT_1)).toBe(false);
    expect(peutDirePasMoi(TABLETTE_ENFANT_1, aFaire, ENFANT_1)).toBe(false);
    expect(peutDirePasMoi(PARENT, pris, ENFANT_1)).toBe(false);
  });
});

describe("« C'est moi » par avatar (CA20)", () => {
  const t = ticket({ groupe: "enfants" });
  const etat = etatDe([t]);

  it("tablette (avec ou sans enfant choisi) et parent : chaque enfant actif du groupe", () => {
    expect(avatarsPrise(TABLETTE_ENFANT_1, t, etat).map((m) => m.id)).toEqual([ENFANT_1, ENFANT_2]);
    expect(avatarsPrise(acteurEffectif(MOI_ECRAN, null), t, etat).map((m) => m.id)).toEqual([ENFANT_1, ENFANT_2]);
    expect(avatarsPrise(PARENT, t, etat).map((m) => m.id)).toEqual([ENFANT_1, ENFANT_2]);
  });

  it("enfant lié : son avatar seulement ; lecteur : aucun ; groupe sans enfant : aucun (CL17)", () => {
    expect(avatarsPrise(ENFANT_LIE, t, etat).map((m) => m.id)).toEqual([ENFANT_1]);
    expect(avatarsPrise(acteurEffectif(MOI_LECTEUR, null), t, etat)).toEqual([]);
    expect(avatarsPrise(PARENT, ticket({ groupe: "parents" }), etat)).toEqual([]);
  });
});
