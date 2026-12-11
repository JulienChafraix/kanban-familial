/**
 * Crée l'AVD dédié aux vidéos (lot P4-b, complément du 11/12/2026).
 *
 *   node developpement/e2e/videos/android/avd.ts [--image system-images;android-37.0;google_apis_playstore;x86_64]
 *
 * Un AVD « kanban-video » (KF_AVD pour un autre nom) : un téléphone de
 * 780×1688 en densité 320, soit 390×844 dp, comme le téléphone des prises
 * Playwright. Les fichiers sont écrits à la main (avdmanager demande Java 17) :
 * <AVD>/kanban-video.ini et <AVD>/kanban-video.avd/config.ini, où <AVD> est
 * ANDROID_AVD_HOME, sinon ~/.android/avd.
 *
 * Le script ne touche à aucun autre AVD : il refuse un nom déjà pris par un
 * AVD qu'il n'a pas créé, et n'installe rien dans le SDK (l'image système
 * doit déjà y être). Il marche sous Windows, Linux et macOS.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export const NOM_AVD = process.env.KF_AVD ?? "kanban-video";
/** Le marqueur posé dans config.ini : l'AVD a été créé par ce script. */
const MARQUEUR = "kf.video=1";
const IMAGE_PAR_DEFAUT = "system-images;android-37.0;google_apis_playstore;x86_64";

export function dossierAvd(): string {
  return process.env.ANDROID_AVD_HOME ?? join(homedir(), ".android", "avd");
}

export function dossierSdk(): string {
  const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT;
  if (!sdk) throw new Error("ANDROID_HOME n'est pas défini (dossier du SDK Android).");
  return sdk;
}

/** Le contenu de config.ini de l'AVD, pour une image système donnée. */
export function configAvd(image: string, nom = NOM_AVD): string {
  const [, plateforme, tag, abi] = image.split(";");
  if (!plateforme || !tag || !abi) throw new Error(`Image système illisible : ${image}`);
  const playstore = tag.includes("playstore");
  const lignes = [
    `AvdId=${nom}`,
    `avd.ini.displayname=${nom}`,
    "avd.ini.encoding=UTF-8",
    MARQUEUR,
    `PlayStore.enabled=${playstore}`,
    `abi.type=${abi}`,
    `hw.cpu.arch=${abi}`,
    "hw.cpu.ncore=4",
    "hw.ramSize=2048",
    "vm.heapSize=256",
    "disk.dataPartition.size=4G",
    // 780×1688 à 320 dpi : 390×844 dp, le téléphone des prises Playwright.
    "hw.lcd.width=780",
    "hw.lcd.height=1688",
    "hw.lcd.density=320",
    "hw.initialOrientation=portrait",
    // Clavier physique : le clavier à l'écran ne cache pas les champs de la
    // connexion, et rien ne s'ouvre dans le film.
    "hw.keyboard=yes",
    "hw.mainKeys=no",
    "hw.gpu.enabled=yes",
    "hw.gpu.mode=auto",
    "hw.audioInput=no",
    "hw.camera.back=none",
    "hw.camera.front=none",
    "hw.gps=no",
    "hw.sdCard=no",
    "showDeviceFrame=no",
    "skin.dynamic=yes",
    "skin.name=780x1688",
    "skin.path=_no_skin",
    "fastboot.forceColdBoot=yes",
    `image.sysdir.1=system-images/${plateforme}/${tag}/${abi}/`,
    `tag.id=${tag}`,
    `tag.ids=${tag}`,
    `target=${plateforme}`,
  ];
  return lignes.join("\n") + "\n";
}

export function creerAvd(image = IMAGE_PAR_DEFAUT, nom = NOM_AVD): string {
  const [, plateforme, tag, abi] = image.split(";");
  const sysdir = join(dossierSdk(), "system-images", plateforme ?? "", tag ?? "", abi ?? "");
  if (!existsSync(join(sysdir, "system.img"))) {
    throw new Error(`Image système absente du SDK : ${sysdir} (à installer soi-même, ce script n'installe rien).`);
  }
  const racine = dossierAvd();
  const ini = join(racine, `${nom}.ini`);
  const dossier = join(racine, `${nom}.avd`);
  const config = join(dossier, "config.ini");
  if (existsSync(ini) || existsSync(dossier)) {
    const deja = existsSync(config) ? readFileSync(config, "utf-8") : "";
    if (!deja.includes(MARQUEUR)) {
      throw new Error(`Un AVD « ${nom} » existe déjà et n'a pas été créé par ce script : on n'y touche pas.`);
    }
  }
  mkdirSync(dossier, { recursive: true });
  writeFileSync(config, configAvd(image, nom));
  writeFileSync(ini, `avd.ini.encoding=UTF-8\npath=${dossier}\npath.rel=avd/${nom}.avd\ntarget=${plateforme}\n`);
  return dossier;
}

if (import.meta.main) {
  const i = process.argv.indexOf("--image");
  const image = i > 0 ? (process.argv[i + 1] ?? IMAGE_PAR_DEFAUT) : IMAGE_PAR_DEFAUT;
  const dossier = creerAvd(image);
  console.log(`AVD « ${NOM_AVD} » prêt : ${dossier}`);
}
