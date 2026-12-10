/**
 * Curseur et point de toucher visibles dans les prises (lot P4-b, analyse 4.2).
 *
 * Injecté par `context.addInitScript`, **seulement dans les contextes des
 * prises** : ni le panneau ni l'intégration ne le connaissent. Il ajoute à
 * <html> un calque `position: fixed` et `pointer-events: none`, qui suit les
 * événements de pointeur (écoutés en capture sur window) :
 * - ordinateur : une flèche suit la souris, un cercle bref marque chaque clic ;
 * - écran tactile : pas de flèche ; un cercle de 44 px, blanc cerclé de
 *   sombre, s'agrandit puis s'efface en 600 ms au point touché.
 *
 * Les dialogues modaux (<dialog>) passent dans la « top layer », au-dessus
 * de tout z-index. Le calque est donc un popover (« manual »), montré par
 * showPopover() ; avant chaque geste, l'outillage appelle
 * window.__curseurKanban.remonter() pour le reposer au-dessus du dernier
 * dialogue ouvert (risque R2).
 */
import type { BrowserContext, Page } from "@playwright/test";

/** Le script tel qu'il tourne dans la page (aucune dépendance). */
function installer(options: { tactile: boolean }): void {
  const w = window as unknown as {
    __curseurKanban?: { remonter: () => void; placer: (x: number, y: number) => void };
  };
  if (w.__curseurKanban) return;
  const NS = "http://www.w3.org/2000/svg";
  let calque: HTMLElement | null = null;
  let fleche: HTMLElement | null = null;
  let dernier: [number, number] | null = null;

  const creer = (): void => {
    if (calque || !document.documentElement) return;
    calque = document.createElement("div");
    calque.setAttribute("popover", "manual");
    calque.setAttribute("aria-hidden", "true");
    calque.style.cssText = [
      "position:fixed",
      "inset:0",
      "width:100vw",
      "height:100vh",
      "max-width:none",
      "max-height:none",
      "margin:0",
      "padding:0",
      "border:0",
      "background:transparent",
      "overflow:visible",
      "pointer-events:none",
      "z-index:2147483647",
      "display:block",
    ].join(";");
    const style = document.createElement("style");
    style.textContent = `
      @keyframes kf-cercle-toucher { from { transform: translate(-50%, -50%) scale(0.6); opacity: 0.95; }
        to { transform: translate(-50%, -50%) scale(1.6); opacity: 0; } }
      @keyframes kf-cercle-clic { from { transform: translate(-50%, -50%) scale(0.4); opacity: 0.9; }
        to { transform: translate(-50%, -50%) scale(1.3); opacity: 0; } }
      .kf-cercle { position: absolute; border-radius: 50%; pointer-events: none; }
      .kf-cercle.toucher { width: 44px; height: 44px; background: rgba(255,255,255,0.85);
        border: 3px solid rgba(20,24,32,0.85); box-shadow: 0 2px 8px rgba(0,0,0,0.35);
        animation: kf-cercle-toucher 600ms ease-out forwards; }
      .kf-cercle.clic { width: 34px; height: 34px; border: 3px solid rgba(20,24,32,0.8);
        background: rgba(255,255,255,0.35); animation: kf-cercle-clic 450ms ease-out forwards; }
    `;
    calque.append(style);
    if (!options.tactile) {
      fleche = document.createElement("div");
      fleche.style.cssText =
        "position:absolute;left:0;top:0;width:28px;height:28px;transform:translate(-200px,-200px);" +
        "filter:drop-shadow(0 2px 3px rgba(0,0,0,0.45));will-change:transform";
      const svg = document.createElementNS(NS, "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("width", "28");
      svg.setAttribute("height", "28");
      const chemin = document.createElementNS(NS, "path");
      chemin.setAttribute("d", "M3 2 L3 19 L7.5 14.8 L10.6 21.5 L13.4 20.2 L10.3 13.6 L16.5 13.6 Z");
      chemin.setAttribute("fill", "#ffffff");
      chemin.setAttribute("stroke", "#11151c");
      chemin.setAttribute("stroke-width", "1.6");
      chemin.setAttribute("stroke-linejoin", "round");
      svg.append(chemin);
      fleche.append(svg);
      calque.append(fleche);
    }
    document.documentElement.append(calque);
    try {
      calque.showPopover();
    } catch {
      // Navigateur sans popover : le z-index suffit hors des dialogues.
    }
    if (dernier) placer(...dernier);
  };

  const placer = (x: number, y: number): void => {
    dernier = [x, y];
    if (fleche) fleche.style.transform = `translate(${x - 3}px, ${y - 2}px)`;
  };

  const cercle = (x: number, y: number, tactile: boolean): void => {
    creer();
    if (!calque) return;
    const rond = document.createElement("div");
    rond.className = `kf-cercle ${tactile ? "toucher" : "clic"}`;
    rond.style.left = `${x}px`;
    rond.style.top = `${y}px`;
    calque.append(rond);
    setTimeout(() => rond.remove(), 900);
  };

  const remonter = (): void => {
    creer();
    if (!calque) return;
    try {
      calque.hidePopover();
      calque.showPopover();
    } catch {
      // Sans popover : rien à faire.
    }
  };

  w.__curseurKanban = { remonter, placer };
  window.addEventListener(
    "pointermove",
    (e) => {
      creer();
      if (e.pointerType === "mouse") placer(e.clientX, e.clientY);
    },
    { capture: true, passive: true },
  );
  window.addEventListener(
    "pointerdown",
    (e) => {
      if (e.pointerType === "mouse") placer(e.clientX, e.clientY);
      cercle(e.clientX, e.clientY, e.pointerType !== "mouse" || options.tactile);
    },
    { capture: true, passive: true },
  );
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", creer, { once: true });
  } else {
    creer();
  }
}

/** Ajoute le curseur (ou le point de toucher) à toutes les pages du contexte. */
export async function ajouterCurseur(contexte: BrowserContext, tactile: boolean): Promise<void> {
  await contexte.addInitScript(installer, { tactile });
}

/** Repose le calque du curseur au-dessus du dernier dialogue ouvert (R2). */
export async function remonterCurseur(page: Page): Promise<void> {
  await page
    .evaluate(() => (window as unknown as { __curseurKanban?: { remonter: () => void } }).__curseurKanban?.remonter())
    .catch(() => undefined);
}

/** Place la flèche (ordinateur) sans événement, après un rechargement. */
export async function placerCurseur(page: Page, x: number, y: number): Promise<void> {
  await page
    .evaluate(
      ([px, py]) =>
        (window as unknown as { __curseurKanban?: { placer: (x: number, y: number) => void } }).__curseurKanban?.placer(
          px,
          py,
        ),
      [x, y] as const,
    )
    .catch(() => undefined);
}
