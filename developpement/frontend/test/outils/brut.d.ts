/** Tests : un fichier du dépôt lu comme texte (suffixe ?raw de Vite). */
declare module "*?raw" {
  const contenu: string;
  export default contenu;
}

/** Lot P3-f : import.meta.glob de Vite (types de vite/client non chargés). */
interface ImportMeta {
  glob<T = unknown>(
    motif: string | string[],
    options?: { query?: string; import?: string; eager?: boolean },
  ): Record<string, T>;
}
