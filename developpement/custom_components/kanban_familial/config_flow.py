"""Config flow du Kanban familial : une seule instance, sans paramètre."""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import ConfigFlow, ConfigFlowResult

from .const import DOMAIN, TITRE_ENTREE


class KanbanFamilialConfigFlow(ConfigFlow, domain=DOMAIN):
    """Ajout de l'intégration depuis l'interface.

    ``single_config_entry`` dans le manifeste suffit à refuser une deuxième
    instance (raison ``single_instance_allowed``).
    """

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Étape de confirmation, sans champ."""
        if user_input is not None:
            return self.async_create_entry(title=TITRE_ENTREE, data={})
        return self.async_show_form(step_id="user")
