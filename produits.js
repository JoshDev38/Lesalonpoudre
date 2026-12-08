/* Fichier partagé par la page d'accueil et la page Mon panier */

/* =====================================================================
   VOS COLLECTIONS ET VOS PRODUITS
   Pour ajouter un produit : copiez un bloc { ... }, collez-le à la suite
   et changez les textes. Pour retirer un produit : supprimez son bloc.
   "collection" doit reprendre exactement un nom de la liste COLLECTIONS.
   Une collection sans produit affiche « Bientôt disponible ».
   "id" : un nom court et unique, sans espace ni accent (sert au panier).
   "prix" : écrivez un nombre avec un point, par exemple 12.90
   "enStock" : true si le produit est disponible, false s'il est épuisé.
   "alt" : description de la photo (lue par les personnes malvoyantes et par Google).
   "photos" (facultatif) : plusieurs photos visibles dans l'agrandissement (couverture, dos…).
   ===================================================================== */

/* Délai d'expédition affiché sur chaque produit (à confirmer) */
const DELAI_EXPEDITION = "Expédition sous 48 à 72 h ouvrées";
const COLLECTIONS = [
  { nom: "Carnets",          photo: "images/collection-1.webp" },
  { nom: "Papeterie",        photo: "images/collection-2.webp" },
  { nom: "Accessoires",      photo: "images/collection-3.webp" },
  { nom: "Coffrets cadeaux", photo: "images/collection-4.webp" },
];

const PRODUITS = [
  {
    id: "carnet-recettes",
    nom: "Carnet de recettes",
    collection: "Carnets",
    description: "Des pages prêtes à remplir pour noter et transmettre vos recettes préférées.",
    prix: "24.90",
    photo: "images/carnet-recettes.webp?v=5",
    alt: "Carnet de recettes « Mes Recettes – Instants Poudrés », couverture rigide rose et bleu ciel illustrée de pivoines, d’un service à thé et d’un batteur",
    photos: [
      { nom: "Couverture", src: "images/carnet-recettes.webp?v=5", alt: "Couverture du carnet de recettes « Mes Recettes – Instants Poudrés », rose et bleu ciel, illustrée de pivoines, d’un service à thé et d’un batteur" },
      { nom: "Dos", src: "images/carnet-recettes-dos.webp?v=5", alt: "Dos du carnet de recettes : pivoines, présentoir à gâteaux, batteur et livre de recettes ouvert, sur fond rose et bordure bleu-gris" },
    ],
    enStock: true,
  },
  {
    id: "carnet-budget",
    nom: "Carnet de budget",
    collection: "Carnets",
    description: "Pour suivre vos dépenses, vos économies et vos objectifs, mois après mois.",
    prix: "22.90",
    photo: "images/produit-4.webp",
    enStock: true,
  },
  {
    id: "bloc-notes",
    nom: "Bloc-notes",
    collection: "Papeterie",
    description: "Pour les listes, les idées et les petits mots du quotidien.",
    prix: "12.90",
    photo: "images/produit-2.webp",
    enStock: true,
  },
];
/* ===================== fin de la partie à modifier ===================== */
