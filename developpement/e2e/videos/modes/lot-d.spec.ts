/**
 * La prise du mode opératoire des parents, lot d (lot P3-n, analyse 7.3) :
 * P10, brancher un assistant, à l'ordinateur (compte de Claire,
 * administratrice).
 *
 * Écrans du Kanban (Paramètres › Assistants IA, allumé d'abord : la case
 * « Kanban familial » du serveur MCP n'existe qu'ensuite) et de Home
 * Assistant (Paramètres › Système › IA, options du serveur MCP) seulement : aucun vrai
 * assistant n'est filmé. La conversation est celle de la planche
 * AssistantsConversations des maquettes (conception/maquettes/project/),
 * dessinée ici sans son support de canevas ; le journal, lui, est réel :
 * avant la prise, un parent passe quelques gestes par le serveur MCP de la
 * HA jetable, avec un vrai client MCP (outils/mcp.ts).
 */
import { readFileSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { ClientHA, brancherServeurMcp, clientClaire, lireComptes, masquer } from "../../outils/ha.ts";
import { brancherMcp } from "../../outils/mcp.ts";
import { preparer } from "../preparer.ts";
import { LANGUE, arreter, configurer, demarrer, ecran, etape, globale, nettoyer, panneauPret, prise } from "./commun.ts";

test.describe.configure({ mode: "default" });

/** L'adresse publique d'exemple montrée par le bloc (RFC 2606). */
const ADRESSE_EXEMPLE = "https://kanban.example.com";
/** Le nom du jeton du parent : c'est lui que le journal affiche. */
const NOM_JETON = "Claude";
/** La tâche créée par l'assistant avant la prise, dans la langue du mode. */
const TITRE = LANGUE === "fr" ? "Racheter du papier cadeau" : "Buy wrapping paper";
/** La conversation de la planche montrée, dans la langue du mode. */
const CONVERSATION = LANGUE === "fr" ? "Créer une tâche" : "In English";

const MAQUETTE = new URL("../../../../conception/maquettes/project/AssistantsConversations.dc.html", import.meta.url);

let claire: ClientHA;

test.beforeAll(async () => {
  configurer(12);
  await preparer({ modes: true });
  claire = await clientClaire();
});

test.afterAll(() => claire?.fermer());
test.afterEach(nettoyer);

async function reglerAssistants(champs: Record<string, unknown>): Promise<void> {
  const { reglages } = await claire.envoyer<{ reglages: { version: number } }>("kanban_familial/assistants/etat");
  await claire.envoyer("kanban_familial/assistants/modifier", { version: reglages.version, ...champs });
}

/** Quelques gestes d'un parent par le serveur MCP, pour le journal. */
async function gestesDuParent(): Promise<void> {
  const ws = await ClientHA.ouvrir(lireComptes().comptes.marc.jetons.access_token);
  let jeton: string;
  try {
    const anciens = await ws.envoyer<{ id: string; client_name: string | null }[]>("auth/refresh_tokens");
    for (const ancien of anciens.filter((r) => r.client_name === NOM_JETON)) {
      await ws.envoyer("auth/delete_refresh_token", { refresh_token_id: ancien.id });
    }
    jeton = await ws.envoyer<string>("auth/long_lived_access_token", { client_name: NOM_JETON, lifespan: 1 });
    masquer(jeton);
  } finally {
    ws.fermer();
  }
  const mcp = await brancherMcp(jeton);
  try {
    await mcp.appeler("mes_taches", { when: "today" });
    const cree = await mcp.appeler("creer", { title: TITRE, confirm: true });
    const id = (cree.donnees.tache as { ticket: string } | undefined)?.ticket;
    if (!id) throw new Error(`creer : ${JSON.stringify(cree.donnees)}`);
    const apercu = await mcp.appeler("deplacer", { ticket: id, column: "doing" });
    await mcp.appeler("deplacer", { ticket: id, column: "doing", version: apercu.donnees.version, confirm: true });
    await mcp.appeler("chercher", { text: TITRE.split(" ")[0] });
  } finally {
    await mcp.client.close();
  }
}

/** Les conversations de la planche (le tableau « C » de son script). */
function conversations(): { titre: string; client: string; qui: string; msgs: [string, string][] }[] {
  const source = readFileSync(MAQUETTE, "utf-8");
  const debut = source.indexOf("const C = [");
  const fin = source.indexOf("\n    ];", debut);
  if (debut < 0 || fin < 0) throw new Error("planche AssistantsConversations : conversations introuvables");
  // Le littéral de la maquette (un fichier du dépôt), évalué tel quel.
  return new Function(`return ${source.slice(debut + "const C = ".length, fin + "\n    ]".length)};`)();
}

/** La planche : une conversation, en bulles (parent, assistant, geste en gris). */
async function planche(page: Page): Promise<Locator> {
  const c = conversations().find((x) => x.titre === CONVERSATION);
  if (!c) throw new Error(`conversation « ${CONVERSATION} » absente de la planche`);
  const echapper = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");
  const bulles = c.msgs
    .map(([qui, texte]) => `<div class="b ${qui}">${echapper(texte)}</div>`)
    .join("");
  await page.setContent(`<!doctype html><html lang="${LANGUE}"><head><meta charset="utf-8"><style>
    body{margin:0;background:#f3f5f8;font-family:'Noto Sans','Segoe UI',system-ui,sans-serif;color:#17212c}
    main{max-width:760px;margin:24px auto;display:flex;flex-direction:column;gap:10px}
    h1{font-size:22px;margin:0}.s{color:#566373;font-size:14px;margin-bottom:6px}
    .b{padding:10px 14px;border-radius:14px;font-size:16px;line-height:1.45;max-width:80%}
    .m{align-self:flex-end;background:#1f62c4;color:#fff}
    .a{align-self:flex-start;background:#fff;border:1px solid #d6dde6}
    .g{align-self:flex-start;background:none;color:#6b7785;font-family:monospace;font-size:13px;padding:2px 14px}
  </style></head><body><main id="planche"><h1>${echapper(c.titre)}</h1>
    <div class="s">${echapper(c.client)} · ${echapper(c.qui)}</div>${bulles}</main></body></html>`);
  return page.locator("#planche");
}

/** La carte du serveur MCP : son titre, sa ligne « URL principale », sa roue. */
async function carteMcp(page: Page): Promise<{ titre: Locator; principale: Locator; roue: Locator }> {
  const titre = page.getByRole("heading", { name: "Model Context Protocol" }).first();
  await expect(titre).toBeVisible({ timeout: 30000 });
  const principale = page.getByText(/^(URL principale|Main URL)$/).first();
  const roue = page.getByRole("button", { name: /^(Configurer|Configure)$/ }).first();
  return { titre, principale, roue };
}

// ---------------------------------------------------------------------------
// P10 · Brancher un assistant

test("parents-10-assistant", async ({ browser }) => {
  await claire.envoyer("config/core/update", { external_url: ADRESSE_EXEMPLE });
  // Le journal : le serveur MCP sert le Kanban (son API n'existe qu'une
  // fois les assistants allumés), un parent passe par lui.
  await reglerAssistants({ actif: true, mode: "agir" });
  await brancherServeurMcp();
  await gestesDuParent();
  // Puis tout est éteint : la prise le rallume. Le serveur MCP ne sert que
  // « Device control » : la prise coche « Kanban familial ».
  await reglerAssistants({ actif: false });
  await brancherServeurMcp({ llm_hass_api: ["assist"] });

  const { page, gestes } = await ecran(browser, "claire", "ordinateur");
  try {
    // Le Kanban d'abord : la case « Kanban familial » du serveur MCP
    // n'apparaît, sur une installation neuve, qu'après l'allumage.
    const panneau = await panneauPret(page);
    await globale(panneau);
    await demarrer("parents-10-assistant", [["ordinateur", page]]);

    // 1. Le Kanban : la roue, « Paramètres ».
    await gestes.pause(800);
    await etape("parametres");
    await gestes.toucher(panneau.locator("kf-entete button.roue"), 1500, {
      etape: "parametres",
      zone: panneau.locator("kf-entete"),
    });
    const bloc = panneau.locator("kf-param-assistants");
    await expect(bloc).toBeVisible({ timeout: 20000 });
    const ouvrir = bloc.locator("[aria-expanded=false]").first();
    if (await ouvrir.isVisible().catch(() => false)) await gestes.toucher(ouvrir, 800);

    // 2. « Autoriser les assistants ».
    const interrupteur = bloc.locator('[data-reglage="actif"] [role=switch]');
    await interrupteur.scrollIntoViewIfNeeded();
    await etape("allumer");
    await gestes.toucher(interrupteur, 1500, { etape: "allumer", zone: bloc.locator('[data-reglage="actif"]') });
    await expect(interrupteur).toHaveAttribute("aria-checked", "true", { timeout: 20000 });
    await gestes.pause(1500);

    // 3. Paramètres › Système › IA : la carte du serveur MCP.
    await page.goto("/config/ai");
    const { titre, principale, roue } = await carteMcp(page);
    await page.evaluate(() => document.fonts.ready);
    await etape("ia");
    await titre.scrollIntoViewIfNeeded();
    prise()?.noterBouton("ia", await titre.innerText());
    await gestes.survoler(titre, 1500);
    await gestes.capture("ia", [titre, principale, roue]);

    // 4. Sa roue, puis « Kanban familial » dans « AI tools », et valider.
    await gestes.toucher(roue, 1500);
    const flux = page.locator("dialog-data-entry-flow");
    const kanban = flux.getByText("Kanban familial", { exact: true }).first();
    const caseKanban = flux.getByRole("checkbox", { name: "Kanban familial" }).first();
    await expect(kanban).toBeVisible({ timeout: 20000 });
    await kanban.scrollIntoViewIfNeeded();
    await etape("options");
    await gestes.toucher(kanban, 1500, {
      etape: "options",
      zone: flux.locator("ha-dialog, ha-md-dialog, ha-wa-dialog").first().or(flux).first(),
    });
    if (!(await caseKanban.isChecked().catch(() => false))) await caseKanban.check();
    await expect(caseKanban).toBeChecked();
    const valider = flux.getByRole("button", { name: /^(Valider|Soumettre|Submit)$/ }).first();
    await gestes.toucher(valider, 1500);
    await expect(flux.getByRole("checkbox")).toHaveCount(0, { timeout: 20000 });

    // 5. De retour dans le Kanban, « Copier » : l'adresse, et l'état du
    // serveur MCP (relu à l'ouverture du bloc).
    const retour = await panneauPret(page);
    await retour.evaluate((el) => {
      (el as unknown as Record<string, unknown>).ouvrirParametres = "assistants";
      (el as unknown as { _ouvrirParametres?: () => void })._ouvrirParametres?.();
    });
    const blocRetour = retour.locator("kf-param-assistants");
    await expect(blocRetour).toBeVisible({ timeout: 20000 });
    const copier = blocRetour.locator("button.copier-adresse");
    await copier.scrollIntoViewIfNeeded();
    await expect(blocRetour.locator(".etat-mcp.ok")).toBeVisible({ timeout: 20000 });
    await etape("copier");
    await gestes.toucher(copier, 1500, {
      etape: "copier",
      zone: blocRetour.locator(".section-assistants").filter({ has: page.locator(".adresse-assistants") }),
    });

    // 6. La conversation de la planche (maquette), puis retour au panneau.
    const conversation = await planche(page);
    await etape("conversation");
    await gestes.pause(1500);
    await gestes.capture("conversation", conversation);

    // 7. Le journal.
    const panneau2 = await panneauPret(page);
    await panneau2.evaluate((el) => {
      (el as unknown as Record<string, unknown>).ouvrirParametres = "assistants";
      (el as unknown as { _ouvrirParametres?: () => void })._ouvrirParametres?.();
    });
    const journal = panneau2
      .locator("kf-param-assistants .section-assistants")
      .filter({ has: page.locator(".journal-assistants") });
    await expect(journal).toBeVisible({ timeout: 20000 });
    await journal.scrollIntoViewIfNeeded();
    await etape("journal");
    await gestes.survoler(journal.locator(".journal-assistants").first(), 1500);
    await gestes.capture("journal", journal);
    await arreter();
  } finally {
    await reglerAssistants({ actif: false }).catch(() => undefined);
    await claire.envoyer("config/core/update", { external_url: null }).catch(() => undefined);
  }
});
