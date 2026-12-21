# Mise en service du Kanban familial

Ce guide accompagne l'installation du Kanban familial sur le Home Assistant de la maison, pas à pas. Il suppose Home Assistant en 2026.11 ou plus récent, avec son Marketplace (anciennement HACS), des parents qui ont un compte et un téléphone avec l'application Companion, des enfants sans compte, une tablette murale.

Cochez chaque case au fur et à mesure. Le détail des écrans est dans le [guide utilisateur](../docs/guide/guide-utilisateur.md) : ce guide y renvoie plutôt que de le recopier.

**Une règle pour tout le guide : vos vrais prénoms ne s'écrivent que dans Home Assistant**, dans les Paramètres du panneau. Jamais dans ce dépôt, dans une issue, dans une capture partagée ni dans un message public.

## Avant de commencer

- [ ] Le dépôt est public : le Marketplace n'ajoute que des dépôts GitHub publics.
- [ ] La dernière version (1.5.0 ou plus récente) est publiée sur GitHub, avec `kanban_familial.zip` (voir [Publier une version](README.md#publier-une-version)).
- [ ] Home Assistant est en **2026.11** ou plus récent (Paramètres › À propos).
- [ ] Vous avez un compte GitHub : le Marketplace en demande la connexion pour ajouter un dépôt.
- [ ] Vous avez une heure devant vous, la tablette et les téléphones des parents à portée de main.

## 1. Faire une sauvegarde complète (carte l05)

- [ ] Ouvrez Paramètres › Système › Sauvegardes et lancez une **sauvegarde manuelle**.
- [ ] Gardez les paramètres de Home Assistant et l'historique. Les modules complémentaires sont à votre choix.
- [ ] Une fois la sauvegarde finie, ouvrez-la dans la liste et **téléchargez-la** sur l'ordinateur.
- [ ] Notez où est rangée la **clé de chiffrement** des sauvegardes (dans les réglages des sauvegardes) : sans elle, une sauvegarde chiffrée ne se restaure pas.

Cette sauvegarde est le point de retour de la section 12.

## 2. Essayer d'abord sur une instance de test, si possible (carte l06)

Une instance de test évite de découvrir un souci devant toute la famille.

- [ ] Installez Home Assistant OS dans une machine virtuelle sur un ordinateur (Hyper-V ou VirtualBox, avec l'image officielle).
- [ ] Partez d'une instance **neuve** de préférence. Une instance restaurée depuis la sauvegarde de la maison pilote les vrais appareils et envoie de vraies notifications : si vous la restaurez quand même, désactivez ses automatisations et ses intégrations d'appareils avant toute chose.
- [ ] Refaites-y les sections 3 à 11, puis la recette (section 13), avant de passer à la maison.

Sans instance de test, les tests de bout en bout du dépôt tiennent lieu d'essai : ils installent le même zip dans une Home Assistant neuve, à chaque modification de l'intégration. Ils ne remplacent pas un essai avec vos appareils et vos téléphones.

## 3. Installer l'intégration

**Par le Marketplace (conseillé)**

- [ ] Ouvrez Paramètres › Marketplace et acceptez l'avertissement sur les contenus de la communauté.
- [ ] Ajoutez le dépôt `https://github.com/JulienChafraix/kanban-familial` par **Add from link** (« Ajouter depuis un lien »), de type **Integration**, en connectant le Marketplace à GitHub s'il le demande, comme l'explique le [README](../README.md#installation-par-le-marketplace-conseillée).
- [ ] Sur la page du dépôt **Kanban familial**, **Install**, la dernière version (**1.3.0** ou plus récente), puis **Install** de nouveau.
- [ ] Redémarrez Home Assistant (la réparation de Paramètres › Système › Réparations peut le faire).

**À la main (si le Marketplace pose problème)**

- [ ] Téléchargez `kanban_familial.zip` dans la release de la dernière version (1.5.0 ou plus récente).
- [ ] Décompressez-le dans `config/custom_components/kanban_familial/` : `manifest.json` doit être directement dans ce dossier.
- [ ] Redémarrez Home Assistant.

Ne copiez pas le dossier `custom_components/` de la racine du dépôt : il ne contient pas l'intégration, il sert seulement au Marketplace.

## 4. Ajouter l'intégration

- [ ] Paramètres › Appareils et services › **Ajouter une intégration** › « Kanban familial ».
- [ ] Vérifiez que le panneau **Kanban** apparaît dans la barre latérale.
- [ ] Vérifiez l'appareil « Kanban » et ses entités : une liste `todo.kanban_<projet>` par projet et le calendrier `calendar.kanban_echeances`.

Détail : guide utilisateur, section 2.

## 5. Saisir les membres

- [ ] Ouvrez le Kanban, puis le bouton ⚙ (**Paramètres**), à côté de **+ Nouveau ticket**.
- [ ] Ajoutez chaque membre avec **son vrai prénom**, son rôle (parent ou enfant), sa couleur et son avatar. Les avatars kawaii aident les enfants qui ne lisent pas encore.
- [ ] Vérifiez que les groupes Parents, Enfants et Tout le monde se sont remplis.

Les prénoms ne vivent que dans `config/.storage/kanban_familial`, sur votre Home Assistant. Ne les recopiez nulle part ailleurs. Détail : guide utilisateur, section 3.2.

## 6. Lier les parents à leur compte et à leur personne

- [ ] Pour chaque parent : choisissez son **compte Home Assistant** (il lui donne ses droits de parent) et sa **personne** `person.…` (elle sert aux notifications sur son téléphone).
- [ ] Connectez-vous avec chaque compte de parent et vérifiez qu'il voit le bouton **Paramètres**.

Un parent n'a pas besoin d'être administrateur de Home Assistant. Un compte lié à aucun membre ne peut que lire, sauf un administrateur, qui a les droits d'un parent.

## 7. Déclarer la tablette comme écran partagé

- [ ] Créez le compte de la tablette s'il n'existe pas (guide utilisateur, section 3.5). Vérifiez qu'il n'est **pas administrateur**, et limitez sa connexion au réseau local.
- [ ] Dans les Paramètres du Kanban, carte **Écrans partagés** : cochez ce compte, puis confirmez. (Un administrateur peut aussi le faire dans Paramètres › Appareils et services › Kanban familial › **Configurer**.)
- [ ] **Ne réservez pas le panneau aux administrateurs** : il disparaîtrait de la tablette et des parents non administrateurs.

Sur la tablette, chacun touche son avatar (« Qui es-tu ? ») avant d'agir. La tablette a les droits d'un enfant. Détail : guide utilisateur, sections 3.5 et 5.2.

## 8. Créer ou ajuster les projets

- [ ] Quotidien, Maison, Vacances et École existent déjà. Renommez-les ou ajoutez-en (une icône, une couleur).
- [ ] Réglez la **nature par défaut** de chacun : **Obligatoire** (devoirs, instrument) ou **Coup de main** (aider la maison). Seuls les coups de main rapportent des étoiles.
- [ ] Parcourez les options : limite d'en-cours des enfants, création directe par les enfants, boîte à idées, étoiles, prix d'une envie, durée de visibilité des tickets faits.

Détail : guide utilisateur, sections 3.4 et 3.6.

## 9. La tablette en mode kiosque

**Le tableau de bord**

- [ ] Créez un tableau de bord « Tablette » en vue **sections**, avec la carte Kanban familial. L'exemple YAML « Tablette murale » du [README](../README.md#la-carte-murale) est un bon départ (un enfant à la fois, retour à « Qui es-tu ? » après 2 minutes).
- [ ] Ouvrez-le sur la tablette, connecté avec le compte de la tablette.
- [ ] Dans le profil de ce compte, masquez la barre latérale.

**L'écran toujours allumé, avec Fully Kiosk Browser**

- [ ] Installez Fully Kiosk Browser sur la tablette.
- [ ] Mettez l'adresse du tableau de bord « Tablette » comme page de départ (Start URL).
- [ ] Activez l'option qui garde l'écran allumé (Keep Screen On).

**Le mode nuit**

- [ ] Ajoutez l'intégration Home Assistant « Fully Kiosk Browser ». Elle demande d'activer l'administration à distance dans Fully Kiosk ; d'après l'éditeur, c'est une fonction de la licence Plus. Vérifiez avant d'acheter.
- [ ] L'intégration expose l'écran, sa luminosité et l'économiseur. Écrivez une automatisation qui éteint l'écran le soir et le rallume le matin, ou au passage devant un capteur de mouvement :

```yaml
# Mode nuit de la tablette. Remplacez switch.tablette_ecran par l'interrupteur
# de l'écran de votre appareil Fully Kiosk, et les heures par les vôtres.
automation:
  - alias: "Tablette – extinction le soir"
    triggers:
      - trigger: time
        at: "21:00:00"
    actions:
      - action: switch.turn_off
        target:
          entity_id: switch.tablette_ecran
  - alias: "Tablette – allumage le matin"
    triggers:
      - trigger: time
        at: "07:00:00"
    actions:
      - action: switch.turn_on
        target:
          entity_id: switch.tablette_ecran
```

**Sans Fully Kiosk**

- [ ] Réglez la mise en veille dans les paramètres de la tablette, et ouvrez le tableau de bord dans l'application Companion.

Après une mise à jour de l'intégration, une tablette restée allumée affiche « Une nouvelle version du Kanban est disponible » : touchez **Recharger**. Détail : guide utilisateur, sections 7.2 et 7.3.

## 10. Vérifier les notifications sur les téléphones

- [ ] Dans les Paramètres du Kanban, carte **Notifications aux parents** : choisissez les types à envoyer à la famille, puis ce que chaque parent coupe pour lui.
- [ ] Touchez **Envoyer un test** pour chaque parent, et vérifiez la réception sur chaque téléphone.
- [ ] Confiez un ticket à un parent depuis l'autre compte : la notification doit arriver et **ouvrir le ticket** quand on la touche.

**Une notification arrive sans lien vers le ticket ?** Deux téléphones portent le même nom dans Home Assistant (même modèle, application réinstallée). Renommez l'appareil dans l'application Companion, ou supprimez l'ancienne intégration `mobile_app` de l'application réinstallée. Le lien revient.

Détail : guide utilisateur, section 8.4.

## 11. Les réglages à connaître

- [ ] **Les automatisations.** Une action `kanban_familial.*` lancée par une automatisation agit **en système**, avec les droits d'un parent. Or tout compte, même celui de la tablette, peut lancer une automatisation (`automation.trigger`) : elle agit alors avec les droits d'un parent. Une automatisation du Kanban que d'autres comptes peuvent déclencher ne doit donc pas faire confiance à ses variables ni à son déclencheur. L'exemple du linge est dans le guide utilisateur, section 8.5.
- [ ] **Assist.** Les listes s'appellent « Kanban <projet> » (« Kanban Maison »…). Pour dire « la liste Maison », ajoutez un alias : ouvrez l'entité, puis Paramètres › Assistants vocaux › **Alias**. À la voix, Assist ne fait qu'ajouter une idée.
- [ ] **Les étoiles.** `sensor.kanban_<enfant>_etoiles_semaine` se lit par tout compte de Home Assistant, comme toute entité. Si c'est gênant, désactivez l'entité.
- [ ] **Les pictos.** Une icône `mdi:…` s'affiche partout pareil. Un émoji dépend de la police de l'appareil : la tablette peut le dessiner autrement, ou pas du tout.

### Facultatif : brancher un assistant (version 1.9.0)

Pour parler au Kanban avec Claude, Gemini ou Assist. Rien ne presse : le réglage est éteint par défaut, et le Kanban marche très bien sans. Le pas à pas complet est dans le [guide des assistants](../docs/guide/assistants.md).

- [ ] **Dans le Kanban, d'abord** : Paramètres › **Assistants IA** › allumez « Autoriser les assistants ». Choisissez « Lire seulement » ou « Lire et agir », et les parents cochés. Laissez « Étoiles et envies des enfants » éteint, sauf choix contraire. Ce premier allumage déclare « Kanban familial » à Home Assistant : avant, la case n'existe pas dans le serveur MCP.
- [ ] **Dans Home Assistant, ensuite, une fois** : Paramètres › Système › IA › carte **Model Context Protocol** › **Activer**, puis sa roue (**Configurer**). Les options sont en anglais : décochez « Expose all AI tools », cochez « Kanban familial » dans « AI tools », décochez « Require an administrator account » si un parent n'est pas administrateur. De retour dans le Kanban, **Vérifier de nouveau** : le bloc doit dire « Serveur MCP de Home Assistant trouvé ».
- [ ] **Vérifiez l'URL externe** : Paramètres › Système › Réseau › URL de Home Assistant › Internet. Claude et Gemini viennent de l'extérieur, en HTTPS sur le port 443 (Home Assistant Link, ou votre proxy).
- [ ] **Chaque parent** branche son assistant avec l'adresse du bloc (bouton **Copier**), en se connectant avec **son propre compte** Home Assistant. Si la connexion OAuth échoue avec claude.ai, un jeton d'accès longue durée créé depuis son profil fait l'affaire.
- [ ] **Essayez** : « Qu'est-ce que j'ai à faire aujourd'hui ? », puis une création. L'assistant doit montrer un aperçu et attendre « oui ». Le geste apparaît dans « Derniers gestes via un assistant ».
- [ ] **Pour tout couper** : éteignez « Autoriser les assistants » dans le Kanban ; supprimez les jetons dans Profil › Sécurité. Avant de revenir en 1.8.x, de désactiver ou de désinstaller le Kanban, décochez aussi « Kanban familial » dans le serveur MCP et dans « AI tools » des agents de conversation (section 12).

## 12. En cas de problème, et pour revenir en arrière

Du plus léger au plus lourd.

> **Si un assistant est branché (1.9.0)** : avant les étapes 2, 3 (retour en 1.8.x) et 4, décochez « Kanban familial » dans les options du serveur MCP (Paramètres › Système › IA › Model Context Protocol › roue dentée) **et** dans « AI tools » de chaque agent de conversation. Sinon, le serveur MCP et l'agent Assist tombent en erreur (« Error preparing LLM API »), pour tous les outils, pas seulement le Kanban.

1. **Lire les journaux** : Paramètres › Système › Journaux, en cherchant `kanban_familial`. Pour plus de détails, lancez l'action `logger.set_level` avec `custom_components.kanban_familial: debug`.
2. **Désactiver l'intégration** : Paramètres › Appareils et services › Kanban familial › ⋮ › **Désactiver**. Les données restent.
3. **Revenir à une version précédente** par le Marketplace (page du dépôt Kanban familial › ⋮ › **Install another version**, « Installer une autre version », puis la version), et redémarrer. Home Assistant déconseille ce chemin après une mise à jour : s'il reste un doute, préférez l'étape 5. Lisez d'abord « À savoir avant de mettre à jour » dans le [journal des versions](../CHANGELOG.md) : une version ancienne ne relit pas toujours sans perte les données d'une version plus récente.
4. **Désinstaller** : voir le [README](../README.md#désinstallation). Les données restent dans `config/.storage/kanban_familial` ; une réinstallation les retrouve. Les écrans partagés, rangés dans les options de l'intégration, sont perdus : déclarez de nouveau la tablette (section 7 ; guide utilisateur, section 3.5).
5. **Restaurer la sauvegarde de la section 1** : Paramètres › Système › Sauvegardes, choisissez-la, puis restaurez les paramètres de Home Assistant. Tout ce qui a changé depuis la sauvegarde est perdu, pas seulement le Kanban.
6. **Le plan B** : si le Kanban familial ne convient pas, Vikunja s'installe en module complémentaire et s'affiche dans un panneau. On garde le même process et les mêmes vues, avec une intégration moins fine.

Pour signaler un défaut, ouvrez une [issue](https://github.com/JulienChafraix/kanban-familial/issues), **sans prénom ni capture de la maison**. Les correctifs arrivent dans de nouvelles versions, proposées dans Paramètres › Mises à jour.

## 13. La recette sur la vraie Home Assistant

Ces points n'ont pas pu être vérifiés sans instance réelle. Cochez-les sur l'instance de test, puis à la maison.

- [ ] Les listes `todo.kanban_<projet>` dans le panneau Listes de tâches, et Assist à la voix.
- [ ] Le calendrier des échéances dans le panneau Calendrier.
- [ ] Les notifications sur iOS et sur Android, et l'ouverture du ticket depuis la notification.
- [ ] La carte dans le sélecteur de cartes et dans l'éditeur visuel.
- [ ] Le bandeau « nouvelle version » après une mise à jour.
- [ ] Sur la tablette murale : la taille des boutons, le glisser au doigt, la tenue sur plusieurs jours, la reconnexion après l'écran éteint.
- [ ] Les capteurs dans un tableau de bord.
- [ ] L'exemple du linge avec un vrai capteur de lave-linge.

## Après une semaine en famille

- [ ] Tranchez les questions laissées « à confirmer » par les lots P3-a, P3-b et P3-c (conception, section 11) : chacune a un repli appliqué, qui se change sans perte de données.
- [ ] Notez ce qui gêne au quotidien : ce sont les idées des prochaines versions.
