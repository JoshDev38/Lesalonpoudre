/*
  Outils partagés par les fonctions de paiement (le "_" au début du nom
  empêche Vercel d'en faire une adresse publique).
  Les clés ne sont PAS dans ce fichier : elles sont rangées dans Vercel
  (Settings > Environment Variables) sous les noms STRIPE_SECRET_KEY et RESEND_API_KEY.
*/
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const euros = centimes => (centimes / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

/* Transforme un objet imbriqué en formulaire Stripe : a[b][0][c]=valeur */
function formulaire(obj, prefixe, sortie = new URLSearchParams()) {
  for (const [cle, val] of Object.entries(obj)) {
    if (val === undefined || val === null) continue;
    const nom = prefixe ? `${prefixe}[${cle}]` : cle;
    if (typeof val === "object") formulaire(val, nom, sortie);
    else sortie.append(nom, String(val));
  }
  return sortie;
}

async function stripe(methode, chemin, donnees) {
  const cle = process.env.STRIPE_SECRET_KEY;
  if (!cle) throw new Error("config");
  const r = await fetch("https://api.stripe.com/v1/" + chemin, {
    method: methode,
    headers: { Authorization: `Bearer ${cle}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: donnees ? formulaire(donnees).toString() : undefined,
  });
  const json = await r.json();
  if (!r.ok) { const e = new Error("stripe"); e.detail = json && json.error && json.error.message; throw e; }
  return json;
}

async function envoyerEmail({ a, sujet, html, texte, repondreA }) {
  if (!process.env.RESEND_API_KEY) throw new Error("config");
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: "Le Salon Poudré <commandes@lesalonpoudre.com>", to: [a], reply_to: repondreA, subject: sujet, html, text: texte }),
  });
  if (!r.ok) throw new Error("envoi");
}

/* Adresse du site qui a appelé la fonction (vrai site ou version de test), pour revenir après le paiement */
function origine(req) {
  const hote = String(req.headers["x-forwarded-host"] || req.headers.host || "");
  if (/^(www\.)?lesalonpoudre\.com$/.test(hote) || /^[a-z0-9-]+\.vercel\.app$/.test(hote)) return "https://" + hote;
  return "https://lesalonpoudre.com";
}

module.exports = { esc, euros, stripe, envoyerEmail, origine };
