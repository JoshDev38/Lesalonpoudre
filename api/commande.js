/*
  Commande : appelée par merci.html après le paiement.
  Vérifie auprès de Stripe que la commande est bien payée, envoie une seule fois
  l'e-mail de commande à la boutique et l'e-mail de confirmation à la cliente,
  puis renvoie le récapitulatif à afficher.
*/
const { PAYS_LIVRAISON, MODES_LIVRAISON } = require("../livraison-tarifs.js");
const { esc, euros, stripe, envoyerEmail } = require("./_commun.js");

const BOUTIQUE = "lesalonpoudre@gmail.com";

function adresseTexte(a) {
  if (!a) return "";
  return [a.line1, a.line2, [a.postal_code, a.city].filter(Boolean).join(" "), a.country].filter(Boolean).join(", ");
}

module.exports = async (req, res) => {
  const id = String((req.query && req.query.session_id) || "");
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) return res.status(400).json({ ok: false });

  let s;
  try {
    s = await stripe("GET", `checkout/sessions/${id}?expand[]=line_items&expand[]=payment_intent`);
  } catch (e) {
    return res.status(502).json({ ok: false });
  }
  if (s.payment_status !== "paid") return res.status(200).json({ ok: true, paye: false });

  const m = s.metadata || {};
  const pi = s.payment_intent || {};
  const numero = "LSP-" + String(pi.id || s.id).slice(-8).toUpperCase();
  const client = s.customer_details || {};
  const livraison = (s.collected_information && s.collected_information.shipping_details) || s.shipping_details || null;
  const articles = ((s.line_items && s.line_items.data) || []).map(l => ({ nom: l.description, qte: l.quantity, total: l.amount_total }));
  const fraisPort = (s.shipping_cost && s.shipping_cost.amount_total) || 0;
  const modeTexte = `${MODES_LIVRAISON[m.mode] || m.mode} – ${m.transporteur} (${PAYS_LIVRAISON[m.pays] || m.pays})`;
  const destination = m.mode === "domicile"
    ? `${livraison ? livraison.name : client.name}, ${adresseTexte(livraison && livraison.address)}`
    : (m.relais_id ? `${m.relais_nom} (n° ${m.relais_id}), ${m.relais_adresse}` : "Point relais : [à choisir, la carte des points relais n'est pas encore branchée]");

  const recap = { ok: true, paye: true, numero, email: client.email, articles, fraisPort, total: s.amount_total, livraison: modeTexte, destination };

  // E-mails : une seule fois par commande (repère enregistré sur le paiement chez Stripe)
  if (pi.id && !(pi.metadata && pi.metadata.emails_envoyes)) {
    try {
      await stripe("POST", `payment_intents/${pi.id}`, { metadata: { emails_envoyes: new Date().toISOString() } });
      const lignesHtml = articles.map(a => `<tr><td style="padding:4px 12px 4px 0">${a.qte} × ${esc(a.nom)}</td><td style="text-align:right">${euros(a.total)}</td></tr>`).join("");
      const tableau = `<table style="border-collapse:collapse;font-size:15px">${lignesHtml}
        <tr><td style="padding:4px 12px 4px 0">Livraison : ${esc(modeTexte)}</td><td style="text-align:right">${euros(fraisPort)}</td></tr>
        <tr><td style="padding:8px 12px 4px 0;border-top:1px solid #D9B5B5"><strong>Total payé</strong></td><td style="text-align:right;border-top:1px solid #D9B5B5"><strong>${euros(s.amount_total)}</strong></td></tr></table>`;
      const style = 'font-family:Arial,sans-serif;color:#4A2E34;font-size:15px;line-height:1.6';
      const listeTexte = articles.map(a => `${a.qte} × ${a.nom} : ${euros(a.total)}`).join("\n");

      await envoyerEmail({
        a: BOUTIQUE,
        repondreA: client.email,
        sujet: `Nouvelle commande ${numero} – ${euros(s.amount_total)}${s.livemode ? "" : " (TEST)"}`,
        html: `<div style="${style}">
          ${s.livemode ? "" : '<p style="background:#F3E2DF;padding:8px 12px;border-radius:6px"><strong>Commande de test : aucun argent réel, ne rien expédier.</strong></p>'}
          <p><strong>Nouvelle commande ${numero}</strong></p>${tableau}
          <p><strong>Cliente :</strong> ${esc(client.name)}<br><strong>E-mail :</strong> ${esc(client.email)}<br><strong>Téléphone :</strong> ${esc(client.phone || "non indiqué")}</p>
          <p><strong>Envoyer à :</strong> ${esc(destination)}</p>
          <p style="background:#FBF3F0;padding:12px;border-radius:8px"><strong>Étiquette à acheter sur Boxtal :</strong> ${esc(m.transporteur)}, ${esc(MODES_LIVRAISON[m.mode] || m.mode)}, ${esc(PAYS_LIVRAISON[m.pays] || m.pays)}, colis d'environ ${esc(m.poids_g)} g.</p>
          <p style="font-size:13px">Pour écrire à la cliente, cliquez sur « Répondre ».</p></div>`,
        texte: `Nouvelle commande ${numero}\n\n${listeTexte}\nLivraison : ${modeTexte} : ${euros(fraisPort)}\nTotal : ${euros(s.amount_total)}\n\nCliente : ${client.name}\nE-mail : ${client.email}\nTéléphone : ${client.phone || "non indiqué"}\nEnvoyer à : ${destination}\n\nÉtiquette Boxtal : ${m.transporteur}, colis d'environ ${m.poids_g} g.`,
      });

      if (client.email) {
        await envoyerEmail({
          a: client.email,
          repondreA: BOUTIQUE,
          sujet: `Merci pour votre commande ${numero}`,
          html: `<div style="${style}">
            <p>Bonjour ${esc((client.name || "").split(" ")[0])},</p>
            <p>Merci pour votre commande sur Le Salon Poudré. Elle est bien enregistrée et sera expédiée sous 48 à 72 h ouvrées. Vous recevrez un e-mail avec le numéro de suivi dès l'envoi de votre colis.</p>
            <p><strong>Commande ${numero}</strong></p>${tableau}
            <p><strong>Livraison :</strong> ${esc(destination)}</p>
            <p>Pour toute question, répondez simplement à cet e-mail.</p>
            <p>À très bientôt,<br>Le Salon Poudré – Maison Cassie</p></div>`,
          texte: `Bonjour,\n\nMerci pour votre commande ${numero} sur Le Salon Poudré. Elle sera expédiée sous 48 à 72 h ouvrées ; vous recevrez le numéro de suivi par e-mail.\n\n${listeTexte}\nLivraison : ${euros(fraisPort)}\nTotal : ${euros(s.amount_total)}\n\nLivraison : ${destination}\n\nPour toute question, répondez à cet e-mail.\nLe Salon Poudré – Maison Cassie`,
        });
      }
    } catch (e) {
      console.error("commande e-mails", e.message);
    }
  }

  return res.status(200).json(recap);
};
