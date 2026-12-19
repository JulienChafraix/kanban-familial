/**
 * P3-h : styles des envies proposées par les parents (maquettes
 * EnviesEnfant, ParametresEnvies et EnviesMobile). Police du système, en
 * gras ; grandes surfaces teintées par color-mix() à partir du thème de HA
 * (lisibles en thème sombre) ; puces et étoiles aux couleurs des maquettes.
 * Toute cible du mode enfants fait au moins 48 × 48 px ; aucune animation
 * (rien à couper sous prefers-reduced-motion).
 */
import { css } from "lit";

export const stylesEnvies = css`
  :host {
    --kf-envie-or: #f7c234;
    --kf-envie-or-bord: #b07a00;
    --kf-envie-pale: #f3e2a8;
    --kf-envie-gris: #7d8896;
    --kf-envie-violet: #6d3fc0;
    --kf-envie-violet-fonce: #4a2a86;
    --kf-envie-vert: #1f7a45;
    --kf-envie-vert-fonce: #145230;
    --kf-envie-jaune: color-mix(in srgb, #f7c234 22%, var(--kf-surface));
    --kf-envie-jaune-bord: color-mix(in srgb, #e0b43a 55%, var(--kf-surface));
  }
  kf-choix-envie,
  kf-param-envies,
  kf-formulaire-envie,
  kf-envies-parents {
    display: block;
    min-width: 0;
  }

  /* Étoiles des envies : pleine, mise de côté (pâle), manquante (pointillé). */
  .etoile-envie {
    flex: none;
  }
  .etoile-envie.pleine path {
    fill: var(--kf-envie-or);
    stroke: var(--kf-envie-or-bord);
  }
  .etoile-envie.reservee path {
    fill: var(--kf-envie-pale);
    stroke: var(--kf-envie-or-bord);
  }
  .etoile-envie.manquante path {
    fill: var(--kf-surface);
    stroke: color-mix(in srgb, var(--kf-envie-gris) 70%, var(--kf-texte));
  }

  .picto-envie {
    flex: none;
    display: inline-grid;
    place-items: center;
    border-radius: 28%;
    line-height: 1;
    /* Icône mdi : la pastille est pâle avec tous les thèmes. */
    color: #17212c;
  }
  .picto-envie.terne {
    opacity: 0.6;
    filter: grayscale(0.7);
  }

  /* ------------------------------------------------------------------ */
  /* « Choisis une envie » (maquette EnviesEnfant) */

  .ecran-envies {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 18px 24px 22px;
    border-radius: 28px;
    background: color-mix(in srgb, #f7c234 10%, var(--kf-surface));
    border: 2px solid var(--kf-envie-jaune-bord);
  }
  .tete-envies {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px 16px;
    min-height: 64px;
  }
  .tete-envies h1 {
    margin: 0;
    font-size: 34px;
    font-weight: 800;
  }
  .tete-envies .espace {
    flex: 1;
  }
  .panneau .retour-envies-tete {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 56px;
    padding: 0 20px 0 14px;
    border-radius: 99px;
    border: 2px solid var(--kf-envie-jaune-bord);
    background: var(--kf-surface);
    color: var(--kf-texte);
    font: inherit;
    font-size: 17px;
    font-weight: 800;
    cursor: pointer;
  }
  .qui-envies {
    display: inline-flex;
    align-items: center;
    gap: 12px;
  }
  .prenom-envies {
    font-size: 28px;
    font-weight: 800;
  }
  .pastille-solde {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 52px;
    padding: 0 16px 0 12px;
    box-sizing: border-box;
    border-radius: 99px;
    background: #fff3c4;
    border: 2px solid #f1d36b;
    color: #5c4400;
    font-size: 28px;
    font-weight: 800;
  }
  .corps-envies {
    display: grid;
    grid-template-columns: 280px minmax(0, 1fr);
    gap: 22px;
    min-height: 0;
  }
  .tirelire-envies {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 20px;
    border-radius: 30px;
    background: var(--kf-surface);
    border: 3px solid var(--kf-envie-jaune-bord);
  }
  .sur-titre {
    font-size: 15px;
    font-weight: 800;
    color: var(--kf-texte-2);
  }
  .solde-envies {
    margin: 0;
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 60px;
    font-weight: 800;
    line-height: 1;
  }
  .grille-tirelire {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 4px;
    padding: 10px;
    border-radius: 18px;
    background: var(--kf-envie-jaune);
  }
  .grille-tirelire .etoile-envie {
    width: 100%;
  }
  .reserve-envies,
  .semaine-envies {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 800;
  }
  .reserve-envies {
    color: color-mix(in srgb, #5b34a3 50%, var(--kf-texte));
  }
  .semaine-envies {
    color: color-mix(in srgb, #1a6b3c 50%, var(--kf-texte));
  }
  .regle-envies {
    margin-top: auto;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 12px;
    border-radius: 18px;
    background: color-mix(in srgb, #1a6b3c 12%, var(--kf-surface));
    font-size: 16px;
    font-weight: 800;
  }
  .cadre-etoile {
    width: 40px;
    height: 40px;
    flex: none;
    display: grid;
    place-items: center;
    border-radius: 14px;
    background: var(--kf-surface);
    border: 2px solid #f1d36b;
    box-sizing: border-box;
  }
  .region-envies {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .grille-envies {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    grid-auto-rows: minmax(250px, auto);
    gap: 16px;
    max-height: 536px;
    overflow-y: auto;
    overscroll-behavior: contain;
    touch-action: pan-y;
    padding: 2px 2px 8px;
  }
  .panneau .tuile-envie {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 16px 18px;
    border-radius: 26px;
    border: 3px solid #f1d36b;
    background: var(--kf-surface);
    box-shadow: 0 5px 0 #f1dc8c;
    font: inherit;
    color: var(--kf-texte);
    text-align: left;
    cursor: pointer;
  }
  .panneau .tuile-envie.loin {
    border-color: var(--kf-bordure);
    box-shadow: 0 5px 0 var(--kf-bordure);
    background: color-mix(in srgb, var(--kf-surface-2) 55%, var(--kf-surface));
    cursor: default;
  }
  .panneau .tuile-envie.demandee {
    border-color: #a98ae0;
    box-shadow: 0 5px 0 #d9cdf3;
    cursor: default;
  }
  .haut-tuile {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    width: 100%;
  }
  .prix-tuile {
    margin-left: auto;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 8px;
  }
  .nombre-prix {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 34px;
    font-weight: 800;
    line-height: 1;
    color: color-mix(in srgb, #5c4400 50%, var(--kf-texte));
  }
  .tuile-envie.loin .nombre-prix {
    color: var(--kf-texte-2);
  }
  .encore-tuile,
  .encore-confirmer {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 10px 3px 12px;
    border-radius: 99px;
    background: #eef1f5;
    color: #4b5866;
    font-size: 16px;
    font-weight: 800;
  }
  .badge-demandee {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px 12px;
    border-radius: 99px;
    background: #ede4fb;
    color: #5b34a3;
    font-size: 15px;
    font-weight: 800;
  }
  .titre-tuile {
    font-size: 20px;
    font-weight: 800;
    line-height: 1.2;
  }
  .tuile-envie.loin .titre-tuile {
    color: var(--kf-texte-2);
  }
  .etoiles-tuile,
  .etoiles-rappel {
    margin-top: auto;
    display: flex;
    flex-wrap: wrap;
    gap: 2px 3px;
  }
  .panneau .autre-envie-bas {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    min-height: 64px;
    border-radius: 22px;
    border: 3px dashed #d9b84a;
    background: var(--kf-surface);
    color: var(--kf-texte);
    font: inherit;
    font-size: 20px;
    font-weight: 800;
    cursor: pointer;
  }
  .puce-prix-ecrite {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 12px;
    border-radius: 99px;
    background: #fff3c4;
    color: #5c4400;
  }
  /* P3-k : envies par jour. Jetons et bandeau mêlés au texte du thème, pour
     garder 3:1 (jetons) et 4,5:1 (texte) en clair comme en sombre. */
  .rangee-limite {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 18px;
    min-height: 52px;
  }
  .jetons-envies {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .jeton-envie {
    flex: none;
  }
  .jeton-envie circle {
    stroke: color-mix(in srgb, var(--kf-envie-violet) 70%, var(--kf-texte));
    fill: var(--kf-surface);
  }
  .jeton-envie path {
    stroke: color-mix(in srgb, var(--kf-envie-violet) 70%, var(--kf-texte));
    fill: none;
  }
  .jeton-envie.plein circle {
    fill: color-mix(in srgb, var(--kf-envie-violet) 70%, var(--kf-texte));
  }
  .jeton-envie.plein path {
    stroke: var(--kf-surface);
    fill: var(--kf-surface);
  }
  .annonce-fini {
    display: flex;
    min-width: 0;
  }
  .rangee-limite .annonce-fini {
    flex: 1 1 320px;
  }
  .bandeau-fini {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 52px;
    box-sizing: border-box;
    padding: 4px 18px 4px 6px;
    border-radius: 26px;
    border: 2px solid color-mix(in srgb, var(--kf-envie-violet) 45%, var(--kf-surface));
    background: color-mix(in srgb, var(--kf-envie-violet) 12%, var(--kf-surface));
    color: color-mix(in srgb, var(--kf-envie-violet-fonce) 45%, var(--kf-texte));
    font-size: 20px;
    font-weight: 800;
    line-height: 1.2;
    text-align: left;
  }
  .rond-lune {
    flex: none;
    width: 40px;
    height: 40px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--kf-envie-violet-fonce);
    color: #ffe08a;
  }
  .rond-lune svg {
    width: 26px;
    height: 26px;
  }
  .panneau .tuile-envie.repos {
    border-color: var(--kf-bordure);
    box-shadow: none;
    background: color-mix(in srgb, var(--kf-envie-violet) 5%, var(--kf-surface));
    cursor: default;
  }
  .tuile-envie.repos .picto-envie,
  .tuile-envie.repos .etoile-envie {
    opacity: 0.55;
  }
  .tuile-envie.repos .titre-tuile,
  .tuile-envie.repos .nombre-prix {
    color: var(--kf-texte-2);
  }
  .panneau .autre-envie-bas.repos {
    border: 2px solid var(--kf-bordure);
    color: var(--kf-texte-2);
    cursor: default;
  }
  .panneau .bouton-envie.fini {
    background: var(--kf-envie-violet-fonce);
    color: #ffffff;
    box-shadow: 0 5px 0 #2c1856;
  }
  .lune-envie {
    display: inline-flex;
    color: #ffe08a;
  }
  .confirmer-envie .annonce-fini {
    align-self: stretch;
  }
  /* Avec une limite, la rangée des jetons prend sa place sur celle des tuiles
     (tablette de 800 px de haut). */
  .region-envies.limitee .grille-envies {
    grid-auto-rows: minmax(218px, auto);
    max-height: 472px;
  }
  .fermee-envies,
  .aucune-envie {
    font-size: 18px;
    font-weight: 700;
  }

  /* Confirmation et « Demandé ! » */
  dialog.confirmer-envie {
    width: min(660px, calc(100vw - 32px));
    box-sizing: border-box;
    padding: 30px 34px 32px;
    border: 0;
    border-radius: 40px;
    background: var(--kf-surface);
    color: var(--kf-texte);
    box-shadow:
      0 10px 0 #f1dc8c,
      0 30px 60px rgba(27, 36, 51, 0.3);
  }
  dialog.confirmer-envie::backdrop {
    background: rgba(27, 36, 51, 0.45);
  }
  .corps-confirmer {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 18px;
    text-align: center;
  }
  .corps-confirmer h2 {
    margin: 0;
    font-size: 36px;
    font-weight: 800;
    line-height: 1.15;
  }
  .confirmer-envie.fait h2 {
    font-size: 46px;
  }
  .etoiles-confirmer {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 4px;
    max-width: 560px;
  }
  .boutons-confirmer {
    display: flex;
    gap: 16px;
    width: 100%;
    margin-top: 6px;
  }
  .retour-confirmer,
  .je-la-demande,
  .retour-envies {
    min-height: 84px;
    border-radius: 28px;
    font: inherit;
    font-weight: 800;
    cursor: pointer;
  }
  .retour-confirmer {
    flex: 1;
    border: 3px solid #f1dc8c;
    background: var(--kf-surface);
    color: var(--kf-texte);
    font-size: 22px;
  }
  .retour-confirmer.seul {
    flex: none;
    min-width: 260px;
    min-height: 76px;
  }
  .je-la-demande {
    flex: 2;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    border: 0;
    background: var(--kf-envie-vert);
    color: #ffffff;
    font-size: 30px;
    box-shadow: 0 6px 0 var(--kf-envie-vert-fonce);
  }
  .je-la-demande:disabled {
    opacity: 0.6;
  }
  .encore-confirmer {
    padding: 6px 18px;
    font-size: 22px;
  }
  .rond-demande {
    width: 130px;
    height: 130px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--kf-envie-violet);
    color: #ffffff;
    box-shadow: 0 8px 0 var(--kf-envie-violet-fonce);
  }
  .dire-oui {
    margin: 0;
    font-size: 24px;
    font-weight: 800;
    color: color-mix(in srgb, #4b3a78 50%, var(--kf-texte));
  }
  .rappel-demande {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 12px 18px;
    border-radius: 24px;
    background: color-mix(in srgb, #6d3fc0 7%, var(--kf-surface));
    border: 2px solid #d9cdf3;
    text-align: left;
  }
  .titre-rappel {
    font-size: 20px;
    font-weight: 800;
  }
  .etoiles-rappel {
    max-width: 220px;
    margin-top: 0;
  }
  .retour-envies {
    min-height: 72px;
    padding: 0 34px;
    border: 0;
    border-radius: 99px;
    background: var(--kf-envie-violet);
    color: #ffffff;
    font-size: 22px;
    box-shadow: 0 5px 0 var(--kf-envie-violet-fonce);
  }

  /* Téléphone : une colonne, tuiles sur deux colonnes. */
  .etroit .ecran-envies {
    padding: 12px;
    border-radius: 20px;
  }
  .etroit .tete-envies h1 {
    font-size: 24px;
  }
  .etroit .prenom-envies {
    font-size: 20px;
  }
  .etroit .corps-envies {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }
  /* La tirelire tient sur une ligne : les envies restent à l'écran. */
  .etroit .tirelire-envies {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    padding: 10px 14px;
    gap: 6px 14px;
    border-radius: 20px;
  }
  .etroit .solde-envies {
    font-size: 32px;
  }
  .etroit .solde-envies svg {
    width: 30px;
    height: 30px;
  }
  .etroit .grille-tirelire,
  .etroit .regle-envies {
    display: none;
  }
  .etroit .grille-envies {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-auto-rows: auto;
    gap: 10px;
    max-height: none;
  }
  .etroit .region-envies.limitee .grille-envies {
    grid-auto-rows: auto;
    max-height: none;
  }
  .etroit .tuile-envie {
    padding: 10px;
  }
  .etroit .haut-tuile {
    gap: 6px;
  }
  .etroit .tuile-envie .picto-envie:not(.grand) {
    width: 48px !important;
    height: 48px !important;
    font-size: 30px !important;
  }
  /* Téléphone : « Demandée » par son sablier seul (le bord violet et le nom accessible le disent). */
  .etroit .badge-demandee {
    font-size: 0;
    padding: 4px 6px;
  }
  .etroit .encore-tuile {
    padding: 2px 8px;
    font-size: 14px;
  }
  .etroit .nombre-prix {
    font-size: 26px;
  }
  .etroit .titre-tuile {
    font-size: 17px;
  }
  .etroit dialog.confirmer-envie {
    padding: 22px 18px;
    border-radius: 28px;
  }
  .etroit .corps-confirmer h2 {
    font-size: 26px;
  }
  .etroit .je-la-demande {
    font-size: 22px;
  }

  /* « Mes étoiles » : le bouton « Choisir une envie » prend la largeur. */
  .mes-etoiles .vers-liste {
    align-self: flex-start;
  }

  /* ------------------------------------------------------------------ */
  /* Paramètres : « Envies proposées par les parents » (maquette ParametresEnvies) */

  .param-envies {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 12px;
    padding: 14px;
    border-radius: 12px;
    border: 1px solid #eadfb4;
    background: color-mix(in srgb, #f7c234 6%, var(--kf-surface));
  }
  .tete-param-envies {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px 12px;
  }
  .tete-param-envies h3 {
    margin: 0;
    font-size: 16px;
  }
  .compte-envies {
    color: var(--kf-texte-2);
    font-weight: 600;
  }
  .liste-param-envies,
  .liste-envies-parent {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .ligne-param-envie {
    display: flex;
    /* 1.6.0 : au téléphone, les boutons passent à la ligne au lieu d'élargir
       toutes les cartes des Paramètres (« Supprimer » était coupé). */
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding: 6px 8px;
    border-radius: 10px;
    border: 1px solid #eadfb4;
    background: var(--kf-surface);
  }
  .ligne-param-envie.courante {
    border-color: var(--kf-primaire);
  }
  .ligne-param-envie.glissee {
    opacity: 0.6;
  }
  .poignee-envie {
    flex: none;
    min-width: 32px;
    min-height: 44px;
    border: 0;
    background: none;
    color: var(--kf-texte-2);
    cursor: grab;
    touch-action: none;
  }
  .modifier-envie {
    /* Base de 160 px : quand la ligne est trop étroite, le prix et « Retirer »
       passent à la ligne suivante au lieu d'écraser le titre. */
    flex: 1 1 160px;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    padding: 2px 4px;
    border: 0;
    border-radius: 8px;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .textes-envie {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .titre-envie-param {
    font-weight: 700;
  }
  .cible-envie {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 6px;
    font-size: 13px;
    color: var(--kf-texte-2);
  }
  .etiquette-une-fois {
    padding: 1px 8px;
    border-radius: 99px;
    background: #e1ebfa;
    color: #174a94;
    font-size: 12px;
    font-weight: 700;
  }
  .prix-ligne-envie {
    flex: none;
    /* Seul sur sa ligne (téléphone) : le prix et « Retirer » à droite. */
    margin-left: auto;
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  /* Relecture P3-h (5) : − et + attendent la réponse ; le focus reste sur le bouton. */
  .prix-ligne-envie .bouton-icone[aria-disabled="true"] {
    opacity: 0.5;
    cursor: progress;
  }
  .valeur-prix-envie {
    min-width: 42px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 2px;
    font-weight: 800;
  }
  .resume-envies {
    margin: 0;
    font-size: 13px;
    color: var(--kf-texte-2);
  }
  .statut-envies {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
    padding: 8px 12px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--kf-primaire) 8%, var(--kf-surface));
  }
  .ajouter-envie {
    align-self: flex-start;
    min-height: 40px;
    padding: 0 14px;
    border-radius: 99px;
    border: 1px dashed var(--kf-primaire);
    background: var(--kf-surface);
    color: var(--kf-primaire);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }

  /* Formulaire d'une envie */
  .formulaire-envie {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 14px;
    border-radius: 12px;
    border: 1px solid #c7d7f2;
    background: var(--kf-surface);
  }
  .formulaire-envie h3 {
    margin: 0;
    font-size: 16px;
  }
  .idees-envie {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .liste-idees {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .prefixe-idees {
    color: var(--kf-texte-2);
    font-size: 13px;
  }
  .idee-envie {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 36px;
    padding: 0 12px;
    border-radius: 99px;
    border: 1px solid #c9d1db;
    background: var(--kf-surface);
    color: inherit;
    font: inherit;
    font-size: 13px;
    cursor: pointer;
  }
  .idee-envie[aria-pressed="true"] {
    border-color: var(--kf-primaire);
    background: color-mix(in srgb, var(--kf-primaire) 12%, var(--kf-surface));
  }
  .ligne-picto-titre,
  .ligne-prix-pour {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 12px 16px;
  }
  .champ-envie {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .champ-titre-envie {
    flex: 1 1 240px;
  }
  .champ-titre-envie .champ {
    min-height: 44px;
  }
  .bouton-picto-envie {
    min-width: 56px;
    min-height: 56px;
    padding: 2px;
    border-radius: 14px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    cursor: pointer;
  }
  .enfants-envie {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .enfant-envie {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 40px;
    padding: 0 12px 0 4px;
    border-radius: 99px;
    border: 2px solid var(--kf-bordure);
    background: var(--kf-surface);
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  .enfant-envie[aria-pressed="true"] {
    border-color: var(--kf-primaire);
    background: color-mix(in srgb, var(--kf-primaire) 10%, var(--kf-surface));
  }
  .case-une-fois {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    cursor: pointer;
  }
  .case-une-fois input {
    width: 22px;
    height: 22px;
    margin: 2px 0 0;
  }
  .texte-une-fois {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .boutons-envie {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  /* ------------------------------------------------------------------ */
  /* Écran « Envies » d'un parent (maquette EnviesMobile) */

  .envies-parents {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 16px 16px 96px;
    border-radius: 20px;
    background: var(--kf-surface);
    border: 1px solid var(--kf-bordure);
    position: relative;
  }
  .tete-envies-parents {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .tete-envies-parents h1 {
    margin: 0;
    font-size: 26px;
  }
  .tete-envies-parents .espace,
  .liste-envies-parents .espace {
    flex: 1;
  }
  .intro-envies {
    margin: 0;
    color: var(--kf-texte-2);
  }
  .ligne-envie-parent {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 4px;
    border-bottom: 1px solid var(--kf-bordure);
  }
  .ligne-envie-parent .textes-envie {
    flex: 1;
  }
  .puce-prix-envie {
    flex: none;
    padding: 2px 10px;
    border-radius: 99px;
    background: #fff3c4;
    color: #5c4400;
    font-weight: 800;
  }
  .ajouter-envie-flottant {
    position: sticky;
    bottom: 16px;
    align-self: flex-end;
    min-height: 52px;
    padding: 0 20px;
    border-radius: 99px;
    box-shadow: 0 6px 16px rgba(15, 23, 42, 0.25);
  }
  .bouton-envies-parents {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-left: auto;
  }
  dialog.feuille-envie {
    width: min(640px, 100vw);
    max-width: 100vw;
    max-height: 92vh;
    margin: auto auto 0;
    box-sizing: border-box;
    padding: 0;
    border: 0;
    border-radius: 24px 24px 0 0;
    background: var(--kf-surface);
    color: var(--kf-texte);
  }
  dialog.feuille-envie::backdrop {
    background: rgba(15, 23, 42, 0.38);
  }
  .corps-feuille-envie {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 16px 16px 20px;
  }
  .tete-feuille-envie {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .tete-feuille-envie h2 {
    flex: 1;
    margin: 0;
    font-size: 20px;
  }
  .formulaire-envie.compact {
    padding: 0;
    border: 0;
  }
  .formulaire-envie.compact .enregistrer-envie {
    flex: 1;
    min-height: 52px;
  }
`;
