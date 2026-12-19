/**
 * P3-g : styles des coups de main à vérifier (maquettes ValidationMobile,
 * ValidationEnfants et ParametresValidation). Couleurs en variables, avec
 * repli sur les valeurs des maquettes.
 */
import { css } from "lit";

export const stylesVerification = css`
  :host {
    --kf-verif-violet: #5b34a3;
    --kf-verif-violet-fond: #ede4fb;
    --kf-verif-violet-bord: #a98ae0;
    --kf-verif-attente-fond: #f5f0fd;
    --kf-verif-etoile: #6b7785;
    --kf-verif-etoile-fond: #e4e8ed;
    --kf-verif-valider: #21804a;
    --kf-verif-refaire: #7a3410;
    --kf-verif-refaire-fond: #fff0e0;
    --kf-verif-mot-fond: #fff4e8;
    --kf-verif-mot-bord: #f6c99a;
    /* Encadré « En clair » : fond mêlé à celui du thème, lisible aussi en thème sombre. */
    --kf-verif-clair: color-mix(in srgb, #3b82f6 10%, var(--kf-surface));
    --kf-verif-felicitation: #6d3fc0;
  }

  /* Étoile grise en pointillés */
  .etoile-attente-svg {
    flex: none;
    display: inline-block;
    vertical-align: middle;
  }
  .etoile-attente-svg path {
    fill: var(--kf-verif-etoile-fond);
    stroke: var(--kf-verif-etoile);
  }

  /* En-tête : « À vérifier (N) » */
  .icone-a-verifier {
    display: inline-flex;
    flex: none;
  }
  .nombre-a-verifier {
    background: #9a6a00;
  }

  /* Carte du tableau : marque et « à refaire » */
  .marque-verifier {
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 2px;
    color: var(--kf-verif-etoile);
    line-height: 1.35;
  }
  .carte.a-verifier {
    border-style: dashed;
    border-color: var(--kf-verif-violet-bord);
  }
  .carte.a-refaire {
    border-color: var(--kf-verif-mot-bord);
  }
  .badge-a-refaire,
  .puce-enfant.a-refaire {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 1px 8px;
    border-radius: 99px;
    background: var(--kf-verif-refaire-fond);
    color: var(--kf-verif-refaire);
    font-size: 12px;
    font-weight: 800;
  }
  .puce-enfant.a-refaire {
    padding: 3px 10px;
    font-size: 13px;
  }
  .mot-parent {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    min-width: 0;
  }
  .mot-parent kf-avatar {
    flex: none;
  }
  .bulle-mot {
    position: relative;
    flex: 1;
    min-width: 0;
    padding: 6px 10px;
    border-radius: 12px;
    border: 1.5px solid var(--kf-verif-mot-bord);
    background: var(--kf-verif-mot-fond);
    color: var(--kf-verif-refaire);
    font-size: 13px;
    font-weight: 700;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }
  .carte-enfant .bulle-mot,
  .ligne-enfant .bulle-mot {
    font-size: 15px;
  }

  /* Mode enfants : étoile en attente, « Papa ou maman va vérifier » */
  .coin-etoile.attente {
    border: 2px dashed var(--kf-verif-violet-bord);
  }
  .carte-enfant.a-refaire {
    border-color: var(--kf-verif-mot-bord);
  }
  .boite-attente {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    border-radius: 14px;
    border: 2px dashed var(--kf-verif-violet-bord);
    background: var(--kf-verif-attente-fond);
    color: var(--kf-verif-violet);
    font-size: 15px;
    font-weight: 800;
  }
  .pastille-attente {
    flex: none;
    align-self: center;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-height: 36px;
    padding: 0 10px;
    border-radius: 99px;
    border: 2px dashed var(--kf-verif-violet-bord);
    background: var(--kf-surface);
    color: color-mix(in srgb, var(--kf-verif-violet) 50%, var(--kf-texte));
    font-size: 18px;
    font-weight: 800;
    line-height: 1;
  }
  .tirelire-total .pastille-attente {
    margin-left: 6px;
  }
  .felicitation.attente {
    background: var(--kf-verif-felicitation);
  }

  /* Écran et bloc « À vérifier » */
  kf-coups-a-verifier,
  kf-ligne-a-verifier,
  kf-a-verifier,
  kf-param-limite-envies,
  kf-param-verification {
    display: block;
    min-width: 0;
  }
  .coups-a-verifier {
    display: flex;
    flex-direction: column;
    gap: 14px;
    max-width: 760px;
    padding: 18px 20px 24px;
    border-radius: 20px;
    background: var(--kf-surface);
    border: 1px solid var(--kf-bordure);
  }
  .etroit .coups-a-verifier {
    padding: 12px;
    border-radius: 16px;
  }
  .tete-verifier h1 {
    margin: 0;
    font-size: 24px;
  }
  .nombre-verifier {
    min-width: 26px;
    padding: 2px 9px;
    border-radius: 99px;
    background: #9a6a00;
    color: #ffffff;
    font-size: 14px;
    font-weight: 800;
    text-align: center;
  }
  .intro-verifier,
  .note-verifier {
    margin: 0;
    font-size: 14px;
    color: var(--kf-texte-2);
  }
  .liste-a-verifier {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .vide-verifier {
    margin: 0;
    padding: 22px 16px;
    border-radius: 14px;
    border: 2px dashed var(--kf-bordure);
    text-align: center;
    font-weight: 700;
    color: var(--kf-texte-2);
  }
  .ligne-verifier {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 14px;
    border-radius: 14px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    box-shadow: 0 1px 2px rgba(23, 33, 44, 0.06);
  }
  .bloc.a-verifier .ligne-verifier {
    margin-top: 8px;
  }
  .haut-verifier {
    display: flex;
    align-items: flex-start;
    gap: 12px;
  }
  .avatars-verifier {
    flex: none;
    display: flex;
  }
  .avatars-verifier > * + * {
    margin-left: -10px;
  }
  .corps-verifier {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .qui-verifier {
    font-size: 13px;
    font-weight: 700;
    color: var(--kf-texte-2);
  }
  .panneau .titre-verifier {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    font-size: 16px;
    font-weight: 800;
    text-align: left;
    cursor: pointer;
  }
  .titre-verifier .titre {
    overflow-wrap: anywhere;
  }
  .projet-verifier {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: var(--kf-texte-2);
  }
  .actions-verifier,
  .actions-refus,
  .actions-bandeau-verifier {
    display: flex;
    gap: 10px;
  }
  .actions-verifier .bouton,
  .actions-refus .bouton {
    flex: 1;
    min-height: 44px;
    justify-content: center;
  }
  .actions-refus .renvoyer {
    flex: 2;
  }
  .panneau .valider-verif {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    border-color: var(--kf-verif-valider);
    background: var(--kf-verif-valider);
    color: #ffffff;
    font-weight: 800;
  }
  .panneau .pas-encore {
    font-weight: 700;
  }
  .refus-verifier {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
  }
  .libelle-mot {
    font-weight: 700;
  }
  .mot-verifier {
    width: 100%;
    box-sizing: border-box;
    resize: vertical;
    font: inherit;
  }
  .aide-refus,
  .aide-mixte {
    margin: 0;
  }

  /* Fiche */
  .bandeau-verifier {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 12px;
    border: 2px dashed var(--kf-verif-violet-bord);
    background: color-mix(in srgb, #6d3fc0 7%, var(--kf-surface));
    color: var(--kf-texte);
  }
  .texte-bandeau-verifier {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .bandeau-refus {
    display: flex;
    flex-direction: column;
    gap: 4px;
    border: 1.5px solid var(--kf-verif-mot-bord);
    background: var(--kf-verif-mot-fond);
    color: var(--kf-verif-refaire);
  }
  .mot-fiche {
    font-weight: 700;
    overflow-wrap: anywhere;
  }

  /* Paramètres › Options › Étoiles */
  .param-verification {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px 0 4px;
    border-top: 1px solid var(--kf-bordure);
  }
  .param-verification p {
    margin: 0;
  }
  .tete-verification {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .tete-verification h3 {
    margin: 0;
    font-size: 16px;
  }
  .tag-nouveau {
    padding: 1px 8px;
    border-radius: 99px;
    background: var(--kf-verif-violet-fond);
    color: var(--kf-verif-violet);
    font-size: 12px;
    font-weight: 800;
  }
  .cases-verification {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .panneau .case-verification {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 60px;
    padding: 8px 12px;
    border-radius: 12px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .panneau .case-verification.cochee {
    border-color: var(--kf-primaire);
    background: color-mix(in srgb, var(--kf-primaire) 6%, var(--kf-surface));
  }
  .boite-case {
    flex: none;
    width: 24px;
    height: 24px;
    display: grid;
    place-items: center;
    border-radius: 6px;
    border: 2px solid var(--kf-texte-2);
    background: var(--kf-surface);
  }
  .cochee .boite-case {
    border-color: var(--kf-primaire);
    background: var(--kf-primaire);
    color: var(--kf-sur-primaire);
  }
  .nom-case {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .effet-case {
    font-size: 13px;
    color: var(--kf-texte-2);
  }
  .pastille-en-attente {
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 10px;
    border-radius: 99px;
    background: var(--kf-verif-violet-fond);
    color: var(--kf-verif-violet);
    font-size: 13px;
    font-weight: 800;
  }
  .garde-verification:empty {
    display: none;
  }
  .garde-verification {
    padding: 8px 12px;
    border-radius: 10px;
    background: var(--kf-verif-violet-fond);
    color: var(--kf-verif-violet);
    font-weight: 700;
  }
  /* P3-k : envies par jour, une liste pour la famille et une par enfant. */
  .ligne-limite {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 16px;
  }
  .ligne-limite h3,
  .param-limite-envies h4 {
    margin: 0;
    font-size: 16px;
  }
  .param-limite-envies h4 {
    font-size: 14px;
  }
  .limites-enfants {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .enfant-limite {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .panneau .choix-limite {
    flex: 0 1 290px;
    min-width: 0;
    max-width: 100%;
    min-height: 48px;
  }
  .etroit .choix-limite {
    flex: 1 1 200px;
  }
  .en-clair-limite,
  .en-clair-verification {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 12px 14px;
    border-radius: 12px;
    background: var(--kf-verif-clair);
    font-size: 14px;
  }
`;
