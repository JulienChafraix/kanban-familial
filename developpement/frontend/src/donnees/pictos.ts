/**
 * Grille d'émojis de la fiche (P1-d, 3.7) : la vie de famille, Unicode 13 au
 * plus (police des tablettes Android). Source unique : tests/test_models_p1d.py
 * en extrait les émojis pour vérifier que le serveur accepte chacun d'eux, et
 * frontend/test/picto.test.ts l'importe. P3-f : les noms des pictos sont dans
 * les dictionnaires (textes.donnees.pictos), par identifiant.
 */
import { textes } from "../textes.ts";

/** Un picto de la grille : son identifiant (clé de son nom dans les dictionnaires) et son émoji. */
export const PICTOS = [
  { id: "jouets", emoji: "🧸" },
  { id: "dents", emoji: "🪥" },
  { id: "lit", emoji: "🛏️" },
  { id: "table", emoji: "🍽️" },
  { id: "linge", emoji: "🧺" },
  { id: "animal", emoji: "🐱" },
  { id: "chien", emoji: "🐶" },
  { id: "devoirs", emoji: "📚" },
  { id: "cartable", emoji: "🎒" },
  { id: "instrument", emoji: "🎹" },
  { id: "courses", emoji: "🛒" },
  { id: "menage", emoji: "🧹" },
  { id: "vaisselle", emoji: "🧽" },
  { id: "poubelles", emoji: "🗑️" },
  { id: "douche", emoji: "🚿" },
  { id: "bain", emoji: "🛁" },
  { id: "habits", emoji: "👕" },
  { id: "plantes", emoji: "🌱" },
  { id: "cuisine", emoji: "🍳" },
  { id: "voiture", emoji: "🚗" },
  { id: "sport", emoji: "⚽" },
  { id: "dessin", emoji: "🎨" },
  { id: "bricolage", emoji: "🔧" },
  { id: "appel", emoji: "📞" },
  { id: "cadeau", emoji: "🎁" },
  { id: "vacances", emoji: "🏖️" },
  { id: "medicament", emoji: "💊" },
  { id: "dentiste", emoji: "🦷" },
] as const;

export type PictoGrille = (typeof PICTOS)[number];
export type IdPicto = PictoGrille["id"];

/** Nom du picto dans la langue courante (P3-f : textes.donnees.pictos). */
export function libellePicto(p: PictoGrille): string {
  return textes.donnees.pictos[p.id];
}
