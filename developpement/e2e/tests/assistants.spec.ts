/**
 * Lot P3-n (analyse, section 8) : parler au Kanban par le serveur MCP de HA,
 * dans une vraie Home Assistant, avec un vrai client MCP
 * (@modelcontextprotocol/sdk, Streamable HTTP).
 *
 * 1. Claire (administratrice) allume « Autoriser les assistants » dans le
 *    panneau ; le serveur MCP est ajouté et réglé par l'API (le seul Kanban,
 *    sans exiger d'administrateur).
 * 2. Marc, qui n'est pas administrateur, se branche avec son jeton : il voit
 *    les gestes, lit ses tâches, crée une tâche (aperçu puis confirmation) et
 *    la passe dans Fait. Le panneau ouvert de Claire voit la carte arriver
 *    puis bouger, sans recharger.
 * 3. Claire décoche Marc : refus poli. Puis « Lire seulement » : les gestes
 *    d'écriture disparaissent, et le serveur MCP refuse leur appel.
 * 4. Le journal du bloc montre les gestes et les refus.
 *
 * Tourne avec la fumée, après le parcours. En fin de test, même en échec :
 * assistants éteints, comptes et mode remis, ticket archivé.
 */
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { expect, test, type BrowserContext } from "@playwright/test";
import { HA_URL, brancherServeurMcp, clientClaire, lireComptes, type ClientHA } from "../outils/ha.ts";
import { contexte, ouvrirPanneau, vueGlobale } from "../outils/navigateur.ts";

const PREFIXE = "kanban_familial__";
const TITRE = "Bout en bout P3-n : racheter du papier cadeau";

interface Reglages {
  actif: boolean;
  mode: "lire" | "agir";
  comptes: string[];
  etoiles: boolean;
  version: number;
}
interface EtatAssistants {
  reglages: Reglages;
  candidats: { id: string; membre_id: string | null }[];
  journal: { geste: string; resultat: string; membre_id: string | null; via: { plateforme: string | null } }[];
}
interface Resultat {
  isError?: boolean;
  content: { type: string; text: string }[];
}

/** Un client MCP pour un jeton : ses outils et ses appels (JSON décodé). */
async function brancher(jeton: string) {
  const client = new Client({ name: "bout-en-bout", version: "1.0.0" });
  const transport = new StreamableHTTPClientTransport(new URL(`${HA_URL}/api/mcp`), {
    requestInit: { headers: { Authorization: `Bearer ${jeton}` } },
  });
  await client.connect(transport);
  const outils = async () => (await client.listTools()).tools.map((t) => t.name.replace(PREFIXE, ""));
  const appeler = async (geste: string, args: Record<string, unknown> = {}) => {
    const r = (await client.callTool({ name: `${PREFIXE}${geste}`, arguments: args })) as Resultat;
    const texte = r.content[0]?.text ?? "";
    let donnees: unknown = texte;
    try {
      donnees = JSON.parse(texte);
    } catch {
      // Message d'erreur du serveur MCP, en texte.
    }
    return { erreur: Boolean(r.isError), donnees: donnees as Record<string, unknown> };
  };
  return { client, outils, appeler };
}

test("P3-n : un parent non administrateur parle au Kanban par le serveur MCP", async ({ browser }) => {
  test.setTimeout(5 * 60 * 1000);
  const claire: ClientHA = await clientClaire();
  const etat = () => claire.envoyer<EtatAssistants>("kanban_familial/assistants/etat");
  const modifier = async (champs: Partial<Reglages>) => {
    const { reglages } = await etat();
    await claire.envoyer("kanban_familial/assistants/modifier", { version: reglages.version, ...champs });
  };
  const comptes = lireComptes().comptes;
  const contextes: BrowserContext[] = [];
  let mcp: Awaited<ReturnType<typeof brancher>> | null = null;
  let ticketId: string | null = null;
  let comptesAvant: string[] | null = null;
  try {
    // 1. Claire allume le réglage dans le panneau.
    const ctx = await contexte(browser, "claire");
    contextes.push(ctx);
    const page = await ctx.newPage();
    const panneau = await ouvrirPanneau(page);
    await panneau.getByRole("button", { name: "Paramètres", exact: true }).click();
    const bloc = panneau.locator("kf-param-assistants");
    await expect(bloc).toBeVisible();
    const interrupteur = bloc.locator('[data-reglage="actif"] [role=switch]');
    if ((await interrupteur.getAttribute("aria-checked")) !== "true") await interrupteur.click();
    await expect(interrupteur).toHaveAttribute("aria-checked", "true");
    const allume = await etat();
    comptesAvant = allume.reglages.comptes;
    expect(allume.reglages.mode).toBe("agir");
    expect(allume.reglages.comptes).toContain(comptes.marc.utilisateur_id);
    expect(allume.reglages.comptes).toContain(comptes.claire.utilisateur_id);

    await brancherServeurMcp();
    await bloc.getByRole("button", { name: "Vérifier de nouveau" }).click();
    await expect(bloc.locator(".etat-mcp.ok")).toBeVisible();

    // 2. Marc, non administrateur, par un vrai client MCP.
    mcp = await brancher(comptes.marc.jetons.access_token);
    const outils = await mcp.outils();
    expect(outils).toEqual(
      expect.arrayContaining(["mes_taches", "taches", "chercher", "tache", "famille", "creer", "deplacer", "archiver"]),
    );
    expect(outils).not.toContain("envies");
    const mesTaches = await mcp.appeler("mes_taches");
    expect(mesTaches.erreur).toBe(false);

    // Le tableau de Claire, ouvert pendant les gestes de Marc.
    await panneau.getByRole("button", { name: /Tableau/ }).first().click();
    await vueGlobale(panneau);

    const apercu = await mcp.appeler("creer", { title: TITRE });
    expect(apercu.erreur).toBe(false);
    expect(apercu.donnees.apercu).toBe(true);
    await expect(panneau.getByText(TITRE)).toHaveCount(0);
    const cree = await mcp.appeler("creer", { title: TITRE, confirm: true });
    expect(cree.erreur).toBe(false);
    ticketId = (cree.donnees.tache as { ticket: string }).ticket;
    await expect(panneau.locator(`section.colonne[data-zone=":a_faire"] [data-ticket="${ticketId}"]`)).toBeVisible();

    const vers = await mcp.appeler("deplacer", { ticket: ticketId, column: "done" });
    expect(vers.donnees.refus).toBeNull();
    const fait = await mcp.appeler("deplacer", {
      ticket: ticketId,
      column: "done",
      version: vers.donnees.version,
      confirm: true,
    });
    expect(fait.erreur).toBe(false);
    await expect(panneau.locator(`section.colonne[data-zone=":fait"] [data-ticket="${ticketId}"]`)).toBeVisible();

    // 3. Marc décoché : refus poli.
    await modifier({ comptes: comptesAvant.filter((id) => id !== comptes.marc.utilisateur_id) });
    const refuse = await mcp.appeler("mes_taches");
    expect(refuse.erreur).toBe(true);
    expect(refuse.donnees.code).toBe("assistant_compte_refuse");

    // Puis « Lire seulement » : plus de geste d'écriture.
    await modifier({ comptes: comptesAvant, mode: "lire" });
    expect(await mcp.outils()).toEqual(["mes_taches", "taches", "chercher", "tache", "famille"]);
    // Le serveur MCP ne connaît plus l'outil : il refuse lui-même l'appel
    // (le refus assistant_lecture_seule de l'API est vérifié par pytest).
    const ecrire = await mcp.appeler("creer", { title: TITRE });
    expect(ecrire.erreur).toBe(true);
    expect(String(ecrire.donnees)).toMatch(/not found/i);

    // 4. Le journal du bloc, dans les Paramètres de Claire.
    const journal = (await etat()).journal;
    expect(journal.slice(0, 3).map((g) => [g.geste, g.resultat])).toEqual([
      ["mes_taches", "refus"],
      ["deplacer", "ok"],
      ["creer", "ok"],
    ]);
    expect(journal.every((g) => g.via.plateforme === "mcp_server")).toBe(true);
    await panneau.getByRole("button", { name: "Paramètres", exact: true }).click();
    await expect(bloc.locator(".geste-assistant").first()).toContainText("refusé");
    await expect(bloc.locator(".geste-assistant.ok").first()).toContainText(TITRE);
  } finally {
    await mcp?.client.close().catch(() => undefined);
    try {
      await modifier({ actif: false, mode: "agir", ...(comptesAvant ? { comptes: comptesAvant } : {}) });
      if (ticketId) {
        const { tickets } = await claire.envoyer<{ tickets: { id: string; version: number }[] }>(
          "kanban_familial/tableau",
        );
        const t = tickets.find((x) => x.id === ticketId);
        if (t) await claire.envoyer("kanban_familial/ticket/archiver", { ticket_id: t.id, version: t.version });
      }
    } catch (erreur) {
      console.warn("Ménage P3-n incomplet :", erreur);
    }
    for (const c of contextes) await c.close();
    claire.fermer();
  }
});
