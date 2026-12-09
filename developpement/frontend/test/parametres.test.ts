// CA30 à CA34 : écran Paramètres.
import { afterEach, describe, expect, it } from "vitest";
import type { Instantane, Moi, UtilisateurHA } from "../src/api/types.ts";
import type { EtatEntite } from "../src/etat/parametres.ts";
import { compteProposePourPersonne, historiqueMembre, personnesHA, utilisateursLiables } from "../src/etat/parametres.ts";
import { depuisInstantane } from "../src/etat/tableau.ts";
import {
  ENFANT_1,
  ENFANT_2,
  instantane,
  MOI_ADMIN,
  MOI_ECRAN,
  MOI_ENFANT,
  MOI_LECTEUR,
  MOI_PARENT,
  PARENT_A,
  ticket,
} from "./outils/donnees.ts";
import { choisirOption, radio, saisir } from "./outils/fiche.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";
import { bouton, monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

const COMPTES: UtilisateurHA[] = [
  { id: "utilisateur_parent_a", nom: "Parent A", admin: true, actif: true, ecran: false, membre_id: PARENT_A, eligible_ecran: false, raisons: ["admin", "lie"] },
  { id: "utilisateur_parent_b", nom: "Parent B", admin: false, actif: true, ecran: false, membre_id: "parent_b", eligible_ecran: false, raisons: ["lie"] },
  { id: "tablette", nom: "Tablette", admin: false, actif: true, ecran: true, membre_id: null, eligible_ecran: true, raisons: [] },
  { id: "invite", nom: "Invité", admin: false, actif: true, ecran: false, membre_id: null, eligible_ecran: true, raisons: [] },
  { id: "nouveau_parent", nom: "Parent C", admin: false, actif: true, ecran: false, membre_id: null, eligible_ecran: true, raisons: [] },
  { id: "ancien", nom: "Ancien", admin: false, actif: false, ecran: false, membre_id: null, eligible_ecran: false, raisons: ["desactive"] },
];

const STATES: Record<string, EtatEntite> = {
  "person.parent_c": { attributes: { friendly_name: "Parent C", user_id: "nouveau_parent" } },
  "person.parent_a": { attributes: { friendly_name: "Parent A", user_id: "utilisateur_parent_a" } },
  "sensor.temperature": { attributes: {} },
};

async function parametres(options: { moi?: Moi; instantane?: Instantane; states?: Record<string, EtatEntite> | null } = {}) {
  const connexion = new FausseConnexion();
  connexion.reponses["kanban_familial/utilisateurs"] = () => ({ utilisateurs: COMPTES });
  const monte = await monterPanneau({ connexion, instantane: options.instantane ?? instantane({ moi: options.moi }) });
  if (options.states !== null) {
    monte.panneau.hass = { connection: connexion, states: options.states ?? STATES };
  }
  const roue = monte.racine.querySelector("kf-entete button.roue") as HTMLButtonElement | null;
  roue?.click();
  await stabiliser(monte.panneau);
  return monte;
}

function section(racine: ParentNode, nom: string): HTMLElement {
  return racine.querySelector(`[aria-labelledby=kf-param-${nom}]`) as HTMLElement;
}

describe("Paramètres : accès (CA30)", () => {
  it("roue pour un parent lié ou un admin non lié ; « Réservé aux parents »", async () => {
    for (const moi of [MOI_PARENT, MOI_ADMIN]) {
      const { racine, connexion } = await parametres({ moi });
      expect(texte(racine.querySelector(".tete-parametres"))).toContain("Paramètres du Kanban Réservé aux parents");
      expect(connexion.envoyes.some((m) => m.type === "kanban_familial/utilisateurs" && !("au_nom_de" in m))).toBe(true);
      nettoyer();
    }
  });

  it("jamais pour un enfant, un écran ou un lecteur", async () => {
    for (const moi of [MOI_ENFANT, MOI_ECRAN, MOI_LECTEUR]) {
      const { racine } = await monterPanneau({ instantane: instantane({ moi }) });
      expect(racine.querySelector("kf-entete button.roue")).toBeNull();
      nettoyer();
    }
  });

  it("un acteur qui cesse d'être parent quitte l'écran ; « ← Tableau » y ramène", async () => {
    const { panneau, racine, connexion } = await parametres();
    expect(racine.querySelector("kf-parametres")).not.toBeNull();
    bouton(racine, "← Tableau")?.click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-parametres")).toBeNull();
    (racine.querySelector("kf-entete button.roue") as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.reponses["kanban_familial/tableau"] = () => instantane({ moi: MOI_ECRAN });
    connexion.emettreChangements([{ collection: "ecrans", action: "modifie", id: null, objet: null }]);
    await stabiliser(panneau);
    expect(racine.querySelector("kf-parametres")).toBeNull();
    expect(texte(racine.querySelector(".notification"))).toContain("Paramètres réservés aux parents.");
  });
});

describe("Paramètres : membres (CA31)", () => {
  it("création d'un parent : personne qui propose son compte, avatars kawaii proposés (P3-b)", async () => {
    const { panneau, racine, connexion } = await parametres();
    const s = section(racine, "membres");
    bouton(s, "+ Ajouter un membre")?.click();
    await stabiliser(panneau);
    saisir(s.querySelector("#kf-membre-prenom"), "Parent C");
    radio(s, "kf-membre-lbl-role", "parent").click();
    await stabiliser(panneau);
    expect(s.querySelectorAll(".kawaii-choix[role=radio]")).toHaveLength(12);
    expect(texte(s)).not.toContain("bientôt");
    choisirOption(s.querySelector("#kf-membre-personne"), "person.parent_c");
    await stabiliser(panneau);
    expect((s.querySelector("#kf-membre-compte") as HTMLSelectElement).value).toBe("nouveau_parent");
    // Comptes grisés : écran, désactivé, déjà lié.
    const options = tous<HTMLOptionElement>(s, "#kf-membre-compte option");
    expect(options.filter((o) => o.disabled).map((o) => texte(o))).toEqual([
      "Parent A (déjà lié à un membre)",
      "Parent B (déjà lié à un membre)",
      "Tablette (écran partagé)",
      "Ancien (désactivé)",
    ]);
    (s.querySelector(".formulaire-param button[type=submit]") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/membre/creer",
      prenom: "Parent C",
      role: "parent",
      couleur: "#4f46e5",
      person: "person.parent_c",
      utilisateur_id: "nouveau_parent",
    });
  });

  it("« + Ajouter un membre » grisé pendant l'envoi : un clic ne referme pas le formulaire (relecture P4)", async () => {
    const { panneau, racine, connexion } = await parametres();
    const s = section(racine, "membres");
    const ajouter = () => bouton(s, "+ Ajouter un membre") as HTMLButtonElement;
    ajouter().click();
    await stabiliser(panneau);
    saisir(s.querySelector("#kf-membre-prenom"), "Enfant 3");
    (s.querySelector(".formulaire-param button[type=submit]") as HTMLButtonElement).click();
    await stabiliser(panneau);
    // La réponse de membre/creer n'est pas encore arrivée.
    expect(connexion.derniere()?.message.type).toBe("kanban_familial/membre/creer");
    expect(ajouter().disabled).toBe(true);
    ajouter().click();
    await stabiliser(panneau);
    expect(s.querySelector("#kf-membre-prenom")).not.toBeNull();
    connexion.resoudre({ membre_id: "enfant_3" });
    await stabiliser(panneau);
    expect(s.querySelector(".formulaire-param")).toBeNull();
    expect(ajouter().disabled).toBe(false);
  });

  it("modification : différence seulement ; enfant sans champ de compte", async () => {
    const { panneau, racine, connexion } = await parametres();
    const s = section(racine, "membres");
    (s.querySelector('[data-membre="enfant_1"] button') as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(s.querySelector("#kf-membre-compte")).toBeNull();
    expect(texte(s.querySelector(".formulaire-param"))).toContain("Les enfants n'ont pas de compte");
    saisir(s.querySelector("#kf-membre-prenom"), "Enfant Un");
    (s.querySelector(".pastille-couleur[aria-label='#be185d']") as HTMLButtonElement).click();
    await stabiliser(panneau);
    (s.querySelector(".formulaire-param button[type=submit]") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/membre/modifier",
      membre_id: ENFANT_1,
      prenom: "Enfant Un",
      couleur: "#be185d",
    });
  });

  it("garde-fous sur son propre membre : rôle Enfant, compte et Supprimer désactivés", async () => {
    const { panneau, racine } = await parametres();
    const s = section(racine, "membres");
    (s.querySelector('[data-membre="parent_a"] button') as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(radio(s, "kf-membre-lbl-role", "enfant").disabled).toBe(true);
    expect((s.querySelector("#kf-membre-compte") as HTMLSelectElement).disabled).toBe(true);
    expect((bouton(s.querySelector(".formulaire-param") as HTMLElement, "Supprimer") as HTMLButtonElement).disabled).toBe(true);
    expect(texte(s)).toContain("C'est votre membre");
  });

  it("suppression : confirmation dans la page, refus pour historique affiché", async () => {
    const etat = instantane({ tickets: [ticket({ assignes: [ENFANT_2] })] });
    const { panneau, racine, connexion } = await parametres({ instantane: etat });
    const s = section(racine, "membres");
    (s.querySelector('[data-membre="enfant_2"] button') as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(texte(s)).toContain("A un historique : archivez-le plutôt.");
    bouton(s.querySelector(".formulaire-param") as HTMLElement, "Supprimer")?.click();
    await stabiliser(panneau);
    expect(texte(s.querySelector("[role=alertdialog]"))).toContain("Supprimer Enfant 2 ?");
    (s.querySelector("[role=alertdialog] button.confirmer") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({ type: "kanban_familial/membre/supprimer", membre_id: ENFANT_2 });
    connexion.rejeter({ code: "conflict", message: "Impossible de supprimer Enfant 2 : il apparaît dans 1 ticket(s)." });
    await stabiliser(panneau);
    expect(texte(s.querySelector(".bandeau.erreur"))).toContain("Impossible de supprimer Enfant 2");
    // P2-a : le refus propose « Archiver ».
    expect(texte(s.querySelector(".bandeau.erreur"))).toContain("son historique reste");
    expect(s.querySelector(".bandeau.erreur button.proposer-archiver")).not.toBeNull();
  });

  it("sans hass.states : champ texte person.<nom>, erreur du serveur au champ", async () => {
    const { panneau, racine, connexion } = await parametres({ states: null });
    const s = section(racine, "membres");
    (s.querySelector('[data-membre="parent_b"] button') as HTMLButtonElement).click();
    await stabiliser(panneau);
    const champ = s.querySelector("#kf-membre-personne") as HTMLInputElement;
    expect(champ.tagName).toBe("INPUT");
    saisir(champ, "person.inconnue");
    (s.querySelector(".formulaire-param button[type=submit]") as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.rejeter({ code: "invalid_format", message: "person : entité inconnue person.inconnue", champs: ["person"] });
    await stabiliser(panneau);
    expect(texte(s.querySelector("#kf-membre-personne-erreur"))).toBe("person : entité inconnue person.inconnue");
  });
});

describe("Paramètres : groupes (CA32) et projets (CA33)", () => {
  it("groupe par défaut : nom seulement, sans Supprimer ; groupe libre : création", async () => {
    const { panneau, racine, connexion } = await parametres();
    const s = section(racine, "groupes");
    expect(tous(s, ".ligne-param .detail-param").map(texte)).toEqual([
      "automatique : rôle Parent",
      "automatique : rôle Enfant",
      "automatique",
    ]);
    (s.querySelector('[data-groupe="enfants"] button') as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(s.querySelector(".formulaire-param fieldset")).toBeNull();
    expect(bouton(s.querySelector(".formulaire-param") as HTMLElement, "Supprimer")).toBeUndefined();
    saisir(s.querySelector("#kf-groupe-nom"), "  ");
    (s.querySelector(".formulaire-param button[type=submit]") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(texte(s.querySelector(".erreur-champ"))).toBe("Le nom est obligatoire.");
    saisir(s.querySelector("#kf-groupe-nom"), "Les petits");
    (s.querySelector(".formulaire-param button[type=submit]") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({ type: "kanban_familial/groupe/modifier", groupe_id: "enfants", nom: "Les petits" });
    connexion.resoudre({});
    await stabiliser(panneau);
    bouton(s, "+ Créer un groupe")?.click();
    await stabiliser(panneau);
    saisir(s.querySelector("#kf-groupe-nom"), "Courses");
    (s.querySelector(".case-membre input") as HTMLInputElement).click();
    await stabiliser(panneau);
    (s.querySelector(".formulaire-param button[type=submit]") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({ type: "kanban_familial/groupe/creer", nom: "Courses", membres: [PARENT_A] });
  });

  it("groupe libre utilisé : refus affiché dans la page", async () => {
    const etat = instantane({ tickets: [ticket({ groupe: "courses" })] });
    const groupesAvecLibre = [...etat.groupes, { id: "courses", nom: "Courses", regle_auto: null, membres: [PARENT_A], archive: false }];
    const { panneau, racine, connexion } = await parametres({ instantane: { ...etat, groupes: groupesAvecLibre } });
    const s = section(racine, "groupes");
    (s.querySelector('[data-groupe="courses"] button') as HTMLButtonElement).click();
    await stabiliser(panneau);
    bouton(s.querySelector(".formulaire-param") as HTMLElement, "Supprimer")?.click();
    await stabiliser(panneau);
    (s.querySelector("[role=alertdialog] button.confirmer") as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.rejeter({ code: "conflict", message: "Impossible de supprimer le groupe Courses : 1 ticket(s)." });
    await stabiliser(panneau);
    expect(texte(s.querySelector(".bandeau.erreur"))).toContain("Réassignez ses tickets, ou archivez le groupe.");
  });

  it("projets : « Tâches par défaut » sur la ligne, formulaire, refus « Archivez-le plutôt »", async () => {
    const etat = instantane({ tickets: [ticket({ projet: "maison" }), ticket({ projet: "maison", statut: "fait" })] });
    const { panneau, racine, connexion } = await parametres({ instantane: etat });
    const s = section(racine, "projets");
    const maison = s.querySelector('[data-projet="maison"]') as HTMLElement;
    expect(texte(maison)).toContain("1 ouvert");
    expect(maison.querySelector("[role=radiogroup]")?.getAttribute("aria-label")).toBe("Nature par défaut des tâches du projet Maison");
    expect(texte(s)).toContain("Seuls les coups de main rapportent des étoiles aux enfants.");
    (maison.querySelector('[data-valeur="obligatoire"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/projet/modifier",
      projet_id: "maison",
      nature_par_defaut: "obligatoire",
    });
    connexion.resoudre({});
    // Nouveau projet : coup de main et mdi:folder par défaut, icône par la recherche.
    bouton(s, "+ Nouveau projet")?.click();
    await stabiliser(panneau);
    saisir(s.querySelector("#kf-projet-nom"), "Jardin");
    bouton(s.querySelector(".formulaire-param") as HTMLElement, "Chercher une icône")?.click();
    await stabiliser(panneau);
    saisir(s.querySelector("kf-recherche-icone input"), "fleur");
    await stabiliser(panneau);
    (s.querySelector('[data-icone="mdi:flower"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    (s.querySelector(".formulaire-param button[type=submit]") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/projet/creer",
      nom: "Jardin",
      icone: "mdi:flower",
      couleur: "#4f46e5",
      nature_par_defaut: "coup_de_main",
    });
    connexion.resoudre({});
    await stabiliser(panneau);
    // Suppression refusée : « Archiver ce projet » à côté du message.
    (maison.querySelector("button[aria-label='Modifier le projet Maison']") as HTMLButtonElement).click();
    await stabiliser(panneau);
    bouton(s.querySelector(".formulaire-param") as HTMLElement, "Supprimer")?.click();
    await stabiliser(panneau);
    (s.querySelector("[role=alertdialog] button.confirmer") as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.rejeter({ code: "conflict", message: "Impossible de supprimer le projet Maison : 2 ticket(s) et 0 règle(s) l'utilisent. Archivez-le plutôt." });
    await stabiliser(panneau);
    const refus = s.querySelector(".bandeau.erreur") as HTMLElement;
    expect(texte(refus)).toContain("Archivez-le plutôt.");
    bouton(refus, "Archiver ce projet")?.click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({ type: "kanban_familial/projet/modifier", projet_id: "maison", archive: true });
  });
});

describe("Paramètres : options (CA34)", () => {
  it("interrupteurs et nombres envoient leur commande ; la valeur vient de l'événement", async () => {
    const { panneau, racine, connexion } = await parametres();
    const s = section(racine, "options");
    const creent = s.querySelector('[data-reglage="enfants_creent_directement"] [role=switch]') as HTMLButtonElement;
    expect(creent.getAttribute("aria-checked")).toBe("false");
    creent.click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({ type: "kanban_familial/reglages/modifier", enfants_creent_directement: true });
    connexion.resoudre({ reglages: {} });
    await stabiliser(panneau);
    // La réponse ne fait pas foi : toujours désactivé tant que l'événement n'est pas arrivé.
    expect(creent.getAttribute("aria-checked")).toBe("false");
    connexion.emettreChangements([
      { collection: "reglages", action: "modifie", id: null, objet: { ...instantane().reglages, enfants_creent_directement: true } },
    ]);
    await stabiliser(panneau);
    expect(creent.getAttribute("aria-checked")).toBe("true");

    const limite = s.querySelector('input[data-reglage="limite_en_cours"]') as HTMLInputElement;
    limite.value = "5";
    limite.dispatchEvent(new Event("change"));
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({ type: "kanban_familial/reglages/modifier", limite_en_cours: 5 });
    connexion.resoudre({});
    const jours = s.querySelector('input[data-reglage="archiver_fait_apres_jours"]') as HTMLInputElement;
    // P3-f : l'unité suit le nombre (« 14 jours » ; « 1 jour » ci-dessous).
    expect(texte(jours.parentElement)).toContain("jours");
    jours.value = "400";
    jours.dispatchEvent(new Event("change"));
    await stabiliser(panneau);
    expect(texte(s)).toContain("Entre 1 et 365.");
    expect(jours.value).toBe("14");
    expect(connexion.commandes().at(-1)).toEqual({ type: "kanban_familial/reglages/modifier", limite_en_cours: 5 });
    connexion.emettreChangements([
      { collection: "reglages", action: "modifie", id: null, objet: { ...instantane().reglages, enfants_creent_directement: true, archiver_fait_apres_jours: 1 } },
    ]);
    await stabiliser(panneau);
    const unite = texte(s.querySelector('input[data-reglage="archiver_fait_apres_jours"]')?.parentElement ?? null);
    expect(unite).toContain("jour");
    expect(unite).not.toContain("jours");
    (s.querySelector('[data-reglage="limite_en_cours_active"] [role=switch]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({ type: "kanban_familial/reglages/modifier", limite_en_cours_active: false });
    connexion.rejeter({ code: "invalid_format", message: "Refus du serveur.", champs: ["limite_en_cours_active"] });
    await stabiliser(panneau);
    expect(texte(s.querySelector('[data-reglage="limite_en_cours_active"] .erreur-champ'))).toBe("Refus du serveur.");
  });

  it("écrans partagés : confirmation dans la page puis ecrans/modifier ; liste relue après « ecrans »", async () => {
    const { panneau, racine, connexion } = await parametres();
    const s = section(racine, "ecrans");
    expect(tous(s, ".case-ecran").map((b) => b.dataset.compte)).toEqual(["tablette", "invite", "nouveau_parent"]);
    (s.querySelector('[data-compte="invite"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(texte(s.querySelector("[role=alertdialog]"))).toContain("Déclarer Invité écran partagé ?");
    expect(connexion.commandes().filter((m) => m.type === "kanban_familial/ecrans/modifier")).toEqual([]);
    (s.querySelector("[role=alertdialog] button.confirmer") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({ type: "kanban_familial/ecrans/modifier", ecrans_partages: ["tablette", "invite"] });
    connexion.resoudre({ ecrans_partages: ["tablette", "invite"] });
    const lectures = connexion.envoyes.filter((m) => m.type === "kanban_familial/utilisateurs").length;
    connexion.emettreChangements([{ collection: "ecrans", action: "modifie", id: null, objet: null }]);
    await stabiliser(panneau);
    expect(connexion.envoyes.filter((m) => m.type === "kanban_familial/utilisateurs").length).toBe(lectures + 1);
  });

  it("un écran déclaré devenu non conforme est signalé", async () => {
    const connexion = new FausseConnexion();
    connexion.reponses["kanban_familial/utilisateurs"] = () => ({
      utilisateurs: [{ ...COMPTES[2], eligible_ecran: false, raisons: ["admin"] }],
    });
    const monte = await monterPanneau({ connexion, instantane: instantane() });
    (monte.racine.querySelector("kf-entete button.roue") as HTMLButtonElement).click();
    await stabiliser(monte.panneau);
    const ecran = monte.racine.querySelector('[data-compte="tablette"]') as HTMLElement;
    expect(ecran.classList.contains("non-conforme")).toBe(true);
    expect(texte(ecran)).toContain("non conforme : administrateur");
  });

  it("retrait d'un écran : le texte dit les droits retrouvés (admin, membre lié), en danger (I1)", async () => {
    const cas: [Partial<UtilisateurHA>, string, boolean][] = [
      [{}, "Retirer Tablette des écrans partagés ? Il ne pourra plus que lire le tableau.", false],
      [
        { admin: true, eligible_ecran: false, raisons: ["admin"] },
        "Retirer Tablette des écrans partagés ? Il retrouvera les droits d'un parent (administrateur Home Assistant).",
        true,
      ],
      [
        { membre_id: PARENT_A, eligible_ecran: false, raisons: ["lie"] },
        "Retirer Tablette des écrans partagés ? Il retrouvera les droits de Parent A.",
        true,
      ],
      [
        { admin: true, membre_id: PARENT_A, eligible_ecran: false, raisons: ["admin", "lie"] },
        "Retirer Tablette des écrans partagés ? Il retrouvera les droits de Parent A.",
        true,
      ],
    ];
    for (const [modif, attendu, danger] of cas) {
      const connexion = new FausseConnexion();
      connexion.reponses["kanban_familial/utilisateurs"] = () => ({ utilisateurs: [{ ...COMPTES[2], ...modif }] });
      const monte = await monterPanneau({ connexion, instantane: instantane() });
      (monte.racine.querySelector("kf-entete button.roue") as HTMLButtonElement).click();
      await stabiliser(monte.panneau);
      (monte.racine.querySelector('[data-compte="tablette"]') as HTMLButtonElement).click();
      await stabiliser(monte.panneau);
      const bloc = monte.racine.querySelector("[aria-labelledby=kf-param-ecrans] [role=alertdialog]") as HTMLElement;
      expect(texte(bloc.querySelector("p"))).toBe(attendu);
      expect(bloc.querySelector("button.confirmer")?.classList.contains("danger")).toBe(danger);
      nettoyer();
    }
  });

  it("ecrans/modifier part des comptes relus juste avant l'envoi, pas de la liste affichée (M5)", async () => {
    const { panneau, racine, connexion } = await parametres();
    const s = section(racine, "ecrans");
    (s.querySelector('[data-compte="invite"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    // Entre l'affichage et la confirmation, un autre parent a déclaré Parent C.
    connexion.reponses["kanban_familial/utilisateurs"] = () => ({
      utilisateurs: COMPTES.map((u) => (u.id === "nouveau_parent" ? { ...u, ecran: true } : u)),
    });
    const lectures = connexion.envoyes.filter((m) => m.type === "kanban_familial/utilisateurs").length;
    (s.querySelector("[role=alertdialog] button.confirmer") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.envoyes.filter((m) => m.type === "kanban_familial/utilisateurs").length).toBe(lectures + 1);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/ecrans/modifier",
      ecrans_partages: ["tablette", "nouveau_parent", "invite"],
    });
    connexion.resoudre({});
    await stabiliser(panneau);
    expect(s.querySelector("[role=alertdialog]")).toBeNull();

    // Retrait d'un compte déjà retiré ailleurs : rien n'est envoyé.
    (s.querySelector('[data-compte="tablette"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.reponses["kanban_familial/utilisateurs"] = () => ({
      utilisateurs: COMPTES.map((u) => (u.id === "tablette" ? { ...u, ecran: false } : u)),
    });
    (s.querySelector("[role=alertdialog] button.confirmer") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().filter((m) => m.type === "kanban_familial/ecrans/modifier")).toHaveLength(1);
    expect(s.querySelector("[role=alertdialog]")).toBeNull();

    // Relecture en échec : rien n'est envoyé, message dans la section.
    (s.querySelector('[data-compte="invite"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.reponses["kanban_familial/utilisateurs"] = () => {
      throw { code: "unknown_error", message: "panne" };
    };
    (s.querySelector("[role=alertdialog] button.confirmer") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().filter((m) => m.type === "kanban_familial/ecrans/modifier")).toHaveLength(1);
    expect(texte(s)).toContain("Impossible de lire les comptes Home Assistant.");
    // Un seul bandeau, pas deux identiques (relecture tour 2, constat 3).
    const bandeaux = [...s.querySelectorAll(".bandeau.erreur")].filter((b) =>
      texte(b).includes("Impossible de lire les comptes Home Assistant."),
    );
    expect(bandeaux).toHaveLength(1);
  });
});

describe("fonctions pures des Paramètres", () => {
  it("personnesHA, compte proposé, comptes liables, historique", () => {
    expect(personnesHA(undefined)).toBeNull();
    expect(personnesHA(STATES)?.map((p) => p.entityId)).toEqual(["person.parent_a", "person.parent_c"]);
    const personne = personnesHA(STATES)?.find((p) => p.entityId === "person.parent_c");
    expect(compteProposePourPersonne(personne, null, COMPTES)).toBe("nouveau_parent");
    const deja = personnesHA(STATES)?.find((p) => p.entityId === "person.parent_a");
    expect(compteProposePourPersonne(deja, { id: "parent_b", utilisateur_id: null }, COMPTES)).toBeNull();
    expect(compteProposePourPersonne(deja, { id: PARENT_A, utilisateur_id: "utilisateur_parent_a" }, COMPTES)).toBe(
      "utilisateur_parent_a",
    );
    expect(utilisateursLiables(null, COMPTES).filter((c) => c.raison === null).map((c) => c.id)).toEqual([
      "invite",
      "nouveau_parent",
    ]);
    const etat = depuisInstantane(instantane({ tickets: [ticket({ cree_par: ENFANT_1 })] }));
    expect(historiqueMembre(etat, ENFANT_1)).toBe(true);
    expect(historiqueMembre(etat, ENFANT_2)).toBe(false);
  });
});
