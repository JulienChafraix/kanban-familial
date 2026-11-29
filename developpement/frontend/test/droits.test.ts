// CA17 : droits côté interface, table profil × cas (cas de P1-b).
import { afterEach, describe, expect, it } from "vitest";
import type { Statut, Ticket } from "../src/api/types.ts";
import type { Acteur } from "../src/etat/droits.ts";
import {
  acteurEffectif,
  lectureSeule,
  limiteAtteinte,
  peutDeplacer,
  peutEcarter,
  peutPrendre,
  peutRendre,
  peutValider,
  statutsAutorises,
} from "../src/etat/droits.ts";
import { depuisInstantane } from "../src/etat/tableau.ts";
import { vueGlobale } from "../src/etat/vues.ts";
import { STATUTS } from "../src/api/types.ts";
import {
  ENFANT_1,
  ENFANT_2,
  groupes,
  instantane,
  MOI_ADMIN,
  MOI_ECRAN,
  MOI_ENFANT,
  MOI_LECTEUR,
  MOI_PARENT,
  PARENT_A,
  ticket,
} from "./outils/donnees.ts";
import { carte, monterPanneau, nettoyer, stabiliser, texte } from "./outils/monter.ts";

afterEach(nettoyer);

const PARENT = acteurEffectif(MOI_PARENT, null);
const ENFANT = acteurEffectif(MOI_ENFANT, null);
const ECRAN_ENFANT = acteurEffectif(MOI_ECRAN, ENFANT_1);
const ECRAN = acteurEffectif(MOI_ECRAN, null);
const LECTEUR = acteurEffectif(MOI_LECTEUR, null);
const ADMIN = acteurEffectif(MOI_ADMIN, null);

describe("acteur effectif", () => {
  it("dépend du profil et de l'enfant choisi", () => {
    expect(PARENT).toEqual({ profil: "parent", membreId: PARENT_A, ecranPartage: false });
    expect(ECRAN_ENFANT).toEqual({ profil: "enfant", membreId: ENFANT_1, ecranPartage: true });
    expect(ECRAN).toEqual({ profil: "ecran", membreId: null, ecranPartage: false });
    expect(lectureSeule(ECRAN)).toBe(true);
    expect(lectureSeule(LECTEUR)).toBe(true);
    expect(lectureSeule(ADMIN)).toBe(false);
    expect(lectureSeule(ECRAN_ENFANT)).toBe(false);
  });
});

describe("table des droits", () => {
  const sien = ticket({ assignes: [ENFANT_1], statut: "a_faire" });
  const autre = ticket({ assignes: [ENFANT_2], statut: "a_faire" });
  const groupeLibre = ticket({ groupe: "enfants", statut: "a_faire" });
  const groupeEnCours = ticket({ groupe: "enfants", statut: "en_cours" });
  const groupePris = ticket({ groupe: "enfants", assignes: [ENFANT_1], pris_par: ENFANT_1 });
  const prisCommence = ticket({ groupe: "enfants", assignes: [ENFANT_1], pris_par: ENFANT_1, statut: "en_cours" });
  const assigneParParent = ticket({ groupe: "enfants", assignes: [ENFANT_1], pris_par: null });
  const groupeParents = ticket({ groupe: "parents", statut: "a_faire" });
  const idee = ticket({ statut: "idee", cree_par: ENFANT_1 });
  const ideeAssignee = ticket({ statut: "idee", assignes: [ENFANT_1] });
  const enCours = (n: number) =>
    Array.from({ length: n }, () => ticket({ assignes: [ENFANT_1], statut: "en_cours" }));
  const etat = (tickets: Ticket[], reglages = {}) =>
    depuisInstantane(instantane({ tickets, reglages }));
  const base = etat([sien, autre, groupeLibre, groupeEnCours, groupePris, idee]);

  type Cas = [string, Acteur, Ticket, Statut, boolean];
  const deplacements: Cas[] = [
    ["parent : tout ticket", PARENT, autre, "fait", true],
    ["parent : depuis une idée", PARENT, idee, "a_faire", true],
    ["parent : vers une idée", PARENT, sien, "idee", true],
    ["admin non lié : parent", ADMIN, autre, "en_cours", true],
    ["enfant : son ticket", ENFANT, sien, "en_cours", true],
    ["enfant : réordonner son ticket", ENFANT, sien, "a_faire", true],
    ["enfant : ticket d'un autre", ENFANT, autre, "en_cours", false],
    ["enfant : ticket de groupe non pris", ENFANT, groupeLibre, "en_cours", false],
    ["enfant : ticket de groupe pris", ENFANT, groupePris, "fait", true],
    ["enfant : idée assignée", ENFANT, ideeAssignee, "a_faire", false],
    ["enfant : son ticket vers idée", ENFANT, sien, "idee", false],
    ["écran + enfant choisi : son ticket", ECRAN_ENFANT, sien, "fait", true],
    ["écran + enfant choisi : autre", ECRAN_ENFANT, autre, "fait", false],
    ["écran sans enfant", ECRAN, sien, "fait", false],
    ["lecteur", LECTEUR, sien, "fait", false],
  ];
  it.each(deplacements)("peutDeplacer — %s", (_nom, a, t, vers, attendu) => {
    expect(peutDeplacer(a, t, vers)).toBe(attendu);
  });

  it("limite d'en-cours : active, désactivée, atteinte ; jamais pour un parent", () => {
    const pleins = enCours(3);
    const plein = etat([...pleins, sien]);
    expect(limiteAtteinte(ENFANT, sien, "en_cours", plein)).toBe(true);
    expect(limiteAtteinte(ECRAN_ENFANT, sien, "en_cours", plein)).toBe(true);
    expect(limiteAtteinte(ENFANT, sien, "fait", plein)).toBe(false);
    // Réordonner un ticket déjà en cours n'est pas une entrée.
    expect(limiteAtteinte(ENFANT, pleins[0], "en_cours", plein)).toBe(false);
    expect(limiteAtteinte(PARENT, sien, "en_cours", plein)).toBe(false);
    expect(limiteAtteinte(ENFANT, sien, "en_cours", etat([...enCours(2), sien]))).toBe(false);
    const desactivee = etat([...pleins, sien], { limite_en_cours_active: false });
    expect(limiteAtteinte(ENFANT, sien, "en_cours", desactivee)).toBe(false);
    expect(statutsAutorises(ENFANT, sien, plein, STATUTS)).toEqual(["en_attente", "fait"]);
  });

  type CasPrise = [string, Acteur, Ticket, boolean];
  const prises: CasPrise[] = [
    ["enfant : ticket de son groupe", ENFANT, groupeLibre, true],
    ["écran + enfant : ticket de son groupe", ECRAN_ENFANT, groupeLibre, true],
    ["enfant : groupe des parents", ENFANT, groupeParents, false],
    ["enfant : déjà pris", ENFANT, groupePris, false],
    ["parent : groupe des enfants (pas membre)", PARENT, groupeLibre, false],
    ["parent : son groupe", PARENT, groupeParents, true],
    ["admin non lié : aucun membre", ADMIN, groupeParents, false],
    ["écran sans enfant", ECRAN, groupeLibre, false],
    ["lecteur", LECTEUR, groupeLibre, false],
    ["idée", ENFANT, { ...groupeLibre, statut: "idee" }, false],
    ["fait", ENFANT, { ...groupeLibre, statut: "fait" }, false],
  ];
  it.each(prises)("peutPrendre — %s", (_nom, a, t, attendu) => {
    expect(peutPrendre(a, t, base)).toBe(attendu);
  });

  it("peutPrendre refuse un ticket dont le groupe est archivé (P2-a)", () => {
    const archive = { id: "grands", nom: "Les grands", regle_auto: null, membres: [ENFANT_1], archive: true };
    const duGroupe = ticket({ groupe: "grands", statut: "a_faire" });
    const avec = (g: typeof archive) =>
      depuisInstantane(instantane({ tickets: [duGroupe], groupes: [...groupes(), g] }));
    expect(peutPrendre(ENFANT, duGroupe, avec({ ...archive, archive: false }))).toBe(true);
    expect(peutPrendre(ENFANT, duGroupe, avec(archive))).toBe(false);
  });

  it("peutPrendre un ticket en cours respecte la limite de l'enfant", () => {
    expect(peutPrendre(ENFANT, groupeEnCours, etat([groupeEnCours]))).toBe(true);
    expect(peutPrendre(ENFANT, groupeEnCours, etat([groupeEnCours, ...enCours(3)]))).toBe(false);
  });

  const rendus: CasPrise[] = [
    ["pris par lui, à faire", ENFANT, groupePris, true],
    ["pris par lui, commencé", ENFANT, prisCommence, false],
    ["assigné par un parent", ENFANT, assigneParParent, false],
    ["pris par un autre", acteurEffectif({ ...MOI_ENFANT, membre_id: ENFANT_2 }, null), groupePris, false],
    ["écran + enfant qui l'a pris", ECRAN_ENFANT, groupePris, true],
    ["écran sans enfant", ECRAN, groupePris, false],
    ["lecteur", LECTEUR, groupePris, false],
  ];
  it.each(rendus)("peutRendre — %s", (_nom, a, t, attendu) => {
    expect(peutRendre(a, t)).toBe(attendu);
  });

  it("valider et écarter : parent et idée seulement", () => {
    expect(peutValider(PARENT, idee)).toBe(true);
    expect(peutEcarter(ADMIN, idee)).toBe(true);
    expect(peutValider(PARENT, sien)).toBe(false);
    for (const a of [ENFANT, ECRAN_ENFANT, ECRAN, LECTEUR]) {
      expect(peutValider(a, idee)).toBe(false);
      expect(peutEcarter(a, idee)).toBe(false);
    }
  });
});

describe("droits dans le panneau", () => {
  it("un lecteur voit le bandeau de lecture seule et aucune poignée", async () => {
    const t = ticket({ statut: "a_faire" });
    const { racine } = await monterPanneau({ instantane: instantane({ moi: MOI_LECTEUR, tickets: [t] }) });
    expect(texte(racine.querySelector(".bandeau"))).toBe(
      "Lecture seule : votre compte n'est lié à aucun membre.",
    );
    expect(carte(racine, t.id)).not.toBeNull();
    expect(racine.querySelectorAll("[data-glisser]").length).toBe(0);
    expect(racine.querySelector("kf-menu-vues")).toBeNull();
  });

  it("un compte lié à un membre archivé voit pourquoi il est en lecture seule", async () => {
    const t = ticket({ statut: "a_faire" });
    const moi = { ...MOI_LECTEUR, membre_archive: true };
    const { racine } = await monterPanneau({ instantane: instantane({ moi, tickets: [t] }) });
    expect(texte(racine.querySelector(".bandeau"))).toBe(
      "Lecture seule : votre membre est archivé ; un parent peut le réactiver.",
    );
    expect(racine.querySelectorAll("[data-glisser]").length).toBe(0);
  });

  it("un enfant ne peut glisser que ses tickets", async () => {
    const sien = ticket({ assignes: [ENFANT_1] });
    const autre = ticket({ assignes: [ENFANT_2] });
    const { panneau, racine } = await monterPanneau({
      instantane: instantane({ moi: MOI_ENFANT, tickets: [sien, autre] }),
    });
    panneau["_vue"] = vueGlobale();
    await stabiliser(panneau);
    expect(carte(racine, sien.id)?.hasAttribute("data-glisser")).toBe(true);
    expect(carte(racine, autre.id)?.hasAttribute("data-glisser")).toBe(false);
  });

  it("limite atteinte : la colonne En cours porte le message du serveur", async () => {
    const tickets = [
      ...Array.from({ length: 3 }, () => ticket({ assignes: [ENFANT_1], statut: "en_cours" })),
      ticket({ assignes: [ENFANT_1], statut: "a_faire" }),
    ];
    const { panneau, racine } = await monterPanneau({
      instantane: instantane({ moi: MOI_ENFANT, tickets }),
    });
    panneau["_vue"] = vueGlobale();
    await stabiliser(panneau);
    const enCours = racine.querySelector('section[aria-label="En cours"]');
    expect(texte(enCours?.querySelector(".message-limite"))).toBe(
      "Limite atteinte : 3 tickets en cours au maximum.",
    );
    // Pendant un glissement, la zone En cours est refusée.
    const zoneAutorisee = (
      panneau as unknown as {
        _zoneAutorisee(id: string, z: { statut: Statut; couloir: string; onglet: boolean }): boolean;
      }
    )._zoneAutorisee.bind(panneau);
    const aFaire = tickets[3];
    expect(zoneAutorisee(aFaire.id, { statut: "en_cours", couloir: "", onglet: false })).toBe(false);
    expect(zoneAutorisee(aFaire.id, { statut: "fait", couloir: "", onglet: false })).toBe(true);
  });

  it("parent sans membre : vue globale et bandeau dédié", async () => {
    const { racine } = await monterPanneau({ instantane: instantane({ moi: MOI_ADMIN, tickets: [ticket()] }) });
    expect(texte(racine.querySelector(".bandeau"))).toContain("Vous n'êtes lié à aucun membre");
    expect(racine.querySelectorAll("[data-glisser]").length).toBe(1);
  });
});
