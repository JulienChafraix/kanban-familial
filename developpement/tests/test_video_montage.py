"""Montage des vidéos, sans ffmpeg ni HA (lot P4-b, analyse 8.1).

Durées des sorties, plans, repères, normalisation des prises, découpage
des segments, commandes ffmpeg, échelles de CRF et du GIF, habillage
(légende, image fixe) et vérification des sorties.
"""

from __future__ import annotations

import io
import json
from pathlib import Path
import re
import sys
from typing import Any

from PIL import Image
import pytest

DEVELOPPEMENT = Path(__file__).parent.parent
VIDEO = DEVELOPPEMENT / "outils" / "video"
E2E_VIDEOS = DEVELOPPEMENT / "e2e" / "videos"
sys.path[:0] = [str(VIDEO), str(VIDEO.parent)]

import habillage  # noqa: E402
import images_guide  # noqa: E402
import prises  # noqa: E402
import sequences  # noqa: E402
import verifier  # noqa: E402

TOUTES_LES_PRISES = {
    "globale",
    "vues",
    "fiche",
    "tablette",
    "verification",
    "envies",
    "recurrente",
    "modeles",
    "langue",
}


@pytest.fixture(scope="module")
def montage() -> dict[str, Any]:
    return sequences.lire_montage()


def _sortie(montage: dict[str, Any], nom: str) -> sequences.Sortie:
    (sortie,) = [s for s in sequences.sorties(montage) if s.nom == nom]
    return sortie


def _prises_citees(sortie: sequences.Sortie) -> set[str]:
    return {str(d["prise"]) for d in sortie.definitions if "prise" in d}


# ---------------------------------------------------------------------------
# Durées et contenu (CA5, CA7)


def test_duree_presentation(montage: dict[str, Any]) -> None:
    assert (
        110
        <= sequences.duree_prevue(_sortie(montage, "presentation").definitions)
        <= 130
    )


def test_duree_accroche(montage: dict[str, Any]) -> None:
    assert 25 <= sequences.duree_prevue(_sortie(montage, "accroche").definitions) <= 30


def test_duree_clips(montage: dict[str, Any]) -> None:
    clips = [s for s in sequences.sorties(montage) if s.genre == "clip"]
    assert len(clips) == 8
    assert {s.fonction for s in clips} == {
        "vues",
        "creer-un-ticket",
        "modeles",
        "tablette",
        "envies",
        "etoiles-a-verifier",
        "taches-recurrentes",
        "langue",
    }
    for clip in clips:
        assert 20 <= sequences.duree_prevue(clip.definitions) <= 40, clip.nom
        # Le carton du clip : son titre et la marque, 2 s.
        assert clip.definitions[0]["duree"] == 2
        assert clip.definitions[0]["carton"][1] == montage["clips_reglages"]["marque"]


def test_plans_de_la_presentation(montage: dict[str, Any]) -> None:
    """La présentation cite les 9 prises (les plans 5 et 9 dans T5) ; l'accroche T4, T5, T6, T1."""
    presentation = _sortie(montage, "presentation")
    assert _prises_citees(presentation) == TOUTES_LES_PRISES
    assert sum(1 for d in presentation.definitions if "prise" in d) == 9
    assert presentation.definitions[0]["carton"][0] == "cartons.titre"
    assert "cartons.adresse" in presentation.definitions[-1]["carton"]
    accroche = _sortie(montage, "accroche")
    assert [d["prise"] for d in accroche.definitions if "prise" in d] == [
        "tablette",
        "verification",
        "envies",
        "globale",
    ]
    # « filtrer » (1.8.2) ne sert que dans le clip des vues.
    assert set(montage["prises"]) == TOUTES_LES_PRISES | {"filtrer"}


def test_reperes_connus(montage: dict[str, Any]) -> None:
    """Chaque repère cité est au catalogue, et posé par les prises."""
    for prise, repere in sequences.reperes_cites(montage):
        assert repere in montage["prises"][prise]["reperes"], (prise, repere)
    code = " ".join(f.read_text(encoding="utf-8") for f in E2E_VIDEOS.rglob("*.ts"))
    poses = set(re.findall(r'repere\("([a-z_]+)"\)', code))
    for nom, prise in montage["prises"].items():
        assert set(prise["reperes"]) - poses == set(), nom
        assert prise["reperes"][0] == "debut" and prise["reperes"][-1] == "fin"
    # Les prises de spec : un test par prise, au nom de la prise.
    spec = (E2E_VIDEOS / "prises.spec.ts").read_text(encoding="utf-8")
    for nom in montage["prises"]:
        assert f'demarrer("{nom}"' in spec, nom


# ---------------------------------------------------------------------------
# Normalisation des prises (CA2)


def _index(dossier: Path, images: list[tuple[str, float]], **champs: Any) -> None:
    dossier.mkdir(parents=True, exist_ok=True)
    donnees = {
        "ecran": dossier.name,
        "largeur": 1920,
        "hauteur": 1200,
        "debut": 1000.0,
        "fin": 5000.0,
        "images": [{"f": f, "t": t} for f, t in images],
        **champs,
    }
    (dossier / "index.json").write_text(json.dumps(donnees), encoding="utf-8")


def test_ffconcat(tmp_path: Path) -> None:
    """Chaque image dure jusqu'à la suivante ; la première depuis debut, la dernière jusqu'à fin."""
    dossier = tmp_path / "globale" / "ordinateur"
    _index(
        dossier,
        [("000002.jpg", 2000.0), ("000001.jpg", 1500.0), ("000003.jpg", 4200.0)],
    )
    index = prises.lire_index(dossier)
    assert [i.fichier for i in index.images] == [
        "000001.jpg",
        "000002.jpg",
        "000003.jpg",
    ]
    durees = prises.durees(index)
    assert durees == [
        ("000001.jpg", pytest.approx(1.0)),  # 0,5 s tenue avant + 0,5 s
        ("000002.jpg", pytest.approx(2.2)),
        ("000003.jpg", pytest.approx(0.8)),
    ]
    assert sum(d for _, d in durees) == pytest.approx(4.0)  # fin − debut
    assert all(d >= 0 for _, d in durees)
    liste = prises.liste_ffconcat(index).splitlines()
    assert liste[0] == "ffconcat version 1.0"
    assert liste[1:3] == ["file '000001.jpg'", "duration 1.000000"]
    # La dernière image est répétée (le démultiplexeur ignore sa durée).
    assert liste[-1] == "file '000003.jpg'"


def test_ffconcat_aucune_duree_negative(tmp_path: Path) -> None:
    """Une image arrivée après stop() ne donne pas de durée négative."""
    dossier = tmp_path / "p" / "tablette"
    _index(dossier, [("a.jpg", 1200.0), ("b.jpg", 5300.0)], fin=5000.0)
    index = prises.lire_index(dossier)
    assert index.fin == 5300.0
    assert all(d >= 0 for _, d in prises.durees(index))


def test_prise_sans_image(tmp_path: Path) -> None:
    dossier = tmp_path / "p" / "tablette"
    _index(dossier, [])
    with pytest.raises(prises.ErreurPrise, match="aucune image"):
        prises.lire_index(dossier)


def test_dimensions_refusees(tmp_path: Path) -> None:
    """Des JPEG de 800 px quand 1920 sont attendus : la normalisation refuse."""
    dossier = tmp_path / "globale" / "ordinateur"
    _index(dossier, [("000001.jpg", 1500.0)])
    Image.new("RGB", (800, 500), "white").save(dossier / "000001.jpg", quality=92)
    with pytest.raises(prises.ErreurPrise, match="800×500"):
        prises.verifier_dimensions(prises.lire_index(dossier), dossier)
    with pytest.raises(prises.ErreurPrise):
        prises.normaliser(tmp_path)
    Image.new("RGB", (1920, 1200), "white").save(dossier / "000001.jpg", quality=92)
    assert prises.verifier_dimensions(prises.lire_index(dossier), dossier) == (
        1920,
        1200,
    )


def test_quelques_petites_images_ecartees(tmp_path: Path) -> None:
    """Une première image à la taille par défaut est écartée ; trop, la prise est refusée."""
    dossier = tmp_path / "envies" / "tablette"
    images = [(f"{n:06d}.jpg", 1000.0 + 100 * n) for n in range(1, 21)]
    _index(dossier, images)
    for rang, (nom, _) in enumerate(images):
        taille = (800, 500) if rang == 0 else (1920, 1200)
        Image.new("RGB", taille, "white").save(dossier / nom, quality=50)
    index, alertes = prises.sans_petites_images(prises.lire_index(dossier), dossier)
    assert len(index.images) == 19
    assert index.images[0].fichier == "000002.jpg"
    assert alertes == ["envies/tablette : 1 images de 800×500 écartées"]
    for nom, _ in images[1:4]:
        Image.new("RGB", (800, 500), "white").save(dossier / nom, quality=50)
    with pytest.raises(prises.ErreurPrise, match="4 images de 800×500 sur 20"):
        prises.sans_petites_images(prises.lire_index(dossier), dossier)


def test_commande_normaliser() -> None:
    commande = prises.commande_normaliser(Path("l.ffconcat"), Path("o.mp4"))
    assert commande[0] == "ffmpeg"
    assert "concat" in commande and "-an" in commande
    assert "fps=30,format=yuv420p" in commande
    assert commande[commande.index("-crf") + 1] == "12"


def test_commande_normaliser_video() -> None:
    """Écran filmé (Android) : temps 0 à la première image, 30 i/s, dernière image tenue."""
    commande = prises.commande_normaliser_video(
        Path("ecran.mp4"), Path("telephone.mp4"), 780, 1688, 20.3334
    )
    filtre = commande[commande.index("-vf") + 1]
    assert filtre.startswith("setpts=PTS-STARTPTS,fps=30,")
    assert "scale=780:1688:" in filtre
    assert "tpad=stop_mode=clone:stop_duration=20.333" in filtre
    assert filtre.endswith("format=yuv420p")
    assert commande[commande.index("-t") + 1] == "20.333"
    assert commande[commande.index("-i") + 1] == "ecran.mp4"
    assert commande[-1] == "telephone.mp4" and "-an" in commande
    # Dérive corrigée : les instants du film sont étirés.
    etiree = prises.commande_normaliser_video(
        Path("e.mp4"), Path("t.mp4"), 780, 1688, 10, echelle=1.0125
    )
    assert etiree[etiree.index("-vf") + 1].startswith("setpts=(PTS-STARTPTS)*1.012500,")


def _ecran_video(dossier: Path, **champs: Any) -> Path:
    sous = dossier / "telephone"
    sous.mkdir(parents=True)
    (sous / "ecran.mp4").write_bytes(b"\0")
    index = {
        "ecran": "telephone",
        "largeur": 780,
        "hauteur": 1688,
        "debut": 1_000.0,
        "fin": 21_000.0,
        "video": "ecran.mp4",
        "source": "android",
        **champs,
    }
    (sous / "index.json").write_text(json.dumps(index), encoding="utf-8")
    return sous


def test_video_deformee_refusee(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Une vidéo de 1080×1920 n'a pas le rapport de 780×1688 : refusée, sans ffmpeg."""
    sous = _ecran_video(tmp_path)
    monkeypatch.setattr(prises, "dimensions_video", lambda _chemin: (1080, 1920))
    lancees: list[list[str]] = []
    monkeypatch.setattr(prises.subprocess, "run", lambda c, **_k: lancees.append(c))
    with pytest.raises(prises.ErreurPrise, match="1080×1920, 780×1688 attendues"):
        prises.normaliser_video(sous, tmp_path)
    assert lancees == []
    # Le même rapport à moins de 2 % près (1560×3376, ou 780×1690) : accepté.
    for taille in ((1560, 3376), (780, 1690)):
        monkeypatch.setattr(prises, "dimensions_video", lambda _c, t=taille: t)
        ecran = prises.normaliser_video(sous, tmp_path)
        assert ecran["debut"] == 1_000.0 and ecran["duree"] == pytest.approx(20.0)


def _zone(chiffre: int, taille: int = 40) -> bytes:
    """Une zone grise, avec un « chiffre » (des pixels blancs) qui dépend de chiffre."""
    pixels = bytearray([90] * taille)
    for i in range(chiffre, chiffre + 15):
        pixels[i % taille] = 250
    return bytes(pixels)


def test_changements_de_la_zone() -> None:
    """Seuls les changements nets comptent, pas le bruit d'encodage."""
    bruit = bytes(min(255, b + 9) for b in _zone(0))
    images = [_zone(0), bruit, _zone(0), _zone(20), _zone(20), _zone(0)]
    temps = [0.0, 0.1, 0.2, 0.25, 0.4, 3.0]
    assert prises.changements(images, temps) == [0.25, 3.0]
    assert prises.changements(images[:1], temps[:1]) == []
    # Un chiffre qui bouge à peine (moins de PIXELS_MIN pixels) ne compte pas.
    assert prises.changements([_zone(0), _zone(5)], [0.0, 1.0]) == []


def test_recaler_sur_les_reperes_visibles() -> None:
    """La première image date du premier repère moins son instant dans le film."""
    # Annonce de screenrecord 900 ms trop tard ; repères à +0,7 s et +20 s
    # (heure Node), vus à 1,6 s et 20,9 s dans le film ; un autre changement
    # (le volet) à 18,5 s.
    debut_reel = 100_000.0
    marques = [debut_reel + 1_600, debut_reel + 20_900]
    annonce = debut_reel + 900
    recalage = prises.recaler(marques, [1.6, 18.5, 20.9], annonce)
    assert recalage.debut == pytest.approx(debut_reel)
    assert recalage.echelle == pytest.approx(1.0)
    assert recalage.alerte is None
    # Le film dérive (horloge 1 % lente) : l'échelle le corrige.
    derive = prises.recaler(marques, [1.6, 18.5, 1.6 + 19.3 / 1.01], annonce)
    assert derive.echelle == pytest.approx(1.01)
    assert derive.debut == pytest.approx(debut_reel + 1_600 - 1.6 * 1.01 * 1000)


def test_recaler_replis() -> None:
    """Sans repère trouvé : l'heure annoncée, avec une alerte ; dérive absurde ignorée."""
    assert prises.recaler([], [1.0], 5_000.0) == prises.Recalage(5_000.0)
    sans = prises.recaler([10_000.0], [], 9_000.0)
    assert sans.debut == 9_000.0 and sans.alerte
    loin = prises.recaler([10_000.0], [9.0], 9_000.0)
    assert loin.debut == 9_000.0 and loin.alerte
    seul = prises.recaler([10_000.0], [1.5], 9_000.0)
    assert seul.debut == pytest.approx(8_500.0) and seul.alerte is None
    second_absent = prises.recaler([10_000.0, 30_000.0], [1.5], 9_000.0)
    assert second_absent.debut == pytest.approx(8_500.0)
    assert second_absent.echelle == 1.0 and second_absent.alerte
    absurde = prises.recaler([10_000.0, 15_000.0], [1.5, 7.3], 9_000.0)
    assert absurde.echelle == 1.0 and absurde.alerte and "dérive" in absurde.alerte


def test_normaliser_video_recale(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Les repères visibles corrigent ``debut`` (prise.json garde l'écart)."""
    sous = _ecran_video(
        tmp_path,
        debut=10_900.0,
        fin=31_000.0,
        marques=[11_600.0, 30_900.0],
        zone_marques={"x": 24, "y": 6, "largeur": 8, "hauteur": 5},
    )
    monkeypatch.setattr(prises, "dimensions_video", lambda _chemin: (780, 1688))
    images = [_zone(0), _zone(0), _zone(20), _zone(20), _zone(0)]
    temps = [0.0, 1.0, 1.6, 10.0, 20.9]
    monkeypatch.setattr(prises, "images_de_la_zone", lambda _s, _z: (images, temps))
    lancees: list[list[str]] = []
    monkeypatch.setattr(prises.subprocess, "run", lambda c, **_k: lancees.append(c))
    avertissements: list[str] = []
    ecran = prises.normaliser_video(sous, tmp_path, avertissements)
    assert ecran["debut"] == pytest.approx(10_000.0)
    assert ecran["recalage"] == pytest.approx(-900.0)
    assert ecran["duree"] == pytest.approx(21.0)
    assert ecran["echelle"] == pytest.approx(1.0)
    assert avertissements == []
    (commande,) = lancees
    assert commande[commande.index("-t") + 1] == "21.000"


# ---------------------------------------------------------------------------
# Découpage des segments (CA2, CA7)


def _prise(nom: str, ecrans: dict[str, tuple[float, float]], reperes: dict[str, float]):
    return {
        "nom": nom,
        "dossier": "",
        "ecrans": {
            e: {
                "fichier": f"{e}.mp4",
                "debut": d,
                "fin": d + 1000 * duree,
                "duree": duree,
            }
            for e, (d, duree) in ecrans.items()
        },
        "reperes": reperes,
    }


def test_segment_aligne(montage: dict[str, Any]) -> None:
    """Côte à côte : chaque écran coupé depuis son debut ; repère converti avec la vitesse."""
    prise = _prise(
        "verification",
        {"tablette": (10_000.0, 30.0), "telephone": (10_400.0, 30.0)},
        {"debut": 10_000.0, "fini": 12_000.0, "liste": 20_000.0, "fin": 32_000.0},
    )
    definition = {
        "prise": "verification",
        "depuis": "fini",
        "decalage": -1.0,
        "jusqua": "fin",
        "duree": 10,
        "legendes": [{"cle": "legendes.verif_valide", "a_repere": "liste", "duree": 4}],
    }
    segment = sequences.calculer_segment(
        1, definition, {"verification": prise}, montage
    )
    assert segment.disposition == "cote_a_cote"
    assert segment.vitesse == pytest.approx(2.1)  # 21 s de prise en 10 s
    tablette, telephone = segment.coupes
    assert (tablette.ecran, telephone.ecran) == ("tablette", "telephone")
    assert tablette.depart == pytest.approx(1.0)  # 11 000 − 10 000
    assert telephone.depart == pytest.approx(0.6)  # 11 000 − 10 400
    assert (tablette.rect.x, tablette.rect.largeur) == (40, 1392)
    assert (telephone.rect.x, telephone.rect.largeur) == (1478, 402)
    (legende,) = segment.legendes
    assert legende.debut == pytest.approx(
        9 / 2.1, abs=0.001
    )  # (20 000 − 11 000) / vitesse


def test_segment_tenu_au_debut_et_gele_a_la_fin(montage: dict[str, Any]) -> None:
    """Avant le début d'un écran : première image tenue ; prise trop courte : gel et avertissement."""
    prise = _prise(
        "envies",
        {"tablette": (10_000.0, 8.0), "telephone": (11_000.0, 8.0)},
        {"debut": 10_000.0, "fin": 18_000.0},
    )
    definition = {"prise": "envies", "depuis": "debut", "duree": 12, "vitesse": 1.0}
    segment = sequences.calculer_segment(1, definition, {"envies": prise}, montage)
    tablette, telephone = segment.coupes
    assert telephone.avance == pytest.approx(1.0)
    assert telephone.depart == 0.0
    assert tablette.gel == pytest.approx(4.0)
    assert telephone.gel == pytest.approx(3.0)  # 1 s tenue + 8 s + 3 s
    assert any("gelée" in a for a in segment.avertissements)


def test_vitesse_bornee_et_repere_absent(montage: dict[str, Any]) -> None:
    prise = _prise("vues", {"ordinateur": (0.0, 40.0)}, {"debut": 0.0, "fin": 40_000.0})
    definition = {"prise": "vues", "depuis": "par_projet", "jusqua": "fin", "duree": 10}
    segment = sequences.calculer_segment(1, definition, {"vues": prise}, montage)
    assert segment.vitesse == sequences.VITESSE_MAX
    assert any("par_projet" in a for a in segment.avertissements)
    assert any("bornée" in a for a in segment.avertissements)


def test_prise_absente(montage: dict[str, Any]) -> None:
    segment = sequences.calculer_segment(1, {"prise": "vues", "duree": 5}, {}, montage)
    assert segment.coupes == ()
    assert segment.avertissements


def test_notification_reelle_ou_repli(montage: dict[str, Any]) -> None:
    """Texte reçu : la carte et sa légende ; sinon la légende de repli (CA8)."""
    prise = _prise(
        "verification",
        {"tablette": (0.0, 30.0), "telephone": (0.0, 30.0)},
        {"debut": 0.0, "notification": 5_000.0, "fin": 30_000.0},
    )
    definition = {
        "prise": "verification",
        "depuis": "debut",
        "duree": 20,
        "notification": {"legende": "notification.legende", "a_repere": "notification"},
    }
    sans = sequences.calculer_segment(1, definition, {"verification": prise}, montage)
    assert sans.notification is None
    assert [li.cle for li in sans.legendes] == [
        montage["habillage"]["repli_notification"]
    ]
    prise["notification"] = {"recue": True, "titre": "t", "message": "m", "boutons": []}
    avec = sequences.calculer_segment(1, definition, {"verification": prise}, montage)
    assert avec.notification is not None
    assert avec.notification.debut == pytest.approx(5.0)
    assert [li.cle for li in avec.legendes] == ["notification.legende"]


def test_notification_filmee(montage: dict[str, Any]) -> None:
    """Vraie notification filmée (Android) : légende, pas de carte, clé « filmée »."""
    prise = _prise(
        "verification",
        {"tablette": (0.0, 30.0), "telephone": (0.0, 30.0)},
        {"debut": 0.0, "notification": 5_000.0, "liste": 9_000.0, "fin": 30_000.0},
    )
    definition = {
        "prise": "verification",
        "depuis": "debut",
        "duree": 20,
        "vitesse": 1.0,
        "legendes": [
            {
                "cle": "legendes.verif_valide",
                "cle_filmee": "legendes.verif_valide_notification",
                "a_repere": "liste",
                "duree": 5,
            }
        ],
        "notification": {"legende": "notification.legende", "a_repere": "notification"},
    }
    prise["notification"] = {
        "recue": True,
        "filmee": True,
        "titre": "t",
        "message": "m",
    }
    filmee = sequences.calculer_segment(1, definition, {"verification": prise}, montage)
    assert filmee.notification is None
    assert [li.cle for li in filmee.legendes] == [
        "notification.legende",
        "legendes.verif_valide_notification",
    ]
    assert filmee.legendes[0].debut == pytest.approx(5.0)
    # Reçue seulement (téléphone d'essai) : la carte et la clé ordinaire.
    prise["notification"] = {"recue": True, "titre": "t", "message": "m", "boutons": []}
    carte = sequences.calculer_segment(1, definition, {"verification": prise}, montage)
    assert carte.notification is not None
    assert [li.cle for li in carte.legendes] == [
        "notification.legende",
        "legendes.verif_valide",
    ]


def test_langue_change_le_passage(montage: dict[str, Any]) -> None:
    """Plan 10 : la vidéo anglaise finit sur le panneau en anglais (retour)."""
    (langue,) = [d for d in montage["presentation"] if d.get("prise") == "langue"]
    assert sequences.pour_langue(langue, "fr")["depuis"] == "bascule"
    assert sequences.pour_langue(langue, "en")["depuis"] == "retour"
    assert "fr" not in sequences.pour_langue(langue, "en")


def test_legendes_sans_chevauchement(montage: dict[str, Any]) -> None:
    prise = _prise("vues", {"ordinateur": (0.0, 30.0)}, {"debut": 0.0, "fin": 30_000.0})
    definition = {
        "prise": "vues",
        "depuis": "debut",
        "duree": 12,
        "legendes": [
            {"cle": "a", "a": 0.3, "duree": 6},
            {"cle": "b", "a": 4.0, "duree": 4},
        ],
    }
    segment = sequences.calculer_segment(1, definition, {"vues": prise}, montage)
    premiere, seconde = segment.legendes
    assert premiere.fin < seconde.debut


def test_temps_affiche(montage: dict[str, Any]) -> None:
    prise = _prise(
        "globale",
        {"ordinateur": (0.0, 30.0)},
        {"debut": 0.0, "glisser": 6_000.0, "fin": 30_000.0},
    )
    sortie = sequences.Sortie(
        "clip-x",
        "clip",
        (
            {"carton": ["cartons.clip_vues"], "duree": 2},
            {"prise": "globale", "depuis": "debut", "duree": 10, "vitesse": 2.0},
        ),
    )
    segments = sequences.plan(sortie, {"globale": prise}, montage)
    temps = sequences.temps_affiche(
        segments, {"segment": 2, "a_repere": "glisser"}, {"globale": prise}
    )
    assert temps == pytest.approx(2 + 3.0)


# ---------------------------------------------------------------------------
# Commandes ffmpeg et échelles (CA5)


def test_graphe_cote_a_cote(montage: dict[str, Any]) -> None:
    """Échelles et positions de 5.3, aucune piste audio."""
    prise = _prise(
        "verification",
        {"tablette": (0.0, 30.0), "telephone": (0.0, 30.0)},
        {"debut": 0.0, "fin": 30_000.0},
    )
    definition = {
        "prise": "verification",
        "depuis": "debut",
        "duree": 10,
        "legendes": [{"cle": "legendes.verif_parent", "a": 0.5, "duree": 4}],
    }
    segment = sequences.calculer_segment(
        1, definition, {"verification": prise}, montage
    )
    images = {"fond": "f.png", "cadre": "c.png", "legendes": ["l.png"]}
    commande = sequences.commande_segment(segment, images, "o.mp4", montage)
    graphe = commande[commande.index("-filter_complex") + 1]
    assert "scale=1392:870" in graphe and "overlay=40:30" in graphe
    assert "scale=402:870" in graphe and "overlay=1478:30" in graphe
    assert "overlay=0:915:enable='between(t,0.500,4.500)'" in graphe
    assert "fade=t=in:st=0:d=0.300:color=0xE9EDF2" in graphe
    assert "-an" in commande
    assert "-c:a" not in commande and "aac" not in commande


def test_commande_finale(montage: dict[str, Any]) -> None:
    commande = sequences.commande_assembler("l.txt", "o.mp4", 24, montage, 119.0)
    texte = " ".join(commande)
    for attendu in (
        "-c:v libx264",
        "-preset slow",
        "-crf 24",
        "-pix_fmt yuv420p",
        "-profile:v high",
        "-level 4.1",
        "-movflags +faststart",
        "-an",
        "-t 119.000",
    ):
        assert attendu in texte


def test_echelle_crf(montage: dict[str, Any]) -> None:
    echelle = montage["encodage"]["crf"]
    assert echelle == [22, 24, 26, 28]
    assert sequences.palier_suivant(echelle, 22) == 24
    assert sequences.palier_suivant(echelle, 26) == 28
    assert sequences.palier_suivant(echelle, 28) is None


def test_paliers_gif(montage: dict[str, Any]) -> None:
    paliers = montage["gif"]["paliers"]
    assert paliers[0] == {"largeur": 800, "ips": 10, "couleurs": 128}
    assert all(p["largeur"] <= 800 for p in paliers)
    assert sequences.palier_suivant(paliers, paliers[0]) == paliers[1]
    assert sequences.palier_suivant(paliers, paliers[-1]) is None
    commande = sequences.commande_gif("a.mp4", "a.gif", 800, 10, 128, 26)
    texte = " ".join(commande)
    assert "palettegen=max_colors=128:stats_mode=diff" in texte
    assert "-loop 0" in texte and "-map_metadata -1" in texte


# ---------------------------------------------------------------------------
# Habillage


def test_legende_tient(montage: dict[str, Any]) -> None:
    """La plus longue légende FR et EN tient dans 1800 px (sautée sans police)."""
    try:
        habillage.chemin_police()
    except habillage.ErreurPolice:
        pytest.skip("aucune police sur ce poste")
    for langue in ("fr", "en"):
        textes = sequences.lire_textes(langue)
        legendes = [*textes["legendes"].values(), *textes["notification"].values()]
        assert max(habillage.largeur_legende(t) for t in legendes) <= 1800
        image = habillage.legende(max(legendes, key=len))
        assert image.size == (1920, 135)


def test_affiche(tmp_path: Path) -> None:
    """Image fixe : WebP 1280×720, 250 Ko au plus, sans métadonnées, marque au centre."""
    try:
        habillage.chemin_police(True)
    except habillage.ErreurPolice:
        pytest.skip("aucune police sur ce poste")
    image = habillage.affiche(Image.new("RGB", (1920, 1080), (60, 64, 72)), 28)
    assert image.size == (1280, 720)
    png = tmp_path / "vues-fr.png"
    image.save(png)
    resultat = images_guide.convertir(png, tmp_path / "vues-fr.webp")
    donnees = (tmp_path / "vues-fr.webp").read_bytes()
    assert (resultat.largeur, resultat.hauteur) == (1280, 720)
    assert len(donnees) <= 250 * 1024
    assert not images_guide.BLOCS_METADONNEES.intersection(
        images_guide.blocs_webp(donnees)
    )
    with Image.open(tmp_path / "vues-fr.webp") as webp:
        rgb = webp.convert("RGB")
        # Le rond blanc à côté du triangle, et le fond sombre loin du centre.
        assert min(rgb.getpixel((640 - 50, 360 - 40))) > 150
        assert max(rgb.getpixel((100, 100))) < 100
    assert habillage.duree_lisible(28.4) == "0:28"
    assert habillage.duree_lisible(119) == "1:59"


def test_cadre_transparent_hors_des_ecrans(montage: dict[str, Any]) -> None:
    rects = list(habillage.rectangles("cote_a_cote", montage["mise_en_page"]).values())
    cadre = habillage.cadre(rects)
    assert cadre.getpixel((700, 400))[3] == 0  # au milieu de la tablette
    assert cadre.getpixel((40, 30))[3] == 255  # coin arrondi : couleur du fond
    assert cadre.getpixel((960, 1000))[3] == 0  # bande des légendes


def test_envelopper_garde_les_guillemets() -> None:
    lignes = habillage.envelopper("« Je m'y mets », puis « Fini ! »", 20)
    assert all(not li.startswith("»") and not li.endswith("«") for li in lignes)


# ---------------------------------------------------------------------------
# Vérification des sorties (CA5)


def _ffprobe(**champs: Any) -> dict[str, Any]:
    video = {
        "codec_type": "video",
        "codec_name": "h264",
        "pix_fmt": "yuv420p",
        "width": 1920,
        "height": 1080,
        "avg_frame_rate": "30/1",
    }
    video.update(champs.pop("video", {}))
    flux = [video, *champs.pop("autres", [])]
    return {"streams": flux, "format": {"duration": str(champs.pop("duree", 28.0))}}


def test_verifier(montage: dict[str, Any], tmp_path: Path) -> None:
    """Refuse une piste audio, un autre codec, plus de 1080 lignes, une durée ou un poids hors bornes."""
    assert verifier.controler_mp4(_ffprobe(), 2_000_000, "clip", montage) == []
    cas = {
        "audio": _ffprobe(autres=[{"codec_type": "audio", "codec_name": "aac"}]),
        "codec": _ffprobe(video={"codec_name": "hevc"}),
        "lignes": _ffprobe(video={"height": 1440}),
        "format": _ffprobe(video={"pix_fmt": "yuv444p"}),
        "duree": _ffprobe(duree=45.0),
        "ips": _ffprobe(video={"avg_frame_rate": "25/1"}),
    }
    for nom, info in cas.items():
        assert verifier.controler_mp4(info, 2_000_000, "clip", montage), nom
    assert verifier.controler_mp4(_ffprobe(), 6_000_000, "clip", montage)
    assert (
        verifier.controler_mp4(
            _ffprobe(duree=119.0), 9_000_000, "presentation", montage
        )
        == []
    )
    assert verifier.controler_mp4(_ffprobe(duree=31.0), 2_000_000, "accroche", montage)

    lignes, erreurs = verifier.verifier(
        tmp_path, "fr", montage, sonde=lambda _: _ffprobe()
    )
    assert len(lignes) == 10 + 1 + 8
    assert all("absent" in e for e in erreurs) and len(erreurs) == 19


def _gif(**options: Any) -> bytes:
    images = [Image.new("P", (64, 36), i) for i in range(3)]
    tampon = io.BytesIO()
    images[0].save(tampon, "GIF", save_all=True, append_images=images[1:], **options)
    return tampon.getvalue()


def test_controle_du_gif() -> None:
    """GIF en boucle, sans commentaire ni XMP, sous le plafond."""
    propre = _gif(loop=0, duration=100)
    assert ("extension", b"\xffNETSCAPE2.0") in verifier.blocs_gif(propre)
    assert verifier.controler_gif(propre, 5_000_000) == []
    assert verifier.controler_gif(_gif(duration=100), 5_000_000) == [
        "pas de boucle (NETSCAPE2.0 absent)"
    ]
    commente = _gif(loop=0, duration=100, comment=b"outil")
    assert "bloc de commentaire présent" in verifier.controler_gif(commente, 5_000_000)
    assert verifier.controler_gif(propre, len(propre))  # plafond atteint
    # Une extension XMP glissée après l'en-tête.
    xmp = b"!\xff\x0bXMP DataXMP\x03abc\x00"
    debut = propre.index(b"!\xff\x0bNETSCAPE2.0")
    avec_xmp = propre[:debut] + xmp + propre[debut:]
    assert any("interdites" in e for e in verifier.controler_gif(avec_xmp, 5_000_000))


# ---------------------------------------------------------------------------
# Corrections de la relecture (P4-b) : ce qui ne se voyait que sur les
# planches ou sur un autre système.

E2E = DEVELOPPEMENT / "e2e"


def test_dates_dans_la_langue_de_la_video() -> None:
    """I1 : sous Linux, Chromium prend le format des dates dans LANG et LANGUAGE.

    ``--lang`` ne suffit pas : l'échéance s'affichait en mm/jj/aaaa. Les deux
    navigateurs des prises (ordinateur et tablette, téléphone) sont lancés
    avec l'environnement de ``lancementLangue``.
    """
    navigateur = (E2E / "outils" / "navigateur.ts").read_text(encoding="utf-8")
    assert 'LANG: "fr_FR.UTF-8", LANGUAGE: "fr_FR:fr"' in navigateur
    assert 'LANG: "en_GB.UTF-8", LANGUAGE: "en_GB:en"' in navigateur
    config = (E2E / "playwright.videos.config.ts").read_text(encoding="utf-8")
    assert re.search(r"launchOptions: \{[^}]*env: LANCEMENT\.env", config)
    spec = (E2E_VIDEOS / "prises.spec.ts").read_text(encoding="utf-8")
    telephone = spec[spec.index("async function pourTelephone") :]
    telephone = telephone[: telephone.index("\n}\n")]
    assert "lancementLangue(LANGUE)" in telephone and "env," in telephone
    assert "--lang=" not in spec


def test_verification_cadree() -> None:
    """I3 : dans T5, la carte et la tirelire sont entières à l'écran.

    La prise elle-même échoue sinon (``enEntier``), au début, pendant
    l'attente et quand l'étoile arrive.
    """
    spec = (E2E_VIDEOS / "prises.spec.ts").read_text(encoding="utf-8")
    t5 = spec[spec.index('test("T5') : spec.index("async function verificationAndroid")]
    assert t5.count("enEntier(tablette.page, carteTable") == 3
    assert t5.count("enEntier(tablette.page, tirelire") == 2
    assert t5.index("scrollIntoView") < t5.index("await demarrer(")
    # Avec l'émulateur Android (complément du 11/12/2026) : mêmes contrôles
    # pendant l'attente et quand l'étoile arrive.
    android = spec[
        spec.index("async function verificationAndroid") : spec.index('test("T6')
    ]
    assert android.count("enEntier(tablette.page, carteTable") == 2
    assert android.count("enEntier(tablette.page, tirelire") == 1
    assert t5.index("verificationAndroid(") < t5.index("await demarrer(")


def test_refaire_portable() -> None:
    """M1 : refaire.sh tourne avec bash 3.2 (macOS), sans « timeout »."""
    script = (VIDEO / "refaire.sh").read_text(encoding="utf-8")
    code = "\n".join(
        ligne for ligne in script.splitlines() if not ligne.lstrip().startswith("#")
    )
    assert not re.search(r"(^|[\s;(])timeout\s", code)
    # Un tableau peut être vide : jamais "${t[@]}" seul sous « set -u ».
    for nom in re.findall(r"\$\{(\w+)\[@\]\}", code):
        assert f'${{{nom}[@]+"${{{nom}[@]}}"}}' in code, nom
        assert not re.search(rf'(?<!\+)"\$\{{{nom}\[@\]\}}"(?!\}})', code), nom


GESTE_COURT = re.compile(r"\.(?:toucher|ecrire)\(.*,\s*(\d+)\);\s*$")
SUITE_SERVEUR = re.compile(r"\bexpect\b|\battendre\(")
PAUSE = re.compile(r"\.pause\((\d+)\)")


def _gestes_trop_courts(lignes: list[str]) -> list[str]:
    """Les gestes suivis de moins de 1 s, sans attente du serveur ensuite."""
    fautes = []
    for i, ligne in enumerate(lignes):
        court = GESTE_COURT.search(ligne)
        if not court or int(court.group(1)) >= 1000:
            continue
        suite = next(
            (
                s.strip()
                for s in lignes[i + 1 :]
                if s.strip() and ".repere(" not in s and not s.strip().startswith("//")
            ),
            "",
        )
        pause = PAUSE.search(suite)
        if not (SUITE_SERVEUR.search(suite) or (pause and int(pause.group(1)) >= 1000)):
            fautes.append(f"{i + 1} : {ligne.strip()}")
    return fautes


def test_pause_apres_chaque_geste() -> None:
    """M3 et CA3 : au moins 1 s après chaque geste.

    Une pause plus courte n'est permise que si l'instruction suivante attend
    le serveur (``expect``, ``attendre``) ou est elle-même une pause d'au
    moins 1 s (les repères ne comptent pas).
    """
    lignes = (E2E_VIDEOS / "prises.spec.ts").read_text(encoding="utf-8").splitlines()
    assert _gestes_trop_courts(lignes) == []


def test_pause_apres_chaque_geste_refuse_un_geste_trop_court() -> None:
    """Le contrôle voit un toucher trop court suivi d'un autre geste."""
    lignes = [
        "  await gestes.toucher(jour, 600);",
        "  await gestes.toucher(puce, 1000);",
        "  await gestes.toucher(valider, 300);",
        '  gestes.repere("valide");',
        '  await attendre("validé", () => statutDe("table"), (s) => s === "fait");',
        "  await gestes.toucher(retour, 300);",
        "  await gestes.pause(3000);",
    ]
    assert _gestes_trop_courts(lignes) == ["1 : await gestes.toucher(jour, 600);"]


def test_typescript_effacable() -> None:
    """M4 : pas de propriété déclarée dans les paramètres d'un constructeur.

    Node lance les .ts en retirant les types (« strip-only ») : cette syntaxe
    y est refusée (ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX).
    """
    fautes = []
    for chemin in sorted(E2E.rglob("*.ts")):
        if "node_modules" in chemin.parts:
            continue
        texte = chemin.read_text(encoding="utf-8")
        for parametres in re.findall(r"constructor\(([^)]*)\)", texte):
            if re.search(
                r"\b(readonly|private|public|protected)\s+\w+\s*:", parametres
            ):
                fautes.append(chemin.relative_to(E2E).as_posix())
    assert fautes == []


def test_affiche_des_vues_hors_du_glisser(montage: dict[str, Any]) -> None:
    """M6 : le rond « lecture », au centre, ne couvre pas la carte glissée."""
    affiche = montage["clips"]["vues"]["affiche"]
    assert affiche["a_repere"] not in {"glisser", "depose"}
