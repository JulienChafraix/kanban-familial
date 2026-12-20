/**
 * Styles des panneaux réduits ou ouverts (P3-m ; maquettes PanneauxMobile,
 * ParametresMobile, PanneauxCouloirs et FiltresBureau). Ajoutés par le
 * panneau seul : la carte murale n'a aucun repli.
 */
import { css } from "lit";

export const stylesPanneaux = css`
  /* Ouvert, l'enveloppe ne compte pas dans la mise en page ; réduit, tout est caché. */
  .contenu-repliable {
    display: contents;
  }
  .contenu-repliable[hidden] {
    display: none;
  }

  /* En-tête : toute la ligne de titre bascule le bloc */
  .bloc .tete-repliable,
  .carte-param .tete-repliable {
    align-items: center;
  }
  .tete-repliable .lien {
    align-self: center;
  }
  .tete-repliable h2 {
    flex: 1 1 160px;
    min-width: 0;
  }
  .replier {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-height: 36px;
    padding: 0;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--kf-texte);
    font: inherit;
    text-align: left;
  }
  .textes-replier {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 2px 8px;
  }
  .titre-panneau {
    font-weight: 700;
  }
  .replier .nombre {
    flex: none;
  }
  .resume-panneau {
    flex: 1 1 0;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 13px;
    font-weight: 500;
    color: var(--kf-texte-2);
  }
  .resume-panneau.erreur {
    font-weight: 700;
    color: color-mix(in srgb, var(--kf-erreur) 60%, var(--kf-texte));
  }
  .mention-replier {
    margin-left: auto;
  }
  .chevron-replier {
    flex: none;
  }
  .replier[aria-expanded="true"] .chevron-replier {
    transform: rotate(180deg);
  }

  /* Pastilles de nombre de « Mes tâches » */
  .bloc.a-verifier .replier .nombre,
  .bloc.a-valider .replier .nombre,
  .bloc-a-prendre .replier .nombre {
    min-width: 22px;
    padding: 1px 6px;
    border-radius: 99px;
    color: #ffffff;
    font-size: 12px;
    font-weight: 700;
    line-height: 20px;
    text-align: center;
  }
  .bloc.a-verifier .replier .nombre {
    background: #8a5a00;
  }
  .bloc.a-valider .replier .nombre {
    background: #6d3fc0;
  }
  .bloc-a-prendre .replier .nombre {
    background: #3d4955;
  }

  /* « Modèles de tâches » : une ligne, au bureau aussi. */
  .carte-param.ligne-nav-modeles {
    flex-direction: row;
  }

  /* Téléphone */
  .etroit .tete-repliable {
    flex-wrap: wrap;
    padding: 0;
  }
  .etroit .replier {
    min-height: 48px;
  }
  /* « Gérer » : une cible à part, à côté de la ligne de repli. */
  .etroit .tete-repliable .lien {
    min-width: 44px;
    min-height: 44px;
  }
  .etroit .bloc.repliable {
    padding: 0 12px 12px;
  }
  .etroit .bloc.repliable.reduit {
    padding-bottom: 0;
  }
  .etroit .grille-parametres {
    gap: 8px;
  }
  /* « Modèles de tâches » : une ligne, comme les blocs réduits qui l'entourent. */
  .etroit .ligne-nav-modeles {
    min-height: 58px;
    padding: 0 14px;
  }
  .etroit .carte-param.repliable {
    padding: 0 14px 14px;
  }
  .etroit .carte-param.repliable.reduit {
    padding-bottom: 0;
  }
  .etroit .tete-param .replier {
    min-height: 58px;
  }
  .etroit .tete-param .titre-panneau {
    font-size: 16px;
  }
  /* Le résumé passe sous le titre (maquette ParametresMobile). */
  .etroit .tete-param .textes-replier {
    flex-wrap: wrap;
  }
  .etroit .tete-param .resume-panneau {
    flex-basis: 100%;
  }

  /* « Tout réduire » / « Tout ouvrir » */
  .tout-replier {
    align-self: center;
    min-height: 44px;
    margin-left: auto;
    text-decoration: none;
    font-weight: 700;
  }

  /* Colonnes : ouverte, la ligne de titre ; réduite, une bande à hauteur de colonne */
  .colonne .tete-repliable .replier {
    gap: 5px;
  }
  .colonne .tete-repliable h2 {
    flex-basis: 0;
  }
  .colonne:not(.reduite) .tete-repliable h2 {
    container: tete-colonne / inline-size;
  }
  /* Colonne étroite : l'indication (« 14 jours ») laisse la place au nom et au chevron. */
  @container tete-colonne (max-width: 170px) {
    .indication {
      display: none;
    }
  }
  .colonne .chevron-replier {
    width: 16px;
    height: 16px;
    margin-left: auto;
  }
  .colonne .indication + .chevron-replier {
    margin-left: 0;
  }
  .colonne .replier[aria-expanded="true"] .chevron-replier {
    transform: rotate(90deg);
  }
  .colonne.reduite {
    /* Toute la hauteur de la rangée : on dépose à côté de n'importe quelle carte. */
    height: 100%;
    min-height: 240px;
    padding: 0;
  }
  .colonne.reduite .tete-repliable,
  .colonne.reduite .tete-repliable h2 {
    display: flex;
    flex: 1;
    align-items: stretch;
    padding: 0;
  }
  .colonne.reduite .tete-repliable .replier {
    flex-direction: column;
    flex-wrap: nowrap;
    justify-content: flex-start;
    gap: 12px;
    padding: 14px 0;
    border-radius: 14px;
  }
  .colonne.reduite .titre-panneau {
    order: 1;
    writing-mode: vertical-rl;
  }
  .colonne.reduite .chevron-replier {
    order: -1;
    margin-left: 0;
    transform: rotate(-90deg);
  }
  .colonne.reduite .nombre {
    font-size: 14px;
    font-weight: 700;
    color: var(--kf-texte);
  }

  /* Couloirs */
  .tete-couloir .replier {
    font-weight: 700;
  }
  .tete-couloir .replier .nom {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .tete-couloir .chevron-replier {
    width: 16px;
    height: 16px;
  }
  .compte-couloir {
    position: relative;
    display: flex;
    align-items: center;
    padding: 8px 10px;
    border-top: 1px solid var(--kf-bordure);
    font-size: 13px;
    font-weight: 600;
    color: var(--kf-texte-2);
  }

  @media (prefers-reduced-motion: no-preference) {
    .chevron-replier {
      transition: transform 0.15s;
    }
  }
`;
