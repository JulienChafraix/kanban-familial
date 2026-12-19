/**
 * Fumée dans une vraie Home Assistant (analyse 3.2.4, CA7) : ce que les lots
 * précédents ont laissé « non vérifié sans instance ». Tourne après le
 * parcours (projet « fumee », dépendant de « parcours »), sur ses données.
 */
import { expect, test } from "@playwright/test";
import { ClientHA, HA_URL, attendre, clientClaire, lireComptes, statut } from "../outils/ha.ts";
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

test("P3-j : une carte d'hier rattachée à une règle a un sursis jusqu'à minuit", async () => {
  const titre = "Fumée P3-j : fermer les volets";
  // Deux jours de marge : le fuseau de HA peut différer de celui du poste.
  const passe = dansJours(-2);
  type Carte = { id: string; version: number; archive_le: string | null; retiree: boolean; sursis_le: string | null };
  type Regle = { id: string; version: number; si_depassee: string };
  const claire = await clientClaire();
  try {
    const cree = await claire.envoyer<{ ticket: Carte }>("kanban_familial/ticket/creer", {
      titre,
      projet: "quotidien",
      statut: "a_faire",
      assignes: ["lea"],
      echeance: { date: passe, heure: null },
    });
    const { recurrence, ticket } = await claire.envoyer<{ recurrence: Regle; ticket: Carte }>(
      "kanban_familial/recurrence/creer",
      {
        ticket_id: cree.ticket.id,
        version: cree.ticket.version,
        regle: "FREQ=DAILY",
        base: "dates_fixes",
        debut: passe,
        qui: { mode: "tour_de_role", membres: ["lea"] },
        modele: { titre, projet: "quotidien" },
      },
    );
    // Stockage 1.14 : « Elle reste, en retard » par défaut ; la carte rattachée a son sursis.
    expect(recurrence.si_depassee).toBe("garder");
    expect(ticket.retiree).toBe(false);
    expect(ticket.sursis_le).not.toBeNull();
    const modifiee = await claire.envoyer<{ recurrence: Regle }>("kanban_familial/recurrence/modifier", {
      recurrence_id: recurrence.id,
      version: recurrence.version,
      si_depassee: "retirer",
    });
    expect(modifiee.recurrence.si_depassee).toBe("retirer");
    // Le sursis du jour : la carte n'est pas retirée, aucune autre ne naît.
    const cartes = async () => {
      const { tickets } = await claire.envoyer<{ tickets: (Carte & { titre: string })[] }>("kanban_familial/tableau");
      return tickets.filter((t) => t.titre === titre && !t.archive_le);
    };
    expect((await cartes()).map((t) => t.id)).toEqual([ticket.id]);
    const apercu = await claire.envoyer<{ nb_retirees: number }>("kanban_familial/recurrence/apercu", {
      recurrence_id: recurrence.id,
    });
    expect(apercu.nb_retirees).toBe(0);
    await claire.envoyer("kanban_familial/recurrence/supprimer", {
      recurrence_id: recurrence.id,
      version: modifiee.recurrence.version,
    });
    for (const t of await cartes()) {
      await claire.envoyer("kanban_familial/ticket/supprimer", { ticket_id: t.id, version: t.version });
    }
  } finally {
    claire.fermer();
  }
});

/** Date (AAAA-MM-JJ) et heure (HH:MM) murales d'un instant, dans un fuseau. */
function mural(instant: Date, fuseau: string): { date: string; heure: string } {
  const parties = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: fuseau,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(instant)
      .map((p) => [p.type, p.value]),
  );
  return { date: `${parties.year}-${parties.month}-${parties.day}`, heure: `${parties.hour}:${parties.minute}` };
}

test("P3-i : une tâche à heure d'apparition n'existe pas avant son heure", async () => {
  // La naissance est attendue par la minuterie de la vraie HA : jusqu'à 4 min.
  test.setTimeout(6 * 60 * 1000);
  const titre = "Fumée P3-i : fermer les volets";
  const claire = await clientClaire();
  try {
    const config = await claire.envoyer<{ time_zone: string }>("get_config");
    // L'heure murale de HA dans 2 minutes (le lendemain si on passe minuit).
    const { date, heure } = mural(new Date(Date.now() + 2 * 60_000), config.time_zone);
    const { recurrence, ticket } = await claire.envoyer<{
      recurrence: { id: string; version: number; attendue_le: string | null; heure_apparition: string | null };
      ticket: unknown;
    }>("kanban_familial/recurrence/creer", {
      regle: "FREQ=DAILY",
      base: "dates_fixes",
      apparition: "le_jour_meme",
      debut: date,
      heure_apparition: heure,
      qui: { mode: "tour_de_role", membres: ["lea"] },
      modele: { titre, projet: "quotidien" },
    });
    // Stockage 1.13 et API : la règle attend son heure, rien n'est créé.
    expect(ticket).toBeNull();
    expect(recurrence.attendue_le).toBe(date);
    expect(recurrence.heure_apparition).toBe(heure);
    // Les cartes de cette règle seulement (un essai interrompu a pu en laisser).
    const cartes = async () => {
      const { tickets } = await claire.envoyer<{
        tickets: { id: string; titre: string; version: number; recurrence_id: string | null }[];
      }>("kanban_familial/tableau");
      return tickets.filter((t) => t.titre === titre && t.recurrence_id === recurrence.id);
    };
    expect(await cartes()).toEqual([]);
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
    // La minuterie de HA fait naître la carte à l'heure, sans aucun geste.
    await expect.poll(async () => (await cartes()).length, { timeout: 4 * 60 * 1000, intervals: [5000] }).toBe(1);
    const [carte] = await cartes();
    // Ménage : la règle (relue, sa version a changé à la naissance), puis la
    // carte (relue aussi : supprimer la règle la détache).
    const { recurrences } = await claire.envoyer<{ recurrences: { id: string; version: number }[] }>(
      "kanban_familial/tableau",
    );
    const version = recurrences.find((r) => r.id === recurrence.id)?.version ?? recurrence.version;
    await claire.envoyer("kanban_familial/recurrence/supprimer", { recurrence_id: recurrence.id, version });
    const { tickets } = await claire.envoyer<{ tickets: { id: string; version: number }[] }>("kanban_familial/tableau");
    const restante = tickets.find((t) => t.id === carte?.id);
    if (restante) {
      await claire.envoyer("kanban_familial/ticket/supprimer", { ticket_id: restante.id, version: restante.version });
    }
  } finally {
    claire.fermer();
  }
});

test("P3-e : un modèle et son bouton", async () => {
  const { comptes, longue_duree } = lireComptes();
  const titre = "Ranger son linge";
  const entite = "button.kanban_modele_ranger_son_linge";
  const claire = await clientClaire();
  /** Appui sur le bouton par l'API REST, avec le jeton d'un compte. */
  const appuyer = (jeton: string) =>
    fetch(`${HA_URL}/api/services/button/press`, {
      method: "POST",
      headers: { Authorization: `Bearer ${jeton}`, "Content-Type": "application/json" },
      body: JSON.stringify({ entity_id: entite }),
    });
  const crees = async () => {
    const { tickets } = await claire.envoyer<{
      tickets: { id: string; version: number; titre: string; statut: string; assignes: string[]; modele_id?: string | null }[];
    }>("kanban_familial/tableau");
    return tickets.filter((t) => t.titre === titre && t.modele_id);
  };
  try {
    // Stockage 1.9 et API : un modèle « chacun » pour deux enfants, aujourd'hui.
    const { modele } = await claire.envoyer<{ modele: { id: string; version: number } }>("kanban_familial/modele/creer", {
      contenu: { titre, projet: "quotidien", nature: "coup_de_main", picto: "🧺" },
      pour: "chacun",
      membres: ["lea", "ines"],
      echeance: { type: "aujourd_hui", jours: null },
    });
    // La plateforme button, chargée depuis le zip, crée l'entité.
    await attendre(entite, () => statut(`/api/states/${entite}`, longue_duree), (s) => s === 200);

    // La tablette (écran partagé) n'a pas le droit : refus, rien de créé.
    const refus = await appuyer(comptes.tablette.jetons.access_token);
    expect(refus.ok).toBe(false);
    expect(await crees()).toHaveLength(0);

    // Un parent : un ticket par enfant, en À faire, avec modele_id.
    const ok = await appuyer(comptes.claire.jetons.access_token);
    expect(ok.ok).toBe(true);
    const premiers = await attendre("tickets du modèle", crees, (l) => l.length === 2);
    expect(premiers.map((t) => t.assignes[0]).sort()).toEqual(["ines", "lea"]);
    for (const t of premiers) expect(t).toMatchObject({ statut: "a_faire", modele_id: modele.id });

    // Second appui : chacun a déjà le sien (Q1), rien de plus.
    expect((await appuyer(comptes.claire.jetons.access_token)).ok).toBe(true);
    expect(await crees()).toHaveLength(2);

    // Nettoyage : « Annuler » archive les deux tickets, puis le modèle est supprimé.
    await claire.envoyer("kanban_familial/modele/annuler", {
      tickets: premiers.map((t) => ({ ticket_id: t.id, version: t.version })),
    });
    await claire.envoyer("kanban_familial/modele/supprimer", { modele_id: modele.id, version: modele.version });
  } finally {
    claire.fermer();
  }
});
