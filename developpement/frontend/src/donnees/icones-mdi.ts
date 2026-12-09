/**
 * Icônes mdi utiles à une famille, pour la recherche maison (P1-d, 3.5).
 * Aucun tracé n'est embarqué : <ha-icon> dessine l'icône par son nom.
 *
 * P3-f : les mots-clés de chaque icône sont dans les dictionnaires
 * (textes.donnees.icones), dans la langue de l'écran : « dishes » trouve le
 * lave-vaisselle en anglais, « vaisselle » en français. Le nom mdi (anglais)
 * est cherché dans toutes les langues.
 */
import { textes } from "../textes.ts";

export const NOMS_MDI = [
  "broom", "vacuum", "spray-bottle", "washing-machine", "tumble-dryer", "hanger", "tshirt-crew",
  "shoe-sneaker", "iron", "dishwasher", "silverware-fork-knife", "silverware-clean", "pot-steam",
  "chef-hat", "food-apple", "food", "bread-slice", "cup", "coffee", "fridge", "cart", "basket",
  "shopping", "store", "trash-can", "recycle", "delete-empty", "bed", "bed-king", "sleep",
  "toothbrush", "toothbrush-electric", "tooth", "shower", "bathtub", "hand-wash", "toilet",
  "hair-dryer", "content-cut", "pill", "medical-bag", "hospital-box", "stethoscope", "bandage",
  "thermometer", "book-open-variant", "book-education", "bookshelf", "library", "school",
  "bag-personal", "pencil", "lead-pencil", "notebook", "calculator", "abacus", "alphabetical",
  "translate", "flask", "earth", "palette", "brush", "draw", "scissors-cutting", "piano",
  "guitar-acoustic", "violin", "music", "microphone", "headphones", "soccer", "basketball",
  "tennis", "swim", "bike", "run", "dance-ballroom", "karate", "horse", "skateboard",
  "gamepad-variant", "puzzle", "cards-playing", "dice-5", "chess-knight", "toy-brick",
  "teddy-bear", "kite", "television", "movie", "popcorn", "cat", "dog", "dog-side", "fish",
  "rabbit", "bird", "paw", "bone", "sprout", "flower", "watering-can", "tree", "leaf", "grass",
  "mower", "shovel", "hammer", "hammer-wrench", "wrench", "screwdriver", "saw-blade",
  "format-paint", "lightbulb", "power-plug", "water", "water-pump", "pipe-wrench", "home",
  "home-variant", "sofa", "door", "window-closed", "garage", "key", "car", "car-wash",
  "gas-station", "bus", "train", "airplane", "bag-suitcase", "beach", "tent", "map", "passport",
  "calendar", "calendar-check", "clock-outline", "alarm", "bell", "phone", "email", "mailbox",
  "file-document", "cash", "piggy-bank", "credit-card", "gift", "cake-variant", "party-popper",
  "balloon", "heart", "star", "emoticon-happy", "hand-heart", "account-group", "baby-face",
  "baby-carriage", "human-male-child", "weight-lifter", "meditation", "church",
  "hospital-building", "laptop", "cellphone", "printer", "camera", "umbrella", "weather-sunny",
  "snowflake", "pine-tree", "candle",
] as const;

/** Nom d'une icône de la liste, sans le préfixe « mdi: ». */
export type NomMdi = (typeof NOMS_MDI)[number];

export interface IconeMdi {
  nom: string;
  mots: string;
}

/** Les icônes, avec leurs mots-clés dans la langue courante. */
export function iconesMdi(): IconeMdi[] {
  const mots = textes.donnees.icones;
  return NOMS_MDI.map((nom) => ({ nom: `mdi:${nom}`, mots: mots[nom] }));
}

function normaliser(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
}

/**
 * Icônes dont le nom ou les mots-clés contiennent chaque mot de la recherche
 * (sans accents ni casse). Recherche vide : toute la liste.
 */
export function chercherIcones(recherche: string, max = 48): IconeMdi[] {
  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  const trouvees = iconesMdi().filter((i) => {
    const cible = normaliser(`${i.nom} ${i.mots}`);
    return mots.every((m) => cible.includes(m));
  });
  return trouvees.slice(0, max);
}
