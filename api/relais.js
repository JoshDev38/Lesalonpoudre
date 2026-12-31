/*
  Points relais : cherche, via Boxtal, les points relais Mondial Relay ou Chronopost
  proches d'un code postal, pour que la cliente choisisse le sien dans le panier.
  Les clés ne sont PAS dans ce fichier : elles sont rangées dans Vercel
  (Settings > Environment Variables) sous les noms BOXTAL_ACCESS_KEY et BOXTAL_SECRET_KEY.
*/
const HOTE = process.env.BOXTAL_API_URL || "https://api.boxtal.com";
// Codes des réseaux chez Boxtal
const RESEAUX = { "Mondial Relay": ["MONR"], "Chronopost": ["CHRP"] };
const PAYS = ["FR", "BE", "LU"];
const JOURS = { MONDAY: "Lun", TUESDAY: "Mar", WEDNESDAY: "Mer", THURSDAY: "Jeu", FRIDAY: "Ven", SATURDAY: "Sam", SUNDAY: "Dim" };

let jeton = null; // { valeur, expire }

async function obtenirJeton() {
  if (jeton && jeton.expire > Date.now() + 60000) return jeton.valeur;
  const { BOXTAL_ACCESS_KEY: a, BOXTAL_SECRET_KEY: s } = process.env;
  if (!a || !s) throw new Error("config");
  const r = await fetch(HOTE + "/iam/account-app/token", {
    method: "POST",
    headers: { Authorization: "Basic " + Buffer.from(`${a}:${s}`).toString("base64"), Accept: "application/json" },
  });
  if (!r.ok) { const e = new Error("jeton"); e.statut = r.status; throw e; }
  const d = await r.json();
  jeton = { valeur: d.accessToken, expire: Date.now() + (Number(d.expiresIn) || 600) * 1000 };
  return jeton.valeur;
}

const texte = (v, max) => String(v == null ? "" : v).replace(/[\r\n]+/g, " ").trim().slice(0, max);

function horaires(jours) {
  if (!jours) return "";
  return Object.entries(JOURS).map(([cle, court]) => {
    const p = (jours[cle] || []).filter(x => x.openingTime && x.closingTime).map(x => `${x.openingTime}-${x.closingTime}`);
    return p.length ? `${court} ${p.join(", ")}` : null;
  }).filter(Boolean).join(" · ");
}

module.exports = async (req, res) => {
  const q = req.query || {};
  // DIAGNOSTIC TEMPORAIRE (à retirer) : réponse brute de Boxtal pour régler les réseaux
  if (q.diag === "1") {
    try {
      const t = await obtenirJeton();
      const chemin = { a: "/shipping/v3.1/parcel-point", b: "/shipping/v3.2/parcel-point-by-network" }[q.e] || "/shipping/v3.1/parcel-point";
      const p = new URLSearchParams();
      for (const k of ["countryIsoCode", "postalCode", "city", "street", "searchNetworks"]) if (q[k]) p.set(k, texte(q[k], 80));
      const r = await fetch(`${HOTE}${chemin}?${p}`, { headers: { Authorization: "Bearer " + t, Accept: "application/json" } });
      const brut = await r.text();
      let resume = brut.slice(0, 1500);
      try { const j = JSON.parse(brut); if (j.content) resume = { n: j.content.length, reseaux: j.content.map(x => (x.parcelPoint || {}).network || ((x.parcelPoint || {}).compatibleNetworks || []).join("+")), premier: j.content[0] }; } catch (e) {}
      return res.status(200).json({ statut: r.status, resume });
    } catch (e) { return res.status(200).json({ erreur: e.message, statut: e.statut }); }
  }
  const pays = PAYS.includes(q.pays) ? q.pays : null;
  const transporteur = RESEAUX[q.transporteur] ? q.transporteur : null;
  const cp = texte(q.cp, 10);
  const ville = texte(q.ville, 60);
  if (!pays || !transporteur || (!cp && !ville)) return res.status(400).json({ ok: false, erreur: "recherche" });

  const params = new URLSearchParams({ countryIsoCode: pays });
  if (cp) params.set("postalCode", cp);
  if (ville) params.set("city", ville);

  try {
    let essai = 0, r;
    do {
      const t = await obtenirJeton();
      r = await fetch(`${HOTE}/shipping/v3.1/parcel-point?${params}`, { headers: { Authorization: "Bearer " + t, Accept: "application/json" } });
      if (r.status === 401) jeton = null;
    } while (r.status === 401 && ++essai < 2);
    if (!r.ok) { console.error("relais", r.status, (await r.text()).slice(0, 300)); return res.status(502).json({ ok: false, erreur: "boxtal" }); }
    const d = await r.json();
    const voulus = RESEAUX[transporteur];
    const tous = (d.content || []).map(x => ({ p: x.parcelPoint || x.parcelpoint || {}, distance: x.distanceFromSearchLocation }));
    const points = tous
      .filter(({ p }) => voulus.includes(p.network) && p.status !== "UNAVAILABLE")
      .slice(0, 15)
      .map(({ p, distance }) => {
        const l = p.location || {};
        return {
          id: texte(p.code, 40),
          nom: texte(String(p.name || "").replace(/''/g, "'"), 120),
          adresse: texte([l.number, l.street].filter(Boolean).join(" ").replace(/''/g, "'"), 160),
          cp: texte(l.postalCode, 10),
          ville: texte(l.city, 80),
          distance: Number(distance) || null,
          horaires: horaires(p.openingDays),
          reseau: transporteur,
        };
      });
    // Aide au réglage : réseaux vus dans la réponse (sans donnée personnelle)
    const reseauxVus = [...new Set(tous.map(({ p }) => p.network).filter(Boolean))];
    res.setHeader("Cache-Control", "public, max-age=600");
    return res.status(200).json({ ok: true, points, reseauxVus });
  } catch (e) {
    console.error("relais", e.message, e.statut || "");
    return res.status(e.message === "config" ? 503 : 502).json({ ok: false, erreur: e.message === "config" ? "config" : "boxtal" });
  }
};
