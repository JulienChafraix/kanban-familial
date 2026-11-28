# developpement/

Le code de l'intégration Home Assistant `kanban_familial` et ses tests.

| Chemin | Contenu |
|---|---|
| `custom_components/kanban_familial/` | L'intégration : manifeste, config flow et flux d'options, modèle de données, stockage, gestionnaire, droits, API WebSocket |
| `tests/` | Les tests `pytest` |
| `analyses/` | Les analyses des lots |
| `outils/windows/` | Les contournements pour lancer les tests sous Windows (jamais utilisés en CI) |

## Où en est le code

**Lot P1-a** : squelette de l'intégration (ajout depuis l'interface, une seule instance), modèle de données (membres, groupes, projets, tickets, règles de récurrence, réglages) et stockage versionné dans `.storage/kanban_familial`.

**Lot P1-b** (version 0.2.0, stockage 1.2) : droits parents/enfants vérifiés côté serveur et API WebSocket. Voir `analyses/P1-b.md`.

| Fichier | Rôle |
|---|---|
| `droits.py` | Résolution de l'acteur de chaque commande (parent, enfant, écran partagé, lecteur) et vérification des droits, commande par commande |
| `websocket.py` | 22 commandes `kanban_familial/...` : `tableau`, `subscribe`, `ticket/*` (dont `ticket/rendre`), `membre/*`, `groupe/*`, `projet/*`, `reglages/modifier`. Messages d'erreur en français ; désabonnement par `unsubscribe_events` |
| `changements.py` | Changements publiés par le gestionnaire (`KanbanManager.ecouter`), point unique sur lequel P2 se branchera |
| `config_flow.py` | Flux d'options « Écrans partagés » (Configurer), réservé aux administrateurs HA, sans rechargement |

Ce qui change pour les données : chaque ticket porte un numéro de `version` (concurrence entre la tablette et les téléphones), une date `archive_le` (archivage manuel) et `pris_par`, le membre qui a pris un ticket de groupe (« C'est moi ») et peut le rendre tant qu'il n'est pas commencé. Le stockage passe en 1.2, avec une migration automatique depuis 1.1.

Le panneau, les entités, les actions et la génération des tâches récurrentes viendront dans les lots suivants. La limite d'en-cours des enfants est appliquée par le serveur : active par défaut, à 3 tickets en cours par enfant, réglable ou désactivable par un parent (`reglages/modifier`). Un parent n'a pas de limite.

## Lancer les tests

Versions de référence : **Python 3.14** (au moins 3.14.2) et `pytest-homeassistant==2026.11.3`, le paquet de test officiel de Home Assistant, qui épingle **HA 2026.11.3**. Voir `analyses/P1-a.md`, risque R1.

La CI (GitHub Actions, `.github/workflows/ci.yml`) fait foi. Elle lance à chaque PR deux jobs bloquants :
- `tests` : ruff et pytest sur Python 3.14 ;
- `hassfest` : la validation de l'intégration par Home Assistant.

L'option `-p no:respx`, recommandée par le README de `pytest-homeassistant`, est déjà dans `pyproject.toml`.

### Sous Linux ou WSL2

```sh
cd developpement
python3.14 -m venv .venv
.venv/bin/pip install -r requirements_test.txt
.venv/bin/pytest
.venv/bin/ruff check . && .venv/bin/ruff format --check .
```

### Sous Windows

Home Assistant ne prend pas Windows en charge (risque R2). Deux obstacles, contournés localement par `outils/windows/` :

1. HA importe les modules Unix `fcntl` et `resource`. Des substituts vides sont dans `outils/windows/`.
2. Le plugin de test HA interdit les sockets, or la boucle asyncio de Windows en crée une paire. Le plugin `shim_windows_pytest` lève cette interdiction.

```powershell
cd developpement
py -3.14 -m venv .venv
.venv\Scripts\python -m pip install -r requirements_test.txt
$env:PYTHONPATH = "outils\windows"
.venv\Scripts\python -m pytest -p shim_windows_pytest
Remove-Item Env:PYTHONPATH
.venv\Scripts\ruff check . ; .venv\Scripts\ruff format --check .
```

Le résultat sous Windows est indicatif : en cas d'écart, la CI Linux fait foi.
