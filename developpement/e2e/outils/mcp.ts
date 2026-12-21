/**
 * Lot P3-n : un vrai client MCP (@modelcontextprotocol/sdk, Streamable HTTP)
 * branché sur le serveur MCP de la HA de test, avec le jeton d'un compte.
 */
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { HA_URL } from "./ha.ts";

/** Préfixe des outils du Kanban dans l'API LLM de HA. */
export const PREFIXE_GESTE = "kanban_familial__";

interface Resultat {
  isError?: boolean;
  content: { type: string; text: string }[];
}

export interface ClientMcp {
  client: Client;
  /** Noms courts des outils proposés (sans le préfixe). */
  outils(): Promise<string[]>;
  /** Appelle un geste : erreur (isError) et réponse (JSON décodé, sinon texte). */
  appeler(geste: string, args?: Record<string, unknown>): Promise<{ erreur: boolean; donnees: Record<string, unknown> }>;
}

export async function brancherMcp(jeton: string): Promise<ClientMcp> {
  const client = new Client({ name: "bout-en-bout", version: "1.0.0" });
  const transport = new StreamableHTTPClientTransport(new URL(`${HA_URL}/api/mcp`), {
    requestInit: { headers: { Authorization: `Bearer ${jeton}` } },
  });
  await client.connect(transport);
  return {
    client,
    outils: async () => (await client.listTools()).tools.map((t) => t.name.replace(PREFIXE_GESTE, "")),
    appeler: async (geste, args = {}) => {
      const r = (await client.callTool({ name: `${PREFIXE_GESTE}${geste}`, arguments: args })) as Resultat;
      const texte = r.content[0]?.text ?? "";
      let donnees: unknown = texte;
      try {
        donnees = JSON.parse(texte);
      } catch {
        // Message d'erreur du serveur MCP, en texte.
      }
      return { erreur: Boolean(r.isError), donnees: donnees as Record<string, unknown> };
    },
  };
}
