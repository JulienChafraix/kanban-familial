/**
 * Lire l'écran de l'émulateur (UI Automator) et y toucher un élément
 * (lot P4-b, complément du 11/12/2026).
 *
 * `uiautomator dump` écrit la hiérarchie de l'écran en XML ; on n'en garde
 * que les nœuds (texte, description, identifiant, classe, paquet, bornes).
 * Pas de dépendance : une expression régulière suffit sur ce XML plat.
 */
import type { Appareil } from "./adb.ts";

export interface Noeud {
  texte: string;
  description: string;
  id: string;
  classe: string;
  paquet: string;
  cliquable: boolean;
  bornes: [number, number, number, number];
}

const ENTITES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function decoder(valeur: string): string {
  return valeur
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&(amp|lt|gt|quot|apos);/g, (_, e: string) => ENTITES[e] ?? "")
    .replace(/ /g, " ");
}

/** Les nœuds d'un vidage XML d'UI Automator. */
export function lireNoeuds(xml: string): Noeud[] {
  const noeuds: Noeud[] = [];
  for (const [balise] of xml.matchAll(/<node\b[^>]*>/g)) {
    const attr = (nom: string) => decoder(new RegExp(`\\s${nom}="([^"]*)"`).exec(balise)?.[1] ?? "");
    const b = /\[(\d+),(\d+)\]\[(\d+),(\d+)\]/.exec(attr("bounds"));
    if (!b) continue;
    noeuds.push({
      texte: attr("text"),
      description: attr("content-desc"),
      id: attr("resource-id"),
      classe: attr("class"),
      paquet: attr("package"),
      cliquable: attr("clickable") === "true",
      bornes: [Number(b[1]), Number(b[2]), Number(b[3]), Number(b[4])],
    });
  }
  return noeuds;
}

/** L'écran courant (un nouvel essai si le vidage échoue : écran qui bouge). */
export async function lireEcran(appareil: Appareil): Promise<Noeud[]> {
  for (let essai = 0; essai < 3; essai++) {
    const sortie = await appareil
      .shell("uiautomator dump /data/local/tmp/kf-ui.xml >/dev/null 2>&1 && cat /data/local/tmp/kf-ui.xml", 30000)
      .catch(() => "");
    if (sortie.includes("<hierarchy")) return lireNoeuds(sortie);
    await new Promise((r) => setTimeout(r, 700));
  }
  return [];
}

/** Le premier nœud dont le texte (ou la description) correspond au motif. */
export function trouver(noeuds: Noeud[], motif: RegExp, filtre?: (n: Noeud) => boolean): Noeud | undefined {
  return noeuds.find((n) => (motif.test(n.texte) || motif.test(n.description)) && (!filtre || filtre(n)));
}

export function centre(noeud: Noeud): [number, number] {
  const [x1, y1, x2, y2] = noeud.bornes;
  return [(x1 + x2) / 2, (y1 + y2) / 2];
}

export async function toucherNoeud(appareil: Appareil, noeud: Noeud): Promise<void> {
  const [x, y] = centre(noeud);
  await appareil.toucher(x, y);
}
