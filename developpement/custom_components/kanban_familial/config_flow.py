"""Config flow du Kanban familial : une seule instance, sans paramètre.

Le flux d'options (Configurer) déclare les écrans partagés. Il est réservé aux
administrateurs par HA lui-même (vues ``options/flow`` sous ``require_admin``).
"""

from __future__ import annotations

from typing import Any

from homeassistant.auth.models import User
from homeassistant.config_entries import (
    ConfigEntry,
    ConfigEntryState,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlow,
)
from homeassistant.core import callback
from homeassistant.helpers.selector import (
    SelectOptionDict,
    SelectSelector,
    SelectSelectorConfig,
    SelectSelectorMode,
)
import voluptuous as vol

from .const import DOMAIN, OPTION_ECRANS_PARTAGES, TITRE_ENTREE

# Libellés des comptes déjà déclarés écrans mais devenus non conformes. Ils
# sont construits ici (les valeurs, des ids de comptes, ne se prêtent pas aux
# traductions des options d'un sélecteur) : français si HA est en français,
# anglais sinon.
_NON_CONFORME = {
    "fr": (
        "non conforme :",
        {
            "inexistant": "inexistant",
            "desactive": "désactivé",
            "systeme": "compte système",
            "admin": "administrateur",
            "lie": "lié à un membre",
        },
    ),
    "en": (
        "non-compliant:",
        {
            "inexistant": "not found",
            "desactive": "disabled",
            "systeme": "system account",
            "admin": "administrator",
            "lie": "linked to a member",
        },
    ),
}


class KanbanFamilialConfigFlow(ConfigFlow, domain=DOMAIN):
    """Ajout de l'intégration depuis l'interface.

    ``single_config_entry`` dans le manifeste suffit à refuser une deuxième
    instance (raison ``single_instance_allowed``).
    """

    VERSION = 1

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> KanbanOptionsFlow:
        """Flux d'options : les écrans partagés."""
        return KanbanOptionsFlow()

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Étape de confirmation, sans champ."""
        if user_input is not None:
            return self.async_create_entry(title=TITRE_ENTREE, data={})
        return self.async_show_form(step_id="user")


class KanbanOptionsFlow(OptionsFlow):
    """Comptes HA des écrans partagés (tablette murale).

    Un écran partagé a les droits d'un enfant et agit au nom de l'enfant
    choisi. Les options sont relues à chaque commande : pas de rechargement,
    donc pas de coupure des abonnements.
    """

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Choix des comptes en sélection multiple."""
        if user_input is not None:
            return self.async_create_entry(
                data={
                    OPTION_ECRANS_PARTAGES: list(
                        user_input.get(OPTION_ECRANS_PARTAGES, [])
                    )
                }
            )

        # Comptes proposés : actifs, ni système, ni administrateurs (la
        # tablette est un compte non administrateur), ni liés à un membre.
        lies: set[str] = set()
        entree = self.config_entry
        if entree.state is ConfigEntryState.LOADED:
            lies = {
                m.utilisateur_id
                for m in entree.runtime_data.membres()
                if m.utilisateur_id is not None
            }

        def raisons(utilisateur: User | None) -> list[str]:
            """Ce qui rend un compte non conforme (liste vide s'il l'est)."""
            if utilisateur is None:
                return ["inexistant"]
            return [
                cle
                for cle, vrai in (
                    ("desactive", not utilisateur.is_active),
                    ("systeme", utilisateur.system_generated),
                    ("admin", utilisateur.is_admin),
                    ("lie", utilisateur.id in lies),
                )
                if vrai
            ]

        utilisateurs = {u.id: u for u in await self.hass.auth.async_get_users()}
        choix = [
            SelectOptionDict(value=u.id, label=u.name or u.id)
            for u in utilisateurs.values()
            if not raisons(u)
        ]
        # Un compte déjà déclaré qui n'est plus conforme (devenu administrateur,
        # lié à un membre, désactivé ou supprimé) reste proposé et coché, avec
        # un libellé qui le signale : un « Valider » sans changement ne le
        # retire pas en silence (la tablette deviendrait un parent avec
        # gestion, ou prendrait les droits du membre lié). Un administrateur le
        # décoche lui-même.
        actuels = list(dict.fromkeys(entree.options.get(OPTION_ECRANS_PARTAGES, [])))
        valeurs = {c["value"] for c in choix}
        mot, libelles = _NON_CONFORME[
            "fr" if self.hass.config.language.startswith("fr") else "en"
        ]
        for ident in actuels:
            if ident in valeurs:
                continue
            utilisateur = utilisateurs.get(ident)
            nom = (utilisateur.name if utilisateur else None) or ident
            detail = ", ".join(libelles[r] for r in raisons(utilisateur))
            choix.append(SelectOptionDict(value=ident, label=f"{nom} ({mot} {detail})"))
        schema = vol.Schema(
            {
                vol.Optional(OPTION_ECRANS_PARTAGES): SelectSelector(
                    SelectSelectorConfig(
                        options=choix,
                        multiple=True,
                        mode=SelectSelectorMode.LIST,
                    )
                )
            }
        )
        return self.async_show_form(
            step_id="init",
            data_schema=self.add_suggested_values_to_schema(
                schema, {OPTION_ECRANS_PARTAGES: actuels}
            ),
        )
