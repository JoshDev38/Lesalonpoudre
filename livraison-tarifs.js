/* Tarifs de livraison : utilisés par la page Mon panier ET par le serveur de paiement.
   Si vous changez un prix ici, changez-le aussi sur la page livraison.html.
   Chaque ligne : [poids maximum du colis en grammes, prix en euros, transporteur]. */

const TARIFS_LIVRAISON = {
  FR: {
    relais:   [[500, 4.50, "Mondial Relay"], [1000, 4.99, "Mondial Relay"], [2000, 6.90, "Mondial Relay"]],
    domicile: [[500, 7.90, "Mondial Relay"], [1000, 8.90, "Mondial Relay"], [2000, 10.90, "Mondial Relay"]],
  },
  BE: {
    relais:   [[500, 4.99, "Mondial Relay"], [1000, 5.90, "Chronopost"], [2000, 6.50, "Chronopost"]],
  },
  LU: {
    relais:   [[500, 4.99, "Mondial Relay"], [1000, 6.10, "Mondial Relay"], [2000, 9.90, "Mondial Relay"]],
  },
};

const PAYS_LIVRAISON = { FR: "France métropolitaine", BE: "Belgique", LU: "Luxembourg" };
const MODES_LIVRAISON = { relais: "Point relais", domicile: "À domicile" };

/* Emballage : carton 125 g, papier de soie 4 g, protège-coins 6 g,
   papier kraft 25 g pour un seul carnet, aucun pour deux carnets ou plus, 64 g s'il n'y a que des blocs-notes. */
const POIDS_EMBALLAGE = 135;

/* lignes : [{ produit, qte }] -> poids du colis en grammes */
function poidsColis(lignes) {
  let poids = POIDS_EMBALLAGE, grands = 0, articles = 0;
  for (const { produit, qte } of lignes) {
    poids += (Number(produit.poids) || 0) * qte;
    articles += qte;
    if (produit.grandFormat) grands += qte;
  }
  if (!articles) return 0;
  if (grands === 0) poids += 64;
  else if (grands === 1) poids += 25;
  return poids;
}

/* -> { prix, transporteur } ou null si la combinaison n'existe pas (pays, mode ou colis de plus de 2 kg) */
function fraisLivraison(pays, mode, poids) {
  const grille = TARIFS_LIVRAISON[pays] && TARIFS_LIVRAISON[pays][mode];
  if (!grille) return null;
  const ligne = grille.find(([max]) => poids <= max);
  return ligne ? { prix: ligne[1], transporteur: ligne[2] } : null;
}

if (typeof module !== "undefined") module.exports = { TARIFS_LIVRAISON, PAYS_LIVRAISON, MODES_LIVRAISON, poidsColis, fraisLivraison };
