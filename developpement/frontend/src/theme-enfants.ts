/**
 * Styles du mode enfants (P3-b, analyse 3.9.2) : maquette VueEnfants, sans
 * police externe (police du système, en gras). Les grandes surfaces sont
 * teintées par color-mix() à partir des variables du thème de HA, pour rester
 * lisibles en thème sombre ; les puces gardent les couples texte et fond de
 * la maquette, lisibles dans les deux thèmes.
 *
 * Toute cible du mode enfants a au moins 48 × 48 px. Sous
 * prefers-reduced-motion: reduce, aucune animation ni transition.
 */
import { css } from "lit";

/** Taille minimale d'une cible tactile du mode enfants (px). */
export const CIBLE_ENFANTS_PX = 48;

export const stylesEnfants = css`
  .panneau {
    --kf-jaune: color-mix(in srgb, #f7c234 18%, var(--kf-surface));
    --kf-jaune-bord: color-mix(in srgb, #e0b43a 45%, var(--kf-surface));
  }
  :host([data-mode-enfants]),
  .mode-enfants {
    background: color-mix(in srgb, var(--kf-primaire) 6%, var(--kf-fond));
    font-size: 16px;
  }
  /*
   * Cibles d'au moins 48 × 48 px (CA19). Les cibles plus grandes (tuiles,
   * « J'envoie », envies) sont préfixées par .panneau pour l'emporter.
   */
  .mode-enfants button,
  .mode-enfants [role="radio"],
  .mode-enfants a {
    min-height: 48px;
    min-width: 48px;
  }
  kf-vue-enfants,
  kf-carte-enfant,
  kf-tirelire,
  kf-felicitation,
  kf-qui-es-tu {
    display: block;
    min-width: 0;
  }
  kf-vue-enfants {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  /* En-tête */
  .entete-enfants h1 {
    margin: 0;
    font-size: 30px;
    font-weight: 800;
    letter-spacing: -0.01em;
  }
  .etroit .entete.entete-enfants {
    flex-wrap: wrap;
  }
  /* Téléphone, en-tête habituel : l'interrupteur et « À valider » sans libellé visible. */
  .etroit .entete:not(.entete-enfants) .libelle-court {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
  .etroit .entete:not(.entete-enfants) {
    flex-wrap: wrap;
  }
  .etroit .entete:not(.entete-enfants) .interrupteur-enfants {
    order: 20;
    flex: none;
    padding: 0 6px;
  }
  .etroit .entete:not(.entete-enfants) .a-valider-entete {
    order: 21;
    flex: none;
    padding: 0 10px;
  }
  /* 1.6.0 : la roue des Paramètres finit la dernière ligne, à droite, avec la
     même marge que le menu à gauche (elle touchait le bord). */
  .etroit .entete:not(.entete-enfants) .roue {
    order: 30;
    flex: none;
    margin-left: auto;
  }
  .etroit .entete-enfants h1 {
    flex: 1 1 160px;
    font-size: 20px;
  }
  .etroit .entete-enfants .qui {
    font-size: 15px;
  }
  .interrupteur-enfants {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 10px;
    min-height: 48px;
    padding: 0 14px 0 8px;
    border-radius: 99px;
    border: 2px solid var(--kf-bordure);
    background: var(--kf-surface);
    font-weight: 700;
    overflow: hidden;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
  }
  .icone-mode,
  .icone-a-valider {
    display: inline-flex;
    flex: none;
  }
  .retour-auto {
    font-weight: 700;
  }
  .interrupteur-enfants .glissiere {
    width: 40px;
    height: 24px;
    flex: none;
    display: flex;
    align-items: center;
    padding: 0 3px;
    border-radius: 99px;
    background: #6b7785;
  }
  .interrupteur-enfants .glissiere span {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: #ffffff;
  }
  .interrupteur-enfants[aria-checked="true"] .glissiere {
    justify-content: flex-end;
    background: #21804a;
  }
  .anneau-maintien {
    position: absolute;
    left: 0;
    bottom: 0;
    width: 100%;
    height: 4px;
    background: #21804a;
    transform: scaleX(0);
    transform-origin: left;
  }
  .interrupteur-enfants.maintien .anneau-maintien {
    animation: kf-maintien 2s linear forwards;
  }
  @keyframes kf-maintien {
    to {
      transform: scaleX(1);
    }
  }
  .bouton.creer.idee-enfant {
    min-height: 48px;
    padding: 0 20px;
    border-radius: 99px;
    border-color: #6d3fc0;
    background: #6d3fc0;
    color: #ffffff;
    font-size: 16px;
    font-weight: 800;
    box-shadow: 0 4px 0 #4a2a86;
  }

  /* « Qui es-tu ? » habillé (plein écran) et compact */
  .qui-es-tu.habille h1 {
    font-size: 42px;
    font-weight: 800;
  }
  .qui-es-tu.habille .bouton-enfant {
    min-width: 240px;
    padding: 24px 28px;
    border-radius: 32px;
    border: 4px solid var(--kf-bordure);
    box-shadow: 0 5px 0 var(--kf-bordure);
  }
  .qui-es-tu.habille .bouton-enfant .prenom {
    font-size: 30px;
    font-weight: 800;
  }
  .qui-es-tu.habille .bouton-enfant .taches {
    font-size: 18px;
  }
  .haut-enfants {
    display: flex;
    flex-wrap: wrap;
    gap: 18px;
    align-items: stretch;
  }
  .haut-enfants > * {
    flex: 1 1 420px;
  }
  .qui-compact {
    display: flex;
    flex-direction: column;
    gap: 12px;
    height: 100%;
    padding: 16px 20px;
    border-radius: 26px;
    border: 2px solid var(--kf-bordure);
    background: var(--kf-surface);
  }
  .qui-compact h2,
  .a-prendre-enfants h2 {
    margin: 0;
    font-size: 24px;
    font-weight: 800;
  }
  .rangee-qui {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 16px;
  }
  .enfant-compact {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 10px 18px;
    border-radius: 26px;
    border: 4px solid transparent;
    background: var(--kf-surface);
  }
  .enfant-compact[aria-checked="true"] {
    border-color: var(--kf-texte);
    background: var(--kf-jaune);
    box-shadow: 0 5px 0 var(--kf-texte);
  }
  .enfant-compact .prenom {
    font-size: 20px;
    font-weight: 800;
  }
  .aide-qui {
    flex: 1 1 180px;
    color: var(--kf-texte-2);
    font-size: 15px;
    font-weight: 700;
    line-height: 1.4;
  }

  /* Tirelire */
  .tirelire {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 14px 18px;
    height: 100%;
    padding: 16px 20px;
    border-radius: 26px;
    border: 2px solid var(--kf-jaune-bord);
    background: var(--kf-jaune);
  }
  .cadre-cochon {
    width: 76px;
    height: 76px;
    flex: none;
    display: grid;
    place-items: center;
    border-radius: 22px;
    background: var(--kf-surface);
    color: #c2557a;
  }
  .cochon .corps {
    fill: #ffd3e0;
  }
  .tirelire-chiffres {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .tirelire-de {
    font-size: 19px;
    font-weight: 700;
  }
  .tirelire-total {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 46px;
    font-weight: 800;
    line-height: 1;
  }
  .tirelire-semaine,
  .tirelire-reserve {
    font-size: 15px;
    font-weight: 800;
  }
  .tirelire-envie {
    margin-left: auto;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }
  .panneau .bouton-envie {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    min-height: 72px;
    padding: 10px 18px;
    border: 0;
    border-radius: 22px;
    background: #c2410c;
    color: #ffffff;
    font-size: 17px;
    font-weight: 800;
    box-shadow: 0 5px 0 #8a2e08;
  }
  .bouton-envie.manque {
    background: #efe8d2;
    color: #6e5f33;
    box-shadow: 0 5px 0 #d9cfae;
  }
  .libelle-envie {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  .rangee-etoiles {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 3px;
  }
  .gratuit {
    font-size: 13px;
    font-weight: 800;
    text-align: center;
  }
  .etoile-svg.pleine path {
    fill: #f7c234;
    stroke: #b07a00;
  }
  .etoile-svg.manquante path {
    fill: #d6d0c0;
    stroke: #b3aa92;
  }
  .bouton-envie:not(.manque) .etoile-svg.pleine path {
    stroke: #ffffff;
  }

  /* « Qui veut s'en occuper ? » */
  .a-prendre-enfants {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 18px;
    border-radius: 28px;
    border: 2px solid var(--kf-jaune-bord);
    background: var(--kf-jaune);
  }
  .tete-a-prendre {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px 12px;
  }
  .aide-a-prendre {
    font-size: 15px;
    font-weight: 700;
    color: color-mix(in srgb, var(--kf-texte-2) 50%, var(--kf-texte));
  }
  .tout-est-pris {
    font-size: 16px;
    font-weight: 800;
  }
  .grille-a-prendre {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 14px;
  }
  .etroit .grille-a-prendre {
    grid-template-columns: 1fr;
  }

  /* Carte enfant */
  .carte-enfant {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px;
    border-radius: 18px;
    border: 2px solid transparent;
    background: var(--kf-surface);
    box-shadow: 0 3px 0 rgba(27, 36, 51, 0.1);
    cursor: pointer;
  }
  .carte-enfant.idee {
    border: 2px dashed #a98ae0;
  }
  .carte-enfant.faite {
    border-color: color-mix(in srgb, #21804a 35%, var(--kf-surface));
    background: color-mix(in srgb, #21804a 8%, var(--kf-surface));
    box-shadow: 0 3px 0 color-mix(in srgb, #21804a 35%, var(--kf-surface));
  }
  .carte-enfant.a-prendre {
    gap: 14px;
    padding: 16px;
    border-radius: 22px;
    border-color: var(--kf-jaune-bord);
    box-shadow: 0 4px 0 var(--kf-jaune-bord);
  }
  .carte-enfant.envoi {
    opacity: 0.7;
  }
  .tete-carte-enfant {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .a-prendre .tete-carte-enfant {
    gap: 14px;
  }
  .picto-enfant-cadre {
    position: relative;
    flex: none;
    display: flex;
  }
  .picto-enfant {
    width: 52px;
    height: 52px;
    display: grid;
    place-items: center;
    border-radius: 15px;
    font-size: 32px;
    line-height: 1;
    --mdc-icon-size: 32px;
  }
  .a-prendre .picto-enfant {
    width: 64px;
    height: 64px;
    border-radius: 18px;
    font-size: 40px;
    --mdc-icon-size: 40px;
  }
  .coin-etoile {
    position: absolute;
    top: -9px;
    right: -9px;
    width: 30px;
    height: 30px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    border: 2px solid #f1d36b;
    background: #ffffff;
    box-shadow: 0 2px 0 rgba(27, 36, 51, 0.12);
  }
  .a-prendre .coin-etoile {
    top: -10px;
    right: -10px;
    width: 36px;
    height: 36px;
  }
  .corps-carte-enfant {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .titre-enfant {
    font-size: 16px;
    font-weight: 800;
    line-height: 1.25;
    overflow-wrap: anywhere;
  }
  .a-prendre .titre-enfant {
    font-size: 18px;
  }
  .reperes-enfant {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .puce-enfant {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 10px;
    border-radius: 99px;
    background: #eef3f8;
    color: #33475e;
    font-size: 13px;
    font-weight: 800;
  }
  .puce-enfant.retard {
    background: #ffe6cc;
    color: #8a3d00;
  }
  .puce-enfant.plus-etoile,
  .puce-enfant.prix-envie {
    background: #fff3c4;
    color: #5c4400;
  }
  .puce-enfant.epingle {
    background: #e3edf9;
    color: #24476e;
  }
  .puce-enfant.demandee {
    background: #ede4fb;
    color: #5b34a3;
  }
  .action-enfant {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 48px;
    padding: 0 12px;
    border: 0;
    border-radius: 14px;
    color: #ffffff;
    font-size: 16px;
    font-weight: 800;
  }
  .action-enfant.commencer {
    background: #9a5b00;
    box-shadow: 0 3px 0 #6e4100;
  }
  .action-enfant.finir {
    background: #1f7a45;
    box-shadow: 0 3px 0 #145230;
  }
  .action-enfant.reprendre {
    background: #5b6b7d;
    box-shadow: 0 3px 0 #3d4955;
  }
  .action-enfant.bloquee {
    background: #e4e8ed;
    color: #4b5866;
    box-shadow: 0 3px 0 #c9d0d8;
    cursor: default;
  }
  .pas-moi {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 48px;
    border-radius: 14px;
    border: 2px solid #c9b46a;
    background: #fffaf0;
    color: #6b5310;
    font-size: 15px;
    font-weight: 800;
  }
  .preneurs {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
  }
  .c-est-moi {
    font-size: 14px;
    font-weight: 800;
    color: var(--kf-texte-2);
  }
  .preneur {
    width: 60px;
    height: 60px;
    display: grid;
    place-items: center;
    padding: 0;
    border-radius: 50%;
    border: 0;
    background: transparent;
  }
  /* Limite d'en-cours atteinte : grisé, mais touchable pour le retour doux. */
  .preneur.bloque {
    opacity: 0.45;
    filter: grayscale(1);
  }

  /* Couloirs */
  .tableau-enfants {
    min-width: 1100px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .ligne-colonnes-enfants {
    display: grid;
    gap: 12px;
    padding: 0 14px;
  }
  .colonne-enfant {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0;
    padding: 4px 2px;
    font-size: 18px;
    font-weight: 800;
  }
  .colonne-enfant .nombre {
    margin-left: auto;
    font-size: 15px;
    color: var(--kf-texte-2);
  }
  .icone-colonne {
    width: 34px;
    height: 34px;
    flex: none;
    display: grid;
    place-items: center;
    border-radius: 12px;
    color: #ffffff;
  }
  .colonne-enfant.repliee {
    justify-content: center;
    padding: 0;
  }
  .deplier-pause {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    width: 56px;
    padding: 4px 0;
    border: 0;
    border-radius: 14px;
    background: transparent;
  }
  .replier-pause {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0;
    border: 0;
    background: transparent;
    font: inherit;
    color: inherit;
  }
  .deplier-pause .nombre {
    margin: 0;
    font-weight: 800;
  }
  .couloir-enfant {
    display: grid;
    gap: 12px;
    padding: 14px;
    border-radius: 26px;
    border: 3px solid transparent;
    align-items: start;
  }
  .tete-couloir-enfant {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 2px;
  }
  .qui-couloir {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
  }
  .prenom-couloir {
    font-size: 22px;
    font-weight: 800;
  }
  .jauge {
    display: flex;
    align-items: center;
    gap: 5px;
  }
  .case-jauge {
    width: 22px;
    height: 12px;
    border-radius: 99px;
    border: 2px solid;
  }
  .jauge-texte {
    margin-left: 4px;
    padding: 1px 9px;
    border-radius: 99px;
    background: var(--kf-surface);
    font-size: 16px;
    font-weight: 700;
  }
  .pastille-etoiles {
    align-self: flex-start;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 48px;
    padding: 0 14px 0 10px;
    border-radius: 99px;
    border: 2px solid #f1d36b;
    background: #fff3c4;
    color: #5c4400;
    font-size: 22px;
    font-weight: 800;
  }
  .cellule-enfant {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-height: 60px;
  }
  .cellule-enfant.repliee {
    align-self: stretch;
    border-radius: 14px;
    background: color-mix(in srgb, #c0375b 8%, transparent);
  }

  /* Téléphone : un couloir à la fois */
  .couloir-enfant.etroit {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 12px;
    border-radius: 22px;
  }
  .colonne-etroite {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .etroit .haut-enfants > * {
    flex-basis: 100%;
  }
  .etroit .tete-couloir-enfant {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
  }

  /* Félicitation : étoiles qui grossissent et s'effacent (transform, opacité). */
  .felicitation {
    position: relative;
    display: inline-flex;
    align-self: flex-start;
    padding: 6px 12px;
    border-radius: 14px;
    background: #1f7a45;
    color: #ffffff;
    font-size: 15px;
    font-weight: 800;
  }
  .etincelles span {
    position: absolute;
    top: -14px;
    color: #f7c234;
    font-size: 18px;
    opacity: 0;
    animation: kf-etincelle 1.2s ease-out forwards;
  }
  .etincelles span:nth-child(1) {
    left: 4px;
  }
  .etincelles span:nth-child(2) {
    left: 45%;
    animation-delay: 0.15s;
  }
  .etincelles span:nth-child(3) {
    right: 4px;
    animation-delay: 0.3s;
  }
  @keyframes kf-etincelle {
    0% {
      opacity: 1;
      transform: translateY(0) scale(0.4);
    }
    100% {
      opacity: 0;
      transform: translateY(-16px) scale(1.4);
    }
  }

  /* Message doux (limite d'en-cours en mode enfants) */
  .notification.douce {
    align-items: center;
    border: 2px solid #f1dc8c;
    border-left-width: 2px;
    background: #fff7d6;
    color: #5c4400;
    font-size: 17px;
    font-weight: 800;
  }
  .notification.douce .bouton-icone {
    border-color: #b07a00;
    background: transparent;
    color: #5c4400;
  }
  .jauge-douce {
    display: inline-flex;
    gap: 3px;
  }
  .jauge-douce span {
    width: 16px;
    height: 10px;
    border-radius: 99px;
    background: #b07a00;
  }

  /* « J'ai une idée » (maquette IdeeEnfant) */
  kf-idee-enfant,
  kf-mes-etoiles,
  kf-idees-a-valider,
  kf-ligne-a-valider,
  kf-param-etoiles {
    display: block;
    min-width: 0;
  }
  .idee-enfant,
  .mes-etoiles,
  .idees-a-valider {
    display: flex;
    flex-direction: column;
    gap: 18px;
    padding: 18px 20px 24px;
    border-radius: 28px;
    background: var(--kf-surface);
    border: 2px solid var(--kf-bordure);
  }
  .etroit .idee-enfant,
  .etroit .mes-etoiles,
  .etroit .idees-a-valider {
    padding: 12px;
    border-radius: 20px;
  }
  .tete-idee {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 14px;
  }
  .tete-idee h1 {
    margin: 0;
    font-size: 30px;
    font-weight: 800;
  }
  .etroit .tete-idee h1 {
    font-size: 22px;
  }
  .idee-enfant h2,
  .mes-etoiles h2 {
    margin: 0;
    font-size: 26px;
    font-weight: 800;
  }
  .etapes-idee {
    display: inline-flex;
    gap: 8px;
  }
  .point-etape {
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--kf-surface-2);
    border: 2px solid var(--kf-bordure);
  }
  .point-etape.fait {
    background: color-mix(in srgb, #6d3fc0 70%, var(--kf-texte));
    border-color: color-mix(in srgb, #6d3fc0 70%, var(--kf-texte));
  }
  .tuiles-idee {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px;
  }
  .etroit .tuiles-idee {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
  .panneau .tuile-idee {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    min-height: 236px;
    border-radius: 28px;
    border: 3px solid color-mix(in srgb, #6d3fc0 30%, var(--kf-surface));
    background: color-mix(in srgb, #6d3fc0 8%, var(--kf-surface));
    box-shadow: 0 5px 0 color-mix(in srgb, #6d3fc0 30%, var(--kf-surface));
  }
  .etroit .tuile-idee {
    min-height: 130px;
  }
  .picto-tuile {
    font-size: 72px;
    line-height: 1;
  }
  .etroit .picto-tuile {
    font-size: 48px;
  }
  .mot-tuile {
    font-size: 24px;
    font-weight: 800;
  }
  .raconter-idee {
    display: flex;
    flex-direction: column;
    gap: 16px;
    max-width: 760px;
  }
  .champ-idee {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 18px;
    font-weight: 700;
  }
  .champ-idee .champ {
    min-height: 56px;
    font-size: 20px;
  }
  .apercu-idee {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 14px 18px;
    border-radius: 22px;
    border: 3px dashed;
    background: var(--kf-surface);
  }
  .apercu-idee .picto-tuile {
    font-size: 52px;
  }
  .apercu-idee .titre-enfant {
    flex: 1;
    font-size: 22px;
  }
  .aide-idee {
    font-size: 16px;
    font-weight: 700;
    color: var(--kf-texte-2);
  }
  .panneau .envoyer-idee {
    min-height: 96px;
    border: 0;
    border-radius: 28px;
    background: #1f7a45;
    color: #ffffff;
    font-size: 28px;
    font-weight: 800;
    box-shadow: 0 6px 0 #145230;
  }
  .manque-envie {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .retour-idee {
    align-self: flex-start;
  }
  .idee-partie {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    padding: 24px 12px;
    text-align: center;
  }
  .idee-partie .picto-tuile {
    font-size: 96px;
  }
  .idee-partie p {
    margin: 0;
    font-size: 20px;
    font-weight: 700;
  }
  .boutons-idee {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 14px;
  }
  .boutons-idee .bouton {
    min-height: 56px;
    padding: 0 24px;
    border-radius: 99px;
    font-size: 18px;
    font-weight: 800;
  }

  /* « Mes étoiles » (maquette EtoilesA) */
  .tirelire.grande {
    height: auto;
  }
  .grille-etoiles {
    flex: 1 1 280px;
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .case-etoile.libre .etoile-svg path {
    stroke: color-mix(in srgb, #b3aa92 70%, var(--kf-texte));
  }
  .case-etoile.reservee svg {
    opacity: 0.45;
  }
  .comment-gagner,
  .envies {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .comment-gagner h2,
  .envies h2 {
    font-size: 22px;
  }
  .regle-etoile {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 17px;
    font-weight: 700;
  }
  .liste-envies {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: 12px;
  }
  .etroit .liste-envies {
    grid-template-columns: 1fr;
  }
  .envie-suggeree {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
    padding: 14px;
    border-radius: 20px;
    border: 2px solid var(--kf-jaune-bord, #f1dc8c);
    background: var(--kf-surface);
  }
  .envie-suggeree .picto-enfant {
    background: color-mix(in srgb, #f7c234 18%, var(--kf-surface));
  }
  .action-envie {
    flex: 1 1 100%;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .encore {
    font-size: 15px;
    font-weight: 800;
  }
  .panneau .je-la-veux {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 58px;
    padding: 0 22px;
    border: 0;
    border-radius: 20px;
    background: #c2410c;
    color: #ffffff;
    font-size: 18px;
    font-weight: 800;
    box-shadow: 0 5px 0 #8a2e08;
  }
  .panneau .autre-envie {
    align-self: flex-start;
    min-height: 56px;
    font-size: 17px;
    font-weight: 800;
  }

  /* « Idées à valider » (maquette Mobile) */
  .liste-a-valider {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .ligne-valider-enfant {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 14px;
    padding: 12px;
    border-radius: var(--kf-rayon);
    border: 1px dashed #a98ae0;
    background: var(--kf-surface);
  }
  .ligne-valider-enfant.envie {
    border-style: solid;
    border-color: #f1d36b;
    background: color-mix(in srgb, #f7c234 8%, var(--kf-surface));
  }
  .qui-valider {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .picto-valider {
    font-size: 34px;
    line-height: 1;
    --mdc-icon-size: 34px;
  }
  .corps-valider {
    flex: 1 1 180px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .corps-valider .genre {
    font-size: 13px;
    font-weight: 700;
    color: color-mix(in srgb, #5b34a3 50%, var(--kf-texte));
  }
  .corps-valider .genre-envie {
    color: color-mix(in srgb, #7a5600 50%, var(--kf-texte));
  }
  .titre-valider {
    font-size: 16px;
    font-weight: 700;
  }
  .ligne-valider-enfant .actions-valider {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .etroit .ligne-valider-enfant .actions-valider {
    flex: 1 1 100%;
  }
  .choix-envie {
    display: inline-flex;
    flex-direction: column;
    gap: 2px;
    max-width: 200px;
  }
  .nature-valider button {
    min-width: 44px;
  }
  .a-valider-entete {
    font-weight: 700;
  }
  .nombre-a-valider {
    min-width: 22px;
    padding: 1px 7px;
    border-radius: 99px;
    background: #6d3fc0;
    color: #ffffff;
    font-size: 13px;
    font-weight: 800;
  }

  /* Paramètres : prix d'une envie et tirelires (carte placée après les options) */
  kf-param-etoiles {
    order: 5;
  }
  .prix-envie-param {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
    margin-top: 8px;
    padding: 10px 12px;
    border-radius: 12px;
    border: 1px solid #f1dc8c;
    background: color-mix(in srgb, #f7c234 16%, var(--kf-surface));
  }
  .prix-envie-param .aide {
    color: color-mix(in srgb, var(--kf-texte-2) 50%, var(--kf-texte));
  }
  .stepper-prix {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .valeur-prix {
    min-width: 84px;
    text-align: center;
    font-size: 16px;
    font-weight: 800;
  }
  .chiffres-tirelire {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 10px;
    flex: 1;
  }
  .dispo-tirelire {
    font-size: 16px;
  }
  .correction-etoiles {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px;
    border-radius: 12px;
    background: var(--kf-surface-2);
  }
  .ligne-correction {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .montant-correction {
    width: 90px;
  }
  .apercu-correction {
    font-size: 18px;
    font-weight: 800;
  }
  .journal-etoiles {
    margin: 0;
    padding: 0 0 0 4px;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .journal-etoiles li {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 10px;
    padding: 6px 0;
    border-bottom: 1px solid var(--kf-bordure);
  }
  .date-journal {
    min-width: 64px;
    color: var(--kf-texte-2);
    font-weight: 600;
  }
  .texte-journal {
    font-weight: 700;
  }
  .tirelires-archives summary {
    min-height: 44px;
    display: flex;
    align-items: center;
    cursor: pointer;
    font-weight: 700;
  }

  /* P3-c : un enfant à la fois (maquette Tablette, carte murale) */
  kf-vue-un-enfant {
    display: block;
    min-width: 0;
  }
  .un-enfant {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .tete-un-enfant {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 14px;
  }
  .prenom-un-enfant {
    margin: 0;
    font-size: 30px;
    font-weight: 800;
  }
  .tete-un-enfant .pastille-etoiles {
    align-self: center;
  }
  /* « Mes tâches » à gauche, « Qui veut s'en occuper ? » à droite (38 %,
     300 px au moins) ; sous 700 px de large, l'un sous l'autre (E1). */
  .blocs-un-enfant {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(300px, 38%);
    gap: 16px;
    align-items: start;
  }
  .blocs-un-enfant.empile {
    grid-template-columns: minmax(0, 1fr);
  }
  .mes-taches-un-enfant {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
    padding: 14px;
    border-radius: 26px;
  }
  .tete-mes-taches {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
  }
  .tete-mes-taches h3,
  .a-prendre-un-enfant h3 {
    margin: 0;
    font-size: 24px;
    font-weight: 800;
  }
  .lignes-un-enfant,
  .liste-a-prendre-un-enfant {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .rien-a-faire-un-enfant {
    padding: 18px;
    border-radius: 20px;
    background: color-mix(in srgb, var(--kf-surface) 70%, transparent);
    font-size: 18px;
    font-weight: 800;
  }
  .carte-enfant.ligne-enfant {
    flex-direction: row;
    align-items: center;
    gap: 14px;
    padding: 12px 12px 12px 14px;
    border-radius: 22px;
    border-color: var(--kf-surface);
  }
  .carte-enfant.ligne-enfant[data-statut="en_cours"] {
    border-color: color-mix(in srgb, #f0c77a 80%, var(--kf-surface));
  }
  .ligne-enfant .picto-enfant {
    width: 68px;
    height: 68px;
    border-radius: 18px;
    font-size: 42px;
    --mdc-icon-size: 42px;
  }
  .ligne-enfant .titre-enfant {
    font-size: 19px;
  }
  .ligne-enfant .reperes-enfant .puce-enfant {
    font-size: 14px;
  }
  .puce-enfant.etat-ligne.en_cours {
    background: #fbecd2;
    color: #7a4800;
  }
  .puce-enfant.etat-ligne.retard {
    background: #ffe6cc;
    color: #8a3d00;
  }
  .ligne-enfant .action-enfant {
    flex: none;
    min-width: 170px;
    min-height: 60px;
    padding: 0 16px;
    border-radius: 18px;
    font-size: 18px;
  }
  .ligne-enfant .pas-moi {
    flex: none;
    min-height: 60px;
    padding: 0 14px;
    border-radius: 18px;
  }
  .etroit .ligne-enfant,
  .empile .ligne-enfant {
    flex-wrap: wrap;
  }
  .pied-mes-taches {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    padding: 8px 12px;
    border-radius: 18px;
    background: color-mix(in srgb, var(--kf-surface) 70%, transparent);
  }
  .titre-fini {
    font-size: 15px;
    font-weight: 800;
    color: var(--kf-succes);
  }
  .fini-un-enfant {
    position: relative;
    flex: none;
    display: flex;
  }
  .picto-fini {
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    border-radius: 12px;
    background: color-mix(in srgb, #21804a 18%, var(--kf-surface));
    font-size: 26px;
    line-height: 1;
    --mdc-icon-size: 26px;
  }
  .fini-un-enfant .coin-etoile {
    top: -7px;
    right: -7px;
    width: 24px;
    height: 24px;
  }
  .idees-attente {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 12px;
    border-radius: 99px;
    border: 2px dashed #a98ae0;
    background: var(--kf-surface);
    color: color-mix(in srgb, #5b34a3 50%, var(--kf-texte));
    font-size: 15px;
    font-weight: 800;
  }
  .a-prendre-un-enfant {
    min-width: 0;
    padding: 14px;
    border-radius: 26px;
  }
  .preneur.unique {
    width: auto;
    height: auto;
    min-height: 56px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 0 18px 0 8px;
    border-radius: 16px;
    border: 3px solid var(--kf-primaire);
    background: var(--kf-surface);
    font-size: 18px;
    font-weight: 800;
  }
  .aide-un-enfant {
    margin: 0;
    font-size: 14px;
    font-weight: 700;
    color: var(--kf-texte-2);
  }

  @media (prefers-reduced-motion: reduce) {
    .mode-enfants *,
    .mode-enfants *::before,
    .mode-enfants *::after {
      animation: none !important;
      transition: none !important;
    }
    .interrupteur-enfants.maintien .anneau-maintien {
      transform: scaleX(1);
      opacity: 0.6;
    }
  }
`;
