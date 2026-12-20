/**
 * Lot P3-l, CA31 (analyse, section 8) : « Filtrer » dans une vraie Home
 * Assistant, avec le compte de Claire.
 *
 * 1. Téléphone, « Mes tâches » : deux critères dans la feuille, le compteur,
 *    une puce retirée, des cibles d'au moins 44 px.
 * 2. La vue filtrée est enregistrée par le menu « Vues » ; la page rechargée
 *    n'a plus de filtre, la vue rouverte les remet.
 * 3. Bureau, vue globale : le panneau pousse le tableau sans le recouvrir.
 *
 * Tourne avec la fumée, après le parcours. En fin de test, même en échec :
 * tickets archivés et vue enregistrée retirée ; une erreur du ménage ne cache
 * jamais celle du test.
 */
import { expect, test, type Locator } from "@playwright/test";
import { tableau, type Ticket } from "../donnees/exemple.ts";
import { clientClaire } from "../outils/ha.ts";
import { contexte, ouvrirPanneau, vueGlobale } from "../outils/navigateur.ts";

const PREFIXE = "Bout en bout P3-l";
const NOM_VUE = `${PREFIXE} : urgent`;
const CLE_VUES = "kanban_familial_vues";
const CIBLE = 44;

interface VuesEnregistrees {
  version: number;
  vues: { nom: string; filtres?: Record<string, unknown> }[];
}

async function boite(el: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  const b = await el.boundingBox();
  if (!b) throw new Error("élément non affiché");
  return b;
}

/** Chaque bouton visible de la liste fait au moins 44 px de haut et de large. */
async function ciblesSuffisantes(boutons: Locator): Promise<void> {
  expect(await boutons.count()).toBeGreaterThan(0);
  for (const b of await boutons.all()) {
    const { width, height } = await boite(b);
    expect(Math.round(width)).toBeGreaterThanOrEqual(CIBLE);
    expect(Math.round(height)).toBeGreaterThanOrEqual(CIBLE);
  }
}

test("P3-l : filtrer au téléphone, enregistrer la vue, la rouvrir ; le panneau pousse le tableau", async ({ browser }) => {
  const claire = await clientClaire();
  const lireVues = async () =>
    (await claire.envoyer<{ value: VuesEnregistrees | null }>("frontend/get_user_data", { key: CLE_VUES })).value;
  let reussi = false;
  try {
    // Trois tickets de Claire, en cours : un seul est à la fois de priorité
    // haute et obligatoire.
    const creer = async (titre: string, priorite: string, nature: string): Promise<Ticket> =>
      (
        await claire.envoyer<{ ticket: Ticket }>("kanban_familial/ticket/creer", {
          titre: `${PREFIXE} : ${titre}`,
          projet: "quotidien",
          assignes: ["claire"],
          statut: "en_cours",
          priorite,
          nature,
        })
      ).ticket;
    const vise = await creer("appeler le garage", "haute", "obligatoire");
    const autreNature = await creer("arroser les plantes", "haute", "coup_de_main");
    const autrePriorite = await creer("trier le courrier", "basse", "obligatoire");

    const ctxTelephone = await contexte(browser, "claire", { telephone: true });
    const ctxBureau = await contexte(browser, "claire");
    try {
      const page = await ctxTelephone.newPage();
      let panneau = await ouvrirPanneau(page);
      const carte = (t: Ticket) => panneau.locator(`[data-carte][data-ticket="${t.id}"]`);
      const filtrer = () => panneau.locator("[data-filtrer]");
      const puces = () => panneau.locator(".puce-active");
      const compteur = () => panneau.locator(".rang-filtrer-mobile .compteur");
      const enCours = () => panneau.locator('[data-onglet][data-statut="en_cours"]').click();

      // 1. La feuille : deux critères, appliqués tout de suite.
      await enCours();
      for (const t of [vise, autreNature, autrePriorite]) await expect(carte(t)).toBeVisible();
      await filtrer().click();
      const feuille = panneau.locator("dialog.feuille-filtres");
      await expect(feuille).toBeVisible();
      await ciblesSuffisantes(feuille.locator("button:not(.fermer-invisible)"));
      const haute = feuille.locator('[data-critere="priorite"] [data-valeur="haute"]');
      await haute.click();
      await expect(haute).toHaveAttribute("aria-pressed", "true");
      await feuille.locator('[data-critere="nature"] [data-valeur="obligatoire"]').click();
      await expect(feuille.locator(".voir-filtres")).toHaveText(/^\s*Voir \d+\stâches?\s*$/);
      await feuille.locator(".voir-filtres").click();
      await expect(feuille).toHaveCount(0);
      await expect(puces()).toHaveText([/Haute/, /Obligatoire/]);
      await expect(filtrer()).toHaveText(/Filtrer · 2/);
      await expect(compteur()).toHaveText(/^\s*\d+\stâches? sur \d+\s*$/);
      await expect(carte(vise)).toBeVisible();
      await expect(carte(autreNature)).toHaveCount(0);
      await expect(carte(autrePriorite)).toHaveCount(0);
      await ciblesSuffisantes(panneau.locator(".rang-filtrer-mobile button"));

      // La puce « Obligatoire » retirée : le coup de main revient.
      await puces().nth(1).click();
      await expect(puces()).toHaveText([/Haute/]);
      await expect(carte(autreNature)).toBeVisible();
      await expect(carte(autrePriorite)).toHaveCount(0);

      // 2. La vue est enregistrée avec son filtre.
      await panneau.locator("kf-entete").getByRole("button", { name: "Vues", exact: true }).click();
      const menu = panneau.locator("kf-menu-vues");
      await menu.locator('input[name="nom"]').fill(NOM_VUE);
      await menu.locator('button[type="submit"]').click();
      const ligne = menu.locator("li[data-vue]", { hasText: NOM_VUE });
      await expect(ligne).toBeVisible();
      await expect
        .poll(async () => (await lireVues())?.vues.find((v) => v.nom === NOM_VUE)?.filtres)
        .toEqual({ priorites: ["haute"] });

      // Page rechargée : plus aucun filtre.
      panneau = await ouvrirPanneau(page);
      await expect(filtrer()).toHaveText(/^\s*Filtrer\s*$/);
      await expect(puces()).toHaveCount(0);

      // La vue rouverte les remet.
      await panneau.locator("kf-entete").getByRole("button", { name: "Vues", exact: true }).click();
      await panneau.locator("kf-menu-vues li[data-vue]", { hasText: NOM_VUE }).locator("button.ouvrir").click();
      await expect(puces()).toHaveText([/Haute/]);
      await enCours();
      await expect(carte(vise)).toBeVisible();
      await expect(carte(autrePriorite)).toHaveCount(0);

      // 3. Bureau : le panneau est dans la page, au-dessus du tableau.
      const bureau = await ouvrirPanneau(await ctxBureau.newPage());
      await vueGlobale(bureau);
      const avant = await boite(bureau.locator("kf-tableau"));
      await bureau.locator("[data-filtrer]").click();
      const panneauFiltres = bureau.locator(".panneau-filtres");
      await expect(panneauFiltres).toBeVisible();
      await ciblesSuffisantes(panneauFiltres.locator("button"));
      const pose = await boite(panneauFiltres);
      const apres = await boite(bureau.locator("kf-tableau"));
      expect(apres.y).toBeGreaterThan(avant.y);
      expect(apres.y).toBeGreaterThanOrEqual(pose.y + pose.height);
      reussi = true;
    } finally {
      // Fermer une page ne doit ni cacher l'erreur du test, ni empêcher l'autre.
      await Promise.allSettled([ctxTelephone.close(), ctxBureau.close()]);
    }
  } finally {
    // Ménage : chaque étape est tentée, même si la précédente échoue.
    const erreurs: unknown[] = [];
    const tenter = async (geste: () => Promise<unknown>): Promise<void> => {
      try {
        await geste();
      } catch (e) {
        erreurs.push(e);
      }
    };
    await tenter(async () => {
      const donnees = await lireVues();
      if (!donnees?.vues.some((v) => v.nom === NOM_VUE)) return;
      const value = { ...donnees, vues: donnees.vues.filter((v) => v.nom !== NOM_VUE) };
      await claire.envoyer("frontend/set_user_data", { key: CLE_VUES, value });
    });
    await tenter(async () => {
      const { tickets } = (await tableau(claire)) as { tickets: (Ticket & { archive_le?: string | null })[] };
      for (const t of tickets) {
        if (!t.titre.startsWith(PREFIXE) || t.archive_le) continue;
        await tenter(() => claire.envoyer("kanban_familial/ticket/archiver", { ticket_id: t.id, version: t.version }));
      }
    });
    claire.fermer();
    // Le test a déjà échoué : son erreur l'emporte, celles du ménage s'affichent.
    if (reussi) expect(erreurs).toEqual([]);
    else if (erreurs.length) console.error("P3-l, ménage incomplet :", erreurs);
  }
});
