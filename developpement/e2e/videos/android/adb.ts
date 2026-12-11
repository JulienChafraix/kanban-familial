/**
 * Un client adb minimal pour les prises (lot P4-b, complément du 11/12/2026).
 *
 * On appelle le binaire `adb` (variable ADB, sinon le SDK de ANDROID_HOME,
 * sinon le PATH). Dans le studio (conteneur), c'est le client du paquet
 * Ubuntu ; il parle au serveur adb de l'hôte par ADB_SERVER_SOCKET
 * (tcp:host.docker.internal:5037), l'émulateur restant hors du conteneur.
 *
 * Sécurité : on ne pilote qu'un **émulateur** dont l'AVD porte le nom
 * attendu (KF_AVD, « kanban-video » par défaut), lu dans la propriété
 * ro.boot.qemu.avd_name. Un téléphone branché en USB, ou un autre AVD
 * ouvert à côté, n'est jamais touché.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

/** Le nom de l'AVD dédié (le seul que les prises pilotent ; avd.ts le crée). */
export const NOM_AVD = process.env.KF_AVD ?? "kanban-video";

/** Le chemin du binaire adb. */
export function binaireAdb(): string {
  if (process.env.ADB) return process.env.ADB;
  const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT;
  if (sdk) {
    const chemin = join(sdk, "platform-tools", process.platform === "win32" ? "adb.exe" : "adb");
    if (existsSync(chemin)) return chemin;
  }
  return "adb";
}

/** Lance adb et rend sa sortie (octets) ; échoue sur un code non nul ou un délai dépassé. */
export function adb(args: string[], delai = 30000, entree?: Buffer): Promise<Buffer> {
  return new Promise((resoudre, rejeter) => {
    const processus = spawn(binaireAdb(), args, { stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
    const sortie: Buffer[] = [];
    const erreurs: Buffer[] = [];
    const minuterie = setTimeout(() => {
      processus.kill();
      rejeter(new Error(`adb ${args[0] ?? ""} ${args[2] ?? ""} : délai de ${delai} ms dépassé`));
    }, delai);
    processus.stdout.on("data", (d: Buffer) => sortie.push(d));
    processus.stderr.on("data", (d: Buffer) => erreurs.push(d));
    processus.on("error", (e) => {
      clearTimeout(minuterie);
      rejeter(e);
    });
    processus.on("close", (code) => {
      clearTimeout(minuterie);
      if (code === 0) resoudre(Buffer.concat(sortie));
      else rejeter(new Error(`adb ${args.slice(0, 3).join(" ")} : code ${code} ${Buffer.concat(erreurs).toString().trim().slice(0, 300)}`));
    });
    processus.stdin.end(entree);
  });
}

/** Une pause de `ms` millisecondes (à ne pas confondre avec `attendre` de ha.ts, qui attend une condition). */
export const patienter = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Un émulateur piloté par adb. */
export class Appareil {
  readonly serie: string;

  constructor(serie: string) {
    this.serie = serie;
  }

  /** Une commande shell ; rend la sortie texte. */
  async shell(commande: string, delai = 30000): Promise<string> {
    return (await adb(["-s", this.serie, "shell", commande], delai)).toString("utf-8");
  }

  /** Une commande dont la sortie est binaire (exec-out : sans terminal). */
  async execOut(commande: string, delai = 60000): Promise<Buffer> {
    return adb(["-s", this.serie, "exec-out", commande], delai);
  }

  /** Lance une commande shell sans l'attendre (screenrecord). */
  lancer(commande: string): ChildProcess {
    return spawn(binaireAdb(), ["-s", this.serie, "shell", commande], {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
  }

  async installer(apk: string): Promise<void> {
    // Sans « -g » : seules les permissions de PERMISSIONS (companion.ts) sont
    // accordées, jamais la position.
    await adb(["-s", this.serie, "install", "-r", apk], 180000);
  }

  async recuperer(distant: string, local: string): Promise<void> {
    await adb(["-s", this.serie, "pull", distant, local], 120000);
  }

  async propriete(nom: string): Promise<string> {
    return (await this.shell(`getprop ${nom}`)).trim();
  }

  async toucher(x: number, y: number): Promise<void> {
    await this.shell(`input tap ${Math.round(x)} ${Math.round(y)}`);
  }

  /**
   * Un appui visible : le doigt reste posé `duree` ms (point de toucher et
   * effet d'appui à l'image), puis se lève. Un « input swipe » sur place :
   * DOWN, MOVE, UP dans un seul processus « input », donc une durée qui ne
   * dépend pas du lancement d'un second processus (plus d'une demi-seconde
   * sur l'émulateur de la CI). Au-delà du délai d'appui long
   * (`long_press_timeout`, 400 ms par défaut), c'est un appui long : à
   * relever d'abord (voir TelephoneAndroid).
   */
  async appuyer(x: number, y: number, duree = 220): Promise<void> {
    const [px, py] = [Math.round(x), Math.round(y)];
    await this.shell(`input swipe ${px} ${py} ${px} ${py} ${duree}`);
  }

  async glisser(x1: number, y1: number, x2: number, y2: number, duree: number): Promise<void> {
    await this.shell(`input swipe ${x1} ${y1} ${x2} ${y2} ${duree}`);
  }

  /** Tape un texte ASCII simple (lettres, chiffres, « : / . _ - »). */
  async taper(texte: string): Promise<void> {
    if (!/^[A-Za-z0-9:/._-]+$/.test(texte)) throw new Error("taper : caractères non pris en charge");
    await this.shell(`input text '${texte}'`);
  }

  async touche(code: number | string): Promise<void> {
    await this.shell(`input keyevent ${code}`);
  }

  /** Attend la fin du démarrage (sys.boot_completed). */
  async demarre(delai = 240000): Promise<void> {
    const fin = Date.now() + delai;
    while (Date.now() < fin) {
      if ((await this.propriete("sys.boot_completed").catch(() => "")) === "1") return;
      await patienter(2000);
    }
    throw new Error("l'émulateur n'a pas fini de démarrer");
  }
}

/** Les émulateurs en ligne (série « emulator-NNNN », état « device »). */
export async function emulateurs(): Promise<string[]> {
  const liste = (await adb(["devices"], 15000)).toString("utf-8");
  return liste
    .split(/\r?\n/)
    .map((l) => l.trim().split(/\s+/))
    .filter(([serie, etat]) => serie?.startsWith("emulator-") && etat === "device")
    .map(([serie]) => serie as string);
}

/**
 * L'émulateur dont l'AVD s'appelle `avd`, ou null. Une série qui n'est pas
 * un émulateur (ro.boot.qemu ≠ 1) n'est jamais retenue. KF_SERIE (par
 * exemple emulator-5580) limite la recherche à cette série : les autres
 * émulateurs du poste ne sont alors pas même interrogés.
 */
export async function trouverEmulateur(avd = NOM_AVD, serieVoulue = process.env.KF_SERIE): Promise<Appareil | null> {
  const series = (await emulateurs()).filter((s) => !serieVoulue || s === serieVoulue);
  for (const serie of series) {
    const appareil = new Appareil(serie);
    const [qemu, nom] = await Promise.all([
      appareil.propriete("ro.boot.qemu").catch(() => ""),
      appareil.propriete("ro.boot.qemu.avd_name").catch(() => ""),
    ]);
    if (qemu === "1" && nom === avd) return appareil;
  }
  return null;
}
