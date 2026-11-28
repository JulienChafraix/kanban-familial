"""Config flow du Kanban familial : une seule instance, sans paramètre.

Le flux d'options (Configurer) déclare les écrans partagés. Il est réservé aux
administrateurs par HA lui-même (vues ``options/flow`` sous ``require_admin``).
"""

from __future__ import annotations

from typing import Any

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
        entree = self.config_entry
        actuels = list(dict.fromkeys(entree.options.get(OPTION_ECRANS_PARTAGES, [])))
        utilisateurs = {u.id: u for u in await self.hass.auth.async_get_users()}

        # Comptes conformes : actifs, ni système, ni administrateurs (la
        # tablette est un compte non administrateur), ni liés à un membre.
        lies: set[str] = set()
        if entree.state is ConfigEntryState.LOADED:
            lies = {
                m.utilisateur_id
                for m in entree.runtime_data.membres()
                if m.utilisateur_id is not None
            }

        def raisons(ident: str) -> list[str]:
            """Ce qui rend un compte non conforme (liste vide s'il l'est)."""
            utilisateur = utilisateurs.get(ident)
            if utilisateur is None:
                return ["inexistant"]
            return [
                cle
                for cle, vrai in (
                    ("desactive", not utilisateur.is_active),
                    ("systeme", utilisateur.system_generated),
                    ("admin", utilisateur.is_admin),
                    ("lie", ident in lies),
                )
                if vrai
            ]

        def nom(ident: str) -> str:
            utilisateur = utilisateurs.get(ident)
            return (utilisateur.name if utilisateur else None) or ident

        erreurs: dict[str, str] = {}
        indications: dict[str, str] | None = None
        suggestion = actuels
        if user_input is not None:
            choisis = list(user_input.get(OPTION_ECRANS_PARTAGES, []))
            # Revalidation à la soumission : un compte conforme à l'affichage
            # a pu être lié à un membre, passer administrateur, être désactivé
            # ou supprimé depuis. Seuls les comptes nouvellement ajoutés sont
            # refusés : un écran déjà déclaré reste accepté, même devenu non
            # conforme (il est signalé dans la liste, voir plus bas).
            refuses = [i for i in choisis if i not in actuels and raisons(i)]
            if not refuses:
                return self.async_create_entry(data={OPTION_ECRANS_PARTAGES: choisis})
            erreurs[OPTION_ECRANS_PARTAGES] = "compte_non_conforme"
            indications = {"comptes": ", ".join(nom(i) for i in refuses)}
            suggestion = [i for i in choisis if i not in refuses]

        choix = [
            SelectOptionDict(value=u.id, label=u.name or u.id)
            for u in utilisateurs.values()
            if not raisons(u.id)
        ]
        # Un compte déjà déclaré qui n'est plus conforme (devenu administrateur,
        # lié à un membre, désactivé ou supprimé) reste proposé et coché, avec
        # un libellé qui le signale : un « Valider » sans changement ne le
        # retire pas en silence (la tablette deviendrait un parent avec
        # gestion, ou prendrait les droits du membre lié). Un administrateur le
        # décoche lui-même.
        valeurs = {c["value"] for c in choix}
        mot, libelles = _NON_CONFORME[
            "fr" if self.hass.config.language.startswith("fr") else "en"
        ]
        for ident in actuels:
            if ident in valeurs:
                continue
            detail = ", ".join(libelles[r] for r in raisons(ident))
            choix.append(
                SelectOptionDict(value=ident, label=f"{nom(ident)} ({mot} {detail})")
            )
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
                schema, {OPTION_ECRANS_PARTAGES: suggestion}
            ),
            errors=erreurs or None,
            description_placeholders=indications,
        )
