/**
 * Lot P3-f (analyse 3.11) : jeu de données anglais de la démonstration.
 * Les données de la famille (titres, projets, groupes, motifs…) sont saisies
 * par les parents : le panneau ne les traduit pas. Pour les captures et la
 * démonstration en anglais, le faux serveur part donc d'une copie traduite,
 * avec les titres des maquettes EN quand elles en ont. Les prénoms, eux, ne
 * se traduisent pas : ce sont les prénoms d'exemple du projet (Claire, Marc,
 * Léa, Tom, Inès, Mamie), en français comme en anglais.
 */

/** Texte français de la démonstration → texte anglais. */
export const TRADUCTIONS_DEMO: Readonly<Record<string, string>> = {
  // Projets et groupes.
  Quotidien: "Daily",
  Maison: "Home",
  Vacances: "Holidays",
  École: "School",
  Enfants: "Kids",
  "Tout le monde": "Everyone",
  "Les grands": "The older ones",
  "Chorale du mercredi": "Wednesday choir",
  // Comptes.
  "Tablette cuisine": "Kitchen tablet",
  Invités: "Guests",
  // Tickets (maquettes VueGlobaleEN, MobileEN, VueEnfantsEN, FicheTicketEN).
  "Soirée jeux de société le vendredi": "Board game night on Fridays",
  "Construire une cabane au fond du jardin": "Build a den at the bottom of the garden",
  "Réserver le gîte en Bretagne": "Book the cottage in Brittany",
  "Étendre le linge": "Hang out the washing",
  "Ranger la chambre": "Tidy the bedroom",
  "Nourrir le chat": "Feed the cat",
  "Choisir son seau et sa pelle": "Pick a bucket and spade",
  "Arroser les plantes": "Water the plants",
  "Repeindre le portail": "Repaint the gate",
  "Liste des fournitures pour janvier": "School supplies list for January",
  "Rendre le livre à la médiathèque": "Return the library book",
  "Trier les jouets pour le vide-grenier": "Sort toys for the car boot sale",
  "Comparer les billets de train": "Compare train tickets",
  "Souscrire l’assurance annulation": "Take out cancellation insurance",
  "Prendre rendez-vous chez le dentiste pour Inès": "Book a dentist appointment for Inès",
  "Exposé sur les volcans": "Volcano presentation",
  "Réparer la fuite du lavabo": "Fix the leaking sink",
  "Appeler le chauffagiste": "Call the heating engineer",
  "Passeport de Léa": "Léa's passport",
  "Mettre la table": "Set the table",
  // P3-g.
  "Vider le lave-vaisselle": "Empty the dishwasher",
  "Plier les serviettes": "Fold the towels",
  "Il manque celles de la salle de bain.": "The bathroom ones are missing.",
  "Jouer du piano 10 minutes": "Play the piano for 10 minutes",
  "Rendre les DVD à la médiathèque": "Return the DVDs to the library",
  "Nourrir le chat ce matin": "Feed the cat this morning",
  "Se brosser les dents": "Brush your teeth",
  "Ranger les couverts": "Put the forks and spoons away",
  "Ranger son linge": "Tidy away laundry",
  "Préparer les jeux pour la route": "Pack games for the drive",
  "Choisir le film du vendredi": "Pick the Friday film",
  // P3-h : envies proposées par les parents.
  "Une histoire en plus ce soir": "An extra story tonight",
  "Choisir le dessert": "Choose dessert",
  "Choisir le goûter": "Choose the afternoon snack",
  "Pizza maison le samedi": "Homemade pizza on Saturday",
  "Un quart d'heure de jeu vidéo": "Fifteen minutes of video games",
  "Sortie au parc avec papa ou maman": "A trip to the park with Mum or Dad",
  "Commander les chaussures de foot": "Order football boots",
  "Changer l’ampoule du garage": "Change the garage light bulb",
  "Poser les congés d’été": "Book summer leave",
  "Ranger le grenier": "Tidy the attic",
  "Trier les jouets": "Sort the toys",
  // Modèles et tâches récurrentes.
  "Préparer le cartable": "Pack the school bag",
  "Ranger les courses": "Put the shopping away",
  "Changer les draps": "Change the sheets",
  "Nourrir le poisson": "Feed the fish",
  "Fermer les volets": "Close the shutters",
  "Vider le compost": "Empty the compost",
  "Réviser le piano": "Practise the piano",
  "Sortir les poubelles": "Take the bins out",
  // Descriptions, motifs, étiquettes.
  "Le bac jaune aussi.": "The recycling bin too.",
  "Comparer deux ou trois gîtes près de la mer.\nAcompte de 30 %.":
    "Compare two or three cottages near the sea.\n30% deposit.",
  "Le linge plié est sur ton lit : range-le dans ton armoire.":
    "Your folded laundry is on your bed: put it away in your wardrobe.",
  "Le joint sous le lavabo de la **salle de bain** fuit.\n\n- [x] Couper l'arrivée d'eau\n- [ ] Acheter un joint\n\nTuto : https://www.home-assistant.io":
    "The seal under the **bathroom** sink is leaking.\n\n- [x] Turn off the water\n- [ ] Buy a seal\n\nHow-to: https://www.home-assistant.io",
  "Devis promis pour lundi": "Quote promised for Monday",
  "Elle rouvre le 2 déc.": "It reopens on 2 Dec",
  "Plombier le 4 déc.": "Plumber on 4 Dec",
  "RDV mairie le 12 déc.": "Town hall appt on 12 Dec",
  plomberie: "plumbing",
  "salle de bain": "bathroom",
  "été 2027": "summer 2027",
  anniversaire: "birthday",
};

/** Copie profonde où chaque texte connu est remplacé par sa traduction. */
export function enAnglais<T>(valeur: T): T {
  if (typeof valeur === "string") return (TRADUCTIONS_DEMO[valeur] ?? valeur) as T;
  if (Array.isArray(valeur)) return valeur.map((v) => enAnglais(v)) as T;
  if (valeur && typeof valeur === "object") {
    return Object.fromEntries(Object.entries(valeur).map(([cle, v]) => [cle, enAnglais(v)])) as T;
  }
  return valeur;
}

export function enAnglaisSi<T>(anglais: boolean, valeur: T): T {
  return anglais ? enAnglais(valeur) : valeur;
}
