/* Paiement Stripe : crée la page de paiement sécurisée de Stripe pour le panier.
   Les prix et les frais de livraison sont relus ici dans produits.js :
   on ne fait jamais confiance aux montants envoyés par le navigateur.
   La clé secrète Stripe se range dans Vercel (variable STRIPE_SECRET_KEY),
   jamais dans le code. */

const { PRODUITS, LIVRAISON, tranchePanier } = require("../produits.js");

const MAX_PAR_ARTICLE = 20;

function centimes(prix) {
  const n = parseFloat(String(prix).replace(",", "."));
  return isFinite(n) && n > 0 ? Math.round(n * 100) : null;
}

/* Le paiement est ouvert si une clé existe. Une clé de test (sk_test_ ou rk_test_)
   ne fonctionne jamais sur le site public, pour éviter les fausses commandes. */
function etatPaiement() {
  const cle = process.env.STRIPE_SECRET_KEY || "";
  if (!cle) return { ouvert: false };
  const test = /^(sk|rk)_test_/.test(cle);
  if (test && process.env.VERCEL_ENV === "production") return { ouvert: false };
  return { ouvert: true, test };
}

/* Transforme { a: { b: 1 } } en a[b]=1, le format attendu par Stripe */
function encoder(obj, prefixe, sortie = []) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const cle = prefixe ? `${prefixe}[${k}]` : k;
    if (typeof v === "object") encoder(v, cle, sortie);
    else sortie.push(encodeURIComponent(cle) + "=" + encodeURIComponent(v));
  }
  return sortie.join("&");
}

function erreur(res, code, message) {
  res.status(code).json({ erreur: message });
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const etat = etatPaiement();

  if (req.method === "GET") return res.status(200).json({ ouvert: etat.ouvert, test: !!etat.test });
  if (req.method !== "POST") return erreur(res, 405, "Méthode non acceptée.");
  if (!etat.ouvert) return erreur(res, 503, "Le paiement en ligne n'est pas encore ouvert.");

  let corps = req.body;
  if (typeof corps === "string") { try { corps = JSON.parse(corps); } catch (e) { corps = null; } }
  if (!corps || typeof corps !== "object") return erreur(res, 400, "Demande illisible.");

  /* Panier : seulement des produits connus, en stock, en quantités raisonnables */
  const panier = {};
  const lignes = [];
  for (const [id, qteBrute] of Object.entries(corps.panier || {})) {
    const qte = Number(qteBrute);
    if (!Number.isInteger(qte) || qte < 1) continue;
    const p = PRODUITS.find(x => x.id === id);
    if (!p) return erreur(res, 400, "Un article de votre panier n'existe plus. Merci de le retirer.");
    if (!p.enStock) return erreur(res, 409, `« ${p.nom} » est épuisé pour le moment. Merci de le retirer du panier.`);
    if (qte > MAX_PAR_ARTICLE) return erreur(res, 400, `Pour plus de ${MAX_PAR_ARTICLE} exemplaires d'un même article, écrivez-nous.`);
    const montant = centimes(p.prix);
    if (montant === null) return erreur(res, 500, `Le prix de « ${p.nom} » n'est pas encore défini.`);
    panier[id] = qte;
    lignes.push({ price_data: { currency: "eur", unit_amount: montant, product_data: { name: p.nom } }, quantity: qte });
  }
  if (!lignes.length) return erreur(res, 400, "Votre panier est vide.");

  /* Livraison choisie dans le panier */
  const zone = Object.prototype.hasOwnProperty.call(LIVRAISON, corps.pays) ? LIVRAISON[corps.pays] : null;
  const mode = zone && zone.modes.find(m => m.id === corps.mode);
  if (!mode) return erreur(res, 400, "Merci de choisir un pays et un mode de livraison.");
  const tranche = tranchePanier(panier);
  if (!tranche) return erreur(res, 400, "Votre commande dépasse 2 kg : écrivez-nous pour connaître les frais de livraison.");
  const tarif = mode.tarifs[tranche];
  const fraisPort = centimes(tarif.prix);
  if (fraisPort === null) return erreur(res, 500, "Les frais de ce mode de livraison ne sont pas définis.");

  const origine = "https://" + (req.headers["x-forwarded-host"] || req.headers.host);
  const session = {
    mode: "payment",
    locale: "fr",
    line_items: lignes,
    shipping_address_collection: { allowed_countries: [corps.pays] },
    shipping_options: [{
      shipping_rate_data: {
        type: "fixed_amount",
        display_name: `${mode.nom} (${tarif.transporteur})`,
        fixed_amount: { amount: fraisPort, currency: "eur" },
        metadata: { mode: mode.id, transporteur: tarif.transporteur },
      },
    }],
    phone_number_collection: { enabled: true },
    billing_address_collection: "auto",
    metadata: { pays: corps.pays, mode: mode.id, transporteur: tarif.transporteur, tranche },
    payment_intent_data: { description: "Commande Le Salon Poudré" },
    success_url: origine + "/merci.html?commande={CHECKOUT_SESSION_ID}",
    cancel_url: origine + "/panier.html",
  };
  if (mode.relais) {
    session.custom_fields = [{
      key: "point_relais",
      type: "text",
      label: { type: "custom", custom: "Point relais choisi (nom et ville)" },
      text: { maximum_length: 255 },
    }];
    session.custom_text = {
      shipping_address: { message: "Indiquez votre adresse : elle sert à trouver un autre point relais proche si celui que vous avez choisi n'est pas disponible." },
    };
  }

  try {
    const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + process.env.STRIPE_SECRET_KEY,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: encoder(session),
    });
    const donnees = await r.json();
    if (!r.ok || !donnees.url) {
      console.error("Stripe a refusé la demande :", donnees && donnees.error);
      return erreur(res, 502, "Le paiement n'a pas pu démarrer. Merci de réessayer dans un instant.");
    }
    return res.status(200).json({ url: donnees.url });
  } catch (e) {
    console.error("Stripe injoignable :", e);
    return erreur(res, 502, "Le paiement n'a pas pu démarrer. Merci de réessayer dans un instant.");
  }
};
