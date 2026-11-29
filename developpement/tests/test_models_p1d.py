"""Modèle du lot P1-d : picto et nature (CA1, CA2)."""

from __future__ import annotations

from datetime import UTC, datetime
import json
from pathlib import Path
import re
from typing import Any

import pytest

from custom_components.kanban_familial.const import Nature
from custom_components.kanban_familial.exceptions import ErreurValidation
from custom_components.kanban_familial.models import (
    ModeleTicket,
    Projet,
    RegleRecurrence,
    Ticket,
    valider_picto,
)

MAINTENANT = datetime(2026, 11, 29, 9, 30, tzinfo=UTC)

# Grille du panneau, lue dans sa source unique (frontend/src/donnees/pictos.ts,
# aussi lue par frontend/test/picto.test.ts) : chaque émoji proposé doit
# passer la validation du serveur.
_PICTOS_TS = (
    Path(__file__).parents[1] / "frontend" / "src" / "donnees" / "pictos.ts"
).read_text("utf-8")
GRILLE_DU_PANNEAU = tuple(re.findall(r'emoji: "([^"]+)"', _PICTOS_TS))


def test_grille_du_panneau_lue() -> None:
    """La lecture de pictos.ts trouve toute la grille (28 émojis)."""
    assert len(GRILLE_DU_PANNEAU) == _PICTOS_TS.count('emoji: "') == 28
    assert "🛏️" in GRILLE_DU_PANNEAU


# Cas communs avec le panneau (frontend/test/picto.test.ts) : mêmes entrées,
# même verdict des deux côtés (M4 de la relecture).
_CAS = json.loads((Path(__file__).parent / "cas_pictos.json").read_text("ascii"))

ACCEPTES = (*GRILLE_DU_PANNEAU, *(valeur for valeur, _ in _CAS["acceptes"]))

REFUSES = tuple(valeur for valeur, _ in _CAS["refuses"])


@pytest.mark.parametrize("picto", ACCEPTES)
def test_picto_accepte(picto: str) -> None:
    """CA2 : émojis de la grille, ZWJ, drapeau, keycap, teinte et mdi:nom."""
    assert valider_picto(picto) == picto


@pytest.mark.parametrize("picto", REFUSES)
def test_picto_refuse(picto: str) -> None:
    """CA2 : vide, texte, deux émojis, espaces, ZWJ seul, mdi mal formé, HTML, trop long."""
    with pytest.raises(ErreurValidation) as erreur:
        valider_picto(picto)
    assert erreur.value.champ == "picto"
    assert str(erreur.value).startswith(
        "picto : un seul émoji ou une icône mdi:nom attendu"
    )


@pytest.mark.parametrize("picto", [None, 3, ["🧸"]])
def test_picto_type_refuse(picto: Any) -> None:
    """CA2 : seul un texte est un picto."""
    with pytest.raises(ErreurValidation):
        valider_picto(picto)


def _ticket(**changements: Any) -> dict[str, Any]:
    return {
        "id": "abc",
        "titre": "Ranger",
        "projet": "maison",
        "ordre": 1.0,
        "cree_le": MAINTENANT,
        "maj_le": MAINTENANT,
        **changements,
    }


def test_ticket_picto_et_nature_aller_retour() -> None:
    """CA1 : picto et nature lus et écrits."""
    ticket = Ticket.from_dict(_ticket(picto="🧸", nature="coup_de_main"))
    assert (ticket.picto, ticket.nature) == ("🧸", Nature.COUP_DE_MAIN)
    donnees = ticket.as_dict()
    assert (donnees["picto"], donnees["nature"]) == ("🧸", "coup_de_main")
    assert Ticket.from_dict(donnees) == ticket


def test_ticket_defauts_de_lecture() -> None:
    """CA1 : sans clé, aucun picto et nature obligatoire (valeur sans étoile)."""
    ticket = Ticket.from_dict(_ticket())
    assert ticket.picto is None
    assert ticket.nature is Nature.OBLIGATOIRE
    assert Ticket.from_dict(_ticket(picto="")).picto is None


@pytest.mark.parametrize(
    ("champs", "champ"),
    [
        ({"nature": "bonus"}, "nature"),
        ({"nature": None}, "nature"),
        ({"picto": "texte"}, "picto"),
    ],
)
def test_ticket_valeur_invalide(champs: dict[str, Any], champ: str) -> None:
    """CA1 : nature hors liste ou picto invalide : ErreurValidation au bon champ."""
    with pytest.raises(ErreurValidation) as erreur:
        Ticket.from_dict(_ticket(**champs))
    assert erreur.value.champ == champ


def test_projet_nature_par_defaut() -> None:
    """CA1 : nature par défaut lue et écrite ; coup de main sans clé."""
    base = {"id": "ecole", "nom": "École", "icone": "mdi:school", "couleur": "#65a30d"}
    projet = Projet.from_dict({**base, "nature_par_defaut": "obligatoire"})
    assert projet.nature_par_defaut is Nature.OBLIGATOIRE
    assert projet.as_dict()["nature_par_defaut"] == "obligatoire"
    assert Projet.from_dict(base).nature_par_defaut is Nature.COUP_DE_MAIN
    with pytest.raises(ErreurValidation) as erreur:
        Projet.from_dict({**base, "nature_par_defaut": "bonus"})
    assert erreur.value.champ == "nature_par_defaut"


def test_modele_de_regle_picto_et_nature() -> None:
    """CA1 : le modèle d'une règle porte picto et nature facultatifs (P3-a)."""
    modele = ModeleTicket.lire({"titre": "Lit", "projet": "maison"})
    assert (modele.picto, modele.nature) == (None, None)
    assert modele.as_dict()["picto"] is None
    assert modele.as_dict()["nature"] is None
    modele = ModeleTicket.lire(
        {"titre": "Lit", "projet": "maison", "picto": "🛏️", "nature": "coup_de_main"}
    )
    assert (modele.picto, modele.nature) == ("🛏️", Nature.COUP_DE_MAIN)
    assert ModeleTicket.lire(modele.as_dict()) == modele
    with pytest.raises(ErreurValidation) as erreur:
        ModeleTicket.lire({"titre": "Lit", "projet": "maison", "nature": "x"})
    assert erreur.value.champ == "modele.nature"
    with pytest.raises(ErreurValidation) as erreur:
        RegleRecurrence.from_dict(
            {
                "id": "r1",
                "regle": "FREQ=DAILY",
                "debut": "2026-12-01",
                "qui": {"mode": "ensemble"},
                "modele": {"titre": "Lit", "projet": "maison", "picto": "lit"},
                "cree_le": MAINTENANT,
                "maj_le": MAINTENANT,
            }
        )
    assert erreur.value.champ == "modele.picto"
