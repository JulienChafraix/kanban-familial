# Illustrations du panneau : origine et licence

Ce fichier trace l'origine et la licence de chaque illustration embarquée dans le panneau (lot P3-b, analyse `../analyses/P3-b.md`, section 3.8.3).

## Avatars kawaii

Douze avatars SVG (120 × 120, fond transparent : l'interface pose le cercle de la couleur du membre), dans `src/avatars/`. Ils sont importés comme textes par `src/donnees/avatars.ts` et embarqués dans le bundle ; aucun n'est chargé depuis l'extérieur.

Ce sont des **œuvres originales**, dessinées pour le projet Kanban familial, publiées sous la **licence MIT du dépôt**. Aucune ressource tierce n'y entre : aucune n'a été reprise ni décalquée d'une collection existante.

| Fichier | Libellé | Auteur | Date | Commit d'origine | Licence |
|---|---|---|---|---|---|
| `src/avatars/renard.svg` | Renard | dessiné pour le projet Kanban familial (session de conception) | 28/11/2026 | `b2fe734` (copié tel quel depuis `conception/maquettes/avatars/`) | MIT (dépôt) |
| `src/avatars/ours.svg` | Ours | dessiné pour le projet Kanban familial (session de conception) | 28/11/2026 | `b2fe734` (copié tel quel depuis `conception/maquettes/avatars/`) | MIT (dépôt) |
| `src/avatars/chat.svg` | Chat | dessiné pour le projet Kanban familial (session de conception) | 28/11/2026 | `b2fe734` (copié tel quel depuis `conception/maquettes/avatars/`) | MIT (dépôt) |
| `src/avatars/lapin.svg` | Lapin | dessiné pour le projet Kanban familial (session de conception) | 28/11/2026 | `b2fe734` (copié tel quel depuis `conception/maquettes/avatars/`) | MIT (dépôt) |
| `src/avatars/panda.svg` | Panda | dessiné pour le projet Kanban familial (session de conception) | 28/11/2026 | `b2fe734` (copié tel quel depuis `conception/maquettes/avatars/`) | MIT (dépôt) |
| `src/avatars/grenouille.svg` | Grenouille | dessiné pour le projet Kanban familial (session de conception) | 28/11/2026 | `b2fe734` (copié tel quel depuis `conception/maquettes/avatars/`) | MIT (dépôt) |
| `src/avatars/poussin.svg` | Poussin | dessiné pour le projet Kanban familial (session de conception) | 28/11/2026 | `b2fe734` (copié tel quel depuis `conception/maquettes/avatars/`) | MIT (dépôt) |
| `src/avatars/koala.svg` | Koala | dessiné pour le projet Kanban familial (session de conception) | 28/11/2026 | `b2fe734` (copié tel quel depuis `conception/maquettes/avatars/`) | MIT (dépôt) |
| `src/avatars/chien.svg` | Chien | dessiné à la main pour le projet Kanban familial (lot P3-b), dans le style des huit premiers | 30/11/2026 | commit « P3-b étape 4 : avatars kawaii » | MIT (dépôt) |
| `src/avatars/souris.svg` | Souris | dessiné à la main pour le projet Kanban familial (lot P3-b), dans le style des huit premiers | 30/11/2026 | commit « P3-b étape 4 : avatars kawaii » | MIT (dépôt) |
| `src/avatars/pingouin.svg` | Pingouin | dessiné à la main pour le projet Kanban familial (lot P3-b), dans le style des huit premiers | 30/11/2026 | commit « P3-b étape 4 : avatars kawaii » | MIT (dépôt) |
| `src/avatars/hibou.svg` | Hibou | dessiné à la main pour le projet Kanban familial (lot P3-b), dans le style des huit premiers | 30/11/2026 | commit « P3-b étape 4 : avatars kawaii » | MIT (dépôt) |

Les fichiers de `conception/maquettes/avatars/` ne sont pas modifiés : ils restent la source des huit premiers dans le canevas des maquettes.

## Icône de l'intégration

L'icône de marque (lot P4, analyse `../analyses/P4.md`, section 3.3.4) montre un tableau à trois colonnes (Idées, En cours, Fait) et une étoile, aux couleurs du panneau. C'est une **œuvre originale**, dessinée pour le projet Kanban familial, publiée sous la **licence MIT du dépôt**. Elle ne reprend ni les images de la marque Home Assistant ni aucune ressource tierce.

| Fichier | Contenu | Auteur | Date | Commit d'origine | Licence |
|---|---|---|---|---|---|
| `src/marque/icone.svg` | Source vectorielle (256 × 256), non importée par le bundle | dessinée pour le projet Kanban familial (lot P4) | 30/11/2026 | commit « P4 étape 3 : paquet » | MIT (dépôt) |
| `../custom_components/kanban_familial/brand/icon.png` | PNG 256 × 256, fond transparent, rastérisé depuis le SVG (Edge sans interface) | idem | 30/11/2026 | idem | MIT (dépôt) |
| `../custom_components/kanban_familial/brand/icon@2x.png` | PNG 512 × 512, fond transparent | idem | 30/11/2026 | idem | MIT (dépôt) |

Les deux PNG sont recopiés à l'identique dans la vitrine HACS, `custom_components/kanban_familial/brand/` à la racine du dépôt (vérifié par `tests/test_vitrine_hacs.py`).

## Icône tierce

| Élément | Contenu | Source | Date | Licence |
|---|---|---|---|---|
| `ICONE_ROUE` (`src/composants/kf-entete.ts`) | La roue des Paramètres, `mdi:cog`, recopiée telle quelle (le tracé même de Home Assistant) | Material Design Icons, Pictogrammers | 12/12/2026 (1.6.0) | Apache 2.0, déclarée dans `../custom_components/kanban_familial/frontend/LICENCES-TIERS.txt` |

## Règle pour toute illustration future

Toute nouvelle illustration du panneau (avatar, picto dessiné, image) est :
- soit une **œuvre originale** du projet, publiée sous la licence MIT du dépôt ;
- soit une ressource sous une **licence libre compatible** avec un dépôt public sous MIT (CC0, CC BY avec l'attribution notée ici, ou Apache 2.0 avec sa licence jointe dans `LICENCES-TIERS.txt`).

Chaque fichier ajouté reçoit une ligne dans ce tableau : fichier, auteur ou source, date, commit, licence. Une ressource tierce est aussi déclarée dans `../custom_components/kanban_familial/frontend/LICENCES-TIERS.txt` (à ce jour : l'icône `mdi:cog`, sous Apache 2.0, ci-dessus).

Les SVG restent simples : aucun script, aucun lien ni police externe, aucun texte (contrôlé par `test/avatars.test.ts`).
