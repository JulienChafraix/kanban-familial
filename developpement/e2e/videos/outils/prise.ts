/**
 * L'enregistreur des prises vidéo (lot P4-b, analyse 4.1).
 *
 * Chaque écran d'une prise (ordinateur, tablette ou téléphone) a son propre
 * screencast : `page.screencast.start({ onFrame, size, quality })`. Chaque
 * image peinte arrive en JPEG ; on l'écrit telle quelle sur disque
 * (000001.jpg…) et on note son heure dans index.json. Le montage
 * (developpement/outils/video/prises.py) en tire ensuite une vidéo à 30
 * images par seconde constantes.
 *
 * Les heures sont celles de Node (Date.now()) à la réception de l'image :
 * la même horloge que les repères (reperes.json), ce qui aligne les écrans
 * entre eux et avec les gestes. L'horodatage du navigateur est gardé à côté
 * (champ « n »), pour le diagnostic.
 *
 * Les écritures passent par une file de promesses, attendue à l'arrêt : le
 * navigateur n'attend jamais le disque.
 *
 * Dossier : VIDEO_PRISES (sinon developpement/e2e/prises/), puis
 * <langue>/<prise>/<écran>/.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";

/** Qualité JPEG des images (CA2 : 92 au moins). */
export const QUALITE = 92;

export const LANGUE: "fr" | "en" = process.env.VIDEO_LANGUE === "en" ? "en" : "fr";

const RACINE = process.env.VIDEO_PRISES ?? fileURLToPath(new URL("../../prises/", import.meta.url));

export type NomEcran = "ordinateur" | "tablette" | "telephone";

/** Définition attendue de chaque écran, en pixels (CA2). */
export const DEFINITIONS: Record<NomEcran, { largeur: number; hauteur: number }> = {
  ordinateur: { largeur: 1920, hauteur: 1200 },
  tablette: { largeur: 1920, hauteur: 1200 },
  telephone: { largeur: 780, hauteur: 1688 },
};

/**
 * Un écran filmé hors de Playwright (le téléphone Android, complément du
 * 11/12/2026) : il écrit lui-même son dossier (index.json avec « video »).
 */
export interface EnregistreurExterne {
  readonly ecran: NomEcran;
  demarrer(dossier: string): Promise<void>;
  /** Arrête et rend un résumé pour le journal. */
  arreter(): Promise<string>;
}

/**
 * Ce qu'une étape d'un mode opératoire note pendant la prise (lot P4-c,
 * analyse 4.5) : le texte du bouton touché, et l'image qui l'illustre.
 * Écrit dans etapes.json, à côté de reperes.json (dont la forme ne change
 * pas).
 */
export interface NoteEtape {
  /** Heure du repère de l'étape (ms, horloge de Node). */
  t: number;
  /** Texte de l'élément touché (innerText normalisé, sinon aria-label). */
  bouton?: string;
  /**
   * L'image de la page écrite : son heure, son écran et le cadre de la
   * région qui compte, en pixels CSS de la fenêtre (le montage ajoute la
   * marge et la densité, puis recadre la vidéo normalisée de cet écran).
   */
  capture?: {
    t: number;
    ecran: NomEcran;
    x: number;
    y: number;
    largeur: number;
    hauteur: number;
    /** Taille de la fenêtre (px CSS), pour ramener le cadre dedans. */
    vue: { largeur: number; hauteur: number };
    /** Pixels de la vidéo par pixel CSS (1,5 ; 1 pour le téléphone Android). */
    densite: number;
  };
}

interface Image {
  /** Nom du fichier. */
  f: string;
  /** Heure de réception (ms depuis l'époque Unix, horloge de Node). */
  t: number;
  /** Horodatage du navigateur, tel que reçu. */
  n: number;
}

class Enregistreur {
  readonly ecran: NomEcran;
  readonly page: Page;
  readonly dossier: string;
  readonly images: Image[] = [];
  private file: Promise<unknown> = Promise.resolve();
  private compteur = 0;
  debut = 0;
  fin = 0;

  constructor(ecran: NomEcran, page: Page, dossier: string) {
    this.ecran = ecran;
    this.page = page;
    this.dossier = dossier;
  }

  async demarrer(): Promise<void> {
    rmSync(this.dossier, { recursive: true, force: true });
    mkdirSync(this.dossier, { recursive: true });
    const { largeur, hauteur } = DEFINITIONS[this.ecran];
    this.debut = Date.now();
    await this.page.screencast.start({
      size: { width: largeur, height: hauteur },
      quality: QUALITE,
      onFrame: ({ data, timestamp }) => {
        const t = Date.now();
        this.compteur += 1;
        const f = `${String(this.compteur).padStart(6, "0")}.jpg`;
        this.images.push({ f, t, n: timestamp });
        const chemin = join(this.dossier, f);
        this.file = this.file.then(() => writeFile(chemin, data));
      },
    });
  }

  async arreter(): Promise<void> {
    await this.page.screencast.stop();
    this.fin = Date.now();
    await this.file;
    const { largeur, hauteur } = DEFINITIONS[this.ecran];
    writeFileSync(
      join(this.dossier, "index.json"),
      JSON.stringify(
        { ecran: this.ecran, largeur, hauteur, debut: this.debut, fin: this.fin, images: this.images },
        null,
        1,
      ),
    );
  }
}

/** Une prise : un ou deux écrans filmés en même temps, et leurs repères. */
export class Prise {
  readonly nom: string;
  private readonly reperes: Record<string, number> = {};
  /** Lot P4-c : les étapes d'un mode opératoire, dans l'ordre. */
  private readonly etapes: Record<string, NoteEtape> = {};
  private etapeCourante = "";
  private readonly enregistreurs: Enregistreur[];
  private readonly externes: EnregistreurExterne[];
  readonly dossier: string;

  private constructor(nom: string, ecrans: [NomEcran, Page][], externes: EnregistreurExterne[]) {
    this.nom = nom;
    this.dossier = join(RACINE, LANGUE, nom);
    this.enregistreurs = ecrans.map(([ecran, page]) => new Enregistreur(ecran, page, join(this.dossier, ecran)));
    this.externes = externes;
  }

  /** Démarre l'enregistrement de chaque écran, puis pose le repère « debut ». */
  static async demarrer(
    nom: string,
    ecrans: [NomEcran, Page][],
    externes: EnregistreurExterne[] = [],
  ): Promise<Prise> {
    const prise = new Prise(nom, ecrans, externes);
    mkdirSync(prise.dossier, { recursive: true });
    for (const e of prise.externes) await e.demarrer(join(prise.dossier, e.ecran));
    for (const e of prise.enregistreurs) await e.demarrer();
    // Une image au moins par écran avant le premier geste.
    await new Promise((r) => setTimeout(r, 600));
    prise.repere("debut");
    return prise;
  }

  /** Note l'heure d'un repère (le dernier gagne s'il est posé deux fois). */
  repere(nom: string): void {
    this.reperes[nom] = Date.now();
  }

  /**
   * Lot P4-c : le début d'une étape d'un mode opératoire. C'est un repère
   * (montage de l'étape, d'un repère au suivant) et une entrée d'etapes.json.
   */
  etape(id: string): void {
    if (this.etapes[id]) throw new Error(`étape « ${id} » posée deux fois`);
    this.repere(id);
    this.etapes[id] = { t: this.reperes[id] };
    this.etapeCourante = id;
  }

  /** L'étape en cours (la dernière posée), ou "" hors d'un mode opératoire. */
  get etapeEnCours(): string {
    return this.etapeCourante;
  }

  /** Heure du début de l'étape en cours (ms), ou 0. */
  get debutEtape(): number {
    return this.etapeCourante ? this.etapes[this.etapeCourante].t : 0;
  }

  /** Note le texte du bouton touché pendant une étape. */
  noterBouton(id: string, texte: string): void {
    const note = this.etapes[id];
    if (!note) throw new Error(`étape « ${id} » inconnue (bouton « ${texte} »)`);
    note.bouton = texte;
  }

  /** Note l'image d'une étape (la dernière notée gagne). */
  noterCapture(id: string, capture: NonNullable<NoteEtape["capture"]>): void {
    const note = this.etapes[id];
    if (!note) throw new Error(`étape « ${id} » inconnue (capture)`);
    note.capture = capture;
  }

  /** Écrit un fichier JSON à côté des écrans (par exemple notification.json). */
  ecrireJson(nom: string, contenu: unknown): void {
    writeFileSync(join(this.dossier, nom), JSON.stringify(contenu, null, 2));
  }

  /** Pose « fin », arrête chaque écran et écrit reperes.json. */
  async arreter(): Promise<void> {
    await new Promise((r) => setTimeout(r, 800));
    this.repere("fin");
    for (const e of this.enregistreurs) await e.arreter();
    const externes: string[] = [];
    for (const e of this.externes) externes.push(await e.arreter());
    this.ecrireJson("reperes.json", this.reperes);
    if (Object.keys(this.etapes).length) this.ecrireJson("etapes.json", this.etapes);
    const resume = [...this.enregistreurs.map((e) => `${e.ecran} ${e.images.length} images`), ...externes].join(", ");
    console.log(`Prise ${LANGUE}/${this.nom} : ${resume}.`);
  }
}
