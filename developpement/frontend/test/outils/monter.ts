/** Montage du panneau dans jsdom, avec le faux client WebSocket. */
import { LitElement } from "lit";
import type { Instantane } from "../../src/api/types.ts";
import "../../src/kanban-familial-panel.ts";
import type { KanbanFamilialPanel, PanneauHA } from "../../src/kanban-familial-panel.ts";
import { FausseConnexion } from "./fausse-connexion.ts";
import type { ChoixModeEnfants } from "../../src/etat/mode-enfants.ts";
import { ecrireModeEnfants } from "../../src/etat/mode-enfants.ts";

function elementsLit(racine: ParentNode, liste: LitElement[] = []): LitElement[] {
  for (const el of racine.querySelectorAll("*")) {
    if (el instanceof LitElement) liste.push(el);
    if (el.shadowRoot) elementsLit(el.shadowRoot, liste);
  }
  return liste;
}

/** Attend la fin des rendus Lit en cascade (et des promesses en cours). */
export async function stabiliser(el: HTMLElement): Promise<void> {
  for (let i = 0; i < 6; i += 1) {
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 0));
    const lits = [el, ...elementsLit(el.shadowRoot ?? el)].filter(
      (x): x is LitElement => x instanceof LitElement,
    );
    await Promise.all(lits.map((l) => l.updateComplete));
  }
}

/** Version sans setTimeout réel (pour vi.useFakeTimers). */
export async function stabiliserFaux(el: HTMLElement): Promise<void> {
  for (let i = 0; i < 6; i += 1) {
    await Promise.resolve();
    const lits = [el, ...elementsLit(el.shadowRoot ?? el)].filter(
      (x): x is LitElement => x instanceof LitElement,
    );
    await Promise.all(lits.map((l) => l.updateComplete));
  }
}

export interface Monte {
  panneau: KanbanFamilialPanel;
  connexion: FausseConnexion;
  racine: ShadowRoot;
}

export async function monterPanneau(
  options: {
    instantane?: Instantane;
    narrow?: boolean;
    versionModule?: string | null;
    panel?: PanneauHA;
    connexion?: FausseConnexion;
    fauxTemps?: boolean;
    /**
     * P3-b : mode enfants mémorisé pour cet écran avant le montage. Éteint
     * par défaut : les tests des lots précédents visent l'interface de P1-c.
     */
    modeEnfants?: ChoixModeEnfants;
    /** P3-f : langue du profil HA (hass.language), "fr" par défaut ; null : absente. */
    langue?: string | null;
    /** P3-f : langue du système HA (hass.config.language). */
    langueSysteme?: string;
  } = {},
): Promise<Monte> {
  const connexion = options.connexion ?? new FausseConnexion();
  ecrireModeEnfants(localStorage, options.modeEnfants ?? "eteint");
  const panneau = document.createElement("kanban-familial-panel");
  panneau.versionModule = options.versionModule === undefined ? "essai" : options.versionModule;
  panneau.panel = options.panel ?? { config: { version: "essai" } };
  panneau.narrow = Boolean(options.narrow);
  panneau.hass = {
    connection: connexion,
    ...(options.langue === null ? {} : { language: options.langue ?? "fr" }),
    ...(options.langueSysteme ? { config: { language: options.langueSysteme } } : {}),
  };
  document.body.appendChild(panneau);
  const attendre = options.fauxTemps ? stabiliserFaux : stabiliser;
  await attendre(panneau);
  if (options.instantane) {
    connexion.emettreInstantane(options.instantane);
    await attendre(panneau);
  }
  return { panneau, connexion, racine: panneau.shadowRoot as ShadowRoot };
}

export function nettoyer(): void {
  document.body.replaceChildren();
  localStorage.clear();
}

export const texte = (el: Element | null | undefined): string =>
  (el?.textContent ?? "").replace(/\s+/g, " ").trim();

export function tous<T extends Element = HTMLElement>(racine: ParentNode, selecteur: string): T[] {
  return [...racine.querySelectorAll<T>(selecteur)];
}

/** Premier bouton dont le texte contient la chaîne. */
export function bouton(racine: ParentNode, contenu: string): HTMLButtonElement | undefined {
  return tous<HTMLButtonElement>(racine, "button").find((b) => texte(b).includes(contenu));
}

/** Carte d'un ticket (premier élément [data-carte]). */
export function carte(racine: ParentNode, ticketId: string): HTMLElement | null {
  return racine.querySelector<HTMLElement>(`[data-carte][data-ticket="${ticketId}"]`);
}
