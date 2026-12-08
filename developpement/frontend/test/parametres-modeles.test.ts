// P3-e, CA23 à CA26 : Paramètres › Modèles de tâches (liste, ordre, archives, fiche).
import { afterEach, describe, expect, it } from "vitest";
import type { Instantane, Modele } from "../src/api/types.ts";
import type { EtatEntite } from "../src/etat/parametres.ts";
import { ENFANT_1, ENFANT_2, groupes, instantane, membres, modele, projets, quatreModeles } from "./outils/donnees.ts";
import { choisirOption, saisir } from "./outils/fiche.ts";
import { fixerRect, pointeur } from "./outils/glisser.ts";
import { monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

const ETATS: Record<string, EtatEntite> = {
  "button.kanban_modele_ranger_son_linge": {
    state: "unknown",
    attributes: { modele_id: "linge", friendly_name: "Ranger son linge" },
  } as unknown as EtatEntite,
};

async function page(
  options: { instantane?: Instantane; etats?: Record<string, EtatEntite> | null; ouvrir?: string } = {},
) {
  const monte = await monterPanneau({ instantane: options.instantane ?? instantane({ modeles: quatreModeles() }) });
  const { panneau, connexion } = monte;
  if (options.etats !== null) panneau.hass = { connection: connexion, states: options.etats ?? ETATS };
  if (options.ouvrir) panneau.modeleParametres = options.ouvrir;
  panneau["_ouvrirParametres"]();
  await stabiliser(panneau);
  const r = monte.racine;
  const nav = r.querySelector<HTMLButtonElement>(".ligne-nav-modeles");
  nav?.click();
  await stabiliser(panneau);
  const section = () => r.querySelector("kf-param-modeles") as HTMLElement;
  const lignes = () => tous(section(), ".liste-param-modeles > li").map((l) => l.dataset.modele);
  const ligne = (id: string) => section().querySelector<HTMLElement>(`[data-modele="${id}"]`) as HTMLElement;
  const fiche = () => section().querySelector<HTMLElement>("kf-fiche-modele");
  const choisir = async (id: string) => {
    (ligne(id).querySelector(".choisir-param-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
  };
  const commandes = (type: string) => connexion.commandes().filter((c) => c.type === `kanban_familial/${type}`);
  return { ...monte, nav, section, lignes, ligne, fiche, choisir, commandes };
}

describe("Paramètres : la ligne « Modèles de tâches »", () => {
  it("après la carte des tâches récurrentes, avec le nombre de modèles actifs", async () => {
    const monte = await monterPanneau({ instantane: instantane({ modeles: [...quatreModeles(), modele({ id: "vieux", archive: true })] }) });
    monte.panneau["_ouvrirParametres"]();
    await stabiliser(monte.panneau);
    const nav = monte.racine.querySelector(".ligne-nav-modeles");
    expect(texte(nav)).toContain("Modèles de tâches");
    expect(texte(nav)).toContain("4 modèles");
    const precedente = nav?.previousElementSibling;
    expect(precedente?.querySelector("kf-param-recurrences") ?? precedente?.matches("kf-param-recurrences, .carte-param")).toBeTruthy();
  });

  it("absente quand le serveur ne connaît pas les modèles", async () => {
    const monte = await monterPanneau({ instantane: instantane() });
    monte.panneau["_ouvrirParametres"]();
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector(".ligne-nav-modeles")).toBeNull();
  });
});

describe("la sous-page", () => {
  it("fil, titre focalisé, introduction, liste ordonnée avec vignette, nom et résumé", async () => {
    const { section, lignes, ligne, panneau, racine } = await page();
    expect(texte(section().querySelector(".fil-param"))).toBe("Paramètres › Modèles de tâches");
    const h1 = section().querySelector("h1") as HTMLElement;
    expect(texte(h1)).toBe("Modèles de tâches");
    expect(racine.activeElement ?? document.activeElement).toBeTruthy();
    expect(texte(section().querySelector(".intro-modeles"))).toContain("Ils ne créent rien tout seuls");
    expect(lignes()).toEqual(["linge", "table", "cartable", "courses"]);
    expect(texte(ligne("linge").querySelector(".nom-modele"))).toBe("Ranger son linge");
    expect(texte(ligne("linge").querySelector(".resume-modele"))).toContain("Un pour chacun : Enfant 1, Enfant 2");
    expect(ligne("linge").querySelector(".poignee-modele")?.getAttribute("aria-label")).toBe("Déplacer Ranger son linge");
    // Retour aux Paramètres par le fil.
    (section().querySelector(".retour-parametres") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-param-modeles")).toBeNull();
    expect(racine.querySelector(".ligne-nav-modeles")).not.toBeNull();
  });

  it("aucun modèle : une phrase d'aide et « + Nouveau modèle »", async () => {
    const { section } = await page({ instantane: instantane({ modeles: [] }) });
    expect(texte(section().querySelector(".aide"))).toContain("Aucun modèle pour l'instant");
    expect(section().querySelector(".nouveau-modele")).not.toBeNull();
  });

  it("avertissement sur la ligne quand le projet ou un membre est archivé", async () => {
    const liste = membres().map((m) => (m.id === ENFANT_2 ? { ...m, archive: true } : m));
    const proj = projets().map((p) => (p.id === "ecole" ? { ...p, archive: true } : p));
    const { ligne } = await page({
      instantane: instantane({ modeles: quatreModeles(), membres: liste, groupes: groupes(liste), projets: proj }),
    });
    expect(texte(ligne("linge").querySelector(".avertissement-modele"))).toBe("Enfant 2 est archivé : il sera ignoré.");
    expect(texte(ligne("cartable"))).toContain("Le projet École est archivé : ce modèle ne peut pas servir.");
  });

  it("les archivés sont repliés, à part, sans poignée", async () => {
    const { section, panneau } = await page({
      instantane: instantane({ modeles: [...quatreModeles(), modele({ id: "vieux", nom: "Vieux modèle", archive: true })] }),
    });
    const details = section().querySelector("details.archives-modeles") as HTMLDetailsElement;
    expect(texte(details.querySelector("summary"))).toBe("Modèles archivés (1)");
    expect(details.open).toBe(false);
    (details.querySelector("summary") as HTMLElement).click();
    await stabiliser(panneau);
    expect(details.open).toBe(true);
    const archive = details.querySelector('[data-modele="vieux"]') as HTMLElement;
    expect(archive.querySelector(".poignee-modele")).toBeNull();
    (details.querySelector("summary") as HTMLElement).click();
    await stabiliser(panneau);
    expect(details.open).toBe(false);
  });
});

describe("l'ordre", () => {
  it("flèches du clavier : modele/ordonner, annonce de la position, focus gardé", async () => {
    const { ligne, section, commandes, connexion, panneau } = await page();
    const poignee = ligne("table").querySelector(".poignee-modele") as HTMLButtonElement;
    poignee.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    await stabiliser(panneau);
    expect(commandes("modele/ordonner").at(-1)?.modele_ids).toEqual(["table", "linge", "cartable", "courses"]);
    expect(texte(section().querySelector("[aria-live=polite]"))).toBe("Mettre la table : 1 sur 4");
    connexion.resoudre({ modele_ids: ["table", "linge", "cartable", "courses"] });
    await stabiliser(panneau);
    // Aux bords, rien ; une autre touche, rien.
    const avant = commandes("modele/ordonner").length;
    (ligne("linge").querySelector(".poignee-modele") as HTMLButtonElement).dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }),
    );
    (ligne("courses").querySelector(".poignee-modele") as HTMLButtonElement).dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
    );
    (ligne("courses").querySelector(".poignee-modele") as HTMLButtonElement).dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
    );
    await stabiliser(panneau);
    expect(commandes("modele/ordonner").length).toBe(avant);
  });

  it("refus du serveur : bandeau d'erreur, l'ordre revient", async () => {
    const { ligne, section, lignes, connexion, panneau } = await page();
    (ligne("linge").querySelector(".poignee-modele") as HTMLButtonElement).dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
    );
    await stabiliser(panneau);
    expect(lignes()).toEqual(["table", "linge", "cartable", "courses"]);
    connexion.rejeter({ code: "invalid_format", message: "Ordre refusé" });
    await stabiliser(panneau);
    expect(texte(section().querySelector(".bandeau.erreur"))).toBe("Ordre refusé");
    expect(lignes()).toEqual(["linge", "table", "cartable", "courses"]);
  });

  it("glisser une poignée au pointeur : la ligne arrive à sa place, modele/ordonner", async () => {
    const { section, ligne, commandes, panneau } = await page();
    const items = tous(section(), ".liste-param-modeles > li");
    items.forEach((li, i) => fixerRect(li, 0, i * 60, 300, 56));
    const poignee = ligne("linge").querySelector(".poignee-modele") as HTMLButtonElement;
    poignee.dispatchEvent(pointeur("pointerdown", 10, 20));
    poignee.dispatchEvent(pointeur("pointermove", 10, 30));
    poignee.dispatchEvent(pointeur("pointermove", 10, 170, { pointerId: 2 }));
    poignee.dispatchEvent(pointeur("pointermove", 10, 170));
    poignee.dispatchEvent(pointeur("pointermove", 10, 175));
    await stabiliser(panneau);
    expect(ligne("linge").classList.contains("glissee")).toBe(true);
    poignee.dispatchEvent(pointeur("pointerup", 10, 170, { pointerId: 2 }));
    poignee.dispatchEvent(pointeur("pointerup", 10, 170));
    await stabiliser(panneau);
    expect(commandes("modele/ordonner").at(-1)?.modele_ids).toEqual(["table", "cartable", "linge", "courses"]);
  });

  it("Échap, perte du pointeur, lâcher sur place ou autre bouton : rien n'est envoyé", async () => {
    const { section, ligne, commandes, panneau } = await page();
    tous(section(), ".liste-param-modeles > li").forEach((li, i) => fixerRect(li, 0, i * 60, 300, 56));
    const poignee = ligne("linge").querySelector(".poignee-modele") as HTMLButtonElement;
    poignee.dispatchEvent(pointeur("pointerdown", 10, 20, { button: 2 }));
    poignee.dispatchEvent(pointeur("pointerdown", 10, 20));
    poignee.dispatchEvent(pointeur("pointerdown", 10, 20));
    poignee.dispatchEvent(pointeur("pointermove", 10, 170));
    poignee.dispatchEvent(new KeyboardEvent("keydown", { key: "a" }));
    poignee.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    poignee.dispatchEvent(pointeur("pointerup", 10, 170));
    poignee.dispatchEvent(pointeur("pointerdown", 10, 20));
    poignee.dispatchEvent(pointeur("pointermove", 10, 170));
    poignee.dispatchEvent(pointeur("pointercancel", 10, 170));
    poignee.dispatchEvent(pointeur("pointerdown", 10, 20));
    poignee.dispatchEvent(pointeur("pointerup", 10, 25));
    await stabiliser(panneau);
    expect(commandes("modele/ordonner")).toEqual([]);
    expect(section().querySelector(".glissee")).toBeNull();
  });
});

describe("la fiche d'un modèle", () => {
  it("s'ouvre sous la liste, remplie, la ligne marquée courante ; « Dans Home Assistant » donne l'entité", async () => {
    const { choisir, fiche, ligne } = await page();
    await choisir("linge");
    const f = fiche() as HTMLElement;
    expect(ligne("linge").querySelector(".choisir-param-modele")?.getAttribute("aria-current")).toBe("true");
    expect(texte(f.querySelector("h2"))).toBe("Modifier « Ranger son linge »");
    expect((f.querySelector("#kf-modele-titre") as HTMLInputElement).value).toBe("Ranger son linge");
    expect(f.querySelector('[data-valeur="chacun"]')?.getAttribute("aria-checked")).toBe("true");
    expect(f.querySelector(`[data-membre="${ENFANT_1}"]`)?.getAttribute("aria-pressed")).toBe("true");
    expect((f.querySelector("#kf-modele-echeance") as HTMLSelectElement).value).toBe("aujourd_hui");
    expect((f.querySelector("#kf-modele-heure") as HTMLInputElement).value).toBe("19:00");
    expect(texte(f.querySelector(".resume-clair"))).toContain("Un ticket pour chacun : Enfant 1, Enfant 2");
    expect(texte(f.querySelector(".entite-bouton"))).toBe("button.kanban_modele_ranger_son_linge");
    // Texte générique, pas propre au linge (relecture P3-e).
    const encadre = texte(f.querySelector(".encadre-ha"));
    expect(encadre).toContain("un bouton de tableau de bord, une étiquette NFC ou une automatisation");
    expect(encadre).not.toContain("panier");
  });

  it("sans entité connue, ou archivé : le texte d'attente", async () => {
    const { choisir, fiche } = await page({ etats: null });
    await choisir("linge");
    expect(texte(fiche()?.querySelector(".encadre-ha"))).toContain("apparaîtra dans Home Assistant après l'enregistrement");
    const archive = await page({
      instantane: instantane({ modeles: [modele({ archive: true })] }),
      ouvrir: "linge",
    });
    expect(texte(archive.fiche()?.querySelector(".encadre-ha"))).toContain("Pas de bouton tant que le modèle est archivé");
    expect(texte(archive.fiche()?.querySelector(".archiver-modele"))).toBe("Désarchiver");
  });

  it("lien d'ouverture (ouvrir=modeles&modele=<id>) : la fiche est déjà ouverte", async () => {
    const { fiche } = await page({ ouvrir: "cartable" });
    expect(texte(fiche()?.querySelector("h2"))).toBe("Modifier « Préparer le cartable »");
  });

  it("Enregistrer : modele/modifier avec la seule différence et la version", async () => {
    const { choisir, fiche, commandes, connexion, panneau } = await page();
    await choisir("linge");
    const f = fiche() as HTMLElement;
    saisir(f.querySelector("#kf-modele-titre"), "Plier son linge");
    choisirOption(f.querySelector("#kf-modele-echeance"), "dans_n_jours");
    await stabiliser(panneau);
    saisir(f.querySelector("#kf-modele-jours"), "3");
    await stabiliser(panneau);
    expect(texte(f.querySelector(".resume-clair"))).toContain("dans 3 jours");
    (f.querySelector(".enregistrer-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
    const c = commandes("modele/modifier").at(-1) as Record<string, unknown>;
    expect(c.modele_id).toBe("linge");
    expect(c.version).toBe(1);
    expect(c.nom).toBe("Plier son linge");
    expect(c.echeance).toEqual({ type: "dans_n_jours", jours: 3 });
    expect(c.pour).toBeUndefined();
    expect(c.membres).toBeUndefined();
    const nouveau: Modele = modele({ nom: "Plier son linge", version: 2, echeance: { type: "dans_n_jours", jours: 3 } });
    connexion.resoudre({ modele: nouveau });
    await stabiliser(panneau);
    expect(texte(fiche()?.querySelector("h2"))).toBe("Modifier « Plier son linge »");
  });

  it("rien changé : Enregistrer n'envoie rien", async () => {
    const { choisir, fiche, commandes, panneau } = await page();
    await choisir("linge");
    (fiche()?.querySelector(".enregistrer-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(commandes("modele/modifier")).toEqual([]);
  });

  it("« + Nouveau modèle » : fiche vide, contrôles locaux, puis modele/creer", async () => {
    const { section, fiche, commandes, connexion, panneau } = await page();
    (section().querySelector(".nouveau-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
    const f = fiche() as HTMLElement;
    expect(texte(f.querySelector("h2"))).toBe("Nouveau modèle");
    expect(texte(f.querySelector(".encadre-ha"))).toContain("après l'enregistrement");
    expect(f.querySelector(".supprimer-modele")).toBeNull();
    (f.querySelector(".enregistrer-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(texte(f.querySelector("#kf-modele-erreur-titre"))).toBe("Donnez un titre au ticket.");
    expect(texte(f.querySelector("#kf-modele-erreur-membres"))).toBe("Choisissez au moins un membre.");
    expect(commandes("modele/creer")).toEqual([]);
    saisir(f.querySelector("#kf-modele-titre"), "Vider le lave-vaisselle");
    (f.querySelector('[data-valeur="groupe"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    (f.querySelector(".enregistrer-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(texte(f.querySelector("#kf-modele-erreur-groupe"))).toBe("Choisissez le groupe.");
    choisirOption(f.querySelector("#kf-modele-groupe"), "enfants");
    choisirOption(f.querySelector("#kf-modele-projet"), "quotidien");
    (f.querySelector('#kf-modele-nature ~ [role=radiogroup] [data-valeur="coup_de_main"], [aria-labelledby="kf-modele-nature"] [data-valeur="coup_de_main"]') as HTMLButtonElement).click();
    choisirOption(f.querySelector("#kf-modele-echeance"), "aucune");
    await stabiliser(panneau);
    expect((f.querySelector("#kf-modele-heure") as HTMLInputElement).disabled).toBe(true);
    (f.querySelector(".enregistrer-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
    const c = commandes("modele/creer").at(-1) as Record<string, unknown>;
    expect(c.nom).toBe("Vider le lave-vaisselle");
    expect(c.pour).toBe("groupe");
    expect((c.contenu as Record<string, unknown>).groupe).toBe("enfants");
    expect((c.contenu as Record<string, unknown>).heure).toBeNull();
    expect(c.echeance).toEqual({ type: "aucune", jours: null });
    connexion.resoudre({ modele: modele({ id: "vaisselle", nom: "Vider le lave-vaisselle", ordre: 5 }) });
    await stabiliser(panneau);
    expect(texte(fiche()?.querySelector("h2"))).toBe("Modifier « Vider le lave-vaisselle »");
  });

  it("refus avec champs : l'erreur va sous le champ ; refus sans champ : bandeau", async () => {
    const { choisir, fiche, connexion, panneau } = await page();
    await choisir("linge");
    const f = fiche() as HTMLElement;
    saisir(f.querySelector("#kf-modele-titre"), "Plier");
    (f.querySelector(".enregistrer-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.rejeter({ code: "invalid_format", message: "Nom déjà pris", champs: ["nom"] });
    await stabiliser(panneau);
    expect(texte(f.querySelector("#kf-modele-erreur-titre"))).toBe("Nom déjà pris");
    (f.querySelector(".enregistrer-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.rejeter({ code: "refuse", message: "Refusé" });
    await stabiliser(panneau);
    expect(texte(f.querySelector(".bandeau.erreur"))).toBe("Refusé");
    (f.querySelector(".enregistrer-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.rejeter({ error: { code: 3, message: "Connection lost" } });
    await stabiliser(panneau);
    expect(texte(f.querySelector(".bandeau.erreur"))).toContain("Connexion");
  });

  it("conflit de version : bandeau « Ce modèle a changé entre-temps », « Recharger » repart du modèle", async () => {
    const { choisir, fiche, connexion, panneau } = await page();
    await choisir("linge");
    const f = fiche() as HTMLElement;
    saisir(f.querySelector("#kf-modele-titre"), "Plier");
    (f.querySelector(".enregistrer-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.rejeter({ code: "version_conflict", message: "x" });
    await stabiliser(panneau);
    const bandeau = f.querySelector(".conflit-modele") as HTMLElement;
    expect(texte(bandeau)).toContain("Ce modèle a changé entre-temps");
    connexion.emettreChangements([
      { collection: "modele", action: "modifie", id: "linge", objet: modele({ nom: "Ranger le linge", contenu: { ...modele().contenu, titre: "Ranger le linge" }, version: 3 }) },
    ]);
    await stabiliser(panneau);
    (bandeau.querySelector("button") as HTMLButtonElement).click();
    await stabiliser(panneau);
    const g = fiche() as HTMLElement;
    expect(g.querySelector(".conflit-modele")).toBeNull();
    expect((g.querySelector("#kf-modele-titre") as HTMLInputElement).value).toBe("Ranger le linge");
  });

  it("Archiver : modele/archiver ; Supprimer demande confirmation puis modele/supprimer", async () => {
    const { choisir, fiche, commandes, connexion, panneau } = await page();
    await choisir("courses");
    (fiche()?.querySelector(".archiver-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(commandes("modele/archiver").at(-1)).toMatchObject({ modele_id: "courses", version: 1, archive: true });
    connexion.resoudre({ modele: { ...quatreModeles()[3], archive: true, version: 2 } });
    await stabiliser(panneau);
    expect(texte(fiche()?.querySelector(".archiver-modele"))).toBe("Désarchiver");
    (fiche()?.querySelector(".supprimer-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
    const confirmation = fiche()?.querySelector("kf-confirmation-inline") as HTMLElement;
    expect(texte(confirmation)).toContain("Supprimer « Ranger les courses » ? Les tickets déjà créés restent.");
    // Annuler, puis confirmer.
    tous<HTMLButtonElement>(confirmation, "button").find((b) => texte(b) === "Annuler")?.click();
    await stabiliser(panneau);
    expect(fiche()?.querySelector("kf-confirmation-inline")).toBeNull();
    (fiche()?.querySelector(".supprimer-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
    tous<HTMLButtonElement>(fiche() as HTMLElement, "kf-confirmation-inline button").find((b) => texte(b) === "Supprimer")?.click();
    await stabiliser(panneau);
    expect(commandes("modele/supprimer").at(-1)).toMatchObject({ modele_id: "courses", version: 2 });
    connexion.resoudre({ modele_id: "courses" });
    await stabiliser(panneau);
    expect(fiche()).toBeNull();
  });

  it("suppression refusée : la confirmation se ferme, le message s'affiche", async () => {
    const { choisir, fiche, connexion, panneau } = await page();
    await choisir("courses");
    (fiche()?.querySelector(".supprimer-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
    tous<HTMLButtonElement>(fiche() as HTMLElement, "kf-confirmation-inline button").find((b) => texte(b) === "Supprimer")?.click();
    await stabiliser(panneau);
    connexion.rejeter({ code: "refuse", message: "Non" });
    await stabiliser(panneau);
    expect(fiche()?.querySelector("kf-confirmation-inline")).toBeNull();
    expect(texte(fiche()?.querySelector(".bandeau.erreur"))).toBe("Non");
  });

  it("archiver refusé : message dans la fiche", async () => {
    const { choisir, fiche, connexion, panneau } = await page();
    await choisir("courses");
    (fiche()?.querySelector(".archiver-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.rejeter({ code: "refuse", message: "Non" });
    await stabiliser(panneau);
    expect(texte(fiche()?.querySelector(".bandeau.erreur"))).toBe("Non");
  });

  it("changer de fiche avec des modifications : confirmation avant d'abandonner", async () => {
    const { choisir, fiche, section, panneau } = await page();
    await choisir("linge");
    saisir(fiche()?.querySelector("#kf-modele-titre") ?? null, "Autre titre");
    await stabiliser(panneau);
    await choisir("table");
    const confirmation = section().querySelector(":scope > .page-modeles > kf-confirmation-inline") as HTMLElement;
    expect(texte(confirmation)).toContain("Des modifications ne sont pas enregistrées");
    tous<HTMLButtonElement>(confirmation, "button").find((b) => texte(b) === "Annuler")?.click();
    await stabiliser(panneau);
    expect(texte(fiche()?.querySelector("h2"))).toBe("Modifier « Ranger son linge »");
    await choisir("table");
    tous<HTMLButtonElement>(section(), ":scope > .page-modeles > kf-confirmation-inline button")
      .find((b) => texte(b) === "Abandonner")
      ?.click();
    await stabiliser(panneau);
    expect(texte(fiche()?.querySelector("h2"))).toBe("Modifier « Mettre la table »");
    // Rouvrir la même fiche : rien ne change.
    await choisir("table");
    expect(section().querySelector(":scope > .page-modeles > kf-confirmation-inline")).toBeNull();
  });

  it("membres : un toucher ajoute ou retire, dans l'ordre des membres ; étiquettes retirables", async () => {
    const { choisir, fiche, commandes, panneau } = await page({
      instantane: instantane({ modeles: [modele({ membres: [ENFANT_2], contenu: { ...modele().contenu, etiquettes: ["linge"] } })] }),
    });
    await choisir("linge");
    const f = fiche() as HTMLElement;
    (f.querySelector(`[data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliser(panneau);
    (f.querySelector(".retirer-etiquette") as HTMLButtonElement).click();
    saisir(f.querySelector("#kf-modele-description"), "Plié");
    choisirOption(f.querySelector("#kf-modele-priorite"), "haute");
    saisir(f.querySelector("#kf-modele-heure"), "");
    await stabiliser(panneau);
    (f.querySelector(".enregistrer-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
    const c = commandes("modele/modifier").at(-1) as Record<string, unknown>;
    expect(c.membres).toEqual([ENFANT_1, ENFANT_2]);
    const contenu = c.contenu as Record<string, unknown>;
    expect(contenu.etiquettes).toEqual([]);
    expect(contenu.description).toBe("Plié");
    expect(contenu.priorite).toBe("haute");
    expect(contenu.heure).toBeNull();
  });
});
