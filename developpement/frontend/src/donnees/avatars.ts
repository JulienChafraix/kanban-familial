/**
 * Avatars kawaii (lot P3-b, analyse 3.8) : douze SVG originaux du projet,
 * embarqués dans le bundle comme textes (?raw de Vite). Ils s'affichent par
 * une image data:, construite à partir de ces chaînes constantes : aucune URL
 * externe, aucun contenu fourni par un utilisateur. Origine et licence de
 * chaque fichier : frontend/CREDITS.md.
 *
 * P3-f : leurs noms (lus par les lecteurs d'écran et affichés au survol)
 * sont dans les dictionnaires, par identifiant (textes.donnees.avatars).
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
import { textes } from "../textes.ts";

export const AVATARS_KAWAII = [
  { id: "renard", svg: renard },
  { id: "ours", svg: ours },
  { id: "chat", svg: chat },
  { id: "lapin", svg: lapin },
  { id: "panda", svg: panda },
  { id: "grenouille", svg: grenouille },
  { id: "poussin", svg: poussin },
  { id: "koala", svg: koala },
  { id: "chien", svg: chien },
  { id: "souris", svg: souris },
  { id: "pingouin", svg: pingouin },
  { id: "hibou", svg: hibou },
] as const satisfies readonly { id: string; svg: string }[];

export type AvatarKawaii = (typeof AVATARS_KAWAII)[number];
export type IdAvatar = AvatarKawaii["id"];

/** Nom de l'avatar dans la langue courante, lu par les lecteurs d'écran et affiché au survol. */
export function libelleAvatar(a: AvatarKawaii): string {
  return textes.donnees.avatars[a.id];
}

const PAR_ID = new Map<string, AvatarKawaii>(AVATARS_KAWAII.map((a) => [a.id, a]));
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
