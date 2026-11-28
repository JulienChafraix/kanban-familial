# Brief de l'orchestrateur : lot P1-d, la fiche ticket et les Paramètres

Lis d'abord `developpement/brief-commun.md`.

- **Cartes du suivi :** d06 (fiche ticket : création et édition) et d07 (écran Paramètres : membres, groupes, projets).
- **Dépend de :** P1-c (panneau et vues) fusionné dans `main`.
- **Branche suggérée :** `p1d-fiche-parametres`.
- **Fin du MVP.** Après ce lot, la phase P1 est terminée. Signale-le dans ton compte rendu et passe aussi la carte d14 en `fait` si ce n'est pas déjà le cas.

## Le lot

### La fiche ticket (d06)

Maquette `FicheTicket.dc.html`.

- **Création et édition** de tous les champs : titre, description en markdown (avec aperçu), projet, statut, assignés, groupe, priorité, échéance (date, heure facultative), étiquettes (avec suggestions), attente (motif et relance).
- La fiche s'ouvre depuis une carte du tableau, ou depuis un bouton « + » par colonne et global.
- **Les droits dans la fiche :**
  - un parent modifie tout ;
  - un enfant, ou la tablette au nom d'un enfant, voit la fiche en lecture. Il peut seulement changer le statut de ses tickets et faire « C'est moi » ;
  - la création par un enfant suit l'option `enfants_creent_tickets` : désactivée, le ticket arrive en Idées et le formulaire est simplifié (titre et projet).
- **Valider ou écarter une idée** : deux boutons, réservés aux parents. Écarter demande une confirmation dans la page, car `confirm()` n'est pas utilisable.
- **Supprimer et archiver** sont réservés aux parents, avec confirmation.
- **Le champ « Récurrence »** n'est pas dans ce lot. Prévois sa place dans la fiche, masquée ou indiquée « bientôt ». Le formulaire de récurrence est le lot P3-a.
- **Sur téléphone,** la fiche passe en plein écran.
- **Les erreurs de validation** du serveur s'affichent au bon champ. Un conflit de version propose de recharger.

### L'écran Paramètres (d07)

Maquette `Parametres.dc.html`. Il est réservé aux parents : le serveur refuse, le panneau masque l'entrée.

- **Membres :** prénom, rôle, couleur, avatar, lien facultatif vers un utilisateur HA et vers `person.*`.
  - Pour l'avatar, prévois pour l'instant les initiales et la couleur. Les avatars kawaii sont le lot P3-b : prévois l'emplacement du choix.
  - Pas de photo s'il faut un stockage de fichiers non prévu. L'analyste tranche.
- **Groupes :** nom et membres. Les groupes par défaut suivent le rôle.
- **Projets :** nom, icône mdi (sélecteur d'icône HA si disponible), couleur, archivage.
- **Options de l'intégration :**
  - les écrans partagés : choisir les utilisateurs HA qui sont des écrans partagés ;
  - `enfants_creent_tickets` ;
  - la durée de visibilité des tickets faits (14 jours par défaut) ;
  - la limite d'en-cours, désactivée par défaut, avec sa valeur.
  - Ces options se règlent dans le panneau. L'analyste décide s'il faut aussi un options flow HA et évite les doublons incohérents.
- **Suppressions :** supprimer un membre, un groupe ou un projet qui porte des tickets demande une décision (réassigner, archiver, refuser). L'analyste propose la règle la plus sûre, et on ne perd pas l'historique. P1-a a déjà empêché la réutilisation des identifiants supprimés.

### Tests

- Les composants de la fiche : en création, en édition, en lecture seule pour un enfant, et le formulaire simplifié d'idée.
- Les Paramètres : création, modification, suppression avec tickets liés, refus pour un non-parent (côté serveur aussi).
- Les options : chacune est prise en compte côté serveur.
- Des captures d'écran sur tablette et sur téléphone, à joindre à la PR.

### Hors lot

- La récurrence (P3-a).
- Les avatars kawaii, le mode enfants, les étoiles et le picto en grand (P3-b).
- Les notifications (P2-b).

## Questions bloquantes

**Picto par ticket.** Si l'utilisateur l'a tranché par oui, ajoute le champ (une icône mdi ou un émoji, facultatif) au modèle, avec une migration du Store, ainsi qu'à la fiche et à la carte du tableau. Sinon, ne l'ajoute pas et rappelle la question dans ton compte rendu.
