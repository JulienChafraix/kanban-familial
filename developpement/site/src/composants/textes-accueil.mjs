/**
 * Textes et liens de l'accueil, en français et en anglais, avec les mêmes clés
 * (vérifié par test/preparation.test.mjs). Glossaire : brief-P3-f.md.
 *
 * `lien` désigne un fichier du dépôt, avec son ancre : la préparation le
 * traduit en adresse du site, comme dans les guides. Une ancre renommée arrête
 * donc la construction.
 */
const modes = (langue) => (id) => `docs/modes-operatoires/${langue}/${id}.md`;
const fr = modes("fr");
const en = modes("en");

export const TEXTES_ACCUEIL = {
  fr: {
    titre: "Les tâches de la maison, sous les yeux de toute la famille",
    phrase:
      "Un tableau partagé dans Home Assistant : la tablette au mur pour les enfants, le téléphone pour les parents.",
    installer: { texte: "Installer", lien: "docs/guide/guide-utilisateur.md#2-linstallation" },
    voir: "Voir la vidéo",
    tablette: "La tablette murale : les tâches de Léa, ses étoiles et les tâches à prendre",
    telephone: "Le téléphone d'un parent : la colonne En cours",
    // Pas de légende : les captures montrent déjà l'interface de cette langue.
    legende: null,
    debut: "Par où commencer ?",
    chemins: [
      {
        avatar: "ours",
        titre: "J'installe le Kanban",
        texte: "Depuis le Marketplace de Home Assistant, puis les membres et les projets.",
        liens: [
          { texte: "Installer l'intégration", lien: "docs/guide/guide-utilisateur.md#2-linstallation" },
          { texte: "Faire le premier réglage", lien: fr("parents-01-premier-reglage") },
          { texte: "Préparer la tablette des enfants", lien: fr("parents-05-tablette") },
        ],
      },
      {
        avatar: "koala",
        titre: "Je m'en sers tous les jours",
        texte: "Chaque geste en vidéo courte, avec les mêmes étapes en images.",
        liens: [
          { texte: "Créer un ticket", lien: fr("parents-02-creer-un-ticket") },
          { texte: "Programmer une tâche récurrente", lien: fr("parents-03-tache-recurrente") },
          { texte: "Valider idées et coups de main", lien: fr("parents-06-valider") },
        ],
      },
      {
        avatar: "renard",
        titre: "Je le montre aux enfants",
        texte: "Des phrases simples, et une fiche à imprimer près de la tablette.",
        liens: [
          { texte: "Dire qui tu es", lien: fr("enfants-01-qui-es-tu") },
          { texte: "Prendre une tâche et la finir", lien: fr("enfants-02-prendre-une-tache") },
          { texte: "Mes étoiles et mes envies", lien: fr("enfants-04-mes-etoiles") },
        ],
      },
    ],
    clipsTitre: "En moins de 40 secondes",
    clipsToutes: "Toutes les vidéos",
    clips: [
      { id: "clip-vues", texte: "Le tableau et ses vues" },
      { id: "clip-tablette", texte: "La tablette des enfants" },
      { id: "clip-envies", texte: "Les étoiles et les envies" },
      { id: "clip-taches-recurrentes", texte: "Les tâches récurrentes" },
    ],
    donneesTitre: "Vos données restent chez vous",
    donnees:
      "Tout est enregistré dans votre Home Assistant. Seules les notifications passent par l'application Companion. Si vous branchez un assistant d'IA, il envoie à son fournisseur ce qu'il lit pour vous répondre.",
    donneesLien: {
      texte: "Ce qui part, ce qui ne part jamais",
      lien: "docs/guide/assistants.md#8-sécurité-et-vie-privée",
    },
    prerequisTitre: "Ce qu'il faut",
    prerequis: [
      "Home Assistant 2026.11 ou plus récent",
      "Un compte GitHub, pour le Marketplace",
      "Un compte Home Assistant par parent, aucun pour les enfants",
    ],
    pied: [
      {
        texte: "Dépannage",
        lien: "docs/guide/guide-utilisateur.md#9-les-droits-la-faq-et-le-dépannage",
      },
      { texte: "Journal des versions", lien: "CHANGELOG.md" },
      { texte: "Signaler un problème", lien: "https://github.com/JulienChafraix/kanban-familial/issues" },
      { texte: "Licence MIT", lien: "LICENSE" },
    ],
    famille: "Les prénoms et les tâches des images sont ceux d'une famille fictive.",
  },
  en: {
    titre: "The household's tasks, where the whole family can see them",
    phrase: "A shared board in Home Assistant: the tablet on the wall for the kids, the phone for the parents.",
    installer: { texte: "Install", lien: "docs/guide/user-guide.md#2-installation" },
    voir: "Watch the video",
    tablette: "The wall tablet: Léa's tasks, her stars and the tasks up for grabs",
    telephone: "A parent's phone: the In progress column",
    legende: "The Kanban speaks English and French. These screenshots show the French interface.",
    debut: "Where to start?",
    chemins: [
      {
        avatar: "ours",
        titre: "I'm installing the Kanban",
        texte: "From the Home Assistant Marketplace, then the members and the projects.",
        liens: [
          { texte: "Install the integration", lien: "docs/guide/user-guide.md#2-installation" },
          { texte: "Do the first set-up", lien: en("parents-01-premier-reglage") },
          { texte: "Set up the children's tablet", lien: en("parents-05-tablette") },
        ],
      },
      {
        avatar: "koala",
        titre: "I use it every day",
        texte: "Each task in a short video, with the same steps in pictures.",
        liens: [
          { texte: "Create a task", lien: en("parents-02-creer-un-ticket") },
          { texte: "Schedule a recurring task", lien: en("parents-03-tache-recurrente") },
          { texte: "Approve ideas and helping hands", lien: en("parents-06-valider") },
        ],
      },
      {
        avatar: "renard",
        titre: "I'm showing it to the kids",
        texte: "Simple sentences, and a sheet to print and keep near the tablet.",
        liens: [
          { texte: "Say who you are", lien: en("enfants-01-qui-es-tu") },
          { texte: "Take a task and finish it", lien: en("enfants-02-prendre-une-tache") },
          { texte: "My stars and my wishes", lien: en("enfants-04-mes-etoiles") },
        ],
      },
    ],
    clipsTitre: "In under 40 seconds",
    clipsToutes: "All the videos",
    clips: [
      { id: "clip-vues", texte: "The board and its views" },
      { id: "clip-tablette", texte: "The kids' tablet" },
      { id: "clip-envies", texte: "Stars and wishes" },
      { id: "clip-taches-recurrentes", texte: "Recurring tasks" },
    ],
    donneesTitre: "Your data stays at home",
    donnees:
      "Everything is stored in your Home Assistant. Only notifications go through the Companion app. If you connect an AI assistant, it sends its provider what it reads to answer you.",
    donneesLien: {
      texte: "What leaves, what never does",
      lien: "docs/guide/assistants-en.md#8-security-and-privacy",
    },
    prerequisTitre: "What you need",
    prerequis: [
      "Home Assistant 2026.11 or later",
      "A GitHub account, for the Marketplace",
      "One Home Assistant account per parent, none for the children",
    ],
    pied: [
      {
        texte: "Troubleshooting",
        lien: "docs/guide/user-guide.md#9-permissions-faq-and-troubleshooting",
      },
      { texte: "Changelog (in French)", lien: "CHANGELOG.md" },
      { texte: "Report a problem", lien: "https://github.com/JulienChafraix/kanban-familial/issues" },
      { texte: "MIT licence", lien: "LICENSE" },
    ],
    famille: "The names and tasks in the pictures belong to a fictional family.",
  },
};

/** Les images de l'accueil, dans le dépôt. */
export const IMAGES_ACCUEIL = {
  tablette: "docs/guide/images/01-02-tablette-carte.webp",
  telephone: "docs/guide/images/01-03-telephone-mes-taches.webp",
  avatar: (nom) => `conception/maquettes/avatars/${nom}.svg`,
  icone: "developpement/custom_components/kanban_familial/brand/icon.png",
};
