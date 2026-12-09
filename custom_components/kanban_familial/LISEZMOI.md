# Vitrine pour le Marketplace

Ce dossier n'est pas l'intégration : il permet au Marketplace de Home Assistant (anciennement HACS) de la reconnaître.

Le code est dans `developpement/custom_components/kanban_familial/`.

Pour installer à la main, prenez le zip de la dernière release (`kanban_familial.zip`) et décompressez-le dans `config/custom_components/kanban_familial/`. Ne copiez pas ce dossier-ci : il ne contient que le manifeste et l'icône, copiés depuis l'intégration et vérifiés par la CI (`developpement/tests/test_vitrine_hacs.py`).

Le Marketplace lit `custom_components/<domaine>/manifest.json` dans l'arbre du dépôt, même quand il installe le zip d'une release (`zip_release`). Comme `hacs.json` (le fichier garde son nom) déclare `hide_default_branch`, le Marketplace ne propose que les releases, jamais la branche `main`.
