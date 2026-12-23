/** Scénarios du site construit (analyse P4-d, section 5). */
import { expect, type Page, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { adresseSite, listerPages } from "../plan.mjs";

const BUREAU = { width: 1280, height: 800 };
const TELEPHONE = { width: 375, height: 812 };
const PAGES: string[] = listerPages().map((p) => adresseSite(p.langue, p.adresse));
/** Une page de chaque type, pour les contrôles plus longs. */
const TYPES = ["", "guide/quotidien/", "guide/home-assistant/", "pas-a-pas/", "pas-a-pas/enfants-01-qui-es-tu/", "videos/", "assistants/", "versions/", "en/", "en/versions/", "404.html"];

const lienLangue = (page: Page) => page.locator("a[data-langue]");

// ---------------------------------------------------------------------------
// Accueil (CA5)

for (const [langue, adresse, titres] of [
  ["fr", "", ["Par où commencer ?", "En moins de 40 secondes", "Vos données restent chez vous", "Ce qu'il faut"]],
  ["en", "en/", ["Where to start?", "In under 40 seconds", "Your data stays at home", "What you need"]],
] as const) {
  test(`accueil ${langue} : les blocs de la maquette, dans l'ordre`, async ({ page }) => {
    await page.goto(adresse);
    const accueil = page.locator(".kf-accueil");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(accueil.locator("h2")).toHaveText([...titres]);
    await expect(accueil.locator(".actions a")).toHaveCount(2);
    await expect(accueil.locator(".ecrans img")).toHaveCount(2);
    await expect(accueil.locator(".chemin")).toHaveCount(3);
    for (const chemin of await accueil.locator(".chemin").all()) await expect(chemin.locator("li a")).toHaveCount(3);
    await expect(accueil.locator(".clip")).toHaveCount(4);
    await expect(accueil.locator(".savoir li")).toHaveCount(3);
    await expect(accueil.locator(".pied a")).toHaveCount(4);

    await accueil.locator(".actions a").first().click();
    await expect(page).toHaveURL(new RegExp(`/kanban-familial/${adresse}installer/$`));
    await page.goBack();
    await accueil.locator(".actions a").nth(1).click();
    await expect(page).toHaveURL(new RegExp(`/kanban-familial/${adresse}videos/#presentation$`));
    await expect(page.locator("#presentation")).toBeInViewport();
  });
}

test("accueil anglais : la mention des captures françaises", async ({ page }) => {
  await page.goto("en/");
  await expect(page.locator(".legende")).toContainText("French interface");
  await page.goto("");
  await expect(page.locator(".legende")).toHaveCount(0);
});

// ---------------------------------------------------------------------------
// Langue (CA8)

for (const [nom, viewport] of [["bureau", BUREAU], ["téléphone", TELEPHONE]] as const) {
  test(`langue, ${nom} : visible sans menu, même page, aller et retour`, async ({ page }) => {
    await page.setViewportSize(viewport);
    for (const chemin of ["", "guide/enfants/", "pas-a-pas/parents-05-tablette/", "versions/"]) {
      await page.goto(chemin);
      await expect(lienLangue(page)).toHaveText(/^EN/);
      await expect(lienLangue(page)).toBeInViewport({ ratio: 1 });
      await lienLangue(page).click();
      await expect(page).toHaveURL(new RegExp(`/kanban-familial/en/${chemin}$`));
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(lienLangue(page)).toHaveText(/^FR/);
      await lienLangue(page).click();
      await expect(page).toHaveURL(new RegExp(`/kanban-familial/${chemin}$`));
    }
  });
}

test("page inconnue : bilingue, avec les deux accueils", async ({ page }) => {
  const reponse = await page.goto("adresse/inconnue/");
  expect(reponse?.status()).toBe(404);
  const contenu = page.locator("main");
  await expect(contenu.getByRole("link", { name: "l'accueil" })).toHaveAttribute("href", "/kanban-familial/");
  await expect(contenu.getByRole("link", { name: "the home page" })).toHaveAttribute("href", "/kanban-familial/en/");
  await expect(lienLangue(page)).toHaveAttribute("href", "/kanban-familial/en/");
  // La recherche de cette page ne trouve que du français : l'anglais envoie chercher depuis son accueil.
  await expect(contenu.locator('p[lang="en"]')).toContainText("the home page: the magnifying glass there searches the English pages");
});

// ---------------------------------------------------------------------------
// Recherche (CA9)

for (const [langue, adresse, mot, attendu] of [
  ["fr", "", "tirelire", /^\/kanban-familial\/(?!en\/)/],
  ["en", "en/", "piggy bank", /^\/kanban-familial\/en\//],
] as const) {
  test(`recherche ${langue} : des pages de la même langue`, async ({ page }) => {
    await page.goto(adresse);
    await page.locator("button[data-open-modal]").click();
    await page.locator("#starlight__search input").fill(mot);
    const liens = page.locator("#starlight__search .pagefind-ui__result-link");
    await expect(liens.first()).toBeVisible();
    for (const lien of await liens.all()) expect(await lien.getAttribute("href")).toMatch(attendu);
  });
}

test("recherche anglaise : le journal français n'y est pas", async ({ page }) => {
  await page.goto("en/");
  await page.locator("button[data-open-modal]").click();
  await page.locator("#starlight__search input").fill("Nouveautés");
  // « Searching for… » laisse la place au compte des résultats.
  await expect(page.locator("#starlight__search .pagefind-ui__message")).toHaveText(/result/i);
  await expect(page.locator('#starlight__search a[href*="/versions/"]')).toHaveCount(0);
});

// ---------------------------------------------------------------------------
// Thème, clavier, contrastes (CA10)

for (const [nom, viewport] of [["bureau", BUREAU], ["téléphone", TELEPHONE]] as const) {
  test(`thème, ${nom} : le choix est gardé d'une page à l'autre`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.locator(".kf-theme select").selectOption("dark");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.goto("guide/quotidien/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator(".kf-theme select")).toHaveValue("dark");
  });
}

for (const [nom, adresse, viewport] of [
  ["accueil au bureau", "", BUREAU],
  ["accueil au téléphone", "", TELEPHONE],
  ["guide au bureau", "guide/quotidien/", BUREAU],
  ["guide au téléphone", "guide/quotidien/", TELEPHONE],
] as const) {
  test(`clavier, ${nom} : chaque arrêt a un focus visible`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto(adresse);
    await expect(page.locator("button[data-open-modal]")).toBeEnabled();
    const vus = new Set<string>();
    for (let i = 0; i < 40; i += 1) {
      await page.keyboard.press("Tab");
      const arret = await page.evaluate(() => {
        const e = document.activeElement as HTMLElement;
        if (!e || e === document.body) return null;
        const style = getComputedStyle(e);
        const cadre = e.getBoundingClientRect();
        return {
          nom: `${e.tagName} ${(e.getAttribute("aria-label") ?? e.textContent ?? "").trim().slice(0, 40)}`,
          visible: cadre.width > 0 && cadre.height > 0 && style.visibility !== "hidden",
          // Dans un lecteur, le navigateur entoure lui-même chacun de ses boutons.
          trait: (e.tagName === "VIDEO" && !e.matches(":focus")) || (style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) >= 2),
        };
      });
      if (!arret) break;
      expect(arret.visible, arret.nom).toBe(true);
      expect(arret.trait, arret.nom).toBe(true);
      vus.add(arret.nom);
    }
    const noms = [...vus].join("\n");
    expect(noms).toMatch(/Aller au contenu/);
    expect(noms).toMatch(/Rechercher/);
    expect(noms).toMatch(/A EN/);
    expect(noms).toMatch(/SELECT/);
    expect(vus.size).toBeGreaterThan(12);
  });
}

/** Les textes visibles dont le contraste avec leur fond est insuffisant. */
function contrastesFaibles() {
  const toile = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const lire = (couleur: string) => {
    toile.clearRect(0, 0, 1, 1);
    toile.fillStyle = couleur;
    toile.fillRect(0, 0, 1, 1);
    const [r, v, b, a] = toile.getImageData(0, 0, 1, 1).data;
    return { c: [r, v, b], a: a / 255 };
  };
  const luminance = (c: number[]) => {
    const [r, v, b] = c.map((x) => (x / 255 <= 0.04045 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * v + 0.0722 * b;
  };
  const melanger = (dessus: { c: number[]; a: number }, fond: number[]) =>
    dessus.c.map((x, i) => x * dessus.a + fond[i] * (1 - dessus.a));
  const fondDe = (element: Element): number[] => {
    const couches = [];
    for (let e: Element | null = element; e; e = e.parentElement) {
      const couche = lire(getComputedStyle(e).backgroundColor);
      couches.push(couche);
      if (couche.a === 1) break;
    }
    return couches.reverse().reduce((fond, couche) => melanger(couche, fond), [255, 255, 255]);
  };
  const faibles = new Set<string>();
  let lus = 0;
  const marcheur = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (marcheur.nextNode()) {
    const texte = marcheur.currentNode.textContent!.trim();
    const parent = marcheur.currentNode.parentElement!;
    if (!texte || parent.closest("script, style, option, noscript, .sr-only, .sl-skip-link, video")) continue;
    if (!parent.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    const style = getComputedStyle(parent);
    const fond = fondDe(parent);
    const [a, b] = [luminance(melanger(lire(style.color), fond)), luminance(fond)].sort((x, y) => y - x);
    const rapport = (a + 0.05) / (b + 0.05);
    lus += 1;
    if (rapport < 4.5) faibles.add(`${rapport.toFixed(2)} ${style.color} sur ${fond.map(Math.round)} : ${texte.slice(0, 40)}`);
  }
  return { lus, faibles: [...faibles] };
}

for (const colorScheme of ["light", "dark"] as const) {
  test(`contrastes, thème ${colorScheme} : 4,5:1 sur une page de chaque type`, async ({ browser }) => {
    const contexte = await browser.newContext({ colorScheme, viewport: BUREAU, baseURL: test.info().project.use.baseURL });
    const page = await contexte.newPage();
    for (const chemin of TYPES) {
      await page.goto(chemin);
      const { lus, faibles } = await page.evaluate(contrastesFaibles);
      expect(lus, chemin).toBeGreaterThan(5);
      expect.soft(faibles, chemin).toEqual([]);
    }
    await contexte.close();
  });
}

// ---------------------------------------------------------------------------
// Téléphone (CA10), réseau et cookies (CA11)

test("téléphone : aucune page ne défile horizontalement à 375 px", async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize(TELEPHONE);
  for (const adresse of [...PAGES, "404.html"]) {
    await page.goto(adresse);
    const largeur = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth));
    expect.soft(largeur, adresse).toBeLessThanOrEqual(375);
  }
});

test("réseau : aucune requête extérieure, aucun cookie, aucune erreur", async ({ page, context, baseURL }) => {
  test.setTimeout(180_000);
  const origine = new URL(baseURL!).origin;
  const exterieures: string[] = [];
  const erreurs: string[] = [];
  page.on("request", (r) => {
    if (!r.url().startsWith(origine) && !/^(?:data|blob):/.test(r.url())) exterieures.push(r.url());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) erreurs.push(`${r.status()} ${r.url()}`);
  });
  page.on("pageerror", (e) => erreurs.push(e.message));
  for (const adresse of PAGES) await page.goto(adresse, { waitUntil: "load" });
  await page.goto("");
  await page.locator("button[data-open-modal]").click();
  await page.locator("#starlight__search input").fill("étoile");
  await expect(page.locator("#starlight__search .pagefind-ui__result-link").first()).toBeVisible();
  expect(exterieures).toEqual([]);
  expect(erreurs).toEqual([]);
  expect(await context.cookies()).toEqual([]);
});

// ---------------------------------------------------------------------------
// Lecture d'une vidéo (CA6)

const liste = JSON.parse(fs.readFileSync("videos-liste.json", "utf8")).filter((v: { langue: string }) => v.langue === "fr");
// Les fichiers eux-mêmes : dist/videos/ existe toujours, c'est aussi la page.
const videosPresentes = liste.every((v: { tag: string; fichier: string }) => fs.existsSync(path.join("dist/videos", v.tag, v.fichier)));
// Les MP4 sont en H.264, que le Chromium de Playwright ne lit pas forcément.
const chrome = ["/opt/google/chrome/chrome", "C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app"].some((f) =>
  fs.existsSync(f),
);

test("vidéo : rien n'est chargé avant le clic, puis elle avance ; ses sous-titres se chargent", async ({ playwright, baseURL }) => {
  // En CI, l'une ou l'autre absence est une erreur, pas un test sauté.
  test.skip(!process.env.CI && !(videosPresentes && chrome), "vidéos non téléchargées, ou Google Chrome absent");
  const navigateur = await playwright.chromium.launch({ channel: "chrome" });
  try {
    const page = await navigateur.newPage({ baseURL });
    const demandes: string[] = [];
    page.on("request", (r) => {
      if (/\.(?:mp4|vtt)$/.test(r.url())) demandes.push(r.url());
    });
    await page.goto("videos/", { waitUntil: "networkidle" });
    await expect(page.locator("video")).toHaveCount(liste.length);
    await page.goto("pas-a-pas/enfants-01-qui-es-tu/", { waitUntil: "networkidle" });
    expect(demandes).toEqual([]);

    const video = page.locator("video");
    await expect(video).toHaveJSProperty("paused", true);
    // Un clic au milieu du lecteur, comme un visiteur.
    await video.click();
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 15_000 }).toBeGreaterThan(0.5);
    expect(demandes.some((d) => d.endsWith(".mp4"))).toBe(true);

    const reperes = await video.evaluate(async (v: HTMLVideoElement) => {
      const piste = v.querySelector("track")!;
      piste.track.mode = "showing";
      if (piste.readyState !== HTMLTrackElement.LOADED) {
        await new Promise((ok, ko) => {
          piste.addEventListener("load", ok);
          piste.addEventListener("error", ko);
        });
      }
      return piste.track.cues!.length;
    });
    expect(reperes).toBeGreaterThan(2);
  } finally {
    await navigateur.close();
  }
});
