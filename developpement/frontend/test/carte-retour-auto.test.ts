// Lot P3-c, CA15 : retour automatique de la carte murale (analyse 3.10),
// avec une horloge simulée.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Horloge } from "../src/api/connexion.ts";
import { Inactivite } from "../src/carte/inactivite.ts";
import type { KfCarteMurale } from "../src/carte/kf-carte-murale.ts";
import { MINUTE_MS } from "../src/carte/kf-carte-murale.ts";
import { vueDeLaCarte } from "../src/carte/vue-carte.ts";
import { vueGlobale } from "../src/etat/vues.ts";
import { ENFANT_1, MOI_ECRAN, MOI_PARENT, ticket } from "./outils/donnees.ts";
import { bouton, nettoyer, stabiliserFaux, texte } from "./outils/monter.ts";
import { monterCarte } from "./outils/monter-carte.ts";

afterEach(() => {
  nettoyer();
  vi.useRealTimers();
  delete (document as unknown as { visibilityState?: string }).visibilityState;
});

/** Fausse horloge comptée (tests unitaires d'Inactivite). */
function fausseHorloge() {
  let t = 0;
  let suivant = 1;
  const minuteries = new Map<number, { quand: number; f: () => void }>();
  const horloge: Horloge = {
    setTimeout: (f, ms) => {
      const id = suivant++;
      minuteries.set(id, { quand: t + ms, f });
      return id;
    },
    clearTimeout: (id) => {
      minuteries.delete(id as number);
    },
  };
  return {
    horloge,
    maintenant: () => t,
    armees: () => minuteries.size,
    avancer(ms: number) {
      const fin = t + ms;
      for (;;) {
        const prochaine = [...minuteries.entries()].sort((a, b) => a[1].quand - b[1].quand)[0];
        if (!prochaine || prochaine[1].quand > fin) break;
        minuteries.delete(prochaine[0]);
        t = prochaine[1].quand;
        prochaine[1].f();
      }
      t = fin;
    },
    sauter(ms: number) {
      // Temps qui passe sans que les minuteries se déclenchent (onglet caché).
      t += ms;
    },
  };
}

describe("Inactivite (3.10)", () => {
  it("au repos, aucune minuterie ; la première activité en arme une seule", () => {
    const h = fausseHorloge();
    const expire = vi.fn();
    const setTimeout = vi.spyOn(h.horloge, "setTimeout");
    const i = new Inactivite(60_000, expire, h.horloge, h.maintenant);
    expect(i.armee).toBe(false);
    expect(h.armees()).toBe(0);
    for (let k = 0; k < 50; k += 1) {
      i.activite();
      h.avancer(100);
    }
    // 50 gestes : une seule minuterie armée, aucun clearTimeout à chaque geste.
    expect(setTimeout).toHaveBeenCalledTimes(1);
    expect(h.armees()).toBe(1);
  });

  it("expire après le délai depuis la dernière activité, une fois, sans se réarmer", () => {
    const h = fausseHorloge();
    const expire = vi.fn();
    const i = new Inactivite(60_000, expire, h.horloge, h.maintenant);
    i.activite();
    h.avancer(40_000);
    i.activite(); // repousse l'échéance à 100 s
    h.avancer(20_000); // 60 s : la minuterie se réarme pour le reste
    expect(expire).not.toHaveBeenCalled();
    expect(h.armees()).toBe(1);
    h.avancer(39_999);
    expect(expire).not.toHaveBeenCalled();
    h.avancer(1);
    expect(expire).toHaveBeenCalledTimes(1);
    expect(i.armee).toBe(false);
    expect(h.armees()).toBe(0);
    h.avancer(10 * 60_000);
    expect(expire).toHaveBeenCalledTimes(1);
  });

  it("verifier() expire tout de suite si le délai est passé pendant la veille", () => {
    const h = fausseHorloge();
    const expire = vi.fn();
    const i = new Inactivite(60_000, expire, h.horloge, h.maintenant);
    i.verifier();
    expect(expire).not.toHaveBeenCalled();
    i.activite();
    h.sauter(30_000);
    i.verifier();
    expect(expire).not.toHaveBeenCalled();
    h.sauter(30_000);
    i.verifier();
    expect(expire).toHaveBeenCalledTimes(1);
    expect(h.armees()).toBe(0);
  });

  it("changerDelai suit l'échéance en cours ; arreter() oublie tout", () => {
    const h = fausseHorloge();
    const expire = vi.fn();
    const i = new Inactivite(60_000, expire, h.horloge, h.maintenant);
    i.activite();
    h.avancer(30_000);
    i.changerDelai(120_000);
    h.avancer(80_000);
    expect(expire).not.toHaveBeenCalled();
    h.avancer(10_000);
    expect(expire).toHaveBeenCalledTimes(1);
    // Délai raccourci sous le temps déjà écoulé : expiration immédiate.
    i.activite();
    h.avancer(50_000);
    i.changerDelai(30_000);
    expect(expire).toHaveBeenCalledTimes(2);
    i.activite();
    i.arreter();
    expect(h.armees()).toBe(0);
    h.avancer(10 * 60_000);
    expect(expire).toHaveBeenCalledTimes(2);
  });
});

/** Une interaction avec la carte (écoutée en capture sur l'hôte). */
function toucher(carte: HTMLElement): void {
  carte.dispatchEvent(new Event("pointerdown", { bubbles: true, composed: true }));
}

/** Rend une zone qui défile pilotable (jsdom ne fait pas de mise en page). */
function defilee(el: HTMLElement): void {
  Object.defineProperty(el, "scrollTop", { value: 120, writable: true, configurable: true });
  Object.defineProperty(el, "scrollLeft", { value: 40, writable: true, configurable: true });
}

async function tablette(config: Record<string, unknown> = {}) {
  vi.useFakeTimers({ shouldAdvanceTime: false });
  const tickets = [
    ticket({ id: "a", statut: "a_faire", assignes: [ENFANT_1] }),
    ticket({ id: "c", statut: "en_cours", assignes: [ENFANT_1] }),
  ];
  const monte = await monterCarte({ moi: MOI_ECRAN, tickets, config, fauxTemps: true });
  toucher(monte.carte);
  (monte.racine.querySelector(`kf-qui-es-tu [data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
  await stabiliserFaux(monte.carte);
  return monte;
}

async function avancer(carte: KfCarteMurale, ms: number): Promise<void> {
  vi.advanceTimersByTime(ms);
  await stabiliserFaux(carte);
}

describe("retour automatique de la carte (CA15)", () => {
  it("après retour_auto minutes : sélecteur, dialogues et écran plein fermés, en haut, rien d'envoyé", async () => {
    const { carte, racine, connexion } = await tablette({ retour_auto: 1 });
    expect(racine.querySelector("kf-vue-un-enfant")).not.toBeNull();
    carte._ouvrirTicket("a");
    carte._ouvrirEcranEnfant({ type: "idee", envie: false });
    await stabiliserFaux(carte);
    carte._ouvrirTicket("a");
    carte["_attente"] = { ticket: carte["_etat"]!.tickets.get("a")!, statut: "en_attente" };
    await stabiliserFaux(carte);
    expect(racine.querySelector("dialog.ecran-plein-carte")).not.toBeNull();
    const contenu = racine.querySelector(".contenu") as HTMLElement;
    defilee(contenu);
    await avancer(carte, MINUTE_MS - 1);
    expect(racine.querySelector("kf-qui-es-tu")).toBeNull();
    await avancer(carte, 1);
    expect(racine.querySelector("kf-qui-es-tu")).not.toBeNull();
    expect(carte["_enfant"]).toBeNull();
    expect(racine.querySelector("kf-apercu")).toBeNull();
    expect(racine.querySelector("kf-dialogue-attente")).toBeNull();
    expect(racine.querySelector("dialog.ecran-plein-carte")).toBeNull();
    expect(contenu.scrollTop).toBe(0);
    expect(contenu.scrollLeft).toBe(0);
    expect(connexion.commandes()).toEqual([]);
  });

  it("une interaction avant l'échéance la repousse", async () => {
    const { carte, racine } = await tablette({ retour_auto: 2 });
    await avancer(carte, 90_000);
    toucher(carte);
    await avancer(carte, 90_000);
    // 3 minutes depuis le choix, 1 min 30 depuis le dernier geste.
    expect(racine.querySelector("kf-vue-un-enfant")).not.toBeNull();
    await avancer(carte, 30_000 - 1);
    expect(racine.querySelector("kf-qui-es-tu")).toBeNull();
    await avancer(carte, 1);
    expect(racine.querySelector("kf-qui-es-tu")).not.toBeNull();
  });

  it("le clavier, la molette et le toucher comptent aussi", async () => {
    const { carte, racine } = await tablette({ retour_auto: 1 });
    for (const type of ["keydown", "wheel", "touchstart"]) {
      await avancer(carte, 50_000);
      carte.dispatchEvent(new Event(type, { bubbles: true, composed: true }));
    }
    await avancer(carte, 50_000);
    expect(racine.querySelector("kf-vue-un-enfant")).not.toBeNull();
  });

  it("au repos, aucune minuterie d'inactivité (seule celle de « maintenant »)", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    const { carte } = await monterCarte({ moi: MOI_PARENT, fauxTemps: true });
    expect(carte.inactivite.armee).toBe(false);
    expect(vi.getTimerCount()).toBe(1);
    toucher(carte);
    expect(carte.inactivite.armee).toBe(true);
    expect(vi.getTimerCount()).toBe(2);
    await avancer(carte, 2 * MINUTE_MS);
    expect(carte.inactivite.armee).toBe(false);
    expect(vi.getTimerCount()).toBe(1);
    // Rien ne se réarme tant que personne ne touche la carte.
    await avancer(carte, 60 * MINUTE_MS);
    expect(carte.inactivite.armee).toBe(false);
    expect(vi.getTimerCount()).toBe(1);
  });

  it("délai écoulé pendant que la page était cachée : retour dès qu'elle redevient visible", async () => {
    const { carte, racine } = await tablette({ retour_auto: 2 });
    let etat: DocumentVisibilityState = "hidden";
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => etat });
    document.dispatchEvent(new Event("visibilitychange"));
    // Les minuteries d'un onglet caché peuvent être retardées : le temps passe sans elles.
    vi.setSystemTime(Date.now() + 5 * MINUTE_MS);
    await stabiliserFaux(carte);
    expect(racine.querySelector("kf-vue-un-enfant")).not.toBeNull();
    etat = "visible";
    document.dispatchEvent(new Event("visibilitychange"));
    await stabiliserFaux(carte);
    expect(racine.querySelector("kf-qui-es-tu")).not.toBeNull();
  });

  it("le délai suit la configuration : 30 minutes", async () => {
    const { carte, racine } = await tablette({ retour_auto: 30 });
    await avancer(carte, 30 * MINUTE_MS - 1);
    expect(racine.querySelector("kf-vue-un-enfant")).not.toBeNull();
    await avancer(carte, 1);
    expect(racine.querySelector("kf-qui-es-tu")).not.toBeNull();
  });

  it("2 minutes par défaut ; plus de minuterie propre à l'écran partagé", async () => {
    const { carte, racine } = await tablette();
    expect(carte.inactivite.delaiMs).toBe(2 * MINUTE_MS);
    expect(carte["_ecranPartage"]["delai"]).toBeNull();
    await avancer(carte, 2 * MINUTE_MS - 1);
    expect(racine.querySelector("kf-vue-un-enfant")).not.toBeNull();
    await avancer(carte, 1);
    expect(racine.querySelector("kf-qui-es-tu")).not.toBeNull();
  });

  it("setConfig change le délai en cours de route", async () => {
    const { carte, racine } = await tablette({ retour_auto: 10 });
    await avancer(carte, 3 * MINUTE_MS);
    carte.setConfig({ type: "custom:kanban-familial-card", retour_auto: 5 });
    await avancer(carte, 2 * MINUTE_MS - 1);
    expect(racine.querySelector("kf-vue-un-enfant")).not.toBeNull();
    await avancer(carte, 1);
    expect(racine.querySelector("kf-qui-es-tu")).not.toBeNull();
  });

  it("coupé en aperçu de l'éditeur (CL10)", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    const { carte } = await monterCarte({ moi: MOI_PARENT, preview: true, fauxTemps: true, config: { retour_auto: 1 } });
    toucher(carte);
    expect(carte.inactivite.armee).toBe(false);
    // Passage en aperçu alors qu'un retour était en attente : il est coupé.
    carte.preview = false;
    await stabiliserFaux(carte);
    toucher(carte);
    expect(carte.inactivite.armee).toBe(true);
    carte.preview = true;
    await stabiliserFaux(carte);
    expect(carte.inactivite.armee).toBe(false);
    carte["_vue"] = vueGlobale();
    await avancer(carte, 10 * MINUTE_MS);
    expect(carte["_vue"]).toEqual(vueGlobale());
  });

  it("parent : retour à la vue de la configuration et à l'onglet par défaut", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    const config = { vue: "projet", projets: ["maison", "quotidien"], mode_enfants: "non", retour_auto: 1 };
    const { carte, racine } = await monterCarte({ moi: MOI_PARENT, fauxTemps: true, config, etroit: true });
    const attendue = vueDeLaCarte(carte.config, carte["_etat"]!.moi, carte["_etat"]!);
    toucher(carte);
    carte["_agir"]({ type: "vue", vue: vueGlobale() });
    carte["_agir"]({ type: "onglet-mobile", statut: "fait" });
    carte._ouvrirTicket("absent");
    await stabiliserFaux(carte);
    expect(carte["_onglet"]).toBe("fait");
    await avancer(carte, MINUTE_MS);
    expect(carte["_vue"]).toEqual(attendue);
    expect(carte["_onglet"]).toBe("en_cours");
    expect(racine.querySelector("kf-mobile")).not.toBeNull();
  });

  it("couloirs : « En pause » dépliée se replie au retour", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    const config = { mode_enfants: "oui", disposition_enfants: "couloirs", retour_auto: 1 };
    const { carte, racine } = await monterCarte({ moi: MOI_PARENT, fauxTemps: true, config });
    toucher(carte);
    const depl = racine.querySelector<HTMLButtonElement>(".deplier-pause");
    expect(depl).not.toBeNull();
    depl?.click();
    await stabiliserFaux(carte);
    expect(racine.querySelector(".replier-pause")).not.toBeNull();
    await avancer(carte, MINUTE_MS);
    expect(racine.querySelector(".replier-pause")).toBeNull();
  });

  it("« Ce n'est pas moi » puis aucune interaction : la minuterie s'éteint seule", async () => {
    const { carte, racine } = await tablette({ retour_auto: 1 });
    bouton(racine, "Ce n'est pas moi")?.click();
    await stabiliserFaux(carte);
    expect(texte(racine.querySelector("kf-qui-es-tu"))).not.toBe("");
    await avancer(carte, MINUTE_MS);
    expect(carte.inactivite.armee).toBe(false);
    expect(vi.getTimerCount()).toBe(1);
  });
});

describe("aide du sélecteur compact (couloirs sur la tablette)", () => {
  it("annonce le délai de la configuration", async () => {
    const config = { disposition_enfants: "couloirs", retour_auto: 5 };
    const { racine } = await monterCarte({ moi: MOI_ECRAN, config, enfant: ENFANT_1 });
    expect(texte(racine.querySelector(".aide-qui"))).toBe(
      "C'est Enfant 1. On revient à « personne » après 5 minutes sans toucher.",
    );
    nettoyer();
    const une = await monterCarte({ moi: MOI_ECRAN, config: { ...config, retour_auto: 1 }, enfant: ENFANT_1 });
    expect(texte(une.racine.querySelector(".aide-qui"))).toContain("après 1 minute sans toucher");
  });
});
