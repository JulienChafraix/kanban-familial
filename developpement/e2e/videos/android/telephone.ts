/**
 * Le téléphone Android de Claire dans la prise des étoiles à vérifier (lot
 * P4-b, complément du 11/12/2026).
 *
 * `preparerAndroid()` trouve l'émulateur dédié (AVD « kanban-video »),
 * vérifie qu'il joint bien la HA jetable, y connecte l'app Companion avec le
 * compte de Claire, puis rend un `TelephoneAndroid` : de quoi filmer son
 * écran (`adb shell screenrecord`) pendant la prise de la tablette, attendre
 * la vraie notification « À vérifier », ouvrir le volet et toucher Valider.
 *
 * Synchronisation : tout part du même processus Node que la prise de la
 * tablette. L'annonce de screenrecord (sortie --verbose) ne donne qu'une
 * heure de début approchée : elle arrive avec un retard variable (tampon de
 * la sortie, émulateur lent). Le film porte donc deux repères visibles,
 * datés par Node : l'heure de la barre d'état (mode démonstration) change
 * juste après le début et juste avant la fin, hors des plans montés.
 * prises.py retrouve les images où la zone de l'horloge change et en tire
 * l'heure exacte de la première image (et l'éventuelle dérive de l'horloge
 * du film) : la même horloge que les repères et les images de la tablette
 * (prise.ts).
 *
 * Toute erreur ici renvoie au repli : la prise garde le téléphone Playwright
 * et la carte du texte réel de la notification.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import type { ChildProcess } from "node:child_process";
import { Appareil, NOM_AVD, patienter, trouverEmulateur } from "./adb.ts";
import { COMPANION, connecterCompanion, connexionDirecte, photographier } from "./companion.ts";
import { centre, lireEcran, toucherNoeud, trouver, type Noeud } from "./ecran.ts";

/** L'adresse de la HA jetable vue de l'émulateur : la boucle locale de l'hôte. */
export const URL_EMULATEUR = process.env.KF_URL_EMULATEUR ?? "http://10.0.2.2:8123";
/** Définition du téléphone (comme le téléphone Playwright, prise.ts). */
export const LARGEUR = 780;
export const HAUTEUR = 1688;
const FICHIER_DISTANT = "/data/local/tmp/kf-prise.mp4";
const LOCALES = { fr: "fr-FR", en: "en-GB" } as const;
/**
 * La zone de l'horloge de la barre d'état (pixels de l'écran filmé) : celle
 * où prises.py cherche les repères visibles (« 10:15 » occupe x 32 à 103,
 * y 12 à 35 à 320 dpi). Les icônes des notifications commencent plus à
 * droite.
 */
export const ZONE_HORLOGE = { x: 24, y: 6, largeur: 88, hauteur: 40 } as const;
/** Les heures affichées : pendant les plans, puis aux deux repères visibles. */
const HEURES = { prise: "1015", debut: "1016", fin: "1017" } as const;
const DEMO = "am broadcast -a com.android.systemui.demo -e command";
/**
 * L'appui sur « Valider » (ms) : assez long pour que l'effet d'appui soit à
 * l'écran avant que le doigt se lève (l'émulateur de la CI, rendu en
 * logiciel, l'affiche jusqu'à une demi-seconde après le toucher ; l'action
 * part au lever). Le délai d'appui long est relevé pendant la prise
 * (DELAI_APPUI_LONG), sinon le volet ouvrirait les réglages de la
 * notification.
 */
export const DUREE_APPUI = 700;
const DELAI_APPUI_LONG = 1500;

export interface NotificationAndroid {
  titre: string;
  message: string;
}

/** Lit dans `dumpsys notification --noredact` la notification « À vérifier » du Kanban. */
export function lireNotification(sortie: string, paquet = COMPANION.paquet): NotificationAndroid | null {
  for (const bloc of sortie.split("NotificationRecord(").slice(1)) {
    const entete = bloc.split("\n", 1)[0] ?? "";
    if (!entete.includes(`pkg=${paquet}`) || !/tag=kanban_familial_verification_/.test(entete)) continue;
    // « String » ou « SpannableString » (l'app Companion) selon l'émetteur.
    const champ = (nom: string) =>
      new RegExp(`android\\.${nom}=\\w*String \\((.*)\\)\\s*$`, "m").exec(bloc)?.[1];
    const titre = champ("title");
    const message = champ("bigText") ?? champ("text");
    if (titre && message) return { titre, message };
  }
  return null;
}

/** Une notification du volet, lue dans `dumpsys notification`. */
export interface Enregistrement {
  cle: string;
  paquet: string;
  etiquette: string;
}

/** Les notifications présentes (clé, paquet, étiquette), dans `dumpsys notification`. */
export function enregistrements(sortie: string): Enregistrement[] {
  const resultat: Enregistrement[] = [];
  for (const ligne of sortie.split("\n")) {
    if (!ligne.includes("NotificationRecord(")) continue;
    const cle = /\skey=(\S+?): Notification\(/.exec(ligne)?.[1];
    if (!cle) continue;
    resultat.push({
      cle,
      paquet: /pkg=(\S+)/.exec(ligne)?.[1] ?? "?",
      etiquette: /\stag=(\S+)/.exec(ligne)?.[1] ?? "null",
    });
  }
  return resultat;
}

/**
 * Les notifications à masquer avant la prise : toutes, sauf celles du
 * Kanban (étiquettes « kanban_familial_… » et « group_kanban_familial » de
 * l'app Companion). La console
 * série d'une image « userdebug », un téléchargement de langue ou la
 * connexion directe de l'app n'ont rien à faire dans le volet filmé.
 */
export function aMasquer(sortie: string, paquet = COMPANION.paquet): string[] {
  return enregistrements(sortie)
    // « group_kanban_familial » : le résumé du groupe. Le mettre en sommeil
    // y mettrait aussi ses notifications.
    .filter((e) => !(e.paquet === paquet && e.etiquette.includes("kanban_familial")))
    .map((e) => e.cle);
}

/**
 * Le bouton d'action à toucher dans le volet : celui dont le libellé est
 * `libelle` (« Valider », reçu par le téléphone d'essai) ; sinon, le premier
 * bouton de la ligne de notification qui parle du Kanban, jamais celui d'une
 * autre notification.
 */
export function boutonAction(noeuds: Noeud[], libelle: string | undefined): Noeud | null {
  const boutons = noeuds.filter((n) => /:id\/action\d$/.test(n.id));
  const exact = libelle ? boutons.find((n) => n.texte.trim() === libelle.trim()) : undefined;
  if (exact) return exact;
  const dedans = (n: Noeud, cadre: Noeud) =>
    n.bornes[0] >= cadre.bornes[0] &&
    n.bornes[1] >= cadre.bornes[1] &&
    n.bornes[2] <= cadre.bornes[2] &&
    n.bornes[3] <= cadre.bornes[3];
  const lignes = noeuds
    .filter((n) => n.id.endsWith(":id/expandableNotificationRow"))
    .filter((ligne) => noeuds.some((n) => /Kanban/.test(n.texte) && dedans(n, ligne)));
  return boutons.find((b) => lignes.some((ligne) => dedans(b, ligne))) ?? null;
}

/**
 * Les notifications qu'on peut effacer dans `dumpsys notification` (ni
 * permanentes, ni de service), par paquet.
 */
export function effacables(sortie: string): string[] {
  return sortie
    .split("\n")
    .filter((l) => l.includes("NotificationRecord(") && l.includes("flags="))
    .filter((l) => !/flags=[^ ]*(ONGOING_EVENT|NO_CLEAR|FOREGROUND_SERVICE)/.test(l))
    .map((l) => /pkg=(\S+)/.exec(l)?.[1] ?? "?");
}

/** L'écran du téléphone filmé par screenrecord, comme un écran de prise (prise.ts). */
export class FilmAndroid {
  readonly ecran = "telephone" as const;
  private readonly appareil: Appareil;
  private processus: ChildProcess | null = null;
  private dossier = "";
  private debut = 0;
  /** Les heures (Node) des repères visibles : l'horloge qui change. */
  private readonly marques: number[] = [];

  constructor(appareil: Appareil) {
    this.appareil = appareil;
  }

  async demarrer(dossier: string): Promise<void> {
    this.dossier = dossier;
    mkdirSync(dossier, { recursive: true });
    await this.appareil.shell(`rm -f ${FICHIER_DISTANT}`).catch(() => undefined);
    // Le transit d'une commande adb (aller simple, environ la moitié d'un
    // aller-retour) : l'annonce de screenrecord arrive avec ce retard.
    const t0 = Date.now();
    await this.appareil.shell("true");
    const transit = (Date.now() - t0) / 2;
    const processus = this.appareil.lancer(
      `screenrecord --verbose --size ${LARGEUR}x${HAUTEUR} --bit-rate 16000000 ${FICHIER_DISTANT}`,
    );
    this.processus = processus;
    this.debut = await new Promise<number>((resoudre, rejeter) => {
      const minuterie = setTimeout(() => rejeter(new Error("screenrecord ne démarre pas")), 15000);
      let tampon = "";
      processus.stdout?.on("data", (d: Buffer) => {
        tampon += d.toString("utf-8");
        // « Content area is … » : l'encodeur tourne, la première image suit.
        if (/Content area is|Time limit/i.test(tampon)) {
          clearTimeout(minuterie);
          resoudre(Date.now() - transit);
        }
      });
      processus.on("close", () => {
        clearTimeout(minuterie);
        rejeter(new Error(`screenrecord s'est arrêté : ${tampon.trim().slice(0, 200)}`));
      });
    });
    // Premier repère visible, une fois l'encodeur lancé : l'heure change.
    await patienter(700);
    this.marques.push(await this.marquer(HEURES.debut));
  }

  /**
   * Change l'heure de la barre d'état et rend l'heure (Node) du changement :
   * celle où `am broadcast` annonce que le récepteur de SystemUI a fini (le
   * texte de l'horloge est alors changé ; il est à l'écran à l'image
   * suivante). L'aller simple de cette annonce et le délai d'une image se
   * compensent à peu près.
   */
  private marquer(heure: string): Promise<number> {
    return new Promise((resoudre) => {
      const processus = this.appareil.lancer(`${DEMO} clock -e hhmm ${heure}`);
      let tampon = "";
      let fait = false;
      const finir = () => {
        if (fait) return;
        fait = true;
        resoudre(Date.now());
      };
      processus.stdout?.on("data", (d: Buffer) => {
        tampon += d.toString("utf-8");
        if (/Broadcast completed/i.test(tampon)) finir();
      });
      processus.on("close", finir);
      processus.on("error", finir);
    });
  }

  async arreter(): Promise<string> {
    const processus = this.processus;
    this.processus = null;
    const fini = new Promise<void>((r) => {
      if (!processus || processus.exitCode !== null) r();
      else processus.once("close", () => r());
    });
    // Second repère visible (après la fin des plans), puis le temps d'une
    // image ou deux.
    this.marques.push(await this.marquer(HEURES.fin));
    await patienter(500);
    // SIGINT : screenrecord termine proprement le MP4.
    await this.appareil.shell("pkill -INT screenrecord").catch(() => undefined);
    const fin = Date.now();
    await Promise.race([fini, patienter(15000)]);
    await patienter(500);
    const local = join(this.dossier, "ecran.mp4");
    await this.appareil.recuperer(FICHIER_DISTANT, local);
    await this.appareil.shell(`rm -f ${FICHIER_DISTANT}`).catch(() => undefined);
    writeFileSync(
      join(this.dossier, "index.json"),
      JSON.stringify(
        {
          ecran: this.ecran,
          largeur: LARGEUR,
          hauteur: HAUTEUR,
          debut: this.debut,
          fin,
          video: "ecran.mp4",
          source: "android",
          marques: this.marques,
          zone_marques: ZONE_HORLOGE,
        },
        null,
        1,
      ),
    );
    return `${this.ecran} (Android) ${((fin - this.debut) / 1000).toFixed(1)} s`;
  }
}

/** Le téléphone Android, connecté à la HA jetable. */
export class TelephoneAndroid {
  readonly appareil: Appareil;
  readonly langue: "fr" | "en";
  /** Les notifications mises en sommeil pour la prise (réveillées après). */
  private readonly masquees = new Set<string>();
  /** Le délai d'appui long d'avant la prise (rétabli après). */
  private appuiLong = "";

  constructor(appareil: Appareil, langue: "fr" | "en") {
    this.appareil = appareil;
    this.langue = langue;
  }

  /**
   * Juste avant la prise : langue de la vidéo, barre d'état fixe (mode
   * démonstration d'Android), touchers visibles, volet vidé, app ouverte sur
   * le Kanban.
   */
  async preparerPrise(): Promise<void> {
    const a = this.appareil;
    await a.shell(`cmd locale set-device-locale ${LOCALES[this.langue]}`).catch(() => undefined);
    // La connexion directe de l'app garde le texte de sa notification
    // (« Connected to Home Assistant ») dans la langue de son lancement :
    // l'app est relancée dans la langue de la vidéo.
    await a.shell(`am force-stop ${COMPANION.paquet}`).catch(() => undefined);
    await patienter(1000);
    await a.shell(`am start -W -a android.intent.action.VIEW -d homeassistant://navigate/kanban-familial ${COMPANION.paquet}`).catch(() => "");
    const ouverte = Date.now();
    while (!(await connexionDirecte(a))) {
      if (Date.now() - ouverte > 60000) throw new Error("connexion directe fermée après la relance de l'app");
      await patienter(1500);
    }
    await a.shell("settings put system show_touches 1");
    this.appuiLong = (await a.shell("settings get secure long_press_timeout").catch(() => "")).trim();
    await a.shell(`settings put secure long_press_timeout ${DELAI_APPUI_LONG}`);
    await a.shell("settings put global sysui_demo_allowed 1");
    const demo = (commande: string) => a.shell(`${DEMO} ${commande}`).catch(() => undefined);
    await demo("enter");
    await demo(`clock -e hhmm ${HEURES.prise}`);
    await demo("battery -e level 100 -e plugged false");
    // « fully » : réseau validé, sans le « ! » de l'icône Wi-Fi.
    await demo("network -e wifi show -e level 4 -e fully true -e mobile hide");
    await demo("notifications -e visible true");
    // Vider le volet : tout ce qu'on peut effacer (la connexion directe et
    // les services de l'app restent, ils sont permanents). Des notifications
    // des prises précédentes arrivent parfois en retard : on recommence
    // tant qu'il en reste.
    for (let essai = 0; essai < 4; essai++) {
      await a.shell("cmd statusbar expand-notifications");
      await patienter(2000);
      const effacer = trouver(await lireEcran(a), /^(Clear all|Tout effacer|Tout supprimer)$/i);
      if (effacer) await toucherNoeud(a, effacer);
      await patienter(1000);
      await a.shell("cmd statusbar collapse");
      await patienter(1500);
      const reste = effacables(await a.shell("dumpsys notification").catch(() => ""));
      if (reste.length === 0) break;
    }
    // Ce qui ne s'efface pas (console série, téléchargement de la langue,
    // connexion directe de l'app) est mis en sommeil pour une heure : le
    // volet ne montrera que la notification du Kanban.
    await this.masquerLesAutres();
    // Le panneau du Kanban dans l'app, au premier plan et chargé. Un toucher
    // perdu (la notification « clavier physique » de l'émulateur, par
    // exemple) peut avoir ouvert les Réglages : on les ferme et on recommence.
    for (let essai = 0; essai < 3; essai++) {
      await a.touche("KEYCODE_HOME").catch(() => undefined);
      await a.shell("am force-stop com.android.settings").catch(() => undefined);
      await a.shell(`am start -a android.intent.action.VIEW -d homeassistant://navigate/kanban-familial ${COMPANION.paquet}`);
      await patienter(3000);
      if (!(await this.auPremierPlan())) continue;
      const fin = Date.now() + 30000;
      while (Date.now() < fin) {
        const noeuds = await lireEcran(a).catch(() => []);
        if (noeuds.some((n) => n.classe.endsWith("WebView") && /Kanban/i.test(n.texte))) {
          await patienter(2000);
          // L'app relancée publie encore (mise à jour des capteurs) : une
          // dernière fois, juste avant le film.
          await this.masquerLesAutres();
          return;
        }
        await patienter(1000);
      }
    }
    throw new Error("le panneau du Kanban n'est pas affiché dans l'app");
  }

  /** Met en sommeil (une heure) toutes les notifications, sauf celles du Kanban. */
  async masquerLesAutres(): Promise<void> {
    for (let essai = 0; essai < 3; essai++) {
      const cles = aMasquer(await this.appareil.shell("dumpsys notification").catch(() => ""));
      if (cles.length === 0) return;
      for (const cle of cles) {
        // Le shell attache un écouteur à chaque commande ; il manque parfois
        // son délai (« could not bind a listener ») : un nouvel essai suit.
        await this.appareil.shell(`cmd notification snooze --for 3600000 '${cle.replace(/'/g, "")}'`).catch(() => undefined);
        this.masquees.add(cle);
      }
      await patienter(800);
    }
    const restent = aMasquer(await this.appareil.shell("dumpsys notification").catch(() => ""));
    if (restent.length) console.warn(`Android : notifications encore dans le volet : ${restent.join(", ")}`);
  }

  /** L'app Companion est-elle l'activité au premier plan ? */
  async auPremierPlan(): Promise<boolean> {
    const sortie = await this.appareil.shell("dumpsys activity activities").catch(() => "");
    const haut = /topResumedActivity=ActivityRecord\{\S+ \S+ ([^/\s]+)\//.exec(sortie)?.[1];
    return haut === COMPANION.paquet;
  }

  enregistreur(): FilmAndroid {
    return new FilmAndroid(this.appareil);
  }

  /** La notification « À vérifier » du Kanban, une fois affichée (ou null). */
  async attendreNotification(delai = 15000): Promise<NotificationAndroid | null> {
    const fin = Date.now() + delai;
    while (Date.now() < fin) {
      const sortie = await this.appareil.shell("dumpsys notification --noredact").catch(() => "");
      const recue = lireNotification(sortie);
      if (recue) return recue;
      await patienter(300);
    }
    return null;
  }

  /** Ouvre le volet des notifications d'un geste du doigt, depuis le haut. */
  async ouvrirVolet(): Promise<void> {
    await this.appareil.glisser(LARGEUR / 2, 8, LARGEUR / 2, Math.round(HAUTEUR * 0.62), 650);
    await patienter(900);
  }

  /**
   * Le bouton d'action de la notification (« Valider » / “Approve”), le
   * volet ouvert : on le cherche avant de le toucher, pour que le toucher
   * suive le repère sans le délai d'UI Automator.
   */
  async trouverAction(libelle: string | undefined): Promise<Noeud | null> {
    for (let essai = 0; essai < 3; essai++) {
      const noeuds = await lireEcran(this.appareil);
      const bouton = boutonAction(noeuds, libelle);
      if (bouton) return bouton;
      const volet = noeuds.some((n) => n.paquet === "com.android.systemui" && n.id.includes("notification"));
      if (!volet) {
        // Le geste n'a pas ouvert le volet (émulateur lent) : par la commande.
        await this.appareil.shell("cmd statusbar expand-notifications").catch(() => undefined);
      } else {
        // Notification repliée : on la déplie.
        const deplier = noeuds.find(
          (n) => n.id.endsWith(":id/expand_button") && /Expand|Développer|Déplier/i.test(n.description),
        );
        if (deplier) await toucherNoeud(this.appareil, deplier);
      }
      await patienter(900);
    }
    await photographier(this.appareil, "bouton-introuvable");
    return null;
  }

  /** Appuie sur le bouton trouvé, de façon visible ; faux s'il n'y en a pas. */
  async toucherAction(bouton: Noeud | null): Promise<boolean> {
    if (!bouton) return false;
    const [x, y] = centre(bouton);
    await this.appareil.appuyer(x, y, DUREE_APPUI);
    return true;
  }

  async fermerVolet(): Promise<void> {
    await this.appareil.shell("cmd statusbar collapse").catch(() => undefined);
  }

  /** Après la prise : touchers, barre d'état et notifications ordinaires. */
  async terminer(): Promise<void> {
    for (const cle of this.masquees) {
      await this.appareil.shell(`cmd notification unsnooze '${cle.replace(/'/g, "")}'`).catch(() => undefined);
    }
    this.masquees.clear();
    // « null » : jamais réglé, la valeur par défaut (400 ms).
    const appuiLong = /^\d+$/.test(this.appuiLong) ? this.appuiLong : "400";
    await this.appareil.shell(`settings put secure long_press_timeout ${appuiLong}`).catch(() => undefined);
    await this.appareil.shell("settings put system show_touches 0").catch(() => undefined);
    await this.appareil.shell(`${DEMO} exit`).catch(() => undefined);
  }
}

/**
 * Vérifie, depuis l'émulateur, que le serveur de URL_EMULATEUR est bien la HA
 * jetable : il doit accepter le jeton longue durée de Claire, que seule
 * cette HA a pu émettre. Échoue sinon.
 */
export async function verifierCible(appareil: Appareil, jeton: string): Promise<void> {
  const url = new URL(URL_EMULATEUR);
  const requete = `GET /api/ HTTP/1.0\\r\\nHost: ${url.host}\\r\\nAuthorization: Bearer ${jeton}\\r\\n\\r\\n`;
  const reponse = await appareil.shell(
    `printf '${requete}' | nc -w 5 ${url.hostname} ${url.port || "80"} | head -n 1`,
    20000,
  );
  if (!/^HTTP\/1\.[01] 200/.test(reponse.trim())) {
    throw new Error(`l'émulateur ne joint pas la HA jetable à ${URL_EMULATEUR} (réponse : ${reponse.trim().slice(0, 60) || "aucune"})`);
  }
}

export interface OptionsAndroid {
  langue: "fr" | "en";
  identifiant: string;
  motDePasse: string;
  jeton: string;
}

/**
 * L'émulateur dédié, connecté à la HA jetable avec le compte de Claire ; ou
 * la raison du repli. VIDEO_ANDROID=0 le désactive.
 */
export async function preparerAndroid(
  options: OptionsAndroid,
): Promise<{ telephone: TelephoneAndroid } | { raison: string }> {
  if (process.env.VIDEO_ANDROID === "0") return { raison: "désactivé (VIDEO_ANDROID=0)" };
  let appareil: Appareil | null;
  try {
    appareil = await trouverEmulateur();
  } catch (erreur) {
    return { raison: `serveur adb injoignable (${String(erreur).slice(0, 160)})` };
  }
  if (!appareil) return { raison: `aucun émulateur « ${NOM_AVD} » en ligne` };
  try {
    await appareil.demarre();
    await verifierCible(appareil, options.jeton);
    await connecterCompanion(appareil, {
      url: URL_EMULATEUR,
      identifiant: options.identifiant,
      motDePasse: options.motDePasse,
    });
    if (!(await connexionDirecte(appareil))) throw new Error("connexion directe fermée");
    return { telephone: new TelephoneAndroid(appareil, options.langue) };
  } catch (erreur) {
    await photographier(appareil, "echec");
    return { raison: String(erreur instanceof Error ? erreur.message : erreur).slice(0, 300) };
  }
}
