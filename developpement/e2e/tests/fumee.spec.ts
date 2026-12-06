/**
 * Fumée dans une vraie Home Assistant (analyse 3.2.4, CA7) : ce que les lots
 * précédents ont laissé « non vérifié sans instance ». Tourne après le
 * parcours (projet « fumee », dépendant de « parcours »), sur ses données.
 */
import { expect, test } from "@playwright/test";
import { ClientHA, attendre, clientClaire, lireComptes, statut } from "../outils/ha.ts";
import { contexte } from "../outils/navigateur.ts";

const ENTITES = [
  "todo.kanban_quotidien",
  "todo.kanban_jardin",
  "sensor.kanban_lea_a_faire",
  "sensor.kanban_lea_etoiles_semaine",
  "calendar.kanban_echeances",
];
const TABLEAU_DE_BORD = "tablette-kanban";

test("les entités todo, sensor et calendar existent", async () => {
  const { longue_duree } = lireComptes();
  for (const entite of ENTITES) {
    await attendre(entite, () => statut(`/api/states/${entite}`, longue_duree), (s) => s === 200);
  }
});

test("le module de la carte est servi", async () => {
  expect(await statut("/kanban_familial_static/kanban-familial-carte.js")).toBe(200);
});

test("la carte murale se rend pour la tablette", async ({ browser }) => {
  let claire: ClientHA | undefined;
  try {
    claire = await clientClaire();
    await claire.envoyer("lovelace/dashboards/create", {
      url_path: TABLEAU_DE_BORD,
      title: "Tablette",
      icon: "mdi:tablet",
      require_admin: false,
      show_in_sidebar: true,
    });
    await claire.envoyer("lovelace/config/save", {
      url_path: TABLEAU_DE_BORD,
      config: {
        title: "Tablette",
        views: [
          {
            title: "Kanban",
            path: "kanban",
            type: "sections",
            sections: [{ type: "grid", cards: [{ type: "custom:kanban-familial-card" }] }],
          },
        ],
      },
    });
  } finally {
    claire?.fermer();
  }

  const ctx = await contexte(browser, "tablette");
  try {
    const page = await ctx.newPage();
    await page.goto(`/${TABLEAU_DE_BORD}/kanban`);
    const carte = page.locator("kanban-familial-card kf-carte-murale");
    await expect(carte).toBeAttached({ timeout: 30000 });
    // Écran partagé sans enfant choisi : « Qui es-tu ? ».
    await expect(carte.locator("kf-qui-es-tu h1")).toHaveText("Qui es-tu ?", { timeout: 30000 });
    await expect(carte.locator('kf-qui-es-tu button.bouton-enfant[data-membre="lea"]')).toBeVisible();
  } finally {
    await ctx.close();
  }
});

/** AAAA-MM-JJ, dans n jours (heure locale du poste de test). */
function dansJours(n: number): string {
  const d = new Date(Date.now() + n * 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

test("P3-d : une tâche « le jour même » qui commence plus tard n'a pas encore de carte", async () => {
  // Trois jours de marge : le fuseau de HA peut différer de celui du poste.
  const debut = dansJours(3);
  const titre = "Fumée P3-d : arroser le cactus";
  const claire = await clientClaire();
  try {
    const { recurrence, ticket } = await claire.envoyer<{
      recurrence: { id: string; version: number; apparition: string; attendue_le: string | null };
      ticket: unknown;
    }>("kanban_familial/recurrence/creer", {
      regle: "FREQ=DAILY",
      base: "dates_fixes",
      apparition: "le_jour_meme",
      debut,
      qui: { mode: "tour_de_role", membres: ["lea"] },
      modele: { titre, projet: "quotidien" },
    });
    // Stockage 1.8 et API : la règle attend sa carte, rien n'est créé.
    expect(ticket).toBeNull();
    expect(recurrence.apparition).toBe("le_jour_meme");
    expect(recurrence.attendue_le).toBe(debut);
    const { tickets } = await claire.envoyer<{ tickets: { titre: string }[] }>("kanban_familial/tableau");
    expect(tickets.some((t) => t.titre === titre)).toBe(false);
    const { response } = await claire.envoyer<{ response: Record<string, { items: { summary: string }[] }> }>(
      "call_service",
      {
        domain: "todo",
        service: "get_items",
        target: { entity_id: "todo.kanban_quotidien" },
        return_response: true,
      },
    );
    expect(response["todo.kanban_quotidien"]?.items.some((i) => i.summary === titre)).toBe(false);
    await claire.envoyer("kanban_familial/recurrence/supprimer", {
      recurrence_id: recurrence.id,
      version: recurrence.version,
    });
  } finally {
    claire.fermer();
  }
});
