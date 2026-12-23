"""Modèle de données du Kanban familial.

Toute la conversion entre les objets Python et le JSON du stockage est ici.

Deux niveaux de contrôle :
- ``from_dict`` lit un dictionnaire (stockage ou saisie) et vérifie les types,
  les formats et les valeurs autorisées de chaque champ ;
- ``valider`` vérifie les règles qui croisent plusieurs champs d'un même objet
  (motif obligatoire en attente, rotation non vide...).

Le chargement depuis le stockage n'appelle que ``from_dict`` : un état produit
par un nettoyage de références (une rotation vidée par la suppression d'un
membre) reste lisible. Les écritures du gestionnaire appellent les deux, puis
contrôlent les références entre collections (voir manager.py).

Ces fonctions sont pures : elles n'utilisent pas ``hass``.
"""

from __future__ import annotations

from collections.abc import Iterable, Mapping
from dataclasses import dataclass, field
from datetime import UTC, date, datetime, time
from enum import StrEnum
import math
import re
from typing import Any, Self
from urllib.parse import unquote

from .const import (
    ASSISTANTS_PAR_DEFAUT,
    AVATARS_KAWAII,
    ENVIE_PROPOSEE_ENFANTS_MAX,
    ENVIE_PROPOSEE_TITRE_MAX,
    JOURNAL_ASSISTANTS_MAX,
    JOURNAL_TICKETS_MAX,
    JOURNAL_TITRE_MAX,
    LANGUE_AUTO,
    LIMITE_AUCUNE,
    LIMITE_FAMILLE,
    MODELE_JOURS_MAX,
    MODELE_MEMBRES_MAX,
    MODELE_NOM_MAX,
    MOT_MAX,
    MOTIF_CORRECTION_MAX,
    PICTO_LONGUEUR_MAX,
    RE_CODE_LANGUE,
    RECURRENCE_FOIS_MAX,
    RECURRENCE_MEMBRES_MAX,
    REFERENCE_MAX,
    REGLAGES_PAR_DEFAUT,
    Apparition,
    BaseRecurrence,
    CauseMouvement,
    EtatEnvie,
    EtatVerification,
    ModeAssistants,
    ModeQui,
    Nature,
    PourEnvie,
    PourModele,
    Priorite,
    RegleAuto,
    Role,
    SiDepassee,
    Statut,
    TypeEcheanceModele,
    TypeFin,
    TypeMouvement,
    TypeNotification,
)
from .emoji import classe_extended_pictographic
from .exceptions import ErreurValidation

# Motifs appliqués avec ``fullmatch`` (``$`` accepterait un saut de ligne
# final) et chiffres ASCII seulement (``\d`` accepte tous les chiffres Unicode).
_RE_COULEUR = re.compile(r"#[0-9a-fA-F]{6}")
_RE_ICONE = re.compile(r"mdi:[a-z0-9-]+")
_RE_PERSON = re.compile(r"person\.[a-z0-9_]+")
_RE_DATE = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}")
_RE_HEURE = re.compile(r"[0-9]{2}:[0-9]{2}")
# Longueurs bornées : int() refuse les chaînes de plus de 4300 chiffres.
_RE_INTERVALLE = re.compile(r"[0-9]{1,3}")
_RE_JOUR_MOIS = re.compile(r"-?[0-9]{1,2}")
_INTERVALLE_MAX = 999
# Plus grand entier exact en JavaScript (le panneau) et dans un double.
_ENTIER_MAX = 2**53 - 1
# Ni espace, ni caractère de contrôle, ni guillemet, ni chevron, ni barre
# oblique inverse, ni parenthèse (qui fermerait un url(...) dans un style).
# Lot P3-b : identifiant d'un avatar kawaii (le catalogue n'est contrôlé qu'à
# l'écriture, par ``valider_avatar_kawaii``).
_RE_AVATAR_KAWAII = re.compile(r"[a-z0-9_-]{1,32}")
_RE_AVATAR_URL = re.compile(
    r"""(?:https://|/local/|/api/image/)[^\s\x00-\x1f\x7f"'<>\\()]+"""
)

# Picto d'un ticket (lot P1-d) : un seul émoji, sans dépendance, même règle
# que le panneau (etat/picto.ts). Un élément est un caractère
# Extended_Pictographic (table de emoji.py : ni lettre, ni espace, ni
# indicateur régional, ni teinte seule), suivi au plus d'un sélecteur de
# variante (U+FE0E, U+FE0F), d'une teinte de peau (U+1F3FB à U+1F3FF) et d'une
# suite d'étiquettes terminée par U+E007F (drapeaux de régions). Les éléments
# reliés par U+200D (ZWJ) forment un seul graphème (règle GB11 d'Unicode).
# S'y ajoutent les drapeaux (deux indicateurs régionaux) et les keycaps
# (U+20E3). Caractères invisibles écrits en échappements.
_PICTO_ELEMENT = (
    f"{classe_extended_pictographic()}"
    "[\ufe0e\ufe0f]?"
    "[\U0001f3fb-\U0001f3ff]?"
    "(?:[\U000e0020-\U000e007e]+\U000e007f)?"
)
_RE_PICTO = re.compile(
    f"(?:{_PICTO_ELEMENT}(?:\u200d{_PICTO_ELEMENT})*"
    "|[\U0001f1e6-\U0001f1ff]{2}"
    "|[0-9#*]\ufe0f?\u20e3)"
)

_JOURS_RRULE = ("MO", "TU", "WE", "TH", "FR", "SA", "SU")
_FREQUENCES_RRULE = ("DAILY", "WEEKLY", "MONTHLY")

# ---------------------------------------------------------------------------
# Validateurs publics
# ---------------------------------------------------------------------------


def valider_couleur(valeur: Any, champ: str = "couleur") -> str:
    """Vérifie une couleur au format #rrggbb."""
    if not isinstance(valeur, str) or not _RE_COULEUR.fullmatch(valeur):
        raise ErreurValidation(
            f"{champ} : couleur attendue au format #rrggbb, reçu {valeur!r}", champ
        )
    return valeur


def valider_icone(valeur: Any, champ: str = "icone") -> str:
    """Vérifie une icône Material Design (mdi:nom-de-l-icone)."""
    if not isinstance(valeur, str) or not _RE_ICONE.fullmatch(valeur):
        raise ErreurValidation(
            f"{champ} : icône attendue au format mdi:nom, reçu {valeur!r}", champ
        )
    return valeur


def valider_picto(valeur: Any, champ: str = "picto") -> str:
    """Vérifie un picto : un seul émoji, ou une icône mdi:nom.

    Émojis acceptés (un seul graphème) : un élément Extended_Pictographic
    (avec sélecteur de variante, teinte de peau ou suite d'étiquettes terminée
    facultatifs), une suite d'éléments reliés par U+200D, un drapeau (deux
    indicateurs régionaux) ou un keycap. Au plus ``PICTO_LONGUEUR_MAX`` points
    de code, sans espace ni texte.
    """
    if isinstance(valeur, str) and (
        _RE_ICONE.fullmatch(valeur)
        or (len(valeur) <= PICTO_LONGUEUR_MAX and _RE_PICTO.fullmatch(valeur))
    ):
        return valeur
    raise ErreurValidation(
        f"{champ} : un seul émoji ou une icône mdi:nom attendu, reçu {valeur!r}",
        champ,
    )


def valider_person(valeur: Any, champ: str = "person") -> str:
    """Vérifie un identifiant d'entité person.<slug>."""
    if not isinstance(valeur, str) or not _RE_PERSON.fullmatch(valeur):
        raise ErreurValidation(
            f"{champ} : entité attendue au format person.<nom>, reçu {valeur!r}",
            champ,
        )
    return valeur


def valider_avatar(valeur: Any, champ: str = "avatar") -> str:
    """Vérifie un avatar : icône mdi:..., URL https://... ou image servie par HA.

    Chemins acceptés côté HA : ``/local/...`` (dossier www) et ``/api/image/...``
    (images téléversées), sans segment ``..``, même encodé. Tout autre schéma
    (``javascript:``, ``data:``, ``http:``...) est refusé, l'avatar finissant
    dans un attribut ``src``.
    """
    if isinstance(valeur, str) and valeur.startswith("mdi:"):
        return valider_icone(valeur, champ)
    if (
        not isinstance(valeur, str)
        or not _RE_AVATAR_URL.fullmatch(valeur)
        # urlsplit lèverait ValueError sur « https://[x » : découpe à la main.
        or ".." in unquote(re.split(r"[?#]", valeur, maxsplit=1)[0]).split("/")
    ):
        raise ErreurValidation(
            f"{champ} : icône mdi:..., URL https://..., /local/... ou "
            f"/api/image/... attendue, reçu {valeur!r}",
            champ,
        )
    return valeur


def valider_avatar_kawaii(valeur: Any, champ: str = "avatar_kawaii") -> str:
    """Vérifie un avatar kawaii **à l'écriture** : un identifiant du catalogue.

    La lecture (``Membre.from_dict``) n'exige que la forme ``[a-z0-9_-]{1,32}`` :
    un identifiant ajouté par une version plus récente reste lisible.
    """
    if not isinstance(valeur, str) or valeur not in AVATARS_KAWAII:
        raise ErreurValidation(
            f"{champ} : avatar inconnu {valeur!r} ({', '.join(AVATARS_KAWAII)})",
            champ,
        )
    return valeur


def valider_rrule(
    regle: Any,
    base: BaseRecurrence = BaseRecurrence.DATES_FIXES,
    champ: str = "regle",
) -> str:
    """Vérifie une RRULE (RFC 5545) limitée au sous-ensemble des maquettes.

    Clés acceptées : FREQ (DAILY, WEEKLY, MONTHLY), INTERVAL (1 à 999), BYDAY
    (WEEKLY seulement) et BYMONTHDAY (MONTHLY seulement, 1 à 31 ou -1).
    COUNT et UNTIL sont refusés : la fin passe par le champ ``fin``.
    Avec la base ``apres_fin``, BYDAY et BYMONTHDAY sont refusés.

    Les espaces autour des clés, des valeurs et des éléments de liste sont
    tolérés. Renvoie la forme canonique, celle qui est stockée : majuscules,
    sans espaces, clés dans l'ordre FREQ, INTERVAL, BYDAY, BYMONTHDAY, entiers
    sans zéro de tête, jours dans l'ordre de la semaine ou du mois.
    """

    def erreur(message: str) -> ErreurValidation:
        return ErreurValidation(f"{champ} : {message}", champ)

    if not isinstance(regle, str) or not regle.strip():
        raise erreur("règle de récurrence vide")
    parties: dict[str, str] = {}
    for morceau in regle.strip().upper().split(";"):
        cle, egal, valeur = morceau.partition("=")
        cle, valeur = cle.strip(), valeur.strip()
        if not egal or not cle or not valeur:
            raise erreur(f"élément mal formé {morceau!r}")
        if cle in parties:
            raise erreur(f"clé {cle} en double")
        if cle in ("COUNT", "UNTIL"):
            raise erreur(f"{cle} refusé : la fin se règle avec le champ fin")
        if cle not in ("FREQ", "INTERVAL", "BYDAY", "BYMONTHDAY"):
            raise erreur(f"clé {cle} non prise en charge")
        parties[cle] = valeur

    freq = parties.get("FREQ")
    if freq is None:
        raise erreur("FREQ est obligatoire")
    if freq not in _FREQUENCES_RRULE:
        raise erreur(f"FREQ={freq} non pris en charge (DAILY, WEEKLY ou MONTHLY)")
    canonique = [f"FREQ={freq}"]

    if "INTERVAL" in parties:
        intervalle = parties["INTERVAL"]
        if (
            not _RE_INTERVALLE.fullmatch(intervalle)
            or not 1 <= int(intervalle) <= _INTERVALLE_MAX
        ):
            raise erreur(
                f"INTERVAL doit être un entier de 1 à {_INTERVALLE_MAX}, "
                f"reçu {intervalle!r}"
            )
        canonique.append(f"INTERVAL={int(intervalle)}")

    if "BYDAY" in parties:
        if freq != "WEEKLY":
            raise erreur("BYDAY n'est permis qu'avec FREQ=WEEKLY")
        jours = [jour.strip() for jour in parties["BYDAY"].split(",")]
        if any(jour not in _JOURS_RRULE for jour in jours):
            raise erreur(f"BYDAY invalide {parties['BYDAY']!r} (MO à SU)")
        if len(set(jours)) != len(jours):
            raise erreur("BYDAY contient un jour en double")
        jours.sort(key=_JOURS_RRULE.index)
        canonique.append(f"BYDAY={','.join(jours)}")

    if "BYMONTHDAY" in parties:
        if freq != "MONTHLY":
            raise erreur("BYMONTHDAY n'est permis qu'avec FREQ=MONTHLY")
        jours_mois: list[int] = []
        for texte_jour in parties["BYMONTHDAY"].split(","):
            jour = texte_jour.strip()
            if not _RE_JOUR_MOIS.fullmatch(jour) or not (
                1 <= int(jour) <= 31 or int(jour) == -1
            ):
                raise erreur(f"BYMONTHDAY invalide {jour!r} (1 à 31 ou -1)")
            jours_mois.append(int(jour))
        if len(set(jours_mois)) != len(jours_mois):
            raise erreur("BYMONTHDAY contient un jour en double")
        # -1 (dernier jour du mois) après les jours numérotés.
        jours_mois.sort(key=lambda jour: (jour < 0, jour))
        canonique.append(f"BYMONTHDAY={','.join(map(str, jours_mois))}")

    if base == BaseRecurrence.APRES_FIN and (
        "BYDAY" in parties or "BYMONTHDAY" in parties
    ):
        raise erreur(
            "BYDAY et BYMONTHDAY sont refusés avec la base apres_fin",
        )
    return ";".join(canonique)


def nettoyer_etiquettes(valeur: Any, champ: str = "etiquettes") -> list[str]:
    """Retire les espaces autour des étiquettes et les dédoublonne dans l'ordre."""
    if valeur is None:
        return []
    if isinstance(valeur, str) or not isinstance(valeur, Iterable):
        raise ErreurValidation(f"{champ} : liste attendue", champ)
    resultat: list[str] = []
    for etiquette in valeur:
        if not isinstance(etiquette, str) or not etiquette.strip():
            raise ErreurValidation(f"{champ} : étiquette vide", champ)
        propre = etiquette.strip()
        if propre not in resultat:
            resultat.append(propre)
    return resultat


# ---------------------------------------------------------------------------
# Conversions de champs (lisent la valeur native ou sa forme JSON)
# ---------------------------------------------------------------------------


def _texte(valeur: Any, champ: str) -> str:
    """Texte obligatoire, non vide, sans espaces autour."""
    if not isinstance(valeur, str) or not valeur.strip():
        raise ErreurValidation(f"{champ} : texte obligatoire", champ)
    return valeur.strip()


def _texte_libre(valeur: Any, champ: str) -> str:
    """Texte qui peut être vide (description)."""
    if valeur is None:
        return ""
    if not isinstance(valeur, str):
        raise ErreurValidation(f"{champ} : texte attendu", champ)
    return valeur


def _texte_facultatif(valeur: Any, champ: str) -> str | None:
    """Texte facultatif : None ou une chaîne vide valent « absent »."""
    if valeur is None or valeur == "":
        return None
    return _texte(valeur, champ)


def _picto_facultatif(valeur: Any, champ: str) -> str | None:
    """Picto facultatif : None ou une chaîne vide valent « aucun »."""
    if valeur is None or valeur == "":
        return None
    return valider_picto(valeur, champ)


def _identifiant(valeur: Any, champ: str = "id") -> str:
    if not isinstance(valeur, str) or not valeur:
        raise ErreurValidation(f"{champ} : identifiant attendu", champ)
    return valeur


def _identifiant_facultatif(valeur: Any, champ: str) -> str | None:
    if valeur is None or valeur == "":
        return None
    return _identifiant(valeur, champ)


def _enum[E: StrEnum](cls: type[E], valeur: Any, champ: str) -> E:
    try:
        return cls(valeur)
    except ValueError:
        permis = ", ".join(membre.value for membre in cls)
        raise ErreurValidation(
            f"{champ} : valeur {valeur!r} hors liste ({permis})", champ
        ) from None


def _booleen(valeur: Any, champ: str) -> bool:
    if not isinstance(valeur, bool):
        raise ErreurValidation(f"{champ} : booléen attendu", champ)
    return valeur


def _langue(valeur: Any, champ: str) -> str:
    """Réglage de langue relu (lot P3-f) : « auto » ou un code de 2 ou 3 lettres.

    Un code bien formé mais inconnu de cette version (écrit par une version
    plus récente) est gardé tel quel : il se lit comme « auto ».
    """
    if isinstance(valeur, str) and (
        valeur == LANGUE_AUTO or RE_CODE_LANGUE.fullmatch(valeur)
    ):
        return valeur
    raise ErreurValidation(
        f"{champ} : « auto » ou code de langue attendu, reçu {valeur!r}", champ
    )


def _entier(valeur: Any, champ: str, minimum: int | None = None) -> int:
    """Entier natif, au plus ``_ENTIER_MAX`` (sérialisable et exact côté panneau)."""
    if isinstance(valeur, bool) or not isinstance(valeur, int):
        raise ErreurValidation(f"{champ} : entier attendu, reçu {valeur!r}", champ)
    if minimum is not None and valeur < minimum:
        raise ErreurValidation(f"{champ} : entier >= {minimum} attendu", champ)
    if valeur > _ENTIER_MAX:
        raise ErreurValidation(f"{champ} : entier <= {_ENTIER_MAX} attendu", champ)
    return valeur


def _limite_envies(valeur: Any, champ: str, *textes: str) -> int | str:
    """Limite d'envies par jour (lot P3-k) : un texte permis, ou un entier >= 1.

    Comme pour les autres réglages bornés, le modèle n'impose pas le maximum :
    une valeur déjà stockée au-delà reste lisible (le gestionnaire la borne à
    l'écriture).
    """
    if isinstance(valeur, str):
        if valeur in textes:
            return valeur
        permis = ", ".join(textes)
        raise ErreurValidation(
            f"{champ} : {permis} ou un entier attendu, reçu {valeur!r}", champ
        )
    return _entier(valeur, champ, 1)


def _entier_signe(valeur: Any, champ: str) -> int:
    """Entier natif signé, de ``-_ENTIER_MAX`` à ``_ENTIER_MAX`` (lot P3-b)."""
    if isinstance(valeur, bool) or not isinstance(valeur, int):
        raise ErreurValidation(f"{champ} : entier attendu, reçu {valeur!r}", champ)
    if not -_ENTIER_MAX <= valeur <= _ENTIER_MAX:
        raise ErreurValidation(
            f"{champ} : entier de {-_ENTIER_MAX} à {_ENTIER_MAX} attendu", champ
        )
    return valeur


def _nombre(valeur: Any, champ: str) -> float:
    if isinstance(valeur, bool) or not isinstance(valeur, int | float):
        raise ErreurValidation(f"{champ} : nombre attendu", champ)
    try:
        nombre = float(valeur)
    except OverflowError:
        # Entier trop grand pour un double (10**400...).
        raise ErreurValidation(f"{champ} : nombre fini attendu", champ) from None
    if not math.isfinite(nombre):
        raise ErreurValidation(f"{champ} : nombre fini attendu", champ)
    return nombre


def _date(valeur: Any, champ: str) -> date:
    if isinstance(valeur, datetime):
        raise ErreurValidation(f"{champ} : date sans heure attendue", champ)
    if isinstance(valeur, date):
        return valeur
    if isinstance(valeur, str) and _RE_DATE.fullmatch(valeur):
        try:
            return date.fromisoformat(valeur)
        except ValueError:
            pass
    raise ErreurValidation(
        f"{champ} : date attendue au format AAAA-MM-JJ, reçu {valeur!r}", champ
    )


def _date_facultative(valeur: Any, champ: str) -> date | None:
    return None if valeur is None else _date(valeur, champ)


def _heure(valeur: Any, champ: str) -> time:
    if isinstance(valeur, time):
        return time(valeur.hour, valeur.minute)
    if isinstance(valeur, str) and _RE_HEURE.fullmatch(valeur):
        try:
            return time.fromisoformat(valeur)
        except ValueError:
            pass
    raise ErreurValidation(
        f"{champ} : heure attendue au format HH:MM, reçu {valeur!r}", champ
    )


def _heure_facultative(valeur: Any, champ: str) -> time | None:
    return None if valeur is None else _heure(valeur, champ)


def _horodatage(valeur: Any, champ: str) -> datetime:
    if isinstance(valeur, str):
        try:
            valeur = datetime.fromisoformat(valeur)
        except ValueError:
            raise ErreurValidation(
                f"{champ} : horodatage ISO 8601 attendu, reçu {valeur!r}", champ
            ) from None
    if not isinstance(valeur, datetime):
        raise ErreurValidation(f"{champ} : horodatage attendu", champ)
    if valeur.tzinfo is None:
        return valeur.replace(tzinfo=UTC)
    return valeur.astimezone(UTC)


def _horodatage_facultatif(valeur: Any, champ: str) -> datetime | None:
    return None if valeur is None else _horodatage(valeur, champ)


def _liste_ids(valeur: Any, champ: str, *, retirer_doublons: bool) -> list[str]:
    """Liste d'identifiants ; doublons retirés ou refusés selon le cas."""
    if valeur is None:
        return []
    if isinstance(valeur, str) or not isinstance(valeur, Iterable):
        raise ErreurValidation(f"{champ} : liste attendue", champ)
    resultat: list[str] = []
    for element in valeur:
        ident = _identifiant(element, champ)
        if ident in resultat:
            if retirer_doublons:
                continue
            raise ErreurValidation(f"{champ} : {ident} en double", champ)
        resultat.append(ident)
    return resultat


def _types_notification(valeur: Any, champ: str) -> tuple[str, ...]:
    """Liste de types de notification (lot P2-b), lecture tolérante.

    Une liste de textes est obligatoire. Une valeur inconnue est ignorée :
    une version plus récente peut ajouter un type. Doublons retirés, ordre
    des types connus.
    """
    if valeur is None:
        return ()
    if not isinstance(valeur, list | tuple):
        raise ErreurValidation(f"{champ} : liste attendue", champ)
    lus: set[str] = set()
    for element in valeur:
        if not isinstance(element, str):
            raise ErreurValidation(f"{champ} : texte attendu", champ)
        lus.add(element)
    return tuple(t.value for t in TypeNotification if t.value in lus)


def _dict(valeur: Any, champ: str) -> Mapping[str, Any]:
    if not isinstance(valeur, Mapping):
        raise ErreurValidation(f"{champ} : objet attendu", champ)
    return valeur


def _iso(valeur: date | datetime | None) -> str | None:
    return None if valeur is None else valeur.isoformat()


def _hhmm(valeur: time | None) -> str | None:
    return None if valeur is None else valeur.strftime("%H:%M")


def _figer(objet: Any, *champs: str) -> None:
    """Convertit en tuples les champs listes d'une dataclass gelée.

    Les objets renvoyés par le gestionnaire sont ses objets internes : une
    liste modifiable en place (``ticket.assignes.append(...)``) contournerait
    la validation et l'écriture.
    """
    for champ in champs:
        object.__setattr__(objet, champ, tuple(getattr(objet, champ)))


# ---------------------------------------------------------------------------
# Classes du modèle
# ---------------------------------------------------------------------------


@dataclass(frozen=True, slots=True, kw_only=True)
class Membre:
    """Un membre de la famille."""

    id: str
    prenom: str
    role: Role
    couleur: str
    # None : initiales ; sinon une URL ou une icône mdi:...
    avatar: str | None = None
    person: str | None = None
    utilisateur_id: str | None = None
    # Lot P2-a : un membre archivé disparaît des choix et n'a plus d'entités ;
    # il reste dans l'historique et peut être réactivé.
    archive: bool = False
    # Lot P2-b : types de notification que ce parent ne veut pas recevoir.
    # Une liste d'exclusions : un type ajouté plus tard arrive activé.
    notifications_coupees: tuple[str, ...] = ()
    # Lot P3-b : avatar kawaii du catalogue (const.AVATARS_KAWAII), affiché
    # avant ``avatar`` ; None : ``avatar``, sinon les initiales. Un champ à
    # part, pour qu'une version antérieure relise encore le membre.
    avatar_kawaii: str | None = None
    # Lot P3-g : les coups de main de cet enfant attendent la vérification
    # d'un parent avant que l'étoile arrive. Faux par défaut ; jamais vrai
    # pour un parent (`valider`).
    coups_de_main_a_verifier: bool = False
    # Lot P3-k : envies par jour de cet enfant. « famille » : le réglage de la
    # famille ; « aucune » : pas de limite ; sinon un nombre. Toujours
    # « famille » pour un parent (`valider`).
    limite_envies_jour: int | str = LIMITE_FAMILLE

    def __post_init__(self) -> None:
        """Fige les listes en tuples."""
        _figer(self, "notifications_coupees")

    @classmethod
    def from_dict(cls, d: Mapping[str, Any]) -> Self:
        """Lit un membre."""
        d = _dict(d, "membre")
        person = _texte_facultatif(d.get("person"), "person")
        avatar = _texte_facultatif(d.get("avatar"), "avatar")
        kawaii = d.get("avatar_kawaii")
        if kawaii is not None and (
            not isinstance(kawaii, str) or not _RE_AVATAR_KAWAII.fullmatch(kawaii)
        ):
            raise ErreurValidation(
                f"avatar_kawaii : identifiant attendu ([a-z0-9_-]), reçu {kawaii!r}",
                "avatar_kawaii",
            )
        return cls(
            id=_identifiant(d.get("id")),
            prenom=_texte(d.get("prenom"), "prenom"),
            role=_enum(Role, d.get("role"), "role"),
            couleur=valider_couleur(d.get("couleur")),
            avatar=None if avatar is None else valider_avatar(avatar),
            person=None if person is None else valider_person(person),
            utilisateur_id=_texte_facultatif(d.get("utilisateur_id"), "utilisateur_id"),
            archive=_booleen(d.get("archive", False), "archive"),
            notifications_coupees=_types_notification(
                d.get("notifications_coupees"), "notifications_coupees"
            ),
            avatar_kawaii=kawaii,
            coups_de_main_a_verifier=_booleen(
                d.get("coups_de_main_a_verifier", False), "coups_de_main_a_verifier"
            ),
            limite_envies_jour=_limite_envies(
                d.get("limite_envies_jour", LIMITE_FAMILLE),
                "limite_envies_jour",
                LIMITE_FAMILLE,
                LIMITE_AUCUNE,
            ),
        )

    def as_dict(self) -> dict[str, Any]:
        """Forme JSON du membre."""
        return {
            "id": self.id,
            "prenom": self.prenom,
            "role": self.role.value,
            "couleur": self.couleur,
            "avatar": self.avatar,
            "person": self.person,
            "utilisateur_id": self.utilisateur_id,
            "archive": self.archive,
            "notifications_coupees": list(self.notifications_coupees),
            "avatar_kawaii": self.avatar_kawaii,
            "coups_de_main_a_verifier": self.coups_de_main_a_verifier,
            "limite_envies_jour": self.limite_envies_jour,
        }

    def valider(self) -> None:
        """Seul un enfant a ses coups de main vérifiés (P3-g) et sa limite
        d'envies (P3-k)."""
        if self.coups_de_main_a_verifier and self.role != Role.ENFANT:
            raise ErreurValidation(
                "Seul un enfant peut avoir ses coups de main vérifiés.",
                "coups_de_main_a_verifier",
            )
        if self.limite_envies_jour != LIMITE_FAMILLE and self.role != Role.ENFANT:
            raise ErreurValidation(
                "Seul un enfant peut avoir sa propre limite d'envies.",
                "limite_envies_jour",
            )


@dataclass(frozen=True, slots=True, kw_only=True)
class Groupe:
    """Un groupe de membres.

    Les groupes par défaut ont une ``regle_auto`` : leurs membres sont calculés
    à partir du rôle et ne sont jamais stockés. Un groupe libre (sans règle)
    stocke une liste explicite de membres.
    """

    id: str
    nom: str
    regle_auto: RegleAuto | None = None
    membres: tuple[str, ...] = ()
    # Lot P2-a : un groupe libre archivé disparaît des choix. Un groupe par
    # défaut n'est jamais archivé (normalisé au chargement).
    archive: bool = False

    def __post_init__(self) -> None:
        """Fige les listes en tuples."""
        _figer(self, "membres")

    @classmethod
    def from_dict(cls, d: Mapping[str, Any]) -> Self:
        """Lit un groupe."""
        d = _dict(d, "groupe")
        regle = d.get("regle_auto")
        regle_auto = None if regle is None else _enum(RegleAuto, regle, "regle_auto")
        return cls(
            id=_identifiant(d.get("id")),
            nom=_texte(d.get("nom"), "nom"),
            regle_auto=regle_auto,
            membres=()
            if regle_auto is not None
            else _liste_ids(d.get("membres"), "membres", retirer_doublons=True),
            archive=_booleen(d.get("archive", False), "archive"),
        )

    def as_dict(self) -> dict[str, Any]:
        """Forme JSON du groupe (sans liste de membres s'il est calculé)."""
        resultat: dict[str, Any] = {
            "id": self.id,
            "nom": self.nom,
            "regle_auto": None if self.regle_auto is None else self.regle_auto.value,
            "archive": self.archive,
        }
        if self.regle_auto is None:
            resultat["membres"] = list(self.membres)
        return resultat

    def valider(self) -> None:
        """Aucune règle croisée pour un groupe."""


@dataclass(frozen=True, slots=True, kw_only=True)
class Projet:
    """Un projet (quotidien, maison...)."""

    id: str
    nom: str
    icone: str
    couleur: str
    archive: bool = False
    # Nature préremplie des nouveaux tickets du projet (lot P1-d).
    nature_par_defaut: Nature = Nature.COUP_DE_MAIN

    @classmethod
    def from_dict(cls, d: Mapping[str, Any]) -> Self:
        """Lit un projet."""
        d = _dict(d, "projet")
        return cls(
            id=_identifiant(d.get("id")),
            nom=_texte(d.get("nom"), "nom"),
            icone=valider_icone(d.get("icone")),
            couleur=valider_couleur(d.get("couleur")),
            archive=_booleen(d.get("archive", False), "archive"),
            nature_par_defaut=_enum(
                Nature,
                d.get("nature_par_defaut", Nature.COUP_DE_MAIN),
                "nature_par_defaut",
            ),
        )

    def as_dict(self) -> dict[str, Any]:
        """Forme JSON du projet."""
        return {
            "id": self.id,
            "nom": self.nom,
            "icone": self.icone,
            "couleur": self.couleur,
            "archive": self.archive,
            "nature_par_defaut": self.nature_par_defaut.value,
        }

    def valider(self) -> None:
        """Aucune règle croisée pour un projet."""


@dataclass(frozen=True, slots=True, kw_only=True)
class Echeance:
    """Échéance d'un ticket : une date, avec une heure facultative."""

    date: date
    heure: time | None = None

    @classmethod
    def lire(cls, valeur: Any, champ: str = "echeance") -> Self | None:
        """Lit une échéance (objet, dictionnaire ou None)."""
        if valeur is None or isinstance(valeur, cls):
            return valeur
        d = _dict(valeur, champ)
        if d.get("date") is None:
            if d.get("heure") is not None:
                raise ErreurValidation(f"{champ} : heure sans date", champ)
            raise ErreurValidation(f"{champ} : date obligatoire", champ)
        return cls(
            date=_date(d["date"], f"{champ}.date"),
            heure=_heure_facultative(d.get("heure"), f"{champ}.heure"),
        )

    def as_dict(self) -> dict[str, Any]:
        """Forme JSON de l'échéance."""
        return {"date": _iso(self.date), "heure": _hhmm(self.heure)}


@dataclass(frozen=True, slots=True, kw_only=True)
class Attente:
    """Mise en attente d'un ticket : motif obligatoire, relance facultative."""

    motif: str
    relance_le: date | None = None
    # Lot P2-b : le travail quotidien a relancé ce ticket (géré par
    # l'intégration ; remis à faux quand relance_le change).
    relance_faite: bool = False

    @classmethod
    def lire(cls, valeur: Any, champ: str = "attente") -> Self | None:
        """Lit une attente (objet, dictionnaire ou None)."""
        if valeur is None or isinstance(valeur, cls):
            return valeur
        d = _dict(valeur, champ)
        return cls(
            motif=_texte(d.get("motif"), f"{champ}.motif"),
            relance_le=_date_facultative(d.get("relance_le"), f"{champ}.relance_le"),
            relance_faite=_booleen(
                d.get("relance_faite", False), f"{champ}.relance_faite"
            ),
        )

    def as_dict(self) -> dict[str, Any]:
        """Forme JSON de l'attente."""
        return {
            "motif": self.motif,
            "relance_le": _iso(self.relance_le),
            "relance_faite": self.relance_faite,
        }


@dataclass(frozen=True, slots=True, kw_only=True)
class Envie:
    """Envie d'un enfant (lot P3-b) : un ticket en Idées qui coûte des étoiles.

    Gérée par l'intégration : absente des schémas de création et de
    modification. ``prix`` est celui du jour de la proposition : on débite ou
    on rembourse exactement ce qui a été réservé.

    Lot P3-h : ``proposee`` est l'identifiant de l'envie proposée par les
    parents d'où vient la demande (None : envie écrite par l'enfant). Ce
    n'est qu'une origine : le titre, le picto et le prix sont figés dans le
    ticket le jour de la demande, et l'envie proposée peut être retirée ou
    absente (retour arrière) sans rendre le ticket invalide.
    """

    membre: str
    prix: int
    etat: EtatEnvie = EtatEnvie.RESERVEE
    proposee: str | None = None

    @classmethod
    def lire(cls, valeur: Any, champ: str = "envie") -> Self | None:
        """Lit une envie (objet, dictionnaire ou None)."""
        if valeur is None or isinstance(valeur, cls):
            return valeur
        d = _dict(valeur, champ)
        return cls(
            membre=_identifiant(d.get("membre"), f"{champ}.membre"),
            prix=_entier(d.get("prix"), f"{champ}.prix", minimum=1),
            etat=_enum(EtatEnvie, d.get("etat"), f"{champ}.etat"),
            proposee=_identifiant_facultatif(d.get("proposee"), f"{champ}.proposee"),
        )

    def as_dict(self) -> dict[str, Any]:
        """Forme JSON de l'envie (``proposee`` toujours présent, lot P3-h)."""
        return {
            "membre": self.membre,
            "prix": self.prix,
            "etat": self.etat.value,
            "proposee": self.proposee,
        }


def nettoyer_mot(valeur: Any, champ: str = "mot") -> str | None:
    """Mot du parent qui dit « Pas encore » (lot P3-g).

    Espaces autour retirés ; vide ou absent : None ; ``MOT_MAX`` caractères
    au plus.
    """
    if valeur is None:
        return None
    if not isinstance(valeur, str):
        raise ErreurValidation(f"{champ} : texte attendu", champ)
    propre = valeur.strip()
    if not propre:
        return None
    if len(propre) > MOT_MAX:
        raise ErreurValidation(
            f"{champ} : {MOT_MAX} caractères au plus ({len(propre)} reçus)", champ
        )
    return propre


@dataclass(frozen=True, slots=True, kw_only=True)
class Verification:
    """Vérification d'un coup de main par un parent (lot P3-g, 3.1).

    Champ ``verification`` d'un ticket, calculé par l'intégration et jamais
    écrit par un client. Deux formes :

    - ``a_verifier`` : ``id`` (jeton neuf à chaque attente, porté par le
      bouton de la notification), ``enfants`` (ceux dont l'étoile attend,
      dans l'ordre des assignés) et ``depuis`` ;
    - ``refusee`` : ``par`` (le parent, ou None), ``le`` et ``mot`` (le mot
      facultatif), affichés sur la carte jusqu'au prochain passage en Fait.

    Lecture stricte sur ``etat`` (champ nouveau : aucune version plus
    ancienne ne l'écrit), tolérante sur les clés en trop.
    """

    etat: EtatVerification
    id: str | None = None
    enfants: tuple[str, ...] = ()
    depuis: datetime | None = None
    par: str | None = None
    le: datetime | None = None
    mot: str | None = None

    def __post_init__(self) -> None:
        """Fige les listes en tuples."""
        _figer(self, "enfants")

    @classmethod
    def lire(cls, valeur: Any, champ: str = "verification") -> Self | None:
        """Lit une vérification (objet, dictionnaire ou None)."""
        if valeur is None or isinstance(valeur, cls):
            return valeur
        d = _dict(valeur, champ)
        etat = _enum(EtatVerification, d.get("etat"), f"{champ}.etat")
        if etat == EtatVerification.A_VERIFIER:
            return cls(
                etat=etat,
                id=_identifiant(d.get("id"), f"{champ}.id"),
                enfants=tuple(
                    _liste_ids(
                        d.get("enfants"), f"{champ}.enfants", retirer_doublons=True
                    )
                ),
                depuis=_horodatage(d.get("depuis"), f"{champ}.depuis"),
            )
        return cls(
            etat=etat,
            par=_identifiant_facultatif(d.get("par"), f"{champ}.par"),
            le=_horodatage(d.get("le"), f"{champ}.le"),
            mot=_mot_lu(d.get("mot"), f"{champ}.mot"),
        )

    def as_dict(self) -> dict[str, Any]:
        """Forme JSON (stockage, instantané, événements)."""
        if self.etat == EtatVerification.A_VERIFIER:
            return {
                "etat": self.etat.value,
                "id": self.id,
                "enfants": list(self.enfants),
                "depuis": _iso(self.depuis),
            }
        return {
            "etat": self.etat.value,
            "par": self.par,
            "le": _iso(self.le),
            "mot": self.mot,
        }

    @property
    def a_verifier(self) -> bool:
        """Une étoile attend la décision d'un parent."""
        return self.etat == EtatVerification.A_VERIFIER


def _mot_lu(valeur: Any, champ: str) -> str | None:
    """Mot relu du stockage : texte ou None (la longueur est contrôlée par
    ``Ticket.valider``, pour qu'un fichier modifié à la main reste lisible)."""
    if valeur is None or valeur == "":
        return None
    if not isinstance(valeur, str):
        raise ErreurValidation(f"{champ} : texte attendu", champ)
    return valeur


@dataclass(frozen=True, slots=True, kw_only=True)
class Ticket:
    """Un ticket du tableau."""

    id: str
    titre: str
    description: str = ""
    projet: str
    statut: Statut = Statut.A_FAIRE
    assignes: tuple[str, ...] = ()
    groupe: str | None = None
    priorite: Priorite = Priorite.NORMALE
    echeance: Echeance | None = None
    etiquettes: tuple[str, ...] = ()
    attente: Attente | None = None
    ordre: float
    recurrence_id: str | None = None
    occurrence: int | None = None
    cree_par: str | None = None
    cree_le: datetime
    maj_le: datetime
    fait_le: datetime | None = None
    # Numéro de version (concurrence) : 1 à la création, + 1 à chaque
    # changement. Géré par le gestionnaire, jamais par le client.
    version: int = 1
    # Date d'archivage ; un ticket archivé n'apparaît plus sur le tableau.
    archive_le: datetime | None = None
    # Membre qui a pris ce ticket de groupe (« C'est moi ») et peut le rendre.
    # Géré par le gestionnaire : posé par la prise, effacé dès que les
    # assignés ou le groupe changent autrement (décision Q2 du 28/11/2026).
    pris_par: str | None = None
    # Émoji ou icône mdi affiché à côté du titre (lot P1-d) ; None : aucun.
    picto: str | None = None
    # Obligatoire ou coup de main (lot P1-d). Défaut de lecture prudent : une
    # tâche obligatoire ne rapporte jamais d'étoile par erreur.
    nature: Nature = Nature.OBLIGATOIRE
    # Lot P2-b : créé par une action sans utilisateur (automatisation,
    # script) ; ``cree_par`` est alors nul. Géré par l'intégration.
    cree_par_systeme: bool = False
    # Lot P3-b : None pour un ticket ordinaire ; une envie sinon (gérée par
    # l'intégration, jamais par un client).
    envie: Envie | None = None
    # Lot P3-d : « À votre tour » reste à envoyer au passage de 8 h (carte
    # née la nuit). Posé par le gestionnaire à la naissance, effacé par
    # l'annonce ; jamais par un client.
    annonce_differee: bool = False
    # Lot P3-e : modèle de tâche dont le ticket est né (origine seulement,
    # aucun lien vivant). Posé par l'application d'un modèle, jamais par un
    # client ; gardé quand le modèle est supprimé.
    modele_id: str | None = None
    # Lot P3-g : coup de main à vérifier par un parent, ou refusé avec un
    # mot (``Verification``). Calculé par le gestionnaire, jamais écrit par
    # un client ; None quand rien n'attend.
    verification: Verification | None = None
    # Lot P3-j : archivé par le retrait automatique d'une tâche récurrente
    # dont le jour est passé (« pas faite »). Posé par le gestionnaire, effacé
    # au désarchivage ; jamais par un client.
    retiree: bool = False
    # Lot P3-j : jour local où un geste a rouvert cette carte alors que son
    # jour était déjà passé ; elle ne peut être retirée que le lendemain.
    # Calculé par le gestionnaire, jamais écrit par un client.
    sursis_le: date | None = None

    def __post_init__(self) -> None:
        """Fige les listes en tuples."""
        _figer(self, "assignes", "etiquettes")

    @classmethod
    def from_dict(cls, d: Mapping[str, Any]) -> Self:
        """Lit un ticket."""
        d = _dict(d, "ticket")
        occurrence = d.get("occurrence")
        return cls(
            id=_identifiant(d.get("id")),
            titre=_texte(d.get("titre"), "titre"),
            description=_texte_libre(d.get("description"), "description"),
            projet=_identifiant(d.get("projet"), "projet"),
            statut=_enum(Statut, d.get("statut", Statut.A_FAIRE), "statut"),
            assignes=_liste_ids(d.get("assignes"), "assignes", retirer_doublons=False),
            groupe=_identifiant_facultatif(d.get("groupe"), "groupe"),
            priorite=_enum(Priorite, d.get("priorite", Priorite.NORMALE), "priorite"),
            echeance=Echeance.lire(d.get("echeance")),
            etiquettes=nettoyer_etiquettes(d.get("etiquettes")),
            attente=Attente.lire(d.get("attente")),
            ordre=_nombre(d.get("ordre"), "ordre"),
            recurrence_id=_identifiant_facultatif(
                d.get("recurrence_id"), "recurrence_id"
            ),
            occurrence=None
            if occurrence is None
            else _entier(occurrence, "occurrence", minimum=1),
            cree_par=_identifiant_facultatif(d.get("cree_par"), "cree_par"),
            cree_le=_horodatage(d.get("cree_le"), "cree_le"),
            maj_le=_horodatage(d.get("maj_le"), "maj_le"),
            fait_le=_horodatage_facultatif(d.get("fait_le"), "fait_le"),
            version=_entier(d.get("version", 1), "version", minimum=1),
            archive_le=_horodatage_facultatif(d.get("archive_le"), "archive_le"),
            pris_par=_identifiant_facultatif(d.get("pris_par"), "pris_par"),
            picto=_picto_facultatif(d.get("picto"), "picto"),
            nature=_enum(Nature, d.get("nature", Nature.OBLIGATOIRE), "nature"),
            cree_par_systeme=_booleen(
                d.get("cree_par_systeme", False), "cree_par_systeme"
            ),
            envie=Envie.lire(d.get("envie")),
            annonce_differee=_booleen(
                d.get("annonce_differee", False), "annonce_differee"
            ),
            modele_id=_identifiant_facultatif(d.get("modele_id"), "modele_id"),
            verification=Verification.lire(d.get("verification")),
            retiree=_booleen(d.get("retiree", False), "retiree"),
            sursis_le=_date_facultative(d.get("sursis_le"), "sursis_le"),
        )

    def as_dict(self) -> dict[str, Any]:
        """Forme JSON du ticket."""
        return {
            "id": self.id,
            "titre": self.titre,
            "description": self.description,
            "projet": self.projet,
            "statut": self.statut.value,
            "assignes": list(self.assignes),
            "groupe": self.groupe,
            "priorite": self.priorite.value,
            "echeance": None if self.echeance is None else self.echeance.as_dict(),
            "etiquettes": list(self.etiquettes),
            "attente": None if self.attente is None else self.attente.as_dict(),
            "ordre": self.ordre,
            "recurrence_id": self.recurrence_id,
            "occurrence": self.occurrence,
            "cree_par": self.cree_par,
            "cree_le": _iso(self.cree_le),
            "maj_le": _iso(self.maj_le),
            "fait_le": _iso(self.fait_le),
            "version": self.version,
            "archive_le": _iso(self.archive_le),
            "pris_par": self.pris_par,
            "picto": self.picto,
            "nature": self.nature.value,
            "cree_par_systeme": self.cree_par_systeme,
            "envie": None if self.envie is None else self.envie.as_dict(),
            "annonce_differee": self.annonce_differee,
            "modele_id": self.modele_id,
            "verification": None
            if self.verification is None
            else self.verification.as_dict(),
            "retiree": self.retiree,
            "sursis_le": _iso(self.sursis_le),
        }

    def valider(self) -> None:
        """Règles croisées : motif en attente, occurrence, prise, envie
        réservée, vérification (lot P3-g)."""
        self.valider_verification()
        if self.statut == Statut.EN_ATTENTE and self.attente is None:
            raise ErreurValidation(
                "attente : un motif est obligatoire pour le statut en_attente",
                "attente",
            )
        if self.statut != Statut.EN_ATTENTE and self.attente is not None:
            raise ErreurValidation(
                "attente : seul un ticket en_attente peut avoir un motif", "attente"
            )
        if self.occurrence is not None and self.recurrence_id is None:
            raise ErreurValidation(
                "occurrence : un numéro d'occurrence demande une règle de récurrence",
                "occurrence",
            )
        if self.pris_par is not None and (
            self.groupe is None or self.assignes != (self.pris_par,)
        ):
            raise ErreurValidation(
                "pris_par : un ticket pris est un ticket de groupe dont le "
                "membre qui l'a pris est le seul assigné",
                "pris_par",
            )
        if (
            self.envie is not None
            and self.envie.etat == EtatEnvie.RESERVEE
            and self.statut != Statut.IDEE
        ):
            raise ErreurValidation(
                "envie : une envie dont les étoiles sont réservées reste en idée",
                "envie",
            )

    def valider_verification(self) -> None:
        """Lot P3-g : une attente vit dans Fait, un refus hors de Fait.

        Appelée par ``valider`` et, seule, au chargement (normalisation).
        """
        verification = self.verification
        if verification is None:
            return
        if verification.a_verifier:
            if self.statut != Statut.FAIT or self.archive_le is not None:
                raise ErreurValidation(
                    "verification : seul un ticket fait, non archivé, attend "
                    "une vérification",
                    "verification",
                )
            if not verification.enfants:
                raise ErreurValidation(
                    "verification : aucun enfant n'attend son étoile", "verification"
                )
            return
        if self.statut == Statut.FAIT:
            raise ErreurValidation(
                "verification : un coup de main refusé n'est plus dans Fait",
                "verification",
            )
        if verification.mot is not None and len(verification.mot) > MOT_MAX:
            raise ErreurValidation(
                f"verification.mot : {MOT_MAX} caractères au plus",
                "verification.mot",
            )


@dataclass(frozen=True, slots=True, kw_only=True)
class QuiRecurrence:
    """Qui fait une tâche récurrente."""

    mode: ModeQui
    # Ordre de rotation pour tour_de_role.
    membres: tuple[str, ...] = ()

    def __post_init__(self) -> None:
        """Fige les listes en tuples."""
        _figer(self, "membres")

    @classmethod
    def lire(cls, valeur: Any, champ: str = "qui") -> Self:
        """Lit le « qui » d'une règle."""
        if isinstance(valeur, cls):
            return valeur
        d = _dict(valeur, champ)
        return cls(
            mode=_enum(ModeQui, d.get("mode"), f"{champ}.mode"),
            membres=_liste_ids(
                d.get("membres"), f"{champ}.membres", retirer_doublons=False
            ),
        )

    def as_dict(self) -> dict[str, Any]:
        """Forme JSON."""
        return {"mode": self.mode.value, "membres": list(self.membres)}


@dataclass(frozen=True, slots=True, kw_only=True)
class FinRecurrence:
    """Fin d'une règle : jamais, à une date, ou après un nombre de fois."""

    type: TypeFin = TypeFin.JAMAIS
    date: date | None = None
    nombre: int | None = None

    @classmethod
    def lire(cls, valeur: Any, champ: str = "fin") -> Self:
        """Lit la fin d'une règle ; les champs sans objet sont remis à None."""
        if valeur is None:
            return cls()
        if isinstance(valeur, cls):
            return valeur
        d = _dict(valeur, champ)
        type_fin = _enum(TypeFin, d.get("type", TypeFin.JAMAIS), f"{champ}.type")
        date_fin = d.get("date") if type_fin == TypeFin.LE else None
        nombre = d.get("nombre") if type_fin == TypeFin.APRES else None
        return cls(
            type=type_fin,
            date=_date_facultative(date_fin, f"{champ}.date"),
            nombre=None
            if nombre is None
            else _entier(nombre, f"{champ}.nombre", minimum=1),
        )

    def as_dict(self) -> dict[str, Any]:
        """Forme JSON."""
        return {"type": self.type.value, "date": _iso(self.date), "nombre": self.nombre}


@dataclass(frozen=True, slots=True, kw_only=True)
class ModeleTicket:
    """Modèle des tickets créés par une règle de récurrence ou un modèle de tâche."""

    titre: str
    projet: str
    description: str = ""
    priorite: Priorite = Priorite.NORMALE
    etiquettes: tuple[str, ...] = ()
    groupe: str | None = None
    heure: time | None = None
    # Posés en P1-d pour P3-a (transmis à chaque carte générée). Nature None :
    # celle du projet à la génération.
    picto: str | None = None
    nature: Nature | None = None

    def __post_init__(self) -> None:
        """Fige les listes en tuples."""
        _figer(self, "etiquettes")

    @classmethod
    def lire(cls, valeur: Any, champ: str = "modele") -> Self:
        """Lit un modèle de ticket."""
        if isinstance(valeur, cls):
            return valeur
        d = _dict(valeur, champ)
        nature = d.get("nature")
        return cls(
            picto=_picto_facultatif(d.get("picto"), f"{champ}.picto"),
            nature=None if nature is None else _enum(Nature, nature, f"{champ}.nature"),
            titre=_texte(d.get("titre"), f"{champ}.titre"),
            projet=_identifiant(d.get("projet"), f"{champ}.projet"),
            description=_texte_libre(d.get("description"), f"{champ}.description"),
            priorite=_enum(
                Priorite, d.get("priorite", Priorite.NORMALE), f"{champ}.priorite"
            ),
            etiquettes=nettoyer_etiquettes(d.get("etiquettes"), f"{champ}.etiquettes"),
            groupe=_identifiant_facultatif(d.get("groupe"), f"{champ}.groupe"),
            heure=_heure_facultative(d.get("heure"), f"{champ}.heure"),
        )

    def as_dict(self) -> dict[str, Any]:
        """Forme JSON."""
        return {
            "titre": self.titre,
            "projet": self.projet,
            "description": self.description,
            "priorite": self.priorite.value,
            "etiquettes": list(self.etiquettes),
            "groupe": self.groupe,
            "heure": _hhmm(self.heure),
            "picto": self.picto,
            "nature": None if self.nature is None else self.nature.value,
        }


@dataclass(frozen=True, slots=True, kw_only=True)
class RegleRecurrence:
    """Règle d'une tâche récurrente (cartes générées par le lot P3-a).

    ``active`` vaut faux pour une règle arrêtée **ou** terminée ; une règle
    terminée a en plus ``terminee_le``. « Prochaine » n'est pas stockée : elle
    dépend de l'instant présent (``recurrence.apercu``), sauf la **date** de
    la carte attendue en mode « le jour même » (``attendue_le``, lot P3-d).
    """

    id: str
    regle: str
    debut: date
    base: BaseRecurrence = BaseRecurrence.DATES_FIXES
    qui: QuiRecurrence
    fin: FinRecurrence = field(default_factory=FinRecurrence)
    modele: ModeleTicket
    # Numéro de la dernière carte générée (0 : aucune).
    derniere_occurrence: int = 0
    active: bool = True
    cree_par: str | None = None
    cree_le: datetime
    maj_le: datetime
    # Lot P3-a. Version (concurrence), comme les tickets : + 1 à chaque
    # changement, génération comprise. Gérée par le gestionnaire.
    version: int = 1
    # Date **prévue** de la dernière carte générée : l'ancre de dates_fixes
    # (une échéance repoussée à la main ne décale pas la règle).
    derniere_date: date | None = None
    # Membre **prévu** de la dernière carte, pour le tour de rôle (un échange
    # ponctuel ne décale pas la rotation).
    dernier_membre: str | None = None
    # La fin est atteinte : règle « terminée » (distincte d'« arrêtée »).
    terminee_le: datetime | None = None
    # Lot P3-d : quand naît la carte suivante (le jour prévu, ou dès que la
    # précédente est faite).
    apparition: Apparition = Apparition.LE_JOUR_MEME
    # Date prévue de la prochaine carte, pas encore créée (le jour même) ;
    # non nulle seulement pour une règle active. Le numéro de cette carte est
    # derniere_occurrence + 1 ; qui la fait se calcule à sa naissance.
    attendue_le: date | None = None
    # Lot P3-i : heure murale locale à laquelle naît la carte attendue, le
    # jour prévu (« le jour même » seulement, au plus tard l'heure
    # d'échéance). None : à minuit, comme en P3-d. Rien d'autre n'est stocké :
    # l'instant se recalcule depuis attendue_le et le fuseau de HA.
    heure_apparition: time | None = None
    # Lot P3-j : une carte ouverte dont le jour est passé reste, en retard
    # (garder), ou est archivée à minuit et laisse la place à la suivante
    # (retirer).
    si_depassee: SiDepassee = SiDepassee.GARDER

    @classmethod
    def from_dict(cls, d: Mapping[str, Any]) -> Self:
        """Lit une règle (la RRULE n'est contrôlée que par ``valider``)."""
        d = _dict(d, "recurrence")
        regle = d.get("regle")
        if not isinstance(regle, str) or not regle.strip():
            raise ErreurValidation("regle : règle de récurrence vide", "regle")
        return cls(
            id=_identifiant(d.get("id")),
            regle=regle.strip().upper(),
            debut=_date(d.get("debut"), "debut"),
            base=_enum(
                BaseRecurrence, d.get("base", BaseRecurrence.DATES_FIXES), "base"
            ),
            qui=QuiRecurrence.lire(d.get("qui")),
            fin=FinRecurrence.lire(d.get("fin")),
            modele=ModeleTicket.lire(d.get("modele")),
            derniere_occurrence=_entier(
                d.get("derniere_occurrence", 0), "derniere_occurrence", minimum=0
            ),
            active=_booleen(d.get("active", True), "active"),
            cree_par=_identifiant_facultatif(d.get("cree_par"), "cree_par"),
            cree_le=_horodatage(d.get("cree_le"), "cree_le"),
            maj_le=_horodatage(d.get("maj_le"), "maj_le"),
            version=_entier(d.get("version", 1), "version", minimum=1),
            derniere_date=_date_facultative(d.get("derniere_date"), "derniere_date"),
            dernier_membre=_identifiant_facultatif(
                d.get("dernier_membre"), "dernier_membre"
            ),
            terminee_le=_horodatage_facultatif(d.get("terminee_le"), "terminee_le"),
            apparition=_enum(
                Apparition,
                d.get("apparition", Apparition.LE_JOUR_MEME),
                "apparition",
            ),
            attendue_le=_date_facultative(d.get("attendue_le"), "attendue_le"),
            heure_apparition=_heure_facultative(
                d.get("heure_apparition"), "heure_apparition"
            ),
            si_depassee=_enum(
                SiDepassee, d.get("si_depassee", SiDepassee.GARDER), "si_depassee"
            ),
        )

    def as_dict(self) -> dict[str, Any]:
        """Forme JSON de la règle."""
        return {
            "id": self.id,
            "regle": self.regle,
            "debut": _iso(self.debut),
            "base": self.base.value,
            "qui": self.qui.as_dict(),
            "fin": self.fin.as_dict(),
            "modele": self.modele.as_dict(),
            "derniere_occurrence": self.derniere_occurrence,
            "active": self.active,
            "cree_par": self.cree_par,
            "cree_le": _iso(self.cree_le),
            "maj_le": _iso(self.maj_le),
            "version": self.version,
            "derniere_date": _iso(self.derniere_date),
            "dernier_membre": self.dernier_membre,
            "terminee_le": _iso(self.terminee_le),
            "apparition": self.apparition.value,
            "attendue_le": _iso(self.attendue_le),
            "heure_apparition": _hhmm(self.heure_apparition),
            "si_depassee": self.si_depassee.value,
        }

    def valider(self) -> None:
        """Règles croisées : RRULE selon la base, qui, fin (lot P3-a, 3.2).

        - ``tour_de_role`` et ``ensemble`` : de 1 à 20 membres, sans groupe
          dans le modèle (un ticket qui a des assignés et un groupe passe
          pour « pris ») ;
        - ``premier`` : un groupe dans le modèle, aucun membre ;
        - fin : une date au plus tôt au début, un nombre de 1 à 999 ;
        - heure d'apparition (lot P3-i) : seulement « le jour prévu, pas
          avant », et jamais après l'heure d'échéance (l'égalité est permise).
        """
        valider_rrule(self.regle, self.base)
        if self.qui.mode in (ModeQui.TOUR_DE_ROLE, ModeQui.ENSEMBLE):
            if not self.qui.membres:
                raise ErreurValidation(
                    "qui.membres : choisissez au moins un membre", "qui.membres"
                )
            if len(self.qui.membres) > RECURRENCE_MEMBRES_MAX:
                raise ErreurValidation(
                    f"qui.membres : {RECURRENCE_MEMBRES_MAX} membres au plus",
                    "qui.membres",
                )
            if self.modele.groupe is not None:
                raise ErreurValidation(
                    "modele.groupe : un groupe ne va qu'avec « le premier qui la "
                    "prend »",
                    "modele.groupe",
                )
        elif self.qui.mode == ModeQui.PREMIER:
            if self.modele.groupe is None:
                raise ErreurValidation(
                    "modele.groupe : choisissez le groupe qui pourra la prendre",
                    "modele.groupe",
                )
            if self.qui.membres:
                raise ErreurValidation(
                    "qui.membres : « le premier qui la prend » vise un groupe, "
                    "pas des membres",
                    "qui.membres",
                )
        if self.fin.type == TypeFin.LE:
            if self.fin.date is None:
                raise ErreurValidation("fin.date : date de fin obligatoire", "fin.date")
            if self.fin.date < self.debut:
                raise ErreurValidation(
                    "fin.date : la fin ne peut pas précéder le début", "fin.date"
                )
        if self.fin.type == TypeFin.APRES and (
            self.fin.nombre is None or not 1 <= self.fin.nombre <= RECURRENCE_FOIS_MAX
        ):
            raise ErreurValidation(
                f"fin.nombre : nombre de fois de 1 à {RECURRENCE_FOIS_MAX}",
                "fin.nombre",
            )
        if self.heure_apparition is not None:
            if self.apparition != Apparition.LE_JOUR_MEME:
                raise ErreurValidation(
                    "heure_apparition : seulement avec « le jour prévu, pas avant »",
                    "heure_apparition",
                )
            if (
                self.modele.heure is not None
                and self.modele.heure < self.heure_apparition
            ):
                echeance = _hhmm(self.modele.heure)
                raise ErreurValidation(
                    f"heure_apparition : la carte naîtrait après son échéance "
                    f"({echeance}) ; choisissez une heure au plus tard à "
                    f"{echeance}, ou videz le champ",
                    "heure_apparition",
                )


@dataclass(frozen=True, slots=True, kw_only=True)
class EcheanceModele:
    """Échéance relative d'un modèle de tâche (lot P3-e).

    Calculée au déclenchement (``modeles.echeance_de``) : aucune,
    aujourd'hui, demain ou dans N jours (1 à 365).
    """

    type: TypeEcheanceModele = TypeEcheanceModele.AUCUNE
    jours: int | None = None

    @classmethod
    def lire(cls, valeur: Any, champ: str = "echeance") -> Self:
        """Lit l'échéance ; ``jours`` est remis à None hors « dans N jours »."""
        if valeur is None:
            return cls()
        if isinstance(valeur, cls):
            return valeur
        d = _dict(valeur, champ)
        type_ = _enum(
            TypeEcheanceModele,
            d.get("type", TypeEcheanceModele.AUCUNE),
            f"{champ}.type",
        )
        jours = d.get("jours") if type_ == TypeEcheanceModele.DANS_N_JOURS else None
        return cls(
            type=type_,
            jours=None
            if jours is None
            else _entier(jours, f"{champ}.jours", minimum=1),
        )

    def as_dict(self) -> dict[str, Any]:
        """Forme JSON."""
        return {"type": self.type.value, "jours": self.jours}

    def valider(self, champ: str = "echeance") -> None:
        """« Dans N jours » demande N de 1 à 365."""
        if self.type == TypeEcheanceModele.DANS_N_JOURS and (
            self.jours is None or not 1 <= self.jours <= MODELE_JOURS_MAX
        ):
            raise ErreurValidation(
                f"{champ}.jours : nombre de jours de 1 à {MODELE_JOURS_MAX}",
                f"{champ}.jours",
            )


@dataclass(frozen=True, slots=True, kw_only=True)
class ModeleTache:
    """Modèle de tâche (lot P3-e) : un ticket prérempli qu'un parent déclenche.

    Le contenu du ticket est un ``ModeleTicket`` (clé JSON ``contenu``). Le
    modèle ne crée rien tout seul ; ``pour`` dit à qui vont les tickets.
    """

    id: str
    nom: str
    contenu: ModeleTicket
    pour: PourModele
    membres: tuple[str, ...] = ()
    echeance: EcheanceModele = field(default_factory=EcheanceModele)
    ordre: float = 0.0
    archive: bool = False
    # Concurrence, comme les règles : + 1 à chaque changement (gérée par le
    # gestionnaire). Appliquer le modèle ne la change pas.
    version: int = 1
    cree_par: str | None = None
    cree_le: datetime
    maj_le: datetime

    def __post_init__(self) -> None:
        """Fige les listes en tuples."""
        _figer(self, "membres")

    @classmethod
    def from_dict(cls, d: Mapping[str, Any]) -> Self:
        """Lit un modèle de tâche (les règles croisées sont dans ``valider``)."""
        d = _dict(d, "modele")
        return cls(
            id=_identifiant(d.get("id")),
            nom=_texte(d.get("nom"), "nom"),
            contenu=ModeleTicket.lire(d.get("contenu"), "contenu"),
            pour=_enum(PourModele, d.get("pour"), "pour"),
            membres=_liste_ids(d.get("membres"), "membres", retirer_doublons=False),
            echeance=EcheanceModele.lire(d.get("echeance")),
            ordre=_nombre(d.get("ordre", 0), "ordre"),
            archive=_booleen(d.get("archive", False), "archive"),
            version=_entier(d.get("version", 1), "version", minimum=1),
            cree_par=_identifiant_facultatif(d.get("cree_par"), "cree_par"),
            cree_le=_horodatage(d.get("cree_le"), "cree_le"),
            maj_le=_horodatage(d.get("maj_le"), "maj_le"),
        )

    def as_dict(self) -> dict[str, Any]:
        """Forme JSON du modèle."""
        return {
            "id": self.id,
            "nom": self.nom,
            "contenu": self.contenu.as_dict(),
            "pour": self.pour.value,
            "membres": list(self.membres),
            "echeance": self.echeance.as_dict(),
            "ordre": self.ordre,
            "archive": self.archive,
            "version": self.version,
            "cree_par": self.cree_par,
            "cree_le": _iso(self.cree_le),
            "maj_le": _iso(self.maj_le),
        }

    def valider(self) -> None:
        """Règles croisées (analyse P3-e, 3.1).

        - ``chacun`` et ``ensemble`` : 1 à 20 membres, sans groupe dans le
          contenu (un ticket qui a des assignés et un groupe passe pour
          « pris ») ;
        - ``groupe`` : un groupe dans le contenu, aucun membre ;
        - « dans N jours » : N de 1 à 365 ;
        - une heure demande une échéance ;
        - nom de 1 à 60 caractères.
        """
        if len(self.nom) > MODELE_NOM_MAX:
            raise ErreurValidation(f"nom : {MODELE_NOM_MAX} caractères au plus", "nom")
        if self.pour in (PourModele.CHACUN, PourModele.ENSEMBLE):
            if not self.membres:
                raise ErreurValidation(
                    "membres : choisissez au moins un membre", "membres"
                )
            if len(self.membres) > MODELE_MEMBRES_MAX:
                raise ErreurValidation(
                    f"membres : {MODELE_MEMBRES_MAX} membres au plus", "membres"
                )
            if self.contenu.groupe is not None:
                raise ErreurValidation(
                    "contenu.groupe : un groupe ne va qu'avec « pour un groupe »",
                    "contenu.groupe",
                )
        else:
            if self.contenu.groupe is None:
                raise ErreurValidation(
                    "contenu.groupe : choisissez le groupe", "contenu.groupe"
                )
            if self.membres:
                raise ErreurValidation(
                    "membres : pour un groupe, pas de membres", "membres"
                )
        self.echeance.valider()
        if (
            self.contenu.heure is not None
            and self.echeance.type == TypeEcheanceModele.AUCUNE
        ):
            raise ErreurValidation(
                "contenu.heure : une heure demande une échéance", "contenu.heure"
            )


@dataclass(frozen=True, slots=True, kw_only=True)
class EnvieProposee:
    """Envie proposée par les parents, avec son prix (lot P3-h).

    Un enfant visé la demande depuis « Choisis une envie » : le ticket créé
    recopie son titre, son picto et son prix (figés) et garde son
    identifiant dans ``envie.proposee``. « Retirer » l'archive (``archive``)
    sans perdre sa place (``ordre``), pour qu'« Annuler » la rétablisse.
    """

    id: str
    titre: str
    picto: str
    # Lu avec un minimum de 1 ; l'API borne à PRIX_ENVIE_PROPOSEE_MAX (une
    # valeur stockée au-delà reste lisible, comme prix_envie).
    prix: int
    pour: PourEnvie = PourEnvie.TOUS
    enfants: tuple[str, ...] = ()
    # Cochée : l'envie sort de la liste quand un parent dit oui à une demande.
    une_seule_fois: bool = False
    # Rang choisi par les parents (départage à prix égal chez l'enfant).
    ordre: float = 0.0
    archive: bool = False
    # Concurrence : + 1 à chaque écriture (gérée par le gestionnaire).
    version: int = 1
    # Parent auteur ; None pour le préremplissage et l'acteur système.
    cree_par: str | None = None
    cree_le: datetime
    maj_le: datetime

    def __post_init__(self) -> None:
        """Fige les listes en tuples."""
        _figer(self, "enfants")

    @classmethod
    def from_dict(cls, d: Mapping[str, Any]) -> Self:
        """Lit une envie proposée.

        « Pour certains » sans enfant est refusé dès la lecture (CA3 de
        l'analyse P3-h) : aucun nettoyage de références ne peut produire cet
        état (un membre visé ne se supprime pas), c'est donc un fichier mal
        formé. Les autres règles (bornes, cible « tous ») sont dans
        ``valider``.
        """
        d = _dict(d, "envie_proposee")
        pour = _enum(PourEnvie, d.get("pour", PourEnvie.TOUS), "pour")
        enfants = _liste_ids(d.get("enfants"), "enfants", retirer_doublons=True)
        if pour == PourEnvie.CERTAINS and not enfants:
            raise ErreurValidation("enfants : choisissez au moins un enfant", "enfants")
        return cls(
            id=_identifiant(d.get("id")),
            titre=_texte(d.get("titre"), "titre"),
            picto=valider_picto(d.get("picto")),
            prix=_entier(d.get("prix"), "prix", minimum=1),
            pour=pour,
            enfants=enfants,
            une_seule_fois=_booleen(d.get("une_seule_fois", False), "une_seule_fois"),
            ordre=_nombre(d.get("ordre", 0), "ordre"),
            archive=_booleen(d.get("archive", False), "archive"),
            version=_entier(d.get("version", 1), "version", minimum=1),
            cree_par=_identifiant_facultatif(d.get("cree_par"), "cree_par"),
            cree_le=_horodatage(d.get("cree_le"), "cree_le"),
            maj_le=_horodatage(d.get("maj_le"), "maj_le"),
        )

    def as_dict(self) -> dict[str, Any]:
        """Forme JSON de l'envie proposée."""
        return {
            "id": self.id,
            "titre": self.titre,
            "picto": self.picto,
            "prix": self.prix,
            "pour": self.pour.value,
            "enfants": list(self.enfants),
            "une_seule_fois": self.une_seule_fois,
            "ordre": self.ordre,
            "archive": self.archive,
            "version": self.version,
            "cree_par": self.cree_par,
            "cree_le": _iso(self.cree_le),
            "maj_le": _iso(self.maj_le),
        }

    def valider(self) -> None:
        """Règles d'écriture (analyse P3-h, 4.1).

        Titre de 100 caractères au plus ; « tous » sans enfant ; « certains »
        avec 1 à 20 enfants. Le prix maximal et les enfants actifs sont
        contrôlés par le gestionnaire.
        """
        if len(self.titre) > ENVIE_PROPOSEE_TITRE_MAX:
            raise ErreurValidation(
                f"titre : {ENVIE_PROPOSEE_TITRE_MAX} caractères au plus", "titre"
            )
        if self.pour == PourEnvie.TOUS and self.enfants:
            raise ErreurValidation(
                "enfants : pour tous les enfants, pas de liste d'enfants", "enfants"
            )
        if len(self.enfants) > ENVIE_PROPOSEE_ENFANTS_MAX:
            raise ErreurValidation(
                f"enfants : {ENVIE_PROPOSEE_ENFANTS_MAX} enfants au plus", "enfants"
            )


@dataclass(frozen=True, slots=True, kw_only=True)
class Reglages:
    """Réglages visibles dans les paramètres.

    Appliqués en P1-b : ``enfants_creent_directement`` et la limite
    d'en-cours des enfants (``limite_en_cours_active``, active par défaut, et
    ``limite_en_cours``). L'archivage automatique s'applique depuis P2-b ; la
    boîte à idées, les étoiles et le prix d'une envie depuis P3-b ; la langue
    (``auto``, ``fr``, ``en``) depuis P3-f.
    """

    boite_a_idees: bool = REGLAGES_PAR_DEFAUT["boite_a_idees"]
    enfants_creent_directement: bool = REGLAGES_PAR_DEFAUT["enfants_creent_directement"]
    limite_en_cours_active: bool = REGLAGES_PAR_DEFAUT["limite_en_cours_active"]
    limite_en_cours: int = REGLAGES_PAR_DEFAUT["limite_en_cours"]
    archiver_fait: bool = REGLAGES_PAR_DEFAUT["archiver_fait"]
    archiver_fait_apres_jours: int = REGLAGES_PAR_DEFAUT["archiver_fait_apres_jours"]
    # Lot P2-b : notifications aux parents, par type, pour toute la famille.
    notifier_assignation: bool = REGLAGES_PAR_DEFAUT["notifier_assignation"]
    notifier_fait_enfant: bool = REGLAGES_PAR_DEFAUT["notifier_fait_enfant"]
    notifier_idee: bool = REGLAGES_PAR_DEFAUT["notifier_idee"]
    notifier_relance: bool = REGLAGES_PAR_DEFAUT["notifier_relance"]
    # Lot P3-b : étoiles du mode enfants (gelées quand faux) et prix d'une envie.
    etoiles_actives: bool = REGLAGES_PAR_DEFAUT["etoiles_actives"]
    prix_envie: int = REGLAGES_PAR_DEFAUT["prix_envie"]
    # Lot P3-f : langue du panneau, de la carte et des notifications.
    langue: str = REGLAGES_PAR_DEFAUT["langue"]
    # Lot P3-g : notification « Un coup de main attend ma vérification ».
    notifier_verification: bool = REGLAGES_PAR_DEFAUT["notifier_verification"]
    # Lot P3-k : envies par jour et par enfant (« aucune », ou un nombre).
    limite_envies_jour: int | str = REGLAGES_PAR_DEFAUT["limite_envies_jour"]

    @classmethod
    def from_dict(cls, d: Mapping[str, Any] | None) -> Self:
        """Lit les réglages ; une clé manquante prend sa valeur par défaut."""
        d = {**REGLAGES_PAR_DEFAUT, **_dict(d or {}, "reglages")}
        return cls(
            boite_a_idees=_booleen(d["boite_a_idees"], "boite_a_idees"),
            enfants_creent_directement=_booleen(
                d["enfants_creent_directement"], "enfants_creent_directement"
            ),
            limite_en_cours_active=_booleen(
                d["limite_en_cours_active"], "limite_en_cours_active"
            ),
            limite_en_cours=_entier(d["limite_en_cours"], "limite_en_cours", 1),
            archiver_fait=_booleen(d["archiver_fait"], "archiver_fait"),
            archiver_fait_apres_jours=_entier(
                d["archiver_fait_apres_jours"], "archiver_fait_apres_jours", 1
            ),
            notifier_assignation=_booleen(
                d["notifier_assignation"], "notifier_assignation"
            ),
            notifier_fait_enfant=_booleen(
                d["notifier_fait_enfant"], "notifier_fait_enfant"
            ),
            notifier_idee=_booleen(d["notifier_idee"], "notifier_idee"),
            notifier_relance=_booleen(d["notifier_relance"], "notifier_relance"),
            etoiles_actives=_booleen(d["etoiles_actives"], "etoiles_actives"),
            prix_envie=_entier(d["prix_envie"], "prix_envie", 1),
            langue=_langue(d["langue"], "langue"),
            notifier_verification=_booleen(
                d["notifier_verification"], "notifier_verification"
            ),
            limite_envies_jour=_limite_envies(
                d["limite_envies_jour"], "limite_envies_jour", LIMITE_AUCUNE
            ),
        )

    def as_dict(self) -> dict[str, Any]:
        """Forme JSON des réglages."""
        return {
            "boite_a_idees": self.boite_a_idees,
            "enfants_creent_directement": self.enfants_creent_directement,
            "limite_en_cours_active": self.limite_en_cours_active,
            "limite_en_cours": self.limite_en_cours,
            "archiver_fait": self.archiver_fait,
            "archiver_fait_apres_jours": self.archiver_fait_apres_jours,
            "notifier_assignation": self.notifier_assignation,
            "notifier_fait_enfant": self.notifier_fait_enfant,
            "notifier_idee": self.notifier_idee,
            "notifier_relance": self.notifier_relance,
            "etoiles_actives": self.etoiles_actives,
            "prix_envie": self.prix_envie,
            "langue": self.langue,
            "notifier_verification": self.notifier_verification,
            "limite_envies_jour": self.limite_envies_jour,
        }

    def notifier(self, type_: TypeNotification | str) -> bool:
        """Le type de notification est activé pour la famille (P2-b)."""
        return bool(getattr(self, f"notifier_{TypeNotification(type_).value}"))

    def valider(self) -> None:
        """Aucune règle croisée pour les réglages."""


@dataclass(frozen=True, slots=True, kw_only=True)
class MouvementEtoiles:
    """Une ligne du journal des étoiles (lot P3-b), en ajout seul.

    ``montant`` est l'effet sur le disponible, ``reserve`` l'effet sur les
    étoiles mises de côté pour des envies ; les comptes ne sont pas stockés,
    ils se recalculent à partir du journal. ``titre`` est celui du ticket au
    moment du mouvement (gardé si le ticket est supprimé ensuite). ``par`` :
    le membre qui a fait le geste, ou None (automatisation, administrateur
    non lié, écran sans enfant choisi).
    """

    id: str
    membre: str
    type: TypeMouvement
    montant: int = 0
    reserve: int = 0
    ticket_id: str | None = None
    titre: str | None = None
    cause: CauseMouvement
    motif: str | None = None
    par: str | None = None
    # Retrait ramené à 0 parce que le disponible était vide (plancher).
    plancher: bool = False
    le: datetime

    @classmethod
    def from_dict(cls, d: Mapping[str, Any]) -> Self:
        """Lit un mouvement ; un type ou une cause inconnus sont refusés."""
        d = _dict(d, "mouvement")
        return cls(
            id=_identifiant(d.get("id")),
            membre=_identifiant(d.get("membre"), "membre"),
            type=_enum(TypeMouvement, d.get("type"), "type"),
            montant=_entier_signe(d.get("montant", 0), "montant"),
            reserve=_entier_signe(d.get("reserve", 0), "reserve"),
            ticket_id=_identifiant_facultatif(d.get("ticket_id"), "ticket_id"),
            titre=_texte_facultatif(d.get("titre"), "titre"),
            cause=_enum(CauseMouvement, d.get("cause"), "cause"),
            motif=_texte_facultatif(d.get("motif"), "motif"),
            par=_identifiant_facultatif(d.get("par"), "par"),
            plancher=_booleen(d.get("plancher", False), "plancher"),
            le=_horodatage(d.get("le"), "le"),
        )

    def as_dict(self) -> dict[str, Any]:
        """Forme JSON du mouvement (stockage et API)."""
        return {
            "id": self.id,
            "membre": self.membre,
            "type": self.type.value,
            "montant": self.montant,
            "reserve": self.reserve,
            "ticket_id": self.ticket_id,
            "titre": self.titre,
            "cause": self.cause.value,
            "motif": self.motif,
            "par": self.par,
            "plancher": self.plancher,
            "le": _iso(self.le),
        }

    def valider(self) -> None:
        """Motif d'une correction : ``MOTIF_CORRECTION_MAX`` caractères au plus."""
        if self.motif is not None and len(self.motif) > MOTIF_CORRECTION_MAX:
            raise ErreurValidation(
                f"motif : {MOTIF_CORRECTION_MAX} caractères au plus", "motif"
            )


# ---------------------------------------------------------------------------
# Lot P3-n : assistants IA
# ---------------------------------------------------------------------------

_RE_COMPTE = re.compile(r"[0-9a-zA-Z_-]{1,64}")


@dataclass(frozen=True, slots=True, kw_only=True)
class ReglagesAssistants:
    """Réglage « Assistants IA » (lot P3-n, 4.1 à 4.3 de l'analyse).

    - ``actif`` : « Autoriser les assistants », éteint par défaut ;
    - ``mode`` : « Lire seulement » ou « Lire et agir » ;
    - ``comptes`` : identifiants des comptes HA cochés (parents liés,
      administrateurs non liés) ;
    - ``etoiles`` : « Étoiles et envies des enfants », éteint par défaut ;
    - ``declaree`` : l'API LLM a été déclarée dans HA au moins une fois
      (premier allumage). Elle le reste ensuite, vide quand c'est éteint,
      pour ne pas casser le serveur MCP ni les agents qui l'ont cochée ;
    - ``version`` : + 1 à chaque changement (concurrence).
    """

    actif: bool = ASSISTANTS_PAR_DEFAUT["actif"]
    mode: ModeAssistants = ModeAssistants.AGIR
    comptes: tuple[str, ...] = ()
    etoiles: bool = ASSISTANTS_PAR_DEFAUT["etoiles"]
    declaree: bool = ASSISTANTS_PAR_DEFAUT["declaree"]
    version: int = ASSISTANTS_PAR_DEFAUT["version"]

    def __post_init__(self) -> None:
        """Fige les listes en tuples."""
        _figer(self, "comptes")

    @classmethod
    def from_dict(cls, d: Mapping[str, Any] | None) -> Self:
        """Lit les réglages ; une clé manquante prend sa valeur par défaut."""
        d = {**ASSISTANTS_PAR_DEFAUT, **_dict(d or {}, "assistants")}
        comptes = _liste_ids(d["comptes"], "comptes", retirer_doublons=True)
        for compte in comptes:
            if not _RE_COMPTE.fullmatch(compte):
                raise ErreurValidation(
                    f"comptes : identifiant de compte invalide {compte!r}", "comptes"
                )
        return cls(
            actif=_booleen(d["actif"], "actif"),
            mode=_enum(ModeAssistants, d["mode"], "mode"),
            comptes=tuple(comptes),
            etoiles=_booleen(d["etoiles"], "etoiles"),
            declaree=_booleen(d["declaree"], "declaree"),
            version=_entier(d["version"], "version", 1),
        )

    def as_dict(self) -> dict[str, Any]:
        """Forme JSON (stockage, instantané des parents, événements)."""
        return {
            "actif": self.actif,
            "mode": self.mode.value,
            "comptes": list(self.comptes),
            "etoiles": self.etoiles,
            "declaree": self.declaree,
            "version": self.version,
        }

    @property
    def ecriture(self) -> bool:
        """Les gestes d'écriture sont permis (« Lire et agir »)."""
        return self.mode is ModeAssistants.AGIR


class ResultatGeste(StrEnum):
    """Issue d'un geste journalisé (lot P3-n)."""

    OK = "ok"
    APERCU = "apercu"
    REFUS = "refus"


@dataclass(frozen=True, slots=True, kw_only=True)
class ViaJournal:
    """Par où est passé un geste : plateforme, agent et client."""

    plateforme: str | None = None
    agent: str | None = None
    client: str | None = None

    @classmethod
    def lire(cls, valeur: Any, champ: str = "via") -> Self:
        """Lit la provenance (dictionnaire ou None)."""
        if valeur is None or isinstance(valeur, cls):
            return valeur or cls()
        d = _dict(valeur, champ)
        return cls(
            plateforme=_texte_facultatif(d.get("plateforme"), f"{champ}.plateforme"),
            agent=_texte_facultatif(d.get("agent"), f"{champ}.agent"),
            client=_texte_facultatif(d.get("client"), f"{champ}.client"),
        )

    def as_dict(self) -> dict[str, Any]:
        """Forme JSON."""
        return {
            "plateforme": self.plateforme,
            "agent": self.agent,
            "client": self.client,
        }


@dataclass(frozen=True, slots=True, kw_only=True)
class GesteJournal:
    """Une ligne du journal des gestes faits par un assistant (lot P3-n, 4.12).

    ``membre_id`` : le membre qui parle (None : administrateur non lié,
    satellite sans compte, compte refusé non lié). ``compte`` : le nom du
    compte HA, seulement pour un administrateur non lié ou un compte refusé
    (jamais envoyé à un non-parent : le journal est réservé aux parents).
    """

    le: datetime
    membre_id: str | None = None
    compte: str | None = None
    geste: str
    resultat: ResultatGeste
    code: str | None = None
    tickets: tuple[str, ...] = ()
    titre: str | None = None
    via: ViaJournal = field(default_factory=ViaJournal)

    def __post_init__(self) -> None:
        """Fige les listes en tuples."""
        _figer(self, "tickets")

    @classmethod
    def from_dict(cls, d: Mapping[str, Any]) -> Self:
        """Lit une ligne du journal."""
        d = _dict(d, "journal_assistants")
        tickets = _liste_ids(d.get("tickets"), "tickets", retirer_doublons=False)
        titre = _texte_facultatif(d.get("titre"), "titre")
        return cls(
            le=_horodatage(d.get("le"), "le"),
            membre_id=_identifiant_facultatif(d.get("membre_id"), "membre_id"),
            compte=_texte_facultatif(d.get("compte"), "compte"),
            geste=_texte(d.get("geste"), "geste"),
            resultat=_enum(ResultatGeste, d.get("resultat"), "resultat"),
            code=_texte_facultatif(d.get("code"), "code"),
            tickets=tuple(tickets[:JOURNAL_TICKETS_MAX]),
            titre=None if titre is None else titre[:JOURNAL_TITRE_MAX],
            via=ViaJournal.lire(d.get("via")),
        )

    def as_dict(self) -> dict[str, Any]:
        """Forme JSON (stockage et commande ``assistants/etat``)."""
        return {
            "le": _iso(self.le),
            "membre_id": self.membre_id,
            "compte": self.compte,
            "geste": self.geste,
            "resultat": self.resultat.value,
            "code": self.code,
            "tickets": list(self.tickets),
            "titre": self.titre,
            "via": self.via.as_dict(),
        }


def lire_journal_assistants(valeur: Any) -> list[GesteJournal]:
    """Journal des assistants du stockage : une liste de 100 lignes au plus."""
    if not isinstance(valeur, list):
        raise ErreurValidation(
            "stockage : journal_assistants doit être une liste", "journal_assistants"
        )
    if len(valeur) > JOURNAL_ASSISTANTS_MAX:
        raise ErreurValidation(
            f"journal_assistants : {JOURNAL_ASSISTANTS_MAX} lignes au plus "
            f"({len(valeur)} reçues)",
            "journal_assistants",
        )
    return [GesteJournal.from_dict(brut) for brut in valeur]


@dataclass(frozen=True, slots=True, kw_only=True)
class ReferenceAppel:
    """Référence donnée par un appelant à ``create_ticket`` (lot P3-p).

    Elle est gardée à part, jamais dans ``Ticket`` : aucune sortie qui montre
    un ticket (WebSocket, événements, assistants) ne peut donc la laisser
    voir, ni le compte Home Assistant qui l'a choisie.
    """

    compte: str
    reference: str

    @classmethod
    def from_dict(cls, d: Mapping[str, Any]) -> Self:
        """Lit une entrée du stockage ; les erreurs ne citent aucune valeur."""
        if not isinstance(d, Mapping):
            raise ErreurValidation(
                "references_tickets : objet attendu", "references_tickets"
            )
        compte, reference = d.get("compte"), d.get("reference")
        if not isinstance(compte, str) or not compte:
            raise ErreurValidation(
                "references_tickets : compte absent ou invalide", "references_tickets"
            )
        if not isinstance(reference, str) or not 1 <= len(reference) <= REFERENCE_MAX:
            raise ErreurValidation(
                f"references_tickets : référence de 1 à {REFERENCE_MAX} caractères "
                "attendue",
                "references_tickets",
            )
        return cls(compte=compte, reference=reference)

    def as_dict(self) -> dict[str, str]:
        """Forme JSON (stockage seulement)."""
        return {"compte": self.compte, "reference": self.reference}
