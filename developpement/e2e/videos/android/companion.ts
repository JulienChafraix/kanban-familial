/**
 * L'app Companion de Home Assistant sur l'émulateur Android (lot P4-b,
 * complément du 11/12/2026).
 *
 * - `apkCompanion()` : l'APK officiel, variante « minimal » (sans services
 *   Google : les notifications passent par sa connexion directe au serveur),
 *   version épinglée, téléchargé une fois depuis la release GitHub de
 *   home-assistant/android, et refusé si sa somme SHA-256 ne correspond pas ;
 * - `connecterCompanion()` : installe l'app (données effacées), accorde ses
 *   permissions, puis passe ses écrans de connexion par UI Automator : adresse
 *   du serveur, page de connexion de HA (compte de Claire), nom de
 *   l'appareil, niveau de sécurité, notifications. L'app s'enregistre alors
 *   elle-même par mobile_app pour Claire : c'est le vrai chemin des
 *   notifications du Kanban vers les téléphones des parents.
 *
 * Les écrans de connexion sont passés en anglais (en-US), quelle que soit la
 * langue de la vidéo : un seul jeu de textes à reconnaître. La langue de la
 * vidéo est mise juste avant la prise (telephone.ts).
 *
 * C'est la partie fragile : chaque écran inconnu est photographié dans
 * test-results-videos/android/ (diagnostic), et un échec renvoie au repli
 * (la carte du texte réel de la notification).
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { patienter, type Appareil } from "./adb.ts";
import { lireEcran, toucherNoeud, trouver, type Noeud } from "./ecran.ts";

/** L'APK épinglé (release GitHub ; taille et somme publiées par GitHub, vérifiées ici). */
export const COMPANION = {
  version: "2026.11.1",
  fichier: "app-minimal-release.apk",
  sha256: "28abf486cd489ae796c3b4072b2af42b3efdfd149cf82643e92f5ff7656e0215",
  taille: 55052939,
  paquet: "io.homeassistant.companion.android.minimal",
} as const;

export const URL_APK = `https://github.com/home-assistant/android/releases/download/${COMPANION.version}/${COMPANION.fichier}`;

const ICI = dirname(fileURLToPath(import.meta.url));
/** Cache de l'APK (ignoré par git). */
export const DOSSIER_CACHE = join(ICI, "..", "..", ".android");
/** Photos des écrans inconnus (déposées avec le diagnostic, après la purge). */
export const DOSSIER_DIAGNOSTIC = join(ICI, "..", "..", "test-results-videos", "android");

/** L'activité de lancement de l'app. */
const ACTIVITE_LANCEMENT = "io.homeassistant.companion.android.launch.LaunchActivity";

/** Les permissions accordées avant le premier lancement. */
const PERMISSIONS = ["POST_NOTIFICATIONS", "ACCESS_LOCAL_NETWORK", "NEARBY_WIFI_DEVICES"];

/** Le titre d'une page du tableau de bord : « Overview – Home Assistant ». */
export const RE_TABLEAU = /^\S.*\s[–—·|-]\s+Home Assistant$/;

export function sha256(donnees: Buffer): string {
  return createHash("sha256").update(donnees).digest("hex");
}

/** L'APK épinglé, téléchargé au besoin ; rend son chemin local. */
export async function apkCompanion(): Promise<string> {
  const chemin = join(DOSSIER_CACHE, `companion-${COMPANION.version}-${COMPANION.fichier}`);
  if (existsSync(chemin) && sha256(readFileSync(chemin)) === COMPANION.sha256) return chemin;
  const reponse = await fetch(URL_APK, { redirect: "follow", signal: AbortSignal.timeout(180000) });
  if (!reponse.ok) throw new Error(`APK Companion : HTTP ${reponse.status}`);
  const donnees = Buffer.from(await reponse.arrayBuffer());
  // La taille d'abord : un fichier tronqué ou une autre variante se voit
  // sans calculer la somme.
  if (donnees.length !== COMPANION.taille) {
    throw new Error(`APK Companion : ${donnees.length} octets au lieu de ${COMPANION.taille}, fichier refusé`);
  }
  const somme = sha256(donnees);
  if (somme !== COMPANION.sha256) {
    throw new Error(`APK Companion : somme SHA-256 inattendue (${somme}), fichier refusé`);
  }
  mkdirSync(DOSSIER_CACHE, { recursive: true });
  writeFileSync(chemin, donnees);
  return chemin;
}

/** Installe l'app, ou efface ses données si elle l'est déjà. */
export async function installerCompanion(appareil: Appareil): Promise<void> {
  const deja = (await appareil.shell(`pm list packages ${COMPANION.paquet}`)).includes(COMPANION.paquet);
  const version = deja
    ? /versionName=(\S+)/.exec(await appareil.shell(`dumpsys package ${COMPANION.paquet}`))?.[1]
    : undefined;
  // versionName : « 2026.11.1-minimal ». Une autre version est désinstallée.
  if (deja && !version?.startsWith(`${COMPANION.version}-`)) {
    await appareil.shell(`pm uninstall ${COMPANION.paquet}`);
  }
  if (version?.startsWith(`${COMPANION.version}-`)) {
    // Données effacées : l'app repart de son premier écran.
    await appareil.shell(`pm clear ${COMPANION.paquet}`);
  } else {
    await appareil.installer(await apkCompanion());
  }
  for (const p of PERMISSIONS) {
    await appareil.shell(`pm grant ${COMPANION.paquet} android.permission.${p}`).catch(() => undefined);
  }
  // Pas d'économie de batterie : la connexion directe reste ouverte.
  await appareil.shell(`dumpsys deviceidle whitelist +${COMPANION.paquet}`).catch(() => undefined);
}

export interface Connexion {
  /** Adresse du serveur vue de l'émulateur (http://10.0.2.2:8123). */
  url: string;
  identifiant: string;
  motDePasse: string;
  /** Délai total des écrans de connexion (ms). */
  delai?: number;
}

/** Photographie l'écran (diagnostic d'un écran inconnu ou d'un échec). */
export async function photographier(appareil: Appareil, nom: string): Promise<void> {
  try {
    mkdirSync(DOSSIER_DIAGNOSTIC, { recursive: true });
    writeFileSync(join(DOSSIER_DIAGNOSTIC, `${nom}.png`), await appareil.execOut("screencap -p"));
  } catch {
    // Diagnostic seulement.
  }
}

function resume(noeuds: Noeud[]): string {
  return noeuds
    .map((n) => n.texte || n.description)
    .filter(Boolean)
    .slice(0, 6)
    .join(" | ")
    .slice(0, 200);
}

/** Écran allumé, déverrouillé, volet fermé, sur l'écran d'accueil. */
export async function preparerEcran(appareil: Appareil): Promise<void> {
  await appareil.touche("KEYCODE_WAKEUP").catch(() => undefined);
  await appareil.shell("wm dismiss-keyguard").catch(() => undefined);
  await appareil.shell("svc power stayon true").catch(() => undefined);
  await appareil.shell("settings put system screen_off_timeout 1800000").catch(() => undefined);
  // Clavier physique (AVD) : pas de clavier à l'écran sur les champs.
  await appareil.shell("settings put secure show_ime_with_hard_keyboard 0").catch(() => undefined);
  await appareil.shell("cmd statusbar collapse").catch(() => undefined);
  await appareil.touche("KEYCODE_HOME").catch(() => undefined);
}

/** La connexion directe de l'app (notification permanente « Websocket ») est ouverte. */
export async function connexionDirecte(appareil: Appareil): Promise<boolean> {
  const sortie = await appareil.shell("dumpsys notification").catch(() => "");
  return sortie
    .split("NotificationRecord(")
    .some((bloc) => bloc.includes(`pkg=${COMPANION.paquet}`) && /channel=Websocket\b/.test(bloc));
}

/**
 * Passe les écrans de connexion de l'app, jusqu'au tableau de bord de HA,
 * puis attend la connexion directe (notifications). Échoue sinon.
 */
export async function connecterCompanion(appareil: Appareil, connexion: Connexion): Promise<void> {
  // Écrans de connexion en anglais, quelle que soit la langue de la vidéo.
  await appareil.shell("cmd locale set-device-locale en-US").catch(() => undefined);
  await preparerEcran(appareil);
  await installerCompanion(appareil);
  const lancer = () =>
    appareil.shell(`am start -W -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n ${COMPANION.paquet}/${ACTIVITE_LANCEMENT}`).catch(() => "");
  await patienter(1000);
  await lancer();

  const fait = new Set<string>();
  const fin = Date.now() + (connexion.delai ?? 180000);
  let inconnus = 0;
  let absente = 0;
  while (Date.now() < fin) {
    await patienter(1200);
    const noeuds = await lireEcran(appareil);
    const app = noeuds.filter((n) => n.paquet === COMPANION.paquet);
    // L'app n'est pas au premier plan (lancement perdu) : on la relance.
    const systeme = noeuds.some((n) => n.paquet.includes("permissioncontroller"));
    absente = app.length || systeme ? 0 : absente + 1;
    if (absente >= 3) {
      absente = 0;
      await lancer();
      continue;
    }
    // Le volet ouvert par-dessus l'app (une notification arrivée) : on le ferme.
    if (noeuds.length && !app.length && noeuds.some((n) => n.paquet === "com.android.systemui" && n.id.endsWith(":id/expandableNotificationRow"))) {
      await appareil.shell("cmd statusbar collapse").catch(() => undefined);
      continue;
    }
    const toucher = async (motif: RegExp, etape: string, filtre?: (n: Noeud) => boolean) => {
      const n = trouver(noeuds, motif, filtre);
      if (!n) return false;
      await toucherNoeud(appareil, n);
      fait.add(etape);
      return true;
    };

    // Une demande de permission du système : on accepte, sauf la position.
    const accepter = noeuds.find((n) => n.id.endsWith(":id/permission_allow_button"));
    if (accepter) {
      const message = noeuds.find((n) => n.id.endsWith(":id/permission_message"))?.texte ?? "";
      const refuser = noeuds.find((n) => /permission_deny(_and_dont_ask_again)?_button$/.test(n.id));
      await toucherNoeud(appareil, /location/i.test(message) && refuser ? refuser : accepter);
      continue;
    }
    if (await toucher(/^Connect to my Home Assistant server$/i, "accueil")) continue;
    if (await toucher(/enter (the )?address manually|^Enter manually$/i, "manuel")) continue;
    if (trouver(app, /^What is your Home Assistant address\?$/i)) {
      if (fait.has("adresse")) {
        // Adresse refusée (serveur injoignable) : on n'insiste pas.
        await photographier(appareil, "adresse-refusee");
        throw new Error(`adresse refusée par l'app : ${resume(app)}`);
      }
      const champ = app.find((n) => n.classe.endsWith("EditText"));
      if (!champ) continue;
      await toucherNoeud(appareil, champ);
      const effacer = trouver(app, /^Clear text$/i);
      if (effacer) await toucherNoeud(appareil, effacer);
      await appareil.taper(connexion.url);
      await appareil.touche(66); // Entrée : se connecter
      fait.add("adresse");
      continue;
    }
    if (trouver(app, /^How would you like to name this device\?$/i)) {
      if (await toucher(/^Save$/i, "appareil")) continue;
    }
    if (await toucher(/^Got it$/i, "local")) continue;
    if (trouver(app, /^Let us help secure your remote connection$/i)) {
      if (!fait.has("securite")) {
        await toucher(/^Less secure: /i, "securite");
        continue;
      }
      if (await toucher(/^Next$/i, "securite-suivant")) continue;
    }
    if (await toucher(/^Allow notifications$/i, "notifications")) continue;

    // La page de connexion de HA, dans la vue web de l'app.
    const web = app.find((n) => n.classe.endsWith("WebView"));
    const tableau = app.some((n) => n.classe.endsWith("WebView") && RE_TABLEAU.test(n.texte));
    if (web && fait.has("adresse") && !fait.has("connexion")) {
      if (tableau) {
        // Déjà connectée (page du tableau de bord).
        fait.add("connexion");
      } else {
        await patienter(1500);
        const page = await lireEcran(appareil);
        const nom = trouver(page, /^Username$/i, (n) => n.classe.endsWith("EditText"));
        if (nom) await toucherNoeud(appareil, nom);
        await appareil.taper(connexion.identifiant);
        await appareil.touche(61); // Tab : le mot de passe
        await appareil.taper(connexion.motDePasse);
        await appareil.touche(66); // Entrée : se connecter
        fait.add("connexion");
        continue;
      }
    }
    // Fin : le tableau de bord de HA (titre « … – Home Assistant »).
    if (tableau) break;

    inconnus += 1;
    if (inconnus % 5 === 0) await photographier(appareil, `ecran-inconnu-${inconnus}`);
  }
  if (Date.now() >= fin) {
    await photographier(appareil, "connexion-delai");
    throw new Error(`connexion de l'app : délai dépassé (étapes : ${[...fait].join(", ") || "aucune"})`);
  }

  // La connexion directe (notifications) : quelques secondes après le
  // tableau de bord.
  // Sur un émulateur lent (CI), elle tarde parfois : l'app est alors
  // relancée, ce qui redémarre son service de connexion.
  const debut = Date.now();
  const relances = [25000, 55000];
  while (Date.now() - debut < 90000) {
    if (await connexionDirecte(appareil)) return;
    if (relances.length && Date.now() - debut >= (relances[0] ?? 0)) {
      relances.shift();
      await appareil.shell(`am force-stop ${COMPANION.paquet}`).catch(() => undefined);
      await patienter(1000);
      await lancer();
    }
    await patienter(1500);
  }
  await photographier(appareil, "sans-connexion-directe");
  throw new Error("l'app est connectée, mais sa connexion directe (notifications) ne s'ouvre pas");
}
