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

Versions de référence : **Python 3.13** et `pytest-homeassistant-custom-component==0.13.316`, qui épingle **HA 2026.2.3**, la dernière version de HA compatible avec Python 3.13. Voir `analyses/P1-a.md`, risque R1.

La CI (GitHub Actions, `.github/workflows/ci.yml`) fait foi. Elle lance à chaque PR :
- `tests` : ruff et pytest sur Python 3.13 (bloquant) ;
- `hassfest` : la validation de l'intégration par Home Assistant (bloquant) ;
- `tests-ha-actuelle` : pytest sur Python 3.14 avec la HA du moment (informatif).

### Sous Linux ou WSL2

```sh
cd developpement
python3.13 -m venv .venv
.venv/bin/pip install -r requirements_test.txt
.venv/bin/pytest
.venv/bin/ruff check . && .venv/bin/ruff format --check .
```

### Sous Windows

Home Assistant ne prend pas Windows en charge (risque R2). Trois obstacles, contournés localement par `outils/windows/` :

1. `lru-dict==1.3.0`, épinglé par HA 2026.2.3, n'a pas de roue Windows pour Python 3.13 et demande un compilateur C. Le script `installer_dependances.py` installe la même liste de paquets, avec `lru-dict` 1.4.1 (roue binaire, même API).
2. HA importe les modules Unix `fcntl` et `resource`. Des substituts vides sont dans `outils/windows/`.
3. Le plugin de test HA interdit les sockets, or la boucle asyncio de Windows en crée une paire. Le plugin `shim_windows_pytest` lève cette interdiction.

```powershell
cd developpement
py -3.13 -m venv .venv
.venv\Scripts\python outils\windows\installer_dependances.py
$env:PYTHONPATH = "outils\windows"
.venv\Scripts\python -m pytest -p shim_windows_pytest
Remove-Item Env:PYTHONPATH
.venv\Scripts\ruff check . ; .venv\Scripts\ruff format --check .
```

Le résultat sous Windows est indicatif : en cas d'écart, la CI Linux fait foi.
