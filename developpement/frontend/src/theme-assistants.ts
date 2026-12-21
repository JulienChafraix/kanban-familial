/**
 * P3-n : styles du bloc « Assistants IA » des Paramètres (maquettes
 * ParametresAssistants et ParametresMobile). Fonds mêlés à la surface du
 * thème : lisibles en thème clair comme en thème sombre.
 */
import { css } from "lit";

export const stylesAssistants = css`
  kf-param-assistants {
    order: 7;
  }
  .contenu-assistants {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .section-assistants {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-top: 10px;
    border-top: 1px solid var(--kf-bordure);
  }
  .section-assistants .sous-titre-param {
    margin: 0;
    color: var(--kf-texte);
    font-size: 15px;
  }
  .modes-assistants,
  .cases-assistants {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
    gap: 8px;
  }
  .mode-assistants,
  .case-assistants {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 10px 12px;
    border-radius: 12px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface);
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .case-assistants {
    align-items: center;
  }
  .mode-assistants > span:last-child {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .mode-assistants.choisi,
  .case-assistants.cochee {
    border-color: var(--kf-primaire);
    background: color-mix(in srgb, var(--kf-primaire) 8%, var(--kf-surface));
  }
  .case-assistants.grisee {
    cursor: default;
    opacity: 0.6;
  }
  .pastille-radio {
    flex: none;
    width: 18px;
    height: 18px;
    margin-top: 2px;
    border-radius: 50%;
    border: 2px solid var(--kf-texte-2);
    box-sizing: border-box;
  }
  .choisi .pastille-radio {
    border-color: var(--kf-primaire);
    background: radial-gradient(var(--kf-primaire) 45%, transparent 50%);
  }
  .jamais-assistants {
    margin: 0;
  }
  .envoye-assistants {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
    gap: 8px;
  }
  .encadre-assistants {
    padding: 10px 12px;
    border-radius: 10px;
    font-size: 13px;
    background: color-mix(in srgb, var(--kf-succes) 10%, var(--kf-surface));
  }
  .encadre-assistants.jamais {
    background: color-mix(in srgb, var(--kf-erreur) 8%, var(--kf-surface));
  }
  .encadre-assistants p {
    margin: 4px 0 0;
  }
  .adresse-assistants {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .adresse-assistants code {
    flex: 1 1 220px;
    min-width: 0;
    padding: 8px 10px;
    border-radius: 8px;
    border: 1px solid var(--kf-bordure);
    background: var(--kf-surface-2);
    overflow-wrap: anywhere;
  }
  .etat-mcp {
    margin: 0;
    padding: 8px 10px;
    border-radius: 8px;
    font-size: 13px;
    background: color-mix(in srgb, var(--kf-primaire) 8%, var(--kf-surface));
  }
  .etat-mcp.ok {
    background: color-mix(in srgb, var(--kf-succes) 14%, var(--kf-surface));
  }
  .etat-mcp.alerte {
    background: color-mix(in srgb, var(--kf-alerte) 16%, var(--kf-surface));
  }
  .clients-assistants {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
    gap: 8px;
  }
  .clients-assistants li {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 10px 12px;
    border-radius: 10px;
    border: 1px solid var(--kf-bordure);
  }
  .clients-assistants a {
    color: var(--kf-primaire);
    font-weight: 600;
  }
  .tete-journal-assistants {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }
  .journal-assistants {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .geste-assistant {
    display: grid;
    grid-template-columns: 110px 90px 1fr auto;
    align-items: baseline;
    gap: 4px 10px;
    padding: 6px 0;
    border-top: 1px solid var(--kf-bordure);
    font-size: 13px;
  }
  .geste-assistant .quand {
    color: var(--kf-texte-2);
  }
  .geste-assistant.refus .quoi {
    color: var(--kf-erreur);
    font-weight: 600;
  }
  .geste-assistant .via {
    padding: 1px 8px;
    border-radius: 99px;
    background: var(--kf-surface-2);
    font-size: 12px;
  }
  .etroit .geste-assistant {
    grid-template-columns: 1fr auto;
  }
  .etroit .geste-assistant .quoi {
    grid-column: 1 / -1;
  }
`;
