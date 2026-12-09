/**
 * Lot P3-f (analyse 3.1) : la forme des dictionnaires, déduite du français.
 * Les littéraux sont élargis (un texte devient string), les fonctions gardent
 * leurs paramètres : une autre langue doit avoir exactement les mêmes clés,
 * des textes là où le français a des textes et des fonctions de mêmes
 * paramètres là où il a des fonctions.
 */
import type { fr } from "./fr.ts";

export type Elargir<T> = T extends string
  ? string
  : T extends (...a: infer A) => infer R
    ? (...a: A) => Elargir<R>
    : T extends object
      ? { readonly [K in keyof T]: Elargir<T[K]> }
      : T;

export type Textes = Elargir<typeof fr>;
