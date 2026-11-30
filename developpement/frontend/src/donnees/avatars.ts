/**
 * Avatars kawaii (lot P3-b, analyse 3.8) : douze SVG originaux du projet,
 * embarqués dans le bundle comme textes (?raw de Vite). Ils s'affichent par
 * une image data:, construite à partir de ces chaînes constantes : aucune URL
 * externe, aucun contenu fourni par un utilisateur. Origine et licence de
 * chaque fichier : frontend/CREDITS.md.
 *
 * Les identifiants sont ceux du serveur (const.AVATARS_KAWAII), dans le même
 * ordre. Un identifiant inconnu (version plus récente) est ignoré : l'avatar
 * passe au repli (avatar actuel, puis initiales).
 */
import chat from "../avatars/chat.svg?raw";
import chien from "../avatars/chien.svg?raw";
import grenouille from "../avatars/grenouille.svg?raw";
import hibou from "../avatars/hibou.svg?raw";
import koala from "../avatars/koala.svg?raw";
import lapin from "../avatars/lapin.svg?raw";
import ours from "../avatars/ours.svg?raw";
import panda from "../avatars/panda.svg?raw";
import pingouin from "../avatars/pingouin.svg?raw";
import poussin from "../avatars/poussin.svg?raw";
import renard from "../avatars/renard.svg?raw";
import souris from "../avatars/souris.svg?raw";

export interface AvatarKawaii {
  id: string;
  /** Nom lu par les lecteurs d'écran et affiché au survol. */
  libelle: string;
  svg: string;
}

export const AVATARS_KAWAII: readonly AvatarKawaii[] = [
  { id: "renard", libelle: "Renard", svg: renard },
  { id: "ours", libelle: "Ours", svg: ours },
  { id: "chat", libelle: "Chat", svg: chat },
  { id: "lapin", libelle: "Lapin", svg: lapin },
  { id: "panda", libelle: "Panda", svg: panda },
  { id: "grenouille", libelle: "Grenouille", svg: grenouille },
  { id: "poussin", libelle: "Poussin", svg: poussin },
  { id: "koala", libelle: "Koala", svg: koala },
  { id: "chien", libelle: "Chien", svg: chien },
  { id: "souris", libelle: "Souris", svg: souris },
  { id: "pingouin", libelle: "Pingouin", svg: pingouin },
  { id: "hibou", libelle: "Hibou", svg: hibou },
];

const PAR_ID = new Map(AVATARS_KAWAII.map((a) => [a.id, a]));
const URLS = new Map<string, string>();

/** Avatar du catalogue, ou undefined pour un identifiant inconnu ou nul. */
export function avatarKawaii(id: string | null | undefined): AvatarKawaii | undefined {
  return id ? PAR_ID.get(id) : undefined;
}

/** Image data: d'un avatar du catalogue (calculée une fois), ou null. */
export function urlAvatarKawaii(id: string | null | undefined): string | null {
  const avatar = avatarKawaii(id);
  if (!avatar) return null;
  let url = URLS.get(avatar.id);
  if (!url) {
    url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(avatar.svg.trim())}`;
    URLS.set(avatar.id, url);
  }
  return url;
}
