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
   "titre", "presentation", "titreListe", "caracteristiques", "conclusion" (facultatifs) :
     le descriptif complet affiché dans l'agrandissement du produit.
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
    description: "Un carnet à couverture rigide pour écrire, garder et transmettre jusqu’à 100 de vos recettes préférées.",
    titre: "Mes Recettes – Instants Poudrés",
    presentation: [
      "Il y a des recettes qui racontent une histoire : celle d’une grand-mère, d’un dimanche en famille, d’un gâteau d’anniversaire. Ce carnet a été imaginé pour les recueillir et les garder belles au fil des années.",
      "Sa couverture rigide, illustrée de pivoines, d’un service à thé et de douceurs pâtissières, en fait un objet à garder précieusement… ou à offrir.",
    ],
    caracteristiques: [
      "100 recettes à compléter, chacune sur une double page",
      "Espaces prévus pour les ingrédients et les temps de préparation, de cuisson et de repos",
      "204 pages en papier épais de 100 g",
      "Livre relié, couverture rigide brillante",
      "Grand format 20,96 × 27,94 cm, pour écrire confortablement",
    ],
    conclusion: "Un cadeau à offrir aujourd’hui, et un souvenir à transmettre demain.",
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
    description: "Un carnet de budget élégant et pratique pour planifier, suivre et faire le point sur vos finances pendant 24 mois.",
    titre: "Mon Budget Mensuel – 24 mois de suivi budgétaire",
    presentation: [
      "Prenez le contrôle de vos finances grâce à ce carnet de budget élégant et pratique, conçu pour vous accompagner pendant 24 mois.",
      "Que vous souhaitiez mieux gérer votre budget, économiser pour un projet ou simplement suivre vos dépenses au quotidien, ce carnet vous offre une méthode claire et facile à utiliser pour planifier vos revenus et votre épargne, suivre vos dépenses fixes et variables, calculer votre reste à vivre et mieux maîtriser votre budget mois après mois.",
    ],
    titreListe: "À l’intérieur",
    caracteristiques: [
      "24 pages de budget mensuel pour planifier vos revenus, votre épargne et vos dépenses",
      "48 pages de suivi des dépenses pour noter chaque achat et garder une vision précise de votre budget",
      "24 pages de bilan mensuel pour faire le point sur vos finances et suivre votre progression",
      "Une page explicative pour prendre en main le carnet en quelques minutes",
      "122 pages au total",
    ],
    conclusion: "Un compagnon idéal pour organiser vos finances personnelles, préparer vos projets et adopter de bonnes habitudes de gestion, le tout dans un univers élégant signé Le Salon Poudré – Maison Cassie.",
    prix: "22.90",
    photo: "images/produit-4.webp",
    enStock: true,
  },
  {
    id: "bloc-notes",
    nom: "Bloc-notes vert menthe et rose",
    collection: "Les Blocs-notes",
    description: "Un bloc-notes A5 à spirale, aux pages entièrement blanches, pour vos idées, vos listes et vos petites inspirations du quotidien.",
    titre: "Parce que chaque pensée mérite un joli écrin…",
    presentation: [
      "Laissez-vous séduire par une collection de blocs-notes à l’élégance intemporelle, inspirée du charme et du raffinement de la Régence anglaise.",
      "Pensés pour accompagner vos journées, recueillir vos idées, vos pensées, vos listes ou encore vos petites inspirations du quotidien, ces blocs-notes mêlent délicatesse florale, romantisme et élégance vintage.",
      "Leurs pages entièrement blanches vous offrent une liberté d’écriture absolue, tandis que leurs couvertures soigneusement imaginées apportent une touche de raffinement à votre quotidien.",
    ],
    caracteristiques: [
      "Format A5 : 14,8 × 21 cm",
      "120 pages intérieures (60 feuilles)",
      "Pages blanches, sans lignes ni quadrillage",
      "Papier blanc de 100 g/m²",
      "Reliure à spirale métallique",
      "Couverture personnalisée à l’univers vintage romantique",
      "Finition mate",
    ],
    conclusion: "Un joli compagnon à s’offrir ou à offrir, pour transformer chaque instant d’écriture en un véritable moment de douceur.",
    prix: "12.90",
    photo: "images/produit-2.webp",
    enStock: true,
  },
];
/* ===================== fin de la partie à modifier ===================== */
