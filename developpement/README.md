# developpement/

Le code de l'intégration Home Assistant `kanban_familial` et ses tests.

| Chemin | Contenu |
|---|---|
| `custom_components/kanban_familial/` | L'intégration : manifeste, config flow, modèle de données, stockage, gestionnaire |
| `tests/` | Les tests `pytest` |
| `analyses/` | Les analyses des lots |
| `outils/windows/` | Les contournements pour lancer les tests sous Windows (jamais utilisés en CI) |

## Où en est le code

**Lot P1-a** : squelette de l'intégration (ajout depuis l'interface, une seule instance), modèle de données (membres, groupes, projets, tickets, règles de récurrence, réglages) et stockage versionné dans `.storage/kanban_familial`.

L'API WebSocket, le panneau, les entités et la génération des tâches récurrentes viendront dans les lots suivants.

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
