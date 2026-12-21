"""Textes que le serveur envoie tels quels, par langue (lot P3-f).

Le serveur écrit lui-même les notifications aux parents (et leur message de
test) et le ``message`` des modèles de tâches (action ``appliquer_modele``,
commandes ``modele/appliquer`` et ``modele/annuler``). Ces phrases vivent ici,
une classe par langue, toutes conformes au contrat ``TextesServeur`` ; la
logique (quel cas, quels destinataires) reste dans ``notifications.py`` et
``modeles.py``.

Pourquoi pas ``translations/*.json`` : leurs catégories sont fermées (pas de
place pour des notifications), elles n'ont que des paramètres nommés (ni
pluriel, ni énumération, ni date) et ``async_get_translations`` est une
coroutine, alors que les notifications se calculent dans un rappel
synchrone (analyse P3-f, 3.6).

**Ajouter une langue** : un module ``langues/xx.py`` avec une classe qui
remplit le contrat, une entrée dans ``TEXTES``, et la valeur dans
``const.LANGUES_REGLAGE`` pour que ``reglages/modifier`` l'accepte. Côté
panneau : un dictionnaire ``textes/xx.ts`` (voir ``frontend/README.md``).
"""

from __future__ import annotations

from typing import Final

from .contrat import Gain, TextesAssistants, TextesServeur
from .en import TextesAssistantsEn, TextesEn
from .fr import TextesAssistantsFr, TextesFr

__all__ = [
    "LANGUE_REPLI",
    "TEXTES",
    "Gain",
    "TextesAssistants",
    "TextesServeur",
    "langue_serveur",
    "textes_assistants",
    "textes_pour",
]


TEXTES: Final[dict[str, TextesServeur]] = {"fr": TextesFr(), "en": TextesEn()}
# Langue d'un système dont la langue n'a pas de textes ici (brief P3-f :
# « le français si elle commence par fr, l'anglais sinon »).
LANGUE_REPLI: Final = "en"


def langue_serveur(reglage: str, langue_systeme: str | None) -> str:
    """Langue des textes du serveur.

    Un réglage forcé et connu (``fr``, ``en``) l'emporte ; sinon (``auto``,
    ou un code d'une version plus récente) la langue du système
    (``hass.config.language``), réduite à sa sous-étiquette primaire, si elle
    a ses textes ; sinon l'anglais.
    """
    if reglage in TEXTES:
        return reglage
    primaire = (langue_systeme or "").lower().replace("_", "-").split("-")[0]
    return primaire if primaire in TEXTES else LANGUE_REPLI


def textes_pour(code: str) -> TextesServeur:
    """Textes d'une langue ; l'anglais pour un code sans textes."""
    return TEXTES.get(code, TEXTES[LANGUE_REPLI])


# Lot P3-n : textes rendus aux assistants, mêmes langues que le serveur.
TEXTES_ASSISTANTS: Final[dict[str, TextesAssistants]] = {
    "fr": TextesAssistantsFr(),
    "en": TextesAssistantsEn(),
}


def textes_assistants(code: str) -> TextesAssistants:
    """Textes des assistants d'une langue ; l'anglais pour un code sans textes."""
    return TEXTES_ASSISTANTS.get(code, TEXTES_ASSISTANTS[LANGUE_REPLI])
