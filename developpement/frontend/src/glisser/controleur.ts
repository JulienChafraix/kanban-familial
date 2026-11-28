/**
 * Branchement du glisser-déposer sur les Pointer Events (analyse, 4.7).
 *
 * Le contrôleur relève les zones de dépôt ([data-zone]) et les cartes
 * ([data-carte]) au début du glissement, fait suivre un fantôme et confie le
 * calcul de la cible à cible.ts. Lit dessine l'emplacement à partir de
 * l'état : aucun nœud du tableau n'est déplacé à la main.
 */
import type { ReactiveController, ReactiveControllerHost } from "lit";
import type { Statut } from "../api/types.ts";
import type { Cible, Rect, ZoneDepot } from "./cible.ts";
import { trouverCible } from "./cible.ts";
import type { EtatMachine, Pointeur } from "./machine.ts";
import { APPUI_LONG_MS, REPOS, transition } from "./machine.ts";

/** Distance au bord qui déclenche le défilement automatique. */
export const BORD_DEFILEMENT_PX = 48;
const VITESSE_DEFILEMENT = 12;
/**
 * Après un vrai glissement, le click que le navigateur envoie à la carte
 * capturée (setPointerCapture) est ignoré, pendant cette durée au plus.
 * Seul un click sur la carte glissée l'est : un bouton d'un dialogue ouvert
 * par le dépôt, ou une autre carte, réagit normalement.
 */
export const CLIC_IGNORE_MS = 400;

export interface DescriptionZone {
  statut: Statut;
  couloir: string;
  onglet: boolean;
}

export interface OptionsGlisser {
  /** Racine qui contient les zones et les cartes (la racine d'ombre du panneau). */
  racine(): ParentNode | null;
  /** Le dépôt dans cette zone est-il permis pour ce ticket ? */
  autorisee(ticketId: string, zone: DescriptionZone): boolean;
  surDebut(ticketId: string, couloir: string, zonesInterdites: string[]): void;
  surSurvol(cible: { zoneId: string; index: number } | null): void;
  surDepot(ticketId: string, cible: Cible | null): void;
  surFin(): void;
  surClic(ticketId: string): void;
}

type HoteGlisser = ReactiveControllerHost & HTMLElement;

const versRect = (r: DOMRect): Rect => ({
  left: r.left,
  top: r.top,
  right: r.right,
  bottom: r.bottom,
});

export class ControleurGlisser implements ReactiveController {
  private _etat: EtatMachine = REPOS;
  private _ticket: string | null = null;
  private _couloir = "";
  private _carte: HTMLElement | null = null;
  private _pointeurId: number | null = null;
  private _minuterie: ReturnType<typeof setTimeout> | null = null;
  private _zones: ZoneDepot[] = [];
  private _fantome: HTMLElement | null = null;
  private _decalage = { x: 0, y: 0 };
  private _dernier = { x: 0, y: 0 };
  private _defilement: { el: HTMLElement; dx: number; dy: number } | null = null;
  private _animation: number | null = null;
  private _clicIgnore: ReturnType<typeof setTimeout> | null = null;
  private _ticketClicIgnore: string | null = null;

  constructor(
    private readonly hote: HoteGlisser,
    private readonly options: OptionsGlisser,
  ) {
    hote.addController(this);
  }

  /** Ticket en cours de glissement, s'il y en a un. */
  get ticketGlisse(): string | null {
    return this._etat.nom === "glisse" ? this._ticket : null;
  }

  hostConnected(): void {
    this.hote.addEventListener("pointerdown", this._surBas);
    // Chromium décide au touchstart si le geste peut bloquer le défilement :
    // les écouteurs non passifs sont donc posés avant tout geste.
    this.hote.addEventListener("touchstart", this._surToucher, { passive: false });
    this.hote.addEventListener("touchmove", this._surToucher, { passive: false });
  }

  hostDisconnected(): void {
    this.hote.removeEventListener("pointerdown", this._surBas);
    this.hote.removeEventListener("touchstart", this._surToucher);
    this.hote.removeEventListener("touchmove", this._surToucher);
    this.annuler();
    this._finIgnorerClic();
  }

  /** Annule le geste en cours (Échap, ticket modifié, délai d'inactivité…). */
  annuler(): void {
    if (this._etat.nom === "repos") return;
    this._appliquer({ type: "annule" });
  }

  private readonly _surBas = (e: PointerEvent): void => {
    if (this._etat.nom !== "repos") return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const chemin = e.composedPath();
    let carte: HTMLElement | null = null;
    for (const el of chemin) {
      if (!(el instanceof HTMLElement)) continue;
      // Les boutons et liens des cartes gardent leur comportement.
      if (el.matches("button, a, input, select, textarea, [data-sans-glisser]")) return;
      if (el.dataset.carte !== undefined) {
        carte = el;
        break;
      }
    }
    if (!carte || !carte.hasAttribute("data-glisser") || !carte.dataset.ticket) return;
    this._ticket = carte.dataset.ticket;
    this._couloir = carte.dataset.couloir ?? "";
    this._carte = carte;
    this._pointeurId = e.pointerId;
    const pointeur: Pointeur =
      e.pointerType === "touch" ? "doigt" : e.pointerType === "pen" ? "stylet" : "souris";
    this._dernier = { x: e.clientX, y: e.clientY };
    this._ecouter(true);
    this._appliquer({ type: "bas", x: e.clientX, y: e.clientY, pointeur });
  };

  private readonly _surDeplace = (e: PointerEvent): void => {
    if (this._pointeurId !== null && e.pointerId !== this._pointeurId) return;
    this._dernier = { x: e.clientX, y: e.clientY };
    this._appliquer({ type: "deplace", x: e.clientX, y: e.clientY });
  };

  private readonly _surHaut = (e: PointerEvent): void => {
    if (this._pointeurId !== null && e.pointerId !== this._pointeurId) return;
    this._dernier = { x: e.clientX, y: e.clientY };
    this._appliquer({ type: "haut", x: e.clientX, y: e.clientY });
  };

  private readonly _surAnnule = (e: PointerEvent): void => {
    if (this._pointeurId !== null && e.pointerId !== this._pointeurId) return;
    this._appliquer({ type: "annule" });
  };

  private readonly _surTouche = (e: KeyboardEvent): void => {
    if (e.key === "Escape") this._appliquer({ type: "echap" });
  };

  /**
   * Bloque le défilement du geste une fois le glissement lancé ; hors
   * glissement (appui en cours compris), le défilement reste normal.
   */
  private readonly _surToucher = (e: Event): void => {
    if (this._etat.nom === "glisse" && e.cancelable) e.preventDefault();
  };

  /** Le click qui suit le dépôt n'ouvre pas l'aperçu. */
  private readonly _avalerClic = (e: Event): void => {
    const ticket = this._ticketClicIgnore;
    const surLaCarte = e
      .composedPath()
      .some((el) => el instanceof HTMLElement && el.dataset.carte !== undefined && el.dataset.ticket === ticket);
    if (!surLaCarte) return;
    e.stopPropagation();
    e.preventDefault();
    this._finIgnorerClic();
  };

  private _ignorerProchainClic(ticket: string): void {
    this._finIgnorerClic();
    this._ticketClicIgnore = ticket;
    window.addEventListener("click", this._avalerClic, { capture: true });
    this._clicIgnore = setTimeout(() => this._finIgnorerClic(), CLIC_IGNORE_MS);
  }

  private _finIgnorerClic(): void {
    window.removeEventListener("click", this._avalerClic, { capture: true });
    this._ticketClicIgnore = null;
    if (this._clicIgnore !== null) {
      clearTimeout(this._clicIgnore);
      this._clicIgnore = null;
    }
  }

  private readonly _surMenu = (e: Event): void => {
    if (this._etat.nom !== "repos") e.preventDefault();
  };

  private _ecouter(actif: boolean): void {
    const methode = actif ? "addEventListener" : "removeEventListener";
    window[methode]("pointermove", this._surDeplace as EventListener);
    window[methode]("pointerup", this._surHaut as EventListener);
    window[methode]("pointercancel", this._surAnnule as EventListener);
    window[methode]("keydown", this._surTouche as EventListener);
    window[methode]("contextmenu", this._surMenu);
  }

  private _appliquer(entree: Parameters<typeof transition>[1]): void {
    const { etat, effet } = transition(this._etat, entree);
    this._etat = etat;
    const ticket = this._ticket;
    switch (effet) {
      case "armer_minuterie":
        this._minuterie = setTimeout(() => {
          this._minuterie = null;
          this._appliquer({ type: "minuterie" });
        }, APPUI_LONG_MS);
        break;
      case "demarrer":
        this._demarrer();
        break;
      case "suivre":
        this._suivre();
        break;
      case "clic":
        this._terminer();
        if (ticket) this.options.surClic(ticket);
        break;
      case "deposer": {
        const cible = trouverCible(this._zones, this._dernier.x, this._dernier.y, this._couloir);
        this._terminer();
        if (ticket) this.options.surDepot(ticket, cible);
        break;
      }
      case "retour":
      case "abandon":
        this._terminer();
        break;
    }
  }

  private _relever(): void {
    const racine = this.options.racine();
    const ticket = this._ticket;
    if (!racine || !ticket) {
      this._zones = [];
      return;
    }
    this._zones = [...racine.querySelectorAll<HTMLElement>("[data-zone]")].map((el) => {
      const description: DescriptionZone = {
        statut: el.dataset.statut as Statut,
        couloir: el.dataset.couloir ?? "",
        onglet: el.hasAttribute("data-onglet"),
      };
      return {
        id: el.dataset.zone ?? "",
        ...description,
        autorisee: this.options.autorisee(ticket, description),
        rect: versRect(el.getBoundingClientRect()),
        cartes: [...el.querySelectorAll<HTMLElement>("[data-carte]")]
          .filter((c) => c.dataset.ticket !== ticket)
          .map((c) => ({ id: c.dataset.ticket ?? "", rect: versRect(c.getBoundingClientRect()) })),
      };
    });
  }

  private _demarrer(): void {
    const carte = this._carte;
    if (!carte || !this._ticket) return;
    this._relever();
    const rect = carte.getBoundingClientRect();
    this._decalage = { x: this._dernier.x - rect.left, y: this._dernier.y - rect.top };
    try {
      if (this._pointeurId !== null) carte.setPointerCapture(this._pointeurId);
    } catch {
      // jsdom ou pointeur déjà relâché
    }
    const fantome = carte.cloneNode(true) as HTMLElement;
    fantome.removeAttribute("data-carte");
    fantome.removeAttribute("data-glisser");
    fantome.removeAttribute("tabindex");
    fantome.removeAttribute("id");
    fantome.classList.add("fantome");
    fantome.setAttribute("aria-hidden", "true");
    Object.assign(fantome.style, {
      position: "fixed",
      left: "0px",
      top: "0px",
      width: `${rect.width}px`,
      pointerEvents: "none",
      zIndex: "1000",
    });
    const hoteFantome =
      this.options.racine()?.querySelector<HTMLElement>("[data-fantome]") ?? null;
    (hoteFantome ?? carte.parentElement)?.appendChild(fantome);
    this._fantome = fantome;
    this._placerFantome();
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(15);
      } catch {
        // vibration refusée
      }
    }
    this.options.surDebut(
      this._ticket,
      this._couloir,
      this._zones.filter((z) => !z.autorisee || (!z.onglet && z.couloir !== this._couloir)).map((z) => z.id),
    );
    this._suivre();
  }

  private _placerFantome(): void {
    if (!this._fantome) return;
    const x = this._dernier.x - this._decalage.x;
    const y = this._dernier.y - this._decalage.y;
    this._fantome.style.transform = `translate(${x}px, ${y}px) rotate(1.5deg)`;
  }

  private _suivre(): void {
    this._placerFantome();
    const cible = trouverCible(this._zones, this._dernier.x, this._dernier.y, this._couloir);
    this.options.surSurvol(cible ? { zoneId: cible.zone.id, index: cible.index } : null);
    this._preparerDefilement();
  }

  private _preparerDefilement(): void {
    const racine = this.options.racine();
    const { x, y } = this._dernier;
    this._defilement = null;
    if (!racine) return;
    for (const el of racine.querySelectorAll<HTMLElement>("[data-defile]")) {
      const r = el.getBoundingClientRect();
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
      let dx = 0;
      let dy = 0;
      if (el.scrollWidth > el.clientWidth) {
        if (x < r.left + BORD_DEFILEMENT_PX) dx = -VITESSE_DEFILEMENT;
        else if (x > r.right - BORD_DEFILEMENT_PX) dx = VITESSE_DEFILEMENT;
      }
      if (el.scrollHeight > el.clientHeight) {
        if (y < r.top + BORD_DEFILEMENT_PX) dy = -VITESSE_DEFILEMENT;
        else if (y > r.bottom - BORD_DEFILEMENT_PX) dy = VITESSE_DEFILEMENT;
      }
      if (dx || dy) {
        this._defilement = { el, dx, dy };
        break;
      }
    }
    if (this._defilement && this._animation === null && typeof requestAnimationFrame === "function") {
      this._animation = requestAnimationFrame(this._defiler);
    }
  }

  private readonly _defiler = (): void => {
    this._animation = null;
    const d = this._defilement;
    if (!d || this._etat.nom !== "glisse") return;
    d.el.scrollBy(d.dx, d.dy);
    // Les rectangles ont bougé : on les relève de nouveau.
    this._relever();
    this._suivre();
  };

  private _terminer(): void {
    const enGlissement = this._fantome !== null;
    if (this._minuterie !== null) {
      clearTimeout(this._minuterie);
      this._minuterie = null;
    }
    if (this._animation !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(this._animation);
    }
    this._animation = null;
    this._defilement = null;
    this._ecouter(false);
    this._fantome?.remove();
    this._fantome = null;
    if (this._carte && this._pointeurId !== null) {
      try {
        this._carte.releasePointerCapture(this._pointeurId);
      } catch {
        // déjà relâché
      }
    }
    this._carte = null;
    this._pointeurId = null;
    this._zones = [];
    this._etat = REPOS;
    if (enGlissement) {
      if (this._ticket) this._ignorerProchainClic(this._ticket);
      this.options.surFin();
    }
    this._ticket = null;
  }
}
