/**
 * Styles du panneau (analyse, 4.13) : uniquement des variables CSS de HA,
 * avec un repli sur les couleurs des maquettes. Les variables traversent le
 * Shadow DOM : le thème clair ou sombre de chaque utilisateur s'applique.
 *
 * Les composants kf-* rendent dans la racine d'ombre du panneau : ces styles
 * s'appliquent à tous.
 */
import { css } from "lit";
import type { Statut } from "./api/types.ts";

/** Pastilles des colonnes (palette des maquettes). */
export const COULEURS_COLONNES: Record<Statut, string> = {
  idee: "#7650c4",
  a_faire: "#56636f",
  en_cours: "#b56f00",
  en_attente: "#c0375b",
  fait: "#21804a",
};

const RE_COULEUR = /^#[0-9a-fA-F]{6}$/;

/** Couleur du modèle (#rrggbb), ou gris si elle est invalide. */
export function couleurSure(couleur: string | null | undefined): string {
  return couleur && RE_COULEUR.test(couleur) ? couleur : "#8d99a6";
}

export const styles = css`
  :host {
    --kf-fond: var(--primary-background-color, #f3f5f8);
    --kf-surface: var(--card-background-color, #ffffff);
    --kf-surface-2: var(--secondary-background-color, #e7ebf0);
    --kf-texte: var(--primary-text-color, #17212c);
    --kf-texte-2: var(--secondary-text-color, #566373);
    --kf-bordure: var(--divider-color, #dde3ea);
    --kf-primaire: var(--primary-color, #1f62c4);
    --kf-sur-primaire: var(--text-primary-color, #ffffff);
    --kf-erreur: var(--error-color, #b0304f);
    --kf-alerte: var(--warning-color, #b56f00);
    --kf-succes: var(--success-color, #21804a);
    --kf-rayon: var(--ha-card-border-radius, 12px);
    display: block;
    min-height: 100%;
    background: var(--kf-fond);
    color: var(--kf-texte);
    font-family: inherit;
    font-size: 14px;
    -webkit-tap-highlight-color: transparent;
  }
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }
  button,
  input,
  select {
    font: inherit;
    color: inherit;
  }
  button {
    cursor: pointer;
  }
  button:disabled {
    cursor: default;
    opacity: 0.5;
  }
  :focus-visible {
    outline: 2px solid var(--kf-primaire);
    outline-offset: 2px;
  }
  kf-carte,
  kf-colonne,
  kf-tableau,
  kf-barre-filtres,
  kf-vue-projet,
  kf-vue-personne,
  kf-mobile,
  kf-a-prendre,
  kf-a-valider,
  kf-qui-es-tu,
  kf-entete {
    display: block;
    min-width: 0;
  }
  kf-vue-projet,
  kf-vue-personne,
  kf-mobile {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .ligne-mobile kf-carte {
    flex: 1;
  }
  .visuellement-cache {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }

  .panneau {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 16px 20px 24px;
    min-height: 100%;
  }
  .panneau.etroit {
    padding: 8px 12px 20px;
    gap: 10px;
  }
  .contenu {
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }
  .hors-ligne .contenu {
    opacity: 0.72;
  }
  .message-central {
    padding: 48px 16px;
    text-align: center;
    color: var(--kf-texte-2);
    font-size: 16px;
  }

  /* En-tête */
  .entete {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 16px;
  }
  .entete h1 {
    margin: 0;
    font-size: 26px;
    font-weight: 700;
    letter-spacing: -0.02em;
  }
  .etroit .entete {
    flex-wrap: nowrap;
    gap: 8px;
  }
  .etroit .entete h1 {
    font-size: 18px;
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .etroit .liste-vues {
    max-width: 40%;
    min-width: 0;
  }
  .espace {
    flex: 1;
  }
  .onglets-vues {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 2px;
    padding: 3px;
    background: var(--kf-surface-2);
    border-radius: 10px;
  }
  .onglets-vues button,
  .segment button {
    min-height: 38px;
    padding: 0 14px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--kf-texte-2);
    font-weight: 600;
  }
  .onglets-vues button[aria-current="page"],
  .segment button[aria-pressed="true"] {
    background: var(--kf-surface);
    color: var(--kf-texte);
    font-weight: 700;
    box-shadow: 0 1px 2px rgba(20, 32, 48, 0.12);
  }
  .segment {
    display: inline-flex;
    gap: 2px;
    padding: 3px;
    background: var(--kf-surface-2);
    border-radius: 9px;
  }
  .segment button {
    min-height: 36px;
    padding: 0 10px;
  }
  .recherche {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    padding: 0 12px;
    background: var(--kf-surface);
    border: 1px solid var(--kf-bordure);
    border-radius: 10px;
    color: var(--kf-texte-2);
  }
  .recherche input {
    border: 0;
    outline: none;
    background: transparent;
    width: 180px;
    min-height: 40px;
  }
  .bouton {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 44px;
    padding: 0 14px;
    border-radius: 10px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    font-weight: 600;
  }
  .bouton.primaire {
    background: var(--kf-primaire);
    border-color: var(--kf-primaire);
    color: var(--kf-sur-primaire);
    font-weight: 700;
  }
  /* Vert et rouge fixes sous le texte blanc : ceux d'un thème peuvent être trop clairs. */
  .bouton.succes {
    background: #21804a;
    border-color: #21804a;
    color: #ffffff;
    font-weight: 700;
  }
  .bouton.petit {
    min-height: 44px;
    padding: 0 10px;
    font-size: 13px;
  }
  .bouton-icone {
    display: inline-grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 10px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    padding: 0;
  }
  .puce-etat {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 28px;
    padding: 2px 10px;
    border-radius: 99px;
    background: color-mix(in srgb, var(--kf-alerte) 16%, var(--kf-surface));
    color: var(--kf-texte);
    font-size: 13px;
    font-weight: 600;
  }
  .puce-etat::before {
    content: "";
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--kf-alerte);
  }
  .puce-etat:empty {
    display: none;
  }
  .qui {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-weight: 700;
    font-size: 16px;
  }
  .liste-vues {
    min-height: 44px;
    max-width: 60%;
    border-radius: 10px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    padding: 0 8px;
  }

  /* Bandeaux */
  .bandeau {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 12px;
    padding: 10px 14px;
    border-radius: var(--kf-rayon);
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    font-weight: 600;
  }
  .bandeau.alerte {
    border-color: var(--kf-alerte);
    background: color-mix(in srgb, var(--kf-alerte) 10%, var(--kf-surface));
  }
  .bandeau.erreur {
    border-color: var(--kf-erreur);
    background: color-mix(in srgb, var(--kf-erreur) 10%, var(--kf-surface));
  }

  /* Filtres */
  .filtres {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 16px;
    padding: 10px 14px;
    background: var(--kf-surface);
    border: 1px solid var(--kf-bordure);
    border-radius: var(--kf-rayon);
  }
  .etiquette-filtre {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--kf-texte-2);
  }
  .groupe-puces {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .separateur {
    width: 1px;
    height: 24px;
    background: var(--kf-bordure);
  }
  .puce {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    padding: 0 12px;
    border-radius: 99px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    font-size: 13px;
    font-weight: 600;
  }
  .puce[aria-pressed="true"] {
    border-color: color-mix(in srgb, var(--kf-primaire) 45%, var(--kf-surface));
    background: color-mix(in srgb, var(--kf-primaire) 12%, var(--kf-surface));
    font-weight: 700;
  }
  .puce.avatar-seul {
    padding: 0 4px;
    border-radius: 50%;
    width: 44px;
    justify-content: center;
  }
  .compteur {
    margin-left: auto;
    font-size: 13px;
    color: var(--kf-texte-2);
  }
  .pastille {
    display: inline-block;
    flex: none;
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }
  .pastille.grande {
    width: 10px;
    height: 10px;
  }

  /* Tableau et colonnes */
  .defile-horizontal {
    overflow-x: auto;
    padding-bottom: 6px;
  }
  .grille {
    display: grid;
    grid-template-columns: repeat(5, minmax(180px, 1fr));
    gap: 12px;
    /* Colonnes de même hauteur : on peut déposer sous la dernière carte. */
    align-items: stretch;
  }
  .colonne {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-height: 96px;
    padding: 10px;
    border-radius: 14px;
    background: var(--kf-surface-2);
    transition: opacity 0.15s;
  }
  .colonne.cellule {
    min-height: 72px;
    padding: 6px;
    border-radius: 10px;
  }
  .colonne.interdite {
    opacity: 0.4;
  }
  .colonne.survolee {
    outline: 2px dashed var(--kf-primaire);
    outline-offset: -2px;
  }
  .tete-colonne {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 4px;
  }
  .tete-colonne h2,
  .tete-colonne h3 {
    margin: 0;
    font-size: 15px;
    font-weight: 700;
  }
  .nombre {
    font-size: 13px;
    font-weight: 600;
    color: var(--kf-texte-2);
  }
  .indication {
    margin-left: auto;
    font-size: 12px;
    color: var(--kf-texte-2);
  }
  .message-limite {
    padding: 6px 8px;
    border-radius: 8px;
    background: color-mix(in srgb, var(--kf-erreur) 12%, var(--kf-surface));
    color: var(--kf-erreur);
    font-size: 12px;
    font-weight: 700;
  }
  .emplacement {
    height: 6px;
    border-radius: 3px;
    background: var(--kf-primaire);
  }
  .vide {
    padding: 10px;
    text-align: center;
    color: var(--kf-texte-2);
    font-size: 13px;
  }

  /* Couloirs */
  .couloirs {
    display: grid;
    grid-template-columns: 130px repeat(5, minmax(150px, 1fr));
    gap: 8px;
    align-items: stretch;
    min-width: 900px;
  }
  .couloirs .tete-colonnes {
    display: contents;
  }
  .couloirs .tete-colonnes > span {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 4px 6px;
    font-weight: 700;
  }
  .couloir {
    display: contents;
  }
  .tete-couloir {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    padding: 8px 6px;
    border-top: 1px solid var(--kf-bordure);
    font-weight: 700;
  }
  .tete-couloir .nom {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  .badge-en-cours {
    padding: 2px 8px;
    border-radius: 99px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    font-size: 12px;
    font-weight: 700;
  }
  .badge-en-cours.atteint {
    border-color: var(--kf-erreur);
    background: color-mix(in srgb, var(--kf-erreur) 12%, var(--kf-surface));
    color: var(--kf-erreur);
  }
  .mention {
    font-size: 12px;
    font-weight: 600;
    color: var(--kf-texte-2);
  }

  /* Cartes */
  .carte {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
    border-radius: var(--kf-rayon);
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    color: var(--kf-texte);
    box-shadow: 0 1px 2px rgba(20, 32, 48, 0.06);
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    touch-action: manipulation;
    cursor: pointer;
  }
  .carte[data-glisser] {
    cursor: grab;
  }
  .carte.idee {
    border: 1px dashed #a993d9;
  }
  .carte.envoi {
    opacity: 0.55;
    cursor: progress;
  }
  .carte.source {
    opacity: 0.35;
  }
  .carte.fantome {
    box-shadow: 0 12px 28px rgba(20, 32, 48, 0.28);
    opacity: 0.95;
  }
  .carte .ligne-projet {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    font-weight: 600;
    color: var(--kf-texte-2);
  }
  .prioritaire {
    margin-left: auto;
    padding: 1px 7px;
    border-radius: 6px;
    background: color-mix(in srgb, var(--kf-erreur) 14%, var(--kf-surface));
    color: var(--kf-erreur);
    font-size: 11px;
    font-weight: 700;
  }
  .carte .titre {
    font-size: 15px;
    font-weight: 600;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }
  .carte.faite .titre {
    color: var(--kf-texte-2);
  }
  .attente {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 600;
    color: var(--kf-erreur);
  }
  .pied {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    min-height: 26px;
  }
  .avatars {
    display: flex;
    align-items: center;
    padding-right: 4px;
  }
  .avatars > * {
    margin-right: -4px;
  }
  .avatars .plus {
    margin-left: 8px;
    font-size: 12px;
    font-weight: 700;
    color: var(--kf-texte-2);
  }
  .groupe-a-prendre {
    padding: 2px 8px;
    border-radius: 99px;
    border: 1px dashed var(--kf-texte-2);
    background: var(--kf-fond);
    font-size: 12px;
    font-weight: 600;
  }
  .echeance {
    margin-left: auto;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    font-weight: 600;
    color: var(--kf-texte-2);
  }
  .echeance.en-retard {
    color: var(--kf-erreur);
    font-weight: 700;
  }
  .actions-carte {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .actions-carte .bouton {
    flex: 1;
  }

  /* Avatars */
  .avatar {
    display: inline-grid;
    place-items: center;
    flex: none;
    overflow: hidden;
    border-radius: 50%;
    border: 2px solid var(--kf-surface);
    font-weight: 700;
    line-height: 1;
  }
  .avatar img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .avatar.pointille {
    border: 2px dashed var(--kf-texte-2);
    background: var(--kf-fond);
    color: var(--kf-texte-2);
  }

  /* Blocs À prendre, À valider */
  .bloc {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px 14px;
    border-radius: var(--kf-rayon);
    border: 1px dashed var(--kf-texte-2);
    background: var(--kf-surface);
  }
  .bloc.a-valider {
    border-style: solid;
    border-color: #a993d9;
  }
  .bloc h2 {
    margin: 0;
    font-size: 16px;
  }
  .bloc .aide {
    font-size: 13px;
    color: var(--kf-texte-2);
  }
  .bloc .liste {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
    gap: 10px;
  }
  .etroit .bloc .liste {
    grid-template-columns: 1fr;
  }
  .ligne-valider {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }
  .ligne-valider .texte {
    flex: 1;
    min-width: 160px;
    display: flex;
    flex-direction: column;
  }
  .actions-valider {
    display: flex;
    gap: 6px;
  }
  .etroit .actions-valider {
    flex-basis: 100%;
  }
  .etroit .actions-valider .bouton {
    flex: 1;
  }
  .ligne-valider .genre {
    font-size: 12px;
    font-weight: 700;
    color: color-mix(in srgb, #7650c4 50%, var(--kf-texte));
  }

  /* Vue projet et vue personne */
  .entete-projet {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px 24px;
    padding: 12px 14px;
    border-radius: var(--kf-rayon);
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
  }
  .entete-projet h2 {
    margin: 0;
    font-size: 20px;
  }
  .icone-projet {
    display: inline-grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 12px;
    color: #ffffff;
    font-weight: 700;
  }
  .avancement {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 200px;
  }
  .barre {
    height: 8px;
    border-radius: 4px;
    background: var(--kf-surface-2);
    overflow: hidden;
  }
  .barre > span {
    display: block;
    height: 100%;
    background: var(--kf-succes);
  }
  .onglets-projets {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .onglets-projets button {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    padding: 0 14px;
    border-radius: 10px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    font-weight: 600;
  }
  .onglets-projets button[aria-selected="true"] {
    border-color: var(--kf-primaire);
    font-weight: 700;
  }
  .onglets-projets .nombre-ouverts {
    padding: 0 6px;
    border-radius: 99px;
    background: var(--kf-surface-2);
    font-size: 12px;
  }
  .titre-mes-taches {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px 12px;
  }
  .titre-mes-taches h2 {
    margin: 0;
    font-size: 22px;
  }

  /* Téléphone */
  .onglets-colonnes {
    display: flex;
    gap: 2px;
    padding: 3px;
    background: var(--kf-surface-2);
    border-radius: 10px;
    overflow-x: auto;
  }
  .onglets-colonnes button {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    min-width: 64px;
    min-height: 52px;
    padding: 4px 6px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    font-size: 13px;
    font-weight: 600;
  }
  .onglets-colonnes button[aria-selected="true"] {
    background: var(--kf-surface);
    font-weight: 700;
    box-shadow: 0 1px 2px rgba(20, 32, 48, 0.12);
  }
  .onglets-colonnes button.survolee {
    outline: 2px dashed var(--kf-primaire);
  }
  .onglets-colonnes button.interdite {
    opacity: 0.4;
  }
  .liste-mobile {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-height: 120px;
  }
  .ligne-mobile {
    display: flex;
    align-items: stretch;
    gap: 8px;
  }
  .ligne-mobile .carte {
    flex: 1;
    min-width: 0;
  }
  .bouton-rapide {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    flex: none;
    width: 68px;
    border-radius: var(--kf-rayon);
    border: 0;
    color: #ffffff;
    font-weight: 700;
  }
  .bouton-rapide.go {
    background: #b56f00;
  }
  .bouton-rapide.fini {
    background: #21804a;
  }

  /* Qui es-tu ? */
  .qui-es-tu {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 28px;
    padding: 32px 16px;
    text-align: center;
  }
  .qui-es-tu h1 {
    margin: 0;
    font-size: 34px;
  }
  .enfants {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 24px;
  }
  .bouton-enfant {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    min-width: 180px;
    padding: 20px 24px;
    border-radius: 20px;
    border: 2px solid var(--kf-bordure);
    background: var(--kf-surface);
  }
  .bouton-enfant .prenom {
    font-size: 22px;
    font-weight: 700;
  }
  .bouton-enfant .taches {
    color: var(--kf-texte-2);
    font-weight: 600;
  }
  .note-ecran {
    color: var(--kf-texte-2);
  }

  /* Dialogues */
  dialog {
    max-width: min(560px, calc(100vw - 24px));
    width: 100%;
    padding: 0;
    border: 1px solid var(--kf-bordure);
    border-radius: 16px;
    background: var(--kf-surface);
    color: var(--kf-texte);
  }
  dialog::backdrop {
    background: rgba(10, 16, 24, 0.45);
  }
  .dialogue {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 18px;
  }
  .dialogue h2 {
    margin: 0;
    font-size: 18px;
    overflow-wrap: anywhere;
  }
  .dialogue label {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-weight: 600;
  }
  .dialogue input {
    min-height: 44px;
    padding: 0 10px;
    border-radius: 10px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-fond);
  }
  .dialogue .boutons {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
  }
  .dialogue .erreur {
    color: var(--kf-erreur);
    font-weight: 600;
  }
  .champs-apercu {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: 6px 14px;
    margin: 0;
  }
  .champs-apercu dt {
    font-weight: 700;
    color: var(--kf-texte-2);
  }
  .champs-apercu dd {
    margin: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .description {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    padding: 10px;
    border-radius: 10px;
    background: var(--kf-fond);
  }
  .historique {
    font-size: 12px;
    color: var(--kf-texte-2);
  }
  .liste-vues-enregistrees {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .liste-vues-enregistrees li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .liste-vues-enregistrees .nom {
    flex: 1;
    min-width: 120px;
    font-weight: 600;
  }

  /* Notifications */
  .notifications {
    position: fixed;
    right: 16px;
    bottom: 16px;
    z-index: 900;
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-width: min(420px, calc(100vw - 32px));
  }
  .notification {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 12px 14px;
    border-radius: var(--kf-rayon);
    border-left: 4px solid var(--kf-erreur);
    background: var(--kf-surface);
    box-shadow: 0 8px 24px rgba(20, 32, 48, 0.2);
  }
  .notification .texte {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .notification strong {
    font-size: 15px;
  }
  /* ------------------------------------------------------------------ */
  /* P1-d : picto, étoile, création, fiche ticket, Paramètres            */

  kf-fiche,
  kf-parametres,
  kf-param-membres,
  kf-param-groupes,
  kf-param-projets,
  kf-selecteur-picto,
  kf-recherche-icone,
  kf-markdown,
  kf-confirmation-inline {
    display: block;
    min-width: 0;
  }
  kf-param-options {
    display: contents;
  }
  kf-icone {
    display: inline-flex;
    align-items: center;
  }
  .aide {
    font-size: 12px;
    font-weight: 400;
    color: var(--kf-texte-2);
  }
  .mono {
    font-family: ui-monospace, "JetBrains Mono", Consolas, monospace;
    font-size: 12px;
  }
  .espace {
    flex: 1;
  }
  .erreur-champ {
    color: var(--kf-erreur);
    font-size: 13px;
    font-weight: 600;
  }
  .champ[aria-invalid="true"],
  .segment-fiche[aria-invalid="true"],
  .grille-pictos[aria-invalid="true"] {
    outline: 2px solid var(--kf-erreur);
    outline-offset: 1px;
  }
  .badge-bientot {
    display: inline-flex;
    align-items: center;
    padding: 2px 8px;
    border-radius: 99px;
    background: var(--kf-surface-2);
    color: var(--kf-texte-2);
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .bouton.danger {
    background: #b0304f;
    border-color: #b0304f;
    color: #ffffff;
    font-weight: 700;
  }
  .bouton.texte-erreur {
    color: var(--kf-erreur);
  }
  .champ {
    min-height: 44px;
    padding: 0 10px;
    border-radius: 10px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-fond);
    color: var(--kf-texte);
    font: inherit;
    width: 100%;
  }
  textarea.champ {
    padding: 10px;
    resize: vertical;
    min-height: 88px;
    line-height: 1.45;
  }

  /* Carte : picto et étoile */
  .ligne-titre-carte {
    display: flex;
    align-items: flex-start;
    gap: 6px;
  }
  .ligne-titre-carte .titre {
    flex: 1;
    min-width: 0;
  }
  .picto {
    flex: none;
    font-size: 20px;
    line-height: 1.1;
    --mdc-icon-size: 20px;
    color: var(--kf-texte-2);
  }
  .picto-projet:empty {
    display: none;
  }
  .etoile {
    flex: none;
    color: #b07a00;
    font-size: 15px;
    line-height: 1.35;
  }
  h2 .picto {
    margin-right: 6px;
  }

  /* Boutons de création */
  .bouton-plus {
    margin-left: auto;
    display: inline-grid;
    place-items: center;
    width: 32px;
    height: 32px;
    min-width: 32px;
    border-radius: 8px;
    border: 1px dashed var(--kf-bordure);
    background: transparent;
    color: var(--kf-texte-2);
    font-size: 20px;
    font-weight: 700;
    line-height: 1;
    padding: 0;
  }
  .couloirs .bouton-plus {
    width: 28px;
    height: 28px;
    min-width: 28px;
    margin-left: 6px;
  }
  .bouton-flottant {
    position: fixed;
    right: 18px;
    bottom: max(18px, env(safe-area-inset-bottom));
    z-index: 800;
    width: 56px;
    height: 56px;
    border-radius: 50%;
    border: 0;
    background: var(--kf-primaire);
    color: var(--kf-sur-primaire);
    font-size: 30px;
    font-weight: 600;
    line-height: 1;
    box-shadow: 0 6px 18px rgba(20, 32, 48, 0.3);
  }
  .bouton-icone.roue {
    color: var(--kf-texte-2);
  }

  /* Fiche ticket */
  dialog.fiche {
    max-width: min(760px, calc(100vw - 24px));
    max-height: calc(100dvh - 24px);
    overflow: hidden;
  }
  dialog.fiche.simplifiee {
    max-width: min(560px, calc(100vw - 24px));
  }
  .fiche-form {
    display: flex;
    flex-direction: column;
    max-height: calc(100dvh - 26px);
  }
  .fiche-tete {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 14px 18px;
    border-bottom: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
  }
  .fiche-tete h2 {
    margin: 0;
    flex: 1;
    font-size: 17px;
  }
  .projet-fiche {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-weight: 700;
    color: var(--kf-texte-2);
  }
  .fiche-corps {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 16px 18px;
    overflow-y: auto;
  }
  .fiche-pied {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding: 12px 18px;
    border-top: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
  }
  .fiche-pied kf-confirmation-inline {
    flex: 1;
  }
  .champ-fiche {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
    border: 0;
    margin: 0;
    padding: 0;
  }
  .champ-fiche > label,
  .heure-apparition > label,
  .etiquette-champ {
    font-weight: 700;
    font-size: 13px;
  }
  .rang-fiche {
    display: grid;
    grid-template-columns: 2fr 1fr;
    gap: 12px;
  }
  .rang-fiche.trois {
    grid-template-columns: 1fr 1fr 1fr;
  }
  .ligne-titre {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .picto-grand {
    flex: none;
    display: inline-grid;
    place-items: center;
    width: 48px;
    height: 48px;
    border-radius: 12px;
    background: var(--kf-surface-2);
    font-size: 28px;
    --mdc-icon-size: 28px;
  }
  .ligne-echeance {
    display: flex;
    gap: 6px;
  }
  .ligne-echeance input[type="time"] {
    max-width: 120px;
  }
  .segment-fiche {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 4px;
    border-radius: 12px;
    background: var(--kf-surface-2);
  }
  .segment-fiche button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 40px;
    padding: 0 12px;
    border: 1px solid transparent;
    border-radius: 9px;
    background: transparent;
    color: var(--kf-texte-2);
    font-weight: 600;
  }
  .segment-fiche button[aria-checked="true"] {
    background: var(--kf-surface);
    color: var(--kf-texte);
    font-weight: 700;
    box-shadow: 0 1px 2px rgba(20, 32, 48, 0.12);
  }
  .segment-fiche.petit button {
    min-height: 36px;
    padding: 0 8px;
    font-size: 12px;
  }
  .puce.membre {
    padding-left: 4px;
  }
  .ou-groupe {
    margin: 0 4px;
  }
  .tete-description {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .onglets-description {
    display: flex;
    gap: 4px;
  }
  .onglets-description button {
    min-height: 36px;
    padding: 0 10px;
    border: 1px solid var(--kf-bordure);
    border-radius: 8px;
    background: var(--kf-surface);
    font-size: 13px;
  }
  .onglets-description button[aria-selected="true"] {
    border-color: var(--kf-primaire);
    color: var(--kf-primaire);
    font-weight: 700;
  }
  .apercu-markdown {
    min-height: 88px;
  }
  .texte-sauve {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .puce-etiquette {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    min-height: 36px;
    padding: 0 4px 0 12px;
    border-radius: 99px;
    background: var(--kf-surface-2);
    font-size: 13px;
    font-weight: 600;
  }
  .puce-etiquette .retirer {
    width: 32px;
    height: 32px;
    border: 0;
    border-radius: 50%;
    background: transparent;
    font-size: 16px;
  }
  .champ.etiquette {
    width: auto;
    flex: 1;
    min-width: 140px;
  }
  .conflit-fiche {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .succes-idee {
    margin: 24px 0;
    text-align: center;
    font-size: 20px;
    font-weight: 700;
  }
  .aide-nature {
    margin-top: -2px;
  }

  /* Plein écran sur téléphone (fiche, formulaire simplifié, aperçu) */
  dialog.plein-ecran {
    width: 100vw;
    max-width: 100vw;
    height: 100dvh;
    max-height: 100dvh;
    margin: 0;
    border: 0;
    border-radius: 0;
  }
  dialog.plein-ecran .fiche-form {
    height: 100dvh;
    max-height: 100dvh;
  }
  dialog.plein-ecran .fiche-tete {
    position: sticky;
    top: 0;
    z-index: 1;
  }
  dialog.plein-ecran .fiche-tete .fermer {
    width: 44px;
    height: 44px;
  }
  dialog.plein-ecran .fiche-corps {
    flex: 1;
  }
  dialog.plein-ecran .fiche-pied {
    position: sticky;
    bottom: 0;
    padding-bottom: max(16px, env(safe-area-inset-bottom));
  }
  dialog.plein-ecran .rang-fiche,
  dialog.plein-ecran .rang-fiche.trois {
    grid-template-columns: 1fr;
  }

  /* Sélecteur de picto et recherche d'icônes */
  .selecteur-picto {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .grille-pictos {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .picto-choix {
    display: inline-grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 10px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    font-size: 22px;
    padding: 0;
    --mdc-icon-size: 22px;
  }
  .picto-choix[aria-checked="true"],
  .grille-pictos .aucun[aria-checked="true"] {
    border: 2px solid var(--kf-primaire);
    background: color-mix(in srgb, var(--kf-primaire) 12%, var(--kf-surface));
  }
  .recherche-icone {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px;
    border-radius: 12px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-fond);
  }
  .grille-icones {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
    gap: 6px;
    max-height: 240px;
    overflow-y: auto;
  }
  .icone-choix {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    padding: 0 8px;
    border-radius: 8px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    text-align: left;
    font-size: 12px;
  }
  .icone-choix[aria-selected="true"] {
    border-color: var(--kf-primaire);
  }
  .nom-icone {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* Markdown */
  .markdown > :first-child {
    margin-top: 0;
  }
  .markdown > :last-child {
    margin-bottom: 0;
  }
  .markdown p,
  .markdown ul,
  .markdown ol {
    margin: 0 0 8px;
  }
  .markdown ul,
  .markdown ol {
    padding-left: 22px;
  }
  .markdown li.case {
    list-style: none;
    margin-left: -18px;
  }
  .md-case {
    margin-right: 6px;
  }
  .markdown code {
    padding: 1px 4px;
    border-radius: 4px;
    background: var(--kf-surface-2);
    font-size: 0.92em;
  }
  .markdown a {
    color: var(--kf-primaire);
  }
  .description .markdown {
    white-space: normal;
  }

  /* Confirmation dans la page */
  .confirmation-inline {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 10px 12px;
    border-radius: 12px;
    border: 1px solid var(--kf-erreur);
    background: color-mix(in srgb, var(--kf-erreur) 8%, var(--kf-surface));
  }
  .confirmation-inline p {
    margin: 0;
    font-weight: 600;
  }
  .confirmation-inline .boutons {
    display: flex;
    gap: 8px;
  }

  /* Paramètres */
  .parametres {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .tete-parametres {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 14px;
  }
  .tete-parametres h1 {
    margin: 0;
    font-size: 22px;
  }
  .grille-parametres {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 520px), 1fr));
    gap: 16px;
    align-items: start;
  }
  kf-param-membres {
    order: 1;
  }
  .carte-param.ecrans {
    order: 2;
  }
  kf-param-groupes {
    order: 3;
  }
  kf-param-projets {
    order: 4;
  }
  .carte-param.options {
    order: 5;
  }
  /* P2-b : notifications aux parents, dans la colonne des options */
  kf-param-notifications {
    order: 6;
  }
  kf-param-archives {
    order: 7;
  }
  /* P2-a : archivage des membres et des groupes, entités des projets */
  .refus-param {
    flex-direction: column;
    align-items: flex-start;
  }
  .liste-ouverts {
    font-weight: 500;
  }
  .liste-ouverts ul {
    margin: 4px 0 0;
    padding-left: 20px;
  }
  .archive-grise kf-avatar {
    opacity: 0.55;
    filter: grayscale(1);
  }
  .archive-grise .nom-param {
    color: var(--kf-texte-2);
  }
  .sous-titre-param {
    margin: 6px 0 0;
    font-size: 14px;
    color: var(--kf-texte-2);
  }
  .ligne-projet-param > button {
    margin-left: auto;
  }
  /* Sous la ligne du projet (dernière ligne du flex, sous le nom). */
  .entite-todo {
    order: 10;
    flex-basis: 100%;
    padding-left: 34px;
    color: var(--kf-texte-2);
    font-size: 12px;
    font-weight: 500;
    overflow-wrap: anywhere;
  }
  .carte-param {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 16px;
    border-radius: var(--kf-rayon);
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
  }
  .tete-param {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .tete-param h2 {
    margin: 0;
    font-size: 17px;
  }
  .ligne-param {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 10px;
    padding: 8px 0;
    border-top: 1px solid var(--kf-bordure);
  }
  .ligne-param > button:last-child {
    margin-left: auto;
  }
  .nom-param {
    flex: 1;
    min-width: 120px;
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    font-weight: 700;
  }
  .detail-param {
    color: var(--kf-texte-2);
    font-size: 12px;
    font-weight: 500;
  }
  .badge-role {
    padding: 2px 8px;
    border-radius: 99px;
    font-size: 11px;
    font-weight: 700;
    background: color-mix(in srgb, var(--kf-primaire) 14%, var(--kf-surface));
    color: var(--kf-primaire);
  }
  .badge-role.enfant {
    background: color-mix(in srgb, #7650c4 16%, var(--kf-surface));
    color: color-mix(in srgb, #7650c4 50%, var(--kf-texte));
  }
  .nature-ligne {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .icone-projet-param {
    --mdc-icon-size: 20px;
  }
  .formulaire-param {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 12px;
    border-radius: 12px;
    background: var(--kf-fond);
  }
  .formulaire-param .boutons {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .palette {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .pastille-couleur {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    border: 2px solid var(--kf-surface);
    box-shadow: 0 0 0 1px var(--kf-bordure);
    padding: 0;
  }
  .pastille-couleur[aria-checked="true"] {
    box-shadow: 0 0 0 3px var(--kf-texte);
  }
  .couleur-libre {
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    background: transparent;
  }
  .choix-avatar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }
  .avatar-choix {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 52px;
    padding: 4px 12px 4px 6px;
    border-radius: 12px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    font-weight: 600;
  }
  .avatar-choix[aria-checked="true"] {
    border: 2px solid var(--kf-primaire);
  }
  /* P3-b : grille des avatars kawaii (8 colonnes, 4 au téléphone). */
  kf-choix-avatar {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .grille-kawaii {
    flex: 1 1 100%;
    display: grid;
    grid-template-columns: repeat(auto-fill, 52px);
    max-width: 486px;
    gap: 10px;
  }
  .etroit .grille-kawaii {
    grid-template-columns: repeat(4, 52px);
  }
  .kawaii-choix {
    position: relative;
    width: 52px;
    height: 52px;
    padding: 2px;
    border-radius: 50%;
    border: 2px solid var(--kf-surface);
  }
  .kawaii-choix img {
    width: 100%;
    height: 100%;
    display: block;
  }
  .coche-kawaii {
    position: absolute;
    right: -4px;
    bottom: -4px;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    border: 2px solid var(--kf-surface);
    display: grid;
    place-items: center;
    color: #ffffff;
    font-size: 11px;
    font-weight: 800;
  }
  .ligne-lien,
  .ligne-icone {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .cases {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    gap: 8px 14px;
  }
  .case-membre {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    font-weight: 600;
  }
  .case-membre input {
    width: 20px;
    height: 20px;
  }
  .liste-ecrans {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .case-ecran {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 10px;
    min-height: 48px;
    padding: 6px 12px;
    border-radius: 10px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    text-align: left;
  }
  .case-ecran .boite {
    width: 20px;
    height: 20px;
    border-radius: 5px;
    border: 2px solid var(--kf-texte-2);
  }
  .case-ecran[aria-checked="true"] .boite {
    background: var(--kf-primaire);
    border-color: var(--kf-primaire);
  }
  .case-ecran.non-conforme {
    border-color: var(--kf-erreur);
  }
  .explication-ecran {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: 4px 12px;
    margin: 0;
    font-size: 13px;
  }
  .explication-ecran dt {
    font-weight: 700;
  }
  .explication-ecran dd {
    margin: 0;
  }
  .ligne-option {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
    padding: 10px 0;
    border-top: 1px solid var(--kf-bordure);
  }
  /* P3-f : le choix « Langue », en tête des Options. */
  .ligne-langue {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 4px 0 12px;
  }
  .choix-langue {
    align-self: flex-start;
  }
  .texte-option {
    flex: 1;
    min-width: 200px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .ligne-nombre {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
  }
  .nombre-option {
    width: 84px;
  }
  /* Pistes fixes : le curseur est blanc avec tous les thèmes. */
  .interrupteur {
    position: relative;
    flex: none;
    width: 52px;
    height: 32px;
    border-radius: 99px;
    border: 0;
    background: #6b7785;
    padding: 0;
  }
  .interrupteur span {
    position: absolute;
    top: 4px;
    left: 4px;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: #ffffff;
    transition: left 0.15s;
  }
  .interrupteur[aria-checked="true"] {
    background: #21804a;
  }
  .interrupteur[aria-checked="true"] span {
    left: 24px;
  }
  .etroit .grille-parametres {
    /* minmax(0, …) : un contenu trop large ne peut plus élargir la colonne. */
    grid-template-columns: minmax(0, 1fr);
  }
  /* P2-b : notifications, relance échue, auteur système */
  .ligne-notif-parent {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 0;
    border-top: 1px solid var(--kf-bordure);
  }
  .tete-notif-parent {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
  }
  .cases-notif {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .case-notif {
    min-height: 44px;
  }
  .case-notif:disabled {
    opacity: 0.6;
  }
  .notif-membre {
    display: block;
    font-size: 12px;
    color: var(--kf-texte-2);
  }
  .relance-echue {
    display: inline-flex;
    align-self: flex-start;
    padding: 2px 8px;
    border-radius: 99px;
    font-size: 12px;
    font-weight: 700;
    color: var(--kf-texte);
    background: color-mix(in srgb, var(--kf-alerte) 22%, var(--kf-surface));
    border: 1px solid var(--kf-alerte);
  }
  dd.relance-echue {
    font-weight: 700;
  }
  .cree-par-automatisation {
    font-style: italic;
  }
  /* P3-a : tâches récurrentes (section « Répéter », carte, aperçu, Paramètres) */
  .repeter {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .segment-fiche.frequences button svg,
  .titre-recurrent svg,
  .arreter-repetition svg,
  .reprendre-repetition svg {
    flex: none;
    vertical-align: -3px;
    margin-right: 4px;
  }
  .section-repeter {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 14px;
    border: 1px solid var(--kf-bordure);
    border-radius: var(--kf-rayon);
    background: color-mix(in srgb, var(--kf-primaire) 4%, var(--kf-surface));
  }
  .choix-bases {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .choix-base {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    min-height: 44px;
    padding: 8px 12px;
    border: 1px solid var(--kf-bordure);
    border-radius: 10px;
    background: var(--kf-surface);
    text-align: left;
  }
  .choix-base[aria-checked="true"] {
    border: 2px solid var(--kf-primaire);
    padding: 7px 11px;
  }
  /* P3-i : « À partir de », juste sous le premier choix « Le jour prévu » et
     avant le second. Deux colonnes : le second choix à droite, sur la première
     rangée, le champ sous le premier ; une colonne : l'ordre du document. */
  .choix-apparitions > .choix-base[data-valeur="des_que_faite"] {
    grid-column: 2;
    grid-row: 1;
  }
  .choix-apparitions > .heure-apparition {
    grid-column: 1;
  }
  dialog.plein-ecran .choix-apparitions > .choix-base[data-valeur="des_que_faite"],
  dialog.plein-ecran .choix-apparitions > .heure-apparition {
    grid-column: auto;
    grid-row: auto;
  }
  .heure-apparition {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin: 4px 0 0 12px;
    padding-left: 12px;
    border-left: 3px solid color-mix(in srgb, var(--kf-primaire) 35%, transparent);
  }
  .ligne-heure-apparition {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  dialog.plein-ecran .heure-apparition {
    margin-left: 0;
  }
  /* Cible de 44 × 44 px au moins (« Vider » est un lien-bouton). */
  .lien.vider-heure-apparition {
    min-width: 44px;
    min-height: 44px;
    padding: 0 6px;
  }
  .ligne-intervalle {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    font-weight: 600;
  }
  .ligne-intervalle[aria-invalid="true"] {
    outline: 2px solid var(--kf-erreur);
    outline-offset: 2px;
    border-radius: 8px;
  }
  .bouton-rond {
    display: inline-grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border: 1px solid var(--kf-bordure);
    border-radius: 50%;
    background: var(--kf-surface);
    font-size: 18px;
    font-weight: 700;
    line-height: 1;
  }
  .bouton-rond.petit {
    width: 36px;
    height: 36px;
    font-size: 16px;
  }
  .valeur-intervalle {
    min-width: 24px;
    text-align: center;
    font-size: 16px;
    font-weight: 700;
  }
  .champ.court {
    width: auto;
    max-width: 160px;
  }
  .jours-semaine {
    display: flex;
    flex-wrap: nowrap;
    gap: 6px;
  }
  .jours-semaine[aria-invalid="true"] {
    outline: 2px solid var(--kf-erreur);
    outline-offset: 2px;
    border-radius: 99px;
  }
  .jour {
    flex: none;
    width: 36px;
    height: 36px;
    border: 1px solid var(--kf-bordure);
    border-radius: 50%;
    background: var(--kf-surface);
    color: var(--kf-texte-2);
    font-weight: 700;
  }
  .jour[aria-pressed="true"] {
    border-color: var(--kf-primaire);
    background: var(--kf-primaire);
    color: var(--kf-sur-primaire);
  }
  .rang-fiche.deux-egaux {
    grid-template-columns: 1fr 1fr;
  }
  .ordre {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .ordre-rotation {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .rang-rotation {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 2px;
    border-radius: 99px;
    background: var(--kf-surface);
    border: 1px solid var(--kf-bordure);
  }
  .rang-rotation .qui {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 0 4px;
    font-size: 13px;
    font-weight: 600;
  }
  .resume-repeter {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
    border-radius: 10px;
    background: var(--kf-surface);
    border: 1px solid var(--kf-bordure);
  }
  .resume-en-clair {
    margin: 0;
    font-weight: 700;
  }
  .prochaines {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
    min-height: 32px;
    transition: opacity 0.2s;
  }
  .prochaines.calcul {
    opacity: 0.5;
  }
  .puce-date {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 32px;
    padding: 2px 10px 2px 4px;
    border-radius: 99px;
    background: color-mix(in srgb, var(--kf-primaire) 10%, var(--kf-surface));
    font-size: 13px;
    font-weight: 600;
  }
  .ligne-regle {
    margin: 0;
  }
  .case-recalcul {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    min-height: 44px;
  }
  .case-recalcul input {
    width: 20px;
    height: 20px;
    margin-top: 2px;
  }
  .mention-partages {
    margin: 0;
  }
  .colonne-fixee {
    margin-top: -2px;
  }
  fieldset.cette-carte {
    gap: 12px;
    padding: 12px;
    border: 1px dashed var(--kf-bordure);
    border-radius: var(--kf-rayon);
  }
  fieldset.cette-carte > legend {
    padding: 0 6px;
  }
  .repetition-terminee {
    align-self: center;
  }
  .carte .recurrent {
    display: inline-flex;
    align-items: center;
    color: var(--kf-texte-2);
  }
  .ligne-recurrence {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0;
    font-size: 13px;
    font-weight: 600;
    color: var(--kf-texte-2);
  }
  .liste-regles {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .ligne-regle.ligne-param {
    align-items: flex-start;
  }
  .picto-regle {
    flex: none;
    display: inline-grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 10px;
    background: var(--kf-surface-2);
    font-size: 20px;
  }
  .texte-regle {
    flex: 1;
    min-width: 180px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    /* 1.6.0 : un titre sans espace ne pousse pas la ligne au-delà du bord. */
    overflow-wrap: anywhere;
  }
  .badge-etat {
    padding: 2px 8px;
    border-radius: 99px;
    font-size: 11px;
    font-weight: 700;
    background: var(--kf-surface-2);
    color: var(--kf-texte-2);
  }
  .badge-etat.active {
    background: color-mix(in srgb, var(--kf-succes) 16%, var(--kf-surface));
    color: var(--kf-succes);
  }
  .boutons-regle {
    display: flex;
    gap: 6px;
  }
  /* Reprise d'une règle terminée : éditeur de la fin, sous la ligne. */
  .reprise-fin {
    flex: 1 1 100%;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px;
    border: 1px dashed var(--kf-bordure);
    border-radius: var(--kf-rayon);
  }
  .reprise-fin .aide {
    margin: 0;
  }
  .reprise-fin .boutons-regle {
    flex-wrap: wrap;
  }
  .reprise-fin .segment-fiche.fins button {
    flex: 1 1 auto;
    justify-content: center;
  }
  .lien {
    align-self: flex-start;
    min-height: 32px;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--kf-primaire);
    font-weight: 600;
    text-decoration: underline;
  }
  /* Téléphone : une colonne, sélecteurs à la ligne (2 × 2), 7 jours sur une ligne. */
  dialog.plein-ecran .segment-fiche.frequences button,
  dialog.plein-ecran .segment-fiche.modes-qui button,
  dialog.plein-ecran .segment-fiche.fins button {
    flex: 1 1 calc(50% - 4px);
    justify-content: center;
  }
  dialog.plein-ecran .choix-bases,
  dialog.plein-ecran .rang-fiche.deux-egaux {
    grid-template-columns: 1fr;
  }
  dialog.plein-ecran .section-repeter {
    padding: 12px 10px;
  }
`;
