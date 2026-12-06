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
    photo: "images/produit-1.webp",
    enStock: true,
    lourd: true, // seul, il passe déjà dans la tranche de 1 à 2 kg
    lien: "[LIEN TIKTOK SHOP]", // fiche du produit sur TikTok Shop
  },
  {
    id: "carnet-budget",
    nom: "Carnet de budget",
    collection: "Carnets",
    description: "Pour suivre vos dépenses, vos économies et vos objectifs, mois après mois.",
    prix: "22.90",
    photo: "images/produit-4.webp",
    enStock: true,
    lien: "[LIEN TIKTOK SHOP]", // fiche du produit sur TikTok Shop
  },
  {
    id: "bloc-notes",
    nom: "Bloc-notes",
    collection: "Papeterie",
    description: "Pour les listes, les idées et les petits mots du quotidien.",
    prix: "12.90",
    photo: "images/produit-2.webp",
    enStock: true,
    lien: "[LIEN TIKTOK SHOP]", // fiche du produit sur TikTok Shop
  },
];

/* =====================================================================
   FRAIS DE LIVRAISON (les mêmes que sur la page Livraison et retours)
   "petit" : colis jusqu'à 1 kg ; "grand" : colis de 1 à 2 kg.
   Un colis est « petit » seulement s'il contient un seul article
   et que cet article n'est pas marqué lourd: true ci-dessus.
   ===================================================================== */
const LIVRAISON = {
  FR: {
    pays: "France métropolitaine",
    modes: [
      { id: "chronopost-relais", nom: "Point relais Chronopost Shop2Shop", relais: true,  petit: "6.30",  grand: "9.10",  delai: "2 à 4 jours ouvrés après expédition" },
      { id: "mondial-relay",     nom: "Point relais Mondial Relay",        relais: true,  petit: "6.99",  grand: "9.30",  delai: "3 à 5 jours ouvrés après expédition" },
      { id: "colissimo",         nom: "À domicile avec Colissimo",         relais: false, petit: "11.90", grand: "13.90", delai: "environ 2 jours ouvrés après expédition" },
    ],
  },
  BE: {
    pays: "Belgique",
    modes: [
      { id: "mondial-relay", nom: "Point relais Mondial Relay", relais: true, petit: "7.70", grand: "9.70", delai: "environ 3 jours ouvrés après expédition" },
    ],
  },
  LU: {
    pays: "Luxembourg",
    modes: [
      { id: "mondial-relay", nom: "Point relais Mondial Relay", relais: true, petit: "7.70", grand: "9.70", delai: "environ 3 jours ouvrés après expédition" },
    ],
  },
};
/* ===================== fin de la partie à modifier ===================== */

/* Tranche de poids du colis pour un panier { id: quantité } */
function tranchePanier(panier) {
  let n = 0, lourd = false;
  for (const [id, qte] of Object.entries(panier)) {
    const p = PRODUITS.find(x => x.id === id);
    if (!p || !(qte > 0)) continue;
    n += qte;
    if (p.lourd) lourd = true;
  }
  return n === 1 && !lourd ? "petit" : "grand";
}

/* Permet au paiement (api/checkout.js) de relire ces mêmes données */
if (typeof module !== "undefined") module.exports = { PRODUITS, LIVRAISON, tranchePanier };
