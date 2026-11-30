/** Import d'un SVG comme texte (suffixe ?raw de Vite) : avatars kawaii (P3-b). */
declare module "*.svg?raw" {
  const contenu: string;
  export default contenu;
}
