// CA22 : sous-ensemble de markdown, sans HTML injecté.
import { afterEach, describe, expect, it } from "vitest";
import { html, render } from "lit";
import "../src/composants/kf-markdown.ts";
import { analyserMarkdown, enLigne } from "../src/etat/markdown.ts";
import { definirLangue } from "../src/i18n/langue.ts";
import { stabiliser, texte } from "./outils/monter.ts";

let hote: HTMLDivElement;

async function rendre(source: string): Promise<HTMLElement> {
  hote = document.createElement("div");
  document.body.appendChild(hote);
  render(html`<kf-markdown .texte=${source}></kf-markdown>`, hote);
  const el = hote.querySelector("kf-markdown") as HTMLElement;
  await stabiliser(el);
  return el;
}

afterEach(() => document.body.replaceChildren());

describe("analyseur", () => {
  it("chaque construction", () => {
    expect(enLigne("a **b** *c* _d_ `e`")).toEqual([
      { t: "texte", v: "a " },
      { t: "gras", enfants: [{ t: "texte", v: "b" }] },
      { t: "texte", v: " " },
      { t: "italique", enfants: [{ t: "texte", v: "c" }] },
      { t: "texte", v: " " },
      { t: "italique", enfants: [{ t: "texte", v: "d" }] },
      { t: "texte", v: " " },
      { t: "code", v: "e" },
    ]);
    const blocs = analyserMarkdown("# Titre\nligne 1\nligne 2\n\n- un\n- [x] fait\n- [ ] à faire\n\n1. premier\n2. second");
    expect(blocs.map((b) => b.t)).toEqual(["titre", "paragraphe", "liste", "liste"]);
    const liste = blocs[2] as Extract<(typeof blocs)[number], { t: "liste" }>;
    expect(liste.elements.map((e) => e.coche)).toEqual([null, true, false]);
    expect((blocs[3] as { ordonnee: boolean }).ordonnee).toBe(true);
  });

  it("liens https seulement ; la ponctuation finale d'une URL reste du texte", () => {
    expect(enLigne("[site](https://exemple.org/a)")).toEqual([
      { t: "lien", href: "https://exemple.org/a", enfants: [{ t: "texte", v: "site" }] },
    ]);
    expect(enLigne("voir https://exemple.org.")).toEqual([
      { t: "texte", v: "voir " },
      { t: "lien", href: "https://exemple.org", enfants: [{ t: "texte", v: "https://exemple.org" }] },
      { t: "texte", v: "." },
    ]);
    expect(enLigne("[x](javascript:alert(1))")).toEqual([{ t: "texte", v: "[x](javascript:alert(1))" }]);
    expect(enLigne("[x](http://exemple.org)")).toEqual([{ t: "texte", v: "[x](http://exemple.org)" }]);
    expect(enLigne("nom_de_fichier_long")).toEqual([{ t: "texte", v: "nom_de_fichier_long" }]);
  });
});

describe("rendu kf-markdown", () => {
  it("rend le sous-ensemble en éléments Lit", async () => {
    const el = await rendre("**gras** et [lien](https://exemple.org)\n\n- [x] fait");
    expect(texte(el.querySelector("strong"))).toBe("gras");
    const a = el.querySelector("a") as HTMLAnchorElement;
    expect(a.getAttribute("href")).toBe("https://exemple.org");
    expect(a.getAttribute("target")).toBe("_blank");
    expect(a.getAttribute("rel")).toBe("noopener noreferrer");
    expect(el.querySelector("li .md-case")?.getAttribute("aria-label")).toBe("fait");
    expect(el.querySelectorAll("input")).toHaveLength(0);
  });

  it("P3-f (CA7) : noms des cases dans la langue de l'écran, re-rendus au changement", async () => {
    const el = await rendre(["- [x] un", "- [ ] deux"].join("\n"));
    const noms = () => [...el.querySelectorAll("li .md-case")].map((c) => c.getAttribute("aria-label"));
    expect(noms()).toEqual(["fait", "à faire"]);
    definirLangue("en");
    await stabiliser(el);
    expect(noms()).toEqual(["done", "to do"]);
  });

  it("le HTML et javascript: restent du texte, sans élément créé", async () => {
    const source = '<script>alert(1)</script> <img src=x onerror=alert(1)> <iframe src="x"></iframe> [clic](javascript:alert(1))';
    const el = await rendre(source);
    for (const balise of ["script", "img", "iframe", "a"]) {
      expect(el.querySelector(balise), balise).toBeNull();
    }
    expect(el.textContent).toContain("<script>alert(1)</script>");
    expect(el.textContent).toContain("[clic](javascript:alert(1))");
  });
});
