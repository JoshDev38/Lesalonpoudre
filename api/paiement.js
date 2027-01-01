/*
  Paiement : reçoit le panier depuis panier.html, recalcule les prix et les frais de port
  à partir de produits.js et livraison-tarifs.js (on ne fait jamais confiance aux prix
  envoyés par le navigateur), puis ouvre une page de paiement Stripe.
*/
const { PRODUITS } = require("../produits.js");
const { TARIFS_LIVRAISON, PAYS_LIVRAISON, MODES_LIVRAISON, poidsColis, fraisLivraison } = require("../livraison-tarifs.js");
const { stripe, origine } = require("./_commun.js");

const propre = (v, max) => String(v == null ? "" : v).replace(/[\r\n]+/g, " ").trim().slice(0, max);

module.exports = async (req, res) => {
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ ok: false }); }

  let d = req.body || {};
  if (typeof d === "string") { try { d = JSON.parse(d); } catch { d = {}; } }

  const pays = Object.keys(PAYS_LIVRAISON).includes(d.pays) ? d.pays : null;
  const mode = Object.keys(MODES_LIVRAISON).includes(d.mode) ? d.mode : null;
  if (!pays || !mode || !TARIFS_LIVRAISON[pays][mode]) return res.status(400).json({ ok: false, erreur: "livraison" });
  if (d.cgv !== true) return res.status(400).json({ ok: false, erreur: "cgv" });

  // Panier : { id: quantité }
  const lignes = [];
  for (const [id, q] of Object.entries(d.panier || {})) {
    const produit = PRODUITS.find(p => p.id === id);
    const qte = Math.floor(Number(q));
    if (!produit || !(qte > 0)) continue;
    if (qte > 10) return res.status(400).json({ ok: false, erreur: "quantite" });
    if (!produit.enStock) return res.status(400).json({ ok: false, erreur: "stock", produit: produit.nom });
    const prix = Math.round(parseFloat(String(produit.prix).replace(",", ".")) * 100);
    if (!(prix > 0)) return res.status(400).json({ ok: false, erreur: "prix" });
    lignes.push({ produit, qte, prix });
  }
  if (!lignes.length) return res.status(400).json({ ok: false, erreur: "vide" });

  const poids = poidsColis(lignes);
  const frais = fraisLivraison(pays, mode, poids);
  if (!frais) return res.status(400).json({ ok: false, erreur: "poids" });

  // Point relais choisi sur la carte (sera rempli quand la carte Boxtal sera branchée)
  const r = d.relais || {};
  // Une fois Boxtal branché, le point relais est obligatoire et doit être du bon réseau
  if (mode === "relais" && process.env.BOXTAL_ACCESS_KEY && (!r.id || r.reseau !== frais.transporteur)) {
    return res.status(400).json({ ok: false, erreur: "relais" });
  }
  const relais = mode === "relais" && r.id ? {
    relais_id: propre(r.id, 40), relais_nom: propre(r.nom, 120),
    relais_adresse: propre([r.adresse, [r.cp, r.ville].filter(Boolean).join(" ")].filter(Boolean).join(", "), 300),
  } : {};

  const infos = {
    pays, mode, transporteur: frais.transporteur, poids_g: String(poids),
    articles: propre(lignes.map(l => `${l.qte} × ${l.produit.nom}`).join(" ; "), 480),
    ...relais,
  };
  const site = origine(req);

  try {
    const session = await stripe("POST", "checkout/sessions", {
      mode: "payment",
      locale: "fr",
      success_url: `${site}/merci.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${site}/panier.html`,
      line_items: lignes.map(l => ({
        quantity: l.qte,
        price_data: { currency: "eur", unit_amount: l.prix, product_data: { name: l.produit.nom } },
      })),
      shipping_options: [{
        shipping_rate_data: {
          type: "fixed_amount",
          display_name: `${MODES_LIVRAISON[mode]} – ${frais.transporteur} (${PAYS_LIVRAISON[pays]})`,
          fixed_amount: { amount: Math.round(frais.prix * 100), currency: "eur" },
        },
      }],
      // À domicile : Stripe demande l'adresse de livraison. En point relais : l'adresse de facturation (nom de la cliente).
      ...(mode === "domicile"
        ? { shipping_address_collection: { allowed_countries: [pays] } }
        : { billing_address_collection: "required" }),
      phone_number_collection: { enabled: true },
      metadata: infos,
      payment_intent_data: { metadata: infos },
    });
    return res.status(200).json({ ok: true, url: session.url });
  } catch (e) {
    console.error("paiement", e.message, e.detail || "");
    return res.status(502).json({ ok: false, erreur: e.message === "config" ? "config" : "stripe" });
  }
};
