/*
  Formulaire de contact : reçoit le message envoyé depuis contact.html
  et l'envoie par e-mail à lesalonpoudre@gmail.com via Resend.
  La clé Resend n'est PAS dans ce fichier : elle est rangée dans Vercel
  (Settings > Environment Variables) sous le nom RESEND_API_KEY.
*/
const DESTINATAIRE = "lesalonpoudre@gmail.com";
const EXPEDITEUR = "Le Salon Poudré <contact@lesalonpoudre.com>";
const SUJETS = ["Question sur un produit", "Ma commande", "Retour ou article abîmé", "Autre demande"];

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const propre = (v, max) => String(v == null ? "" : v).replace(/[\r\n]+/g, " ").trim().slice(0, max);

module.exports = async (req, res) => {
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ ok: false }); }

  let d = req.body || {};
  if (typeof d === "string") { try { d = JSON.parse(d); } catch { d = {}; } }

  // Champ piège invisible : rempli uniquement par les robots
  if (d.site) return res.status(200).json({ ok: true });

  const prenom = propre(d.prenom, 80);
  const email = propre(d.email, 160);
  const sujet = SUJETS.includes(d.sujet) ? d.sujet : "Autre demande";
  const commande = propre(d.commande, 60);
  const message = String(d.message == null ? "" : d.message).trim().slice(0, 4000);

  if (!prenom || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, erreur: "champs" });
  }
  if (!process.env.RESEND_API_KEY) return res.status(500).json({ ok: false, erreur: "config" });

  const html = `
    <div style="font-family:Arial,sans-serif;color:#4A2E34;font-size:15px;line-height:1.6">
      <p><strong>Nouveau message depuis le site</strong></p>
      <p><strong>Prénom :</strong> ${esc(prenom)}<br>
         <strong>E-mail :</strong> ${esc(email)}<br>
         <strong>Sujet :</strong> ${esc(sujet)}<br>
         <strong>Numéro de commande :</strong> ${commande ? esc(commande) : "non indiqué"}</p>
      <p style="white-space:pre-wrap;background:#FBF3F0;padding:14px;border-radius:8px">${esc(message)}</p>
      <p style="font-size:13px;color:#7A5A60">Pour répondre, cliquez simplement sur « Répondre » : la réponse ira à ${esc(email)}.</p>
    </div>`;

  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Authorization": `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: EXPEDITEUR,
        to: [DESTINATAIRE],
        reply_to: email,
        subject: `[Site] ${sujet} – ${prenom}`,
        html,
        text: `Prénom : ${prenom}\nE-mail : ${email}\nSujet : ${sujet}\nCommande : ${commande || "non indiquée"}\n\n${message}`,
      }),
    });
    if (!r.ok) return res.status(502).json({ ok: false, erreur: "envoi" });
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(502).json({ ok: false, erreur: "envoi" });
  }
};
