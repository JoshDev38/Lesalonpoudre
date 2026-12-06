/* Formulaire de contact : envoie le message à lesalonpoudre@gmail.com avec Resend.
   La clé Resend se range dans Vercel (variable RESEND_API_KEY), jamais dans le code.
   L'expéditeur utilise le domaine lesalonpoudre.com, vérifié chez Resend ;
   « Répondre » dans Gmail écrit directement à la cliente. */

const DESTINATAIRE = "lesalonpoudre@gmail.com";
const EXPEDITEUR = "Le Salon Poudré <contact@lesalonpoudre.com>";

function erreur(res, code, message) {
  res.status(code).json({ erreur: message });
}

const texte = (v, max) => String(v == null ? "" : v).trim().slice(0, max);

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return erreur(res, 405, "Méthode non acceptée.");

  let d = req.body;
  if (typeof d === "string") { try { d = JSON.parse(d); } catch (e) { d = null; } }
  if (!d || typeof d !== "object") return erreur(res, 400, "Demande illisible.");

  /* Champ invisible rempli : c'est un robot, on fait comme si tout allait bien */
  if (texte(d.site, 200)) return res.status(200).json({ ok: true });

  const nom = texte(d.nom, 100).replace(/[\r\n]+/g, " ");
  const email = texte(d.email, 200);
  const commande = texte(d.commande, 100).replace(/[\r\n]+/g, " ");
  const message = texte(d.message, 5000);
  if (!nom || !message) return erreur(res, 400, "Merci d'indiquer votre nom et votre message.");
  if (!/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email)) return erreur(res, 400, "Merci de vérifier votre adresse e-mail.");

  if (!process.env.RESEND_API_KEY) {
    return erreur(res, 503, "Le formulaire n'est pas encore ouvert. Écrivez-nous à " + DESTINATAIRE + ".");
  }

  const corps = [
    "Nouveau message depuis le site lesalonpoudre.com",
    "",
    "Nom : " + nom,
    "E-mail : " + email,
    "Commande : " + (commande || "non précisée"),
    "",
    message,
    "",
    "Pour répondre, utilisez simplement « Répondre » : le message partira vers " + email + ".",
  ].join("\n");

  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: EXPEDITEUR,
        to: [DESTINATAIRE],
        reply_to: email,
        subject: "Message de " + nom + (commande ? " (commande " + commande + ")" : ""),
        text: corps,
      }),
    });
    if (!r.ok) {
      console.error("Resend a refusé l'envoi :", r.status, await r.text().catch(() => ""));
      return erreur(res, 502, "Le message n'a pas pu être envoyé. Écrivez-nous à " + DESTINATAIRE + ".");
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error("Resend injoignable :", e);
    return erreur(res, 502, "Le message n'a pas pu être envoyé. Écrivez-nous à " + DESTINATAIRE + ".");
  }
};
