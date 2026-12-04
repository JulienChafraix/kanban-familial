# Brief de l'orchestrateur : lot P3-b, le mode enfants, la boîte à idées, les étoiles et les avatars kawaii

Lis d'abord `developpement/brief-commun.md`.

- **Cartes du suivi :**
  - d18 : mode enfants du panneau et de la carte ;
  - d12 : boîte à idées, proposition et validation ;
  - d19 : avatars kawaii pour les membres ;
  - c11 : étoiles, mécanisme à préciser.
- **Dépend de :** P3-a fusionné dans `main`.
- **Branche suggérée :** `p3b-mode-enfants`.

## Questions bloquantes : à vérifier avant l'analyse

Les étoiles et le picto par ticket ont été tranchés le 28/11/2026 (voir plus bas et le brief commun). Il reste à vérifier :

1. **L'atelier famille (c05) et la présentation des maquettes à la famille (c06).** Ce sont des cartes logistiques de l'utilisateur. Si elles sont faites, des retours peuvent être notés dans la conception ou le suivi : tiens-en compte. Sinon, suis les maquettes.

## Le lot

Le public : des enfants, dont certains ne lisent pas encore et d'autres commencent tout juste. Ils utilisent surtout la **tablette murale**, un écran partagé avec les droits d'un enfant. La règle d'or : **on doit pouvoir tout faire sans savoir lire**. Les mots sont un appoint, les avatars, pictos et couleurs portent le sens.

### Le mode enfants (d18)

Maquette `VueEnfants.dc.html`.

- **Quand il s'allume :** quand on choisit le groupe Enfants ou un enfant, et par défaut sur un écran partagé. Un parent peut l'éteindre et le rallumer. Ce choix est mémorisé par écran.
- **L'habillage :**
  - de grands avatars ;
  - des pictos de projet en grand ;
  - les colonnes « Mes idées », « Je m'y mets », « Bravo, fini ! ». L'analyste précise comment En attente s'affiche (masquée ou repliée) ;
  - des cibles tactiles larges (au moins 48 px), des couleurs gaies dans le thème, peu de texte et une police lisible.
- **« C'est moi » :** sur un ticket de groupe, un bouton avatar par enfant. Toucher son avatar prend le ticket au nom de cet enfant.
- **Le sélecteur « Qui es-tu ? »** de P1-c, habillé en grand avec les avatars.
- **La limite d'en-cours :** 3 par enfant. Au-delà, le geste est refusé avec un message visuel doux, par exemple « Termine d'abord une tâche ». Elle est réglable dans les Paramètres, et le serveur applique la limite.
- **« Bravo, fini ! » :** une petite animation de félicitation, discrète, qui respecte `prefers-reduced-motion`. Pas de son au premier jet : l'analyste propose, désactivé par défaut.
- **La carte récurrente** (P3-a) a aussi son habillage enfants.

### Les avatars kawaii (d19)

- Un jeu d'au moins une douzaine d'avatars kawaii en **SVG**, embarqués dans le bundle.
  - Ils sont **dessinés pour le projet**, en SVG simple, ou pris dans une collection sous licence libre compatible avec un dépôt public, crédits compris.
  - Les droits de chaque illustration sont vérifiés et notés dans `developpement/frontend/` (par exemple un `CREDITS.md`).
- Ils se choisissent dans les Paramètres (l'emplacement est prévu en P1-d) et s'affichent partout : cartes, couloirs, sélecteur, notifications si possible.
- Les initiales restent le repli.

### La boîte à idées (d12)

- **Depuis la tablette, un enfant propose une idée** avec un formulaire minimal : un picto choisi dans une grille (« jouer », « sortie », « cuisine »…), un titre facultatif ou dicté plus tard, et le projet deviné ou choisi par picto. L'idée arrive dans « Mes idées » / Idées.
- **Un parent valide ou écarte** depuis son téléphone. Les boutons existent depuis P1-d, la notification depuis P2-b. Prévois une vue « Idées à valider » rapide.
- L'option `enfants_creent_tickets` de P1-b garde son effet.

### Les étoiles (c11, décidé le 28/11/2026 : « gagner puis dépenser »)

- **Gagner :** une étoile par **coup de main** fini par l'enfant (champ `nature` posé en P1-d, décidé le 29/11/2026). Les tâches **obligatoires** (devoirs, pratique d'un instrument) n'en rapportent pas. En mode enfants, un coup de main porte une étoile bien visible avant d'être pris, et une tâche obligatoire un repère différent, compréhensible sans lire. Si un parent change la nature d'une tâche déjà faite, l'étoile est ajoutée ou retirée en conséquence, avec une trace. Pour une tâche faite à plusieurs (`ensemble`), chacun en gagne une. Repasser la tâche de Fait à un autre statut retire l'étoile, sans descendre sous zéro.
- **Cumuler :** les étoiles s'accumulent dans une **tirelire** qui ne se vide qu'en dépensant. Le total « cette semaine » (du lundi au dimanche, fuseau HA) s'affiche en appui.
- **Dépenser :** depuis la tablette, l'enfant propose une **« envie »** (choisir le film, aller au parc), avec un picto et un titre facultatif.
  - Une envie coûte **5 étoiles**, prix réglable dans les Paramètres.
  - Les étoiles sont **réservées** à la proposition, **débitées** quand un parent valide, **rendues** s'il refuse.
  - Sans assez d'étoiles, le bouton montre visuellement ce qui manque, sans texte à lire.
- **Les envies** sont une sorte d'idée à part (type « envie ») : elles arrivent dans « Mes idées », et un parent les valide depuis son téléphone (notification de P2-b). Les **idées ordinaires restent gratuites**.
- **La visibilité :** chaque enfant ne voit que ses étoiles, une fois le sélecteur passé. Les parents voient tout et peuvent corriger un solde, en gardant une trace.
- **Le stockage** est côté serveur, avec une migration du Store, et chaque mouvement est historisé (gain, retrait, réservation, débit, remboursement, correction).
- Un `sensor.kanban_<membre>_etoiles_semaine` s'ajoute aux capteurs de P2-a, si c'est simple.

### Tests

- L'allumage et l'extinction du mode, et sa mémorisation par écran.
- « C'est moi », la limite d'en-cours (côté serveur et côté interface), la félicitation sans animation quand `prefers-reduced-motion` est actif.
- Les avatars : le choix, l'affichage, le repli.
- La boîte à idées : la proposition depuis l'écran partagé, la validation et le refus par un parent.
- Les étoiles : le gain sur un coup de main et l'absence de gain sur une tâche obligatoire, le changement de nature après coup, le retrait, le cumul, le total de la semaine, la réservation, le débit et le remboursement d'une envie, le solde insuffisant, la visibilité par enfant, la correction par un parent, et les droits côté serveur.
- Le picto de ticket en grand, avec le repli sur le picto du projet.
- Des captures d'écran du mode enfants sur la tablette (1280 × 800), à joindre à la PR.

### Hors lot

- La carte Lovelace (P3-c), qui reprendra ce mode.
