// CA24 (lot P2-b) : carte « Notifications aux parents » des Paramètres.
import { afterEach, describe, expect, it } from "vitest";
import type { Destinataire, Instantane, Membre, ResultatTest } from "../src/api/types.ts";
import { instantane, membres, PARENT_A, PARENT_B } from "./outils/donnees.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";
import { bouton, monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

const DESTINATAIRES: Destinataire[] = [
  {
    membre_id: PARENT_A,
    cibles: [
      { service: "notify.mobile_app_telephone_a", lien: true },
      { service: "notify.tablette_a", lien: false },
    ],
    notifications_coupees: [],
  },
  { membre_id: PARENT_B, cibles: [], notifications_coupees: [] },
];

async function ouvrir(
  options: {
    instantane?: Instantane;
    destinataires?: Destinataire[] | (() => never);
    tester?: (m: Record<string, unknown>) => ResultatTest;
  } = {},
) {
  const connexion = new FausseConnexion();
  connexion.reponses["kanban_familial/utilisateurs"] = () => ({ utilisateurs: [] });
  const destinataires = options.destinataires ?? DESTINATAIRES;
  connexion.reponses["kanban_familial/notifications/destinataires"] =
    typeof destinataires === "function" ? destinataires : () => ({ destinataires });
  if (options.tester) connexion.reponses["kanban_familial/notifications/tester"] = options.tester;
  const monte = await monterPanneau({ connexion, instantane: options.instantane ?? instantane() });
  (monte.racine.querySelector("kf-entete button.roue") as HTMLButtonElement).click();
  await stabiliser(monte.panneau);
  const carte = monte.racine.querySelector("[aria-labelledby=kf-param-notifications]") as HTMLElement;
  return { ...monte, connexion, carte };
}

const ligne = (carte: HTMLElement, id: string) =>
  carte.querySelector(`[data-parent="${id}"]`) as HTMLElement;
const interrupteur = (carte: HTMLElement, type: string) =>
  carte.querySelector(`[data-notifier="${type}"] [role=switch]`) as HTMLButtonElement;
const caseDe = (carte: HTMLElement, id: string, type: string) =>
  ligne(carte, id).querySelector(`[data-type="${type}"]`) as HTMLButtonElement;

describe("Notifications aux parents (CA24)", () => {
  it("toute la ligne de titre bascule le bloc, mention comprise ; réduit, le résumé la remplace (P3-m)", async () => {
    const { panneau, carte } = await ouvrir();
    const tete = carte.querySelector(".tete-param") as HTMLElement;
    // Rien à côté du bouton de repli : pas de zone morte.
    expect(tous(tete, ":scope > *").map((e) => e.tagName)).toEqual(["H2"]);
    (tete.querySelector("button.replier .mention") as HTMLElement).click();
    await stabiliser(panneau);
    expect(tete.querySelector(".replier")?.getAttribute("aria-expanded")).toBe("false");
    expect(texte(tete)).toBe("Notifications aux parents 2 parents");
  });

  it("titre, « sur l'app Companion » et cinq réglages de la famille (P3-g : la vérification)", async () => {
    const { carte } = await ouvrir();
    expect(texte(carte.querySelector(".tete-param"))).toBe("Notifications aux parents sur l'app Companion");
    const libelles = tous(carte, "[data-notifier] strong").map(texte);
    expect(libelles).toEqual([
      "Un ticket confié à un parent",
      "Un enfant a fini une tâche",
      "Une idée attend d'être validée",
      "Relance d'un ticket en attente",
      "Un coup de main attend ma vérification",
    ]);
    for (const type of ["assignation", "fait_enfant", "idee", "relance", "verification"]) {
      expect(interrupteur(carte, type).getAttribute("aria-checked")).toBe("true");
    }
    expect(texte(carte.querySelector('[data-notifier="relance"] .aide'))).toBe(
      "Le jour de sa date de relance, à 8 h.",
    );    // P3-g (CA25) : la case de la vérification et son aide.
    expect(texte(carte.querySelector('[data-notifier="verification"] .aide'))).toBe(
      "Valider ou « Pas encore » depuis la notification.",
    );
  });

  it("un interrupteur envoie reglages/modifier ; la valeur vient de l'état", async () => {
    const { carte, connexion, panneau } = await ouvrir();
    interrupteur(carte, "idee").click();
    await stabiliser(panneau);
    const envoi = connexion.commandes().at(-1);
    expect(envoi).toMatchObject({ type: "kanban_familial/reglages/modifier", notifier_idee: false });
    connexion.resoudre({ reglages: {} });
    await stabiliser(panneau);
    // La réponse ne change rien : seul l'événement fait foi.
    expect(interrupteur(carte, "idee").getAttribute("aria-checked")).toBe("true");
    connexion.emettreChangements([
      {
        collection: "reglages",
        action: "modifie",
        id: null,
        objet: { ...instantane().reglages, notifier_idee: false },
      },
    ]);
    await stabiliser(panneau);
    expect(interrupteur(carte, "idee").getAttribute("aria-checked")).toBe("false");
    // Coupé pour la famille : la case de chaque parent est désactivée.
    const caseIdee = caseDe(carte, PARENT_A, "idee");
    expect(caseIdee.disabled).toBe(true);
    expect(texte(caseIdee)).toContain("coupé pour toute la famille");
  });

  it("une ligne par parent actif, ni enfant ni archivé", async () => {
    const liste: Membre[] = membres().map((m) => (m.id === PARENT_B ? { ...m, archive: true } : m));
    const { carte } = await ouvrir({ instantane: instantane({ membres: liste }) });
    expect(tous(carte, "[data-parent]").map((l) => l.dataset.parent)).toEqual([PARENT_A]);
  });

  it("téléphones : « 2 téléphones » avec leurs services, ou « Aucun téléphone trouvé »", async () => {
    const { carte } = await ouvrir();
    const telephones = ligne(carte, PARENT_A).querySelector(".telephones") as HTMLElement;
    expect(texte(telephones)).toBe("2 téléphones");
    expect(telephones.title).toBe(
      "notify.mobile_app_telephone_a\nnotify.tablette_a (sans lien vers le ticket)",
    );
    expect(texte(ligne(carte, PARENT_B).querySelector(".aucun-telephone"))).toContain(
      "Aucun téléphone trouvé : renseignez sa personne (person.*)",
    );
  });

  it("lecture des téléphones en échec : message, test désactivé", async () => {
    const { carte } = await ouvrir({
      destinataires: () => {
        throw { code: "unauthorized", message: "non" };
      },
    });
    expect(texte(ligne(carte, PARENT_A))).toContain("Impossible de lire les téléphones des parents.");
    expect((ligne(carte, PARENT_A).querySelector("button.tester") as HTMLButtonElement).disabled).toBe(true);
  });

  it("une case envoie membre/modifier avec la liste complète des types coupés", async () => {
    const liste = membres().map((m) =>
      m.id === PARENT_A ? { ...m, notifications_coupees: ["relance" as const] } : m,
    );
    const { carte, connexion, panneau } = await ouvrir({ instantane: instantane({ membres: liste }) });
    expect(caseDe(carte, PARENT_A, "relance").getAttribute("aria-checked")).toBe("false");
    expect(caseDe(carte, PARENT_A, "assignation").getAttribute("aria-checked")).toBe("true");
    caseDe(carte, PARENT_A, "assignation").click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/membre/modifier",
      membre_id: PARENT_A,
      notifications_coupees: ["assignation", "relance"],
    });
  });

  it("refus du serveur : message dans la ligne, la case garde la valeur de l'état", async () => {
    const { carte, connexion, panneau } = await ouvrir();
    caseDe(carte, PARENT_B, "idee").click();
    await stabiliser(panneau);
    connexion.rejeter({ code: "unauthorized", message: "Gestion réservée aux parents." });
    await stabiliser(panneau);
    expect(texte(ligne(carte, PARENT_B))).toContain("Gestion réservée aux parents.");
    expect(caseDe(carte, PARENT_B, "idee").getAttribute("aria-checked")).toBe("true");
  });

  it("« Envoyer un test » : désactivé sans téléphone ; résultat puis erreur affichés", async () => {
    let appels = 0;
    const { carte, connexion, panneau } = await ouvrir({
      tester: () => {
        appels += 1;
        return appels === 1
          ? { envoyees: ["notify.mobile_app_telephone_a", "notify.tablette_a"], erreurs: [] }
          : { envoyees: [], erreurs: [{ service: "notify.mobile_app_telephone_a", message: "injoignable" }] };
      },
    });
    expect((ligne(carte, PARENT_B).querySelector("button.tester") as HTMLButtonElement).disabled).toBe(true);
    const lus = () => connexion.envoyes.filter((m) => m.type === "kanban_familial/notifications/destinataires").length;
    const avant = lus();
    bouton(ligne(carte, PARENT_A), "Envoyer un test")?.click();
    await stabiliser(panneau);
    expect(connexion.envoyes.at(-2)).toEqual({ type: "kanban_familial/notifications/tester", membre_id: PARENT_A });
    expect(texte(ligne(carte, PARENT_A).querySelector(".resultat-test"))).toBe("Test envoyé à 2 téléphones.");
    // Les téléphones sont relus après un test.
    expect(lus()).toBe(avant + 1);
    bouton(ligne(carte, PARENT_A), "Envoyer un test")?.click();
    await stabiliser(panneau);
    const erreur = ligne(carte, PARENT_A).querySelector(".resultat-test") as HTMLElement;
    expect(erreur.classList.contains("erreur-champ")).toBe(true);
    expect(texte(erreur)).toBe("Échec de l'envoi : notify.mobile_app_telephone_a (injoignable).");
  });

  it("liste des membres : « Notifications : N téléphones » sous un parent", async () => {
    const { racine } = await ouvrir();
    const ligneMembre = (id: string) =>
      racine.querySelector(`kf-param-membres [data-membre="${id}"] .notif-membre`);
    expect(texte(ligneMembre(PARENT_A))).toBe("Notifications : 2 téléphones");
    expect(texte(ligneMembre(PARENT_B))).toBe("Notifications : aucun téléphone");
    expect(racine.querySelector('kf-param-membres [data-membre="enfant_1"] .notif-membre')).toBeNull();
  });
});
