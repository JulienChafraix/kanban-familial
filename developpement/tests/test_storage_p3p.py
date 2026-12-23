"""Stockage 1.17 (lot P3-p) : références des tickets créés (CA19, CA20).

L'étape 1.16 -> 1.17 ajoute ``references_tickets`` (vide). Rien d'autre ne
change. Au chargement, une entrée orpheline ou en double est retirée, une
entrée mal formée refuse le fichier.
"""

from __future__ import annotations

import copy
from typing import Any

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
import pytest

from custom_components.kanban_familial import const, storage
from custom_components.kanban_familial.const import STORAGE_KEY
from custom_components.kanban_familial.exceptions import ErreurValidation
from custom_components.kanban_familial.manager import KanbanManager
from custom_components.kanban_familial.models import ReferenceAppel

from .common import HORLOGE_FIXE, MockConfigEntry, fichier_stockage
from .conftest import recharger
from .test_storage_1_16 import _donnees_1_15

CLE = "references_tickets"
COMPTE = "compte-de-test"
SECRETE = "reference-reconnaissable"


def _donnees_1_16() -> dict[str, Any]:
    return storage._migrer_1_16(_donnees_1_15())


def _entree(compte: str = COMPTE, reference: str = SECRETE) -> dict[str, str]:
    return {"compte": compte, "reference": reference}


async def _setup(hass: HomeAssistant) -> MockConfigEntry:
    entree = MockConfigEntry(domain=const.DOMAIN, data={})
    entree.add_to_hass(hass)
    await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    return entree


def test_etape_1_17() -> None:
    """CA19 : la clé, vide ; rien d'autre ne change ; idempotente."""
    avant = _donnees_1_16()
    apres = storage._migrer_1_17(copy.deepcopy(avant))
    assert apres == {**avant, CLE: {}}
    assert storage._migrer_1_17(copy.deepcopy(apres)) == apres
    remplies = {**avant, CLE: {"t1": _entree()}}
    assert storage._migrer_1_17(copy.deepcopy(remplies)) == remplies
    assert storage._migrer_1_17("pas un dict") == "pas un dict"  # type: ignore[arg-type]


def test_etape_enregistree() -> None:
    """CA19 : l'étape mène à 1.17, sans langue ; la mineure courante est 17."""
    assert storage.MIGRATIONS[(1, 17)] is storage._migrer_1_17
    assert (1, 17) not in storage.ETAPES_AVEC_LANGUE
    assert (const.STORAGE_VERSION, const.STORAGE_MINOR_VERSION) == (1, 17)


@HORLOGE_FIXE
async def test_fichier_1_16_migre(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA19 : un fichier 1.16 se charge et passe en 1.17, sans autre changement."""
    hass_storage[STORAGE_KEY] = fichier_stockage(_donnees_1_16(), 1, 16)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert (fichier["version"], fichier["minor_version"]) == (1, 17)
    assert fichier["data"] == {**_donnees_1_16(), CLE: {}}


async def test_aller_retour(hass: HomeAssistant, hass_storage: dict[str, Any]) -> None:
    """CA19 : une référence écrite se relit à l'identique."""
    entree = await _setup(hass)
    manager: KanbanManager = entree.runtime_data
    cle = ReferenceAppel(compte=COMPTE, reference=SECRETE)
    ticket, _ = await manager.async_creer_ticket_une_fois(
        "Ranger", "maison", reference=cle
    )
    avant = manager._serialiser()
    assert avant[CLE] == {ticket.id: _entree()}
    assert hass_storage[STORAGE_KEY]["data"] == avant
    manager = await recharger(hass, entree)
    assert manager._serialiser() == avant
    relu = manager.ticket_par_reference(cle)
    assert relu is not None and relu.id == ticket.id


async def test_orpheline_et_double(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    caplog: pytest.LogCaptureFixture,
) -> None:
    """CA20 : retirées, la première d'un double gardée, sans citer la référence."""
    entree = await _setup(hass)
    manager: KanbanManager = entree.runtime_data
    idents = [
        (await manager.async_creer_ticket(titre, "maison")).id
        for titre in ("Un", "Deux", "Trois")
    ]
    donnees = copy.deepcopy(hass_storage[STORAGE_KEY]["data"])
    assert await hass.config_entries.async_unload(entree.entry_id)
    donnees[CLE] = {
        idents[0]: _entree(),
        idents[1]: _entree(),
        # Même référence, autre compte : ce n'est pas un double.
        idents[2]: _entree(compte="autre-compte"),
        "ticket_disparu": _entree(reference="autre"),
    }
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 17)
    assert await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    attendu = {
        idents[0]: _entree(),
        idents[2]: _entree(compte="autre-compte"),
    }
    assert entree.runtime_data._serialiser()[CLE] == attendu
    assert hass_storage[STORAGE_KEY]["data"][CLE] == attendu
    assert len(entree.runtime_data.tickets()) == 3
    assert "ticket_disparu" in caplog.text and idents[1] in caplog.text
    assert SECRETE not in caplog.text
    assert COMPTE not in caplog.text


@pytest.mark.parametrize(
    "valeur",
    [
        [],
        "texte",
        {"t1": None},
        {"t1": SECRETE},
        {"t1": {"compte": COMPTE}},
        {"t1": {"reference": SECRETE}},
        {"t1": _entree(compte="")},
        {"t1": _entree(reference="")},
        {"t1": _entree(reference=SECRETE + "x" * 64)},
        {"t1": {"compte": COMPTE, "reference": 12}},
        {"t1": {"compte": 12, "reference": SECRETE}},
    ],
)
async def test_mal_formee(
    hass: HomeAssistant, hass_storage: dict[str, Any], valeur: Any
) -> None:
    """CA20 : chargement refusé, fichier intact, erreur sans la référence."""
    donnees = {**storage._migrer_1_17(_donnees_1_16()), CLE: valeur}
    with pytest.raises(ErreurValidation) as erreur:
        KanbanManager(hass, storage.creer_store(hass)).verifier_donnees(donnees)
    assert SECRETE not in str(erreur.value)
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 17)
    initial = copy.deepcopy(hass_storage[STORAGE_KEY])
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.SETUP_ERROR
    assert hass_storage[STORAGE_KEY] == initial


async def test_retour_par_la_1_9_0(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """CA19, R2 : la 1.9.0 lit un fichier 1.17 et perd les références à sa
    première écriture ; au retour, les tickets sont là et l'appel rejoué en
    crée un nouveau."""
    entree = await _setup(hass)
    manager: KanbanManager = entree.runtime_data
    cle = ReferenceAppel(compte=COMPTE, reference=SECRETE)
    ticket, _ = await manager.async_creer_ticket_une_fois(
        "Ranger", "maison", reference=cle
    )
    donnees = copy.deepcopy(hass_storage[STORAGE_KEY]["data"])
    # Ce que fait la 1.9.0 (mineure 16) d'un fichier 1.17 : tel quel.
    with monkeypatch.context() as m:
        m.setattr(const, "STORAGE_MINOR_VERSION", 16)
        assert storage.migrer(1, 17, copy.deepcopy(donnees)) == donnees
    # Sa première écriture ne garde pas la clé, qu'elle ne connaît pas.
    assert await hass.config_entries.async_unload(entree.entry_id)
    del donnees[CLE]
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 16)
    assert await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    manager = entree.runtime_data
    assert manager.ticket(ticket.id).titre == "Ranger"
    nouveau, deja_cree = await manager.async_creer_ticket_une_fois(
        "Ranger", "maison", reference=cle
    )
    assert not deja_cree
    assert nouveau.id != ticket.id
