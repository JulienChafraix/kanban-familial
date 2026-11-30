"""Erreurs renvoyées par les entités et les actions (lot P2-a, section 5.3).

Les erreurs de l'intégration deviennent des erreurs Home Assistant
traduites (clés ``exceptions.*`` de ``translations/``) :
``ServiceValidationError`` pour une demande refusée ou invalide (pas de pile
journalisée), ``HomeAssistantError`` pour un conflit d'état. Le message de
l'intégration, en français, passe en paramètre ``{message}``.

P2-b réutilise ``vers_erreur_ha`` pour les actions ``kanban_familial.*``.
"""

from __future__ import annotations

from homeassistant.exceptions import HomeAssistantError, ServiceValidationError

from .const import DOMAIN
from .exceptions import ElementIntrouvable, ErreurValidation, NonAutorise


def erreur_ha(cle: str, message: str, *, validation: bool = True) -> HomeAssistantError:
    """Erreur HA traduite, avec le message de l'intégration en paramètre."""
    classe = ServiceValidationError if validation else HomeAssistantError
    return classe(
        message,
        translation_domain=DOMAIN,
        translation_key=cle,
        translation_placeholders={"message": message},
    )


def vers_erreur_ha(err: HomeAssistantError) -> HomeAssistantError:
    """Erreur HA à lever à la place d'une erreur de l'intégration."""
    message = str(err)
    match err:
        case NonAutorise():
            return erreur_ha("non_autorise", message)
        case ErreurValidation():
            return erreur_ha("invalide", message)
        case ElementIntrouvable():
            return erreur_ha("element_introuvable", message)
    # ConflitEtat, ConflitReference, ConflitVersion, LimiteEnCours...
    return erreur_ha("conflit", message, validation=False)


def element_introuvable(uid: str) -> ServiceValidationError:
    """Élément absent de la liste (idée, ticket archivé ou d'un autre projet)."""
    erreur = erreur_ha(
        "element_introuvable", f"élément introuvable dans cette liste : {uid}"
    )
    assert isinstance(erreur, ServiceValidationError)
    return erreur


def non_charge(*, validation: bool = False) -> HomeAssistantError:
    """Le Kanban familial n'est plus chargé.

    ``HomeAssistantError`` pour les entités ; ``ServiceValidationError``
    pour les actions (règle « action-setup », lot P2-b).
    """
    return erreur_ha(
        "non_charge", "Le Kanban familial n'est pas chargé.", validation=validation
    )
