// CA17 (P3-b) : avatars kawaii, choix dans les Paramètres, affichage et repli.
import { afterEach, describe, expect, it } from "vitest";
import constPy from "../../custom_components/kanban_familial/const.py?raw";
import credits from "../CREDITS.md?raw";
import type { Membre } from "../src/api/types.ts";
import "../src/composants/kf-avatar.ts";
import type { KfAvatar } from "../src/composants/kf-avatar.ts";
import { AVATARS_KAWAII, avatarKawaii, libelleAvatar, urlAvatarKawaii } from "../src/donnees/avatars.ts";
import { ENFANT_1, instantane, membres } from "./outils/donnees.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";
import { bouton, monterPanneau, nettoyer, stabiliser } from "./outils/monter.ts";

afterEach(nettoyer);

function catalogueServeur(): string[] {
  const bloc = /AVATARS_KAWAII: Final = \(([^)]*)\)/.exec(constPy)?.[1] ?? "";
  return [...bloc.matchAll(/"([a-z0-9_-]+)"/g)].map((m) => m[1]);
}

async function avatar(membre: Membre, taille = 40): Promise<KfAvatar> {
  const el = document.createElement("kf-avatar") as KfAvatar;
  el.membre = membre;
  el.taille = taille;
  document.body.appendChild(el);
  await el.updateComplete;
  return el;
}

const enfant = (champs: Partial<Membre> = {}): Membre => ({
  ...membres().find((m) => m.id === ENFANT_1)!,
  ...champs,
});

describe("avatars kawaii : le jeu (CA17)", () => {
  it("douze avatars, mêmes identifiants et même ordre que le serveur", () => {
    expect(AVATARS_KAWAII).toHaveLength(12);
    expect(AVATARS_KAWAII.map((a) => a.id)).toEqual(catalogueServeur());
    expect(new Set(AVATARS_KAWAII.map((a) => libelleAvatar(a))).size).toBe(12);
  });

  it("SVG simples : 120 × 120, sans script, lien, texte, police ni gestionnaire", () => {
    for (const a of AVATARS_KAWAII) {
      const svg = a.svg;
      expect(svg.trim().startsWith("<svg"), a.id).toBe(true);
      expect(svg, a.id).toContain('viewBox="0 0 120 120"');
      expect(svg.length, a.id).toBeLessThan(2048);
      expect(svg, a.id).not.toMatch(/<script|<text|<foreignObject|<image|<style|font-family|href|url\(|\son[a-z]+=/i);
      // Le seul « http » permis est l'espace de noms SVG.
      expect(svg.replace('xmlns="http://www.w3.org/2000/svg"', ""), a.id).not.toMatch(/https?:/);
      const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
      expect(doc.querySelector("parsererror"), a.id).toBeNull();
    }
  });

  it("image data: calculée une fois ; identifiant inconnu ou nul : rien", () => {
    const url = urlAvatarKawaii("chat");
    expect(url).toMatch(/^data:image\/svg\+xml;charset=utf-8,%3Csvg/);
    expect(urlAvatarKawaii("chat")).toBe(url);
    expect(urlAvatarKawaii("licorne")).toBeNull();
    expect(urlAvatarKawaii(null)).toBeNull();
    expect(avatarKawaii(undefined)).toBeUndefined();
  });

  it("CREDITS.md trace les douze fichiers, leur origine et la licence MIT", () => {
    for (const a of AVATARS_KAWAII) {
      const ligne = credits.split("\n").find((l) => l.includes(`src/avatars/${a.id}.svg`));
      expect(ligne, a.id).toBeDefined();
      expect(ligne, a.id).toContain("MIT");
      expect(ligne, a.id).toMatch(/dessiné/);
    }
  });
});

describe("kf-avatar : ordre d'affichage (CA17, CL14)", () => {
  it("l'avatar kawaii d'abord, sur le cercle de la couleur du membre", async () => {
    const el = await avatar(enfant({ avatar_kawaii: "lapin", avatar: "https://exemple.test/a.png" }));
    const img = el.querySelector("img");
    expect(img?.getAttribute("src")).toBe(urlAvatarKawaii("lapin"));
    expect(img?.getAttribute("alt")).toBe("");
    expect((el.querySelector(".avatar") as HTMLElement).style.boxShadow).toContain("rgb(8, 145, 178)");
  });

  it("identifiant inconnu : l'avatar actuel, puis les initiales", async () => {
    const image = await avatar(enfant({ avatar_kawaii: "licorne", avatar: "https://exemple.test/a.png" }));
    expect(image.querySelector("img")?.getAttribute("src")).toBe("https://exemple.test/a.png");
    const initiales = await avatar(enfant({ avatar_kawaii: "licorne", avatar: null }));
    expect(initiales.querySelector("img")).toBeNull();
    expect(initiales.textContent?.trim()).toBe("E1");
    const absent = await avatar(enfant());
    expect(absent.textContent?.trim()).toBe("E1");
  });
});

describe("Paramètres : choix de l'avatar (CA17)", () => {
  async function ouvrirMembre(liste = membres()) {
    const connexion = new FausseConnexion();
    connexion.reponses["kanban_familial/utilisateurs"] = () => ({ utilisateurs: [] });
    const monte = await monterPanneau({ connexion, instantane: instantane({ membres: liste }) });
    (monte.racine.querySelector("kf-entete button.roue") as HTMLButtonElement).click();
    await stabiliser(monte.panneau);
    const s = monte.racine.querySelector("[aria-labelledby=kf-param-membres]") as HTMLElement;
    (s.querySelector(`[data-membre="${ENFANT_1}"] button`) as HTMLButtonElement).click();
    await stabiliser(monte.panneau);
    return { ...monte, s };
  }

  it("un seul radiogroup étiqueté : Initiales, Avatar actuel, puis les douze", async () => {
    const liste = membres().map((m) => (m.id === ENFANT_1 ? { ...m, avatar: "mdi:star" } : m));
    const { s } = await ouvrirMembre(liste);
    const groupe = s.querySelector("kf-choix-avatar [role=radiogroup]") as HTMLElement;
    expect(groupe.getAttribute("aria-labelledby")).toBe("kf-membre-lbl-avatar");
    expect(s.querySelector("#kf-membre-lbl-avatar")?.textContent).toBe("Avatar");
    const radios = [...groupe.querySelectorAll("[role=radio]")];
    expect(radios).toHaveLength(14);
    expect(radios[0].getAttribute("data-choix")).toBe("initiales");
    expect(radios[1].getAttribute("data-choix")).toBe("actuel");
    expect(radios[1].getAttribute("aria-checked")).toBe("true");
    const kawaii = radios.slice(2);
    expect(kawaii.map((r) => r.getAttribute("aria-label"))).toEqual(AVATARS_KAWAII.map((a) => libelleAvatar(a)));
    expect(kawaii.every((r) => r.getAttribute("title") === r.getAttribute("aria-label"))).toBe(true);
    expect(kawaii.every((r) => r.getAttribute("aria-checked") === "false")).toBe(true);
  });

  it("choisir un avatar kawaii envoie avatar_kawaii seulement", async () => {
    const { panneau, connexion, s } = await ouvrirMembre();
    (s.querySelector('[data-kawaii="hibou"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(s.querySelector('[data-kawaii="hibou"]')?.getAttribute("aria-checked")).toBe("true");
    expect(s.querySelector('[data-choix="initiales"]')?.getAttribute("aria-checked")).toBe("false");
    (s.querySelector(".formulaire-param button[type=submit]") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/membre/modifier",
      membre_id: ENFANT_1,
      avatar_kawaii: "hibou",
    });
  });

  it("« Initiales » remet avatar et avatar_kawaii à null", async () => {
    const liste = membres().map((m) =>
      m.id === ENFANT_1 ? { ...m, avatar: "mdi:star", avatar_kawaii: "chat" } : m,
    );
    const { panneau, connexion, s } = await ouvrirMembre(liste);
    expect(s.querySelector('[data-kawaii="chat"]')?.getAttribute("aria-checked")).toBe("true");
    (s.querySelector('[data-choix="initiales"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    (s.querySelector(".formulaire-param button[type=submit]") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/membre/modifier",
      membre_id: ENFANT_1,
      avatar: null,
      avatar_kawaii: null,
    });
  });

  it("création d'un membre avec un avatar kawaii", async () => {
    const connexion = new FausseConnexion();
    connexion.reponses["kanban_familial/utilisateurs"] = () => ({ utilisateurs: [] });
    const { panneau, racine } = await monterPanneau({ connexion, instantane: instantane() });
    (racine.querySelector("kf-entete button.roue") as HTMLButtonElement).click();
    await stabiliser(panneau);
    const s = racine.querySelector("[aria-labelledby=kf-param-membres]") as HTMLElement;
    bouton(s, "+ Ajouter un membre")?.click();
    await stabiliser(panneau);
    const prenom = s.querySelector("#kf-membre-prenom") as HTMLInputElement;
    prenom.value = "Enfant 3";
    prenom.dispatchEvent(new Event("input"));
    (s.querySelector('[data-kawaii="pingouin"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    (s.querySelector(".formulaire-param button[type=submit]") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toMatchObject({
      type: "kanban_familial/membre/creer",
      prenom: "Enfant 3",
      avatar_kawaii: "pingouin",
    });
  });

  it("l'avatar choisi s'affiche dans les couloirs et la liste des membres", async () => {
    const liste = membres().map((m) => (m.id === ENFANT_1 ? { ...m, avatar_kawaii: "renard" } : m));
    const { s } = await ouvrirMembre(liste);
    const ligne = s.querySelector(`[data-membre="${ENFANT_1}"] kf-avatar img`);
    expect(ligne?.getAttribute("src")).toBe(urlAvatarKawaii("renard"));
  });
});
