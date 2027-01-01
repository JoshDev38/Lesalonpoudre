/*
  Points relais : cherche, via Boxtal, les points relais Mondial Relay ou Chronopost
  proches d'un code postal, pour que la cliente choisisse le sien dans le panier.
  Les clés ne sont PAS dans ce fichier : elles sont rangées dans Vercel
  (Settings > Environment Variables) sous les noms BOXTAL_ACCESS_KEY et BOXTAL_SECRET_KEY.
*/
const HOTE = process.env.BOXTAL_API_URL || "https://api.boxtal.com";
// Codes des réseaux chez Boxtal, essayés dans l'ordre (2Shop = commerces Chronopost)
const RESEAUX = { "Mondial Relay": ["MONR_NETWORK"], "Chronopost": ["CHRP_SHOP_ONLY_NETWORK", "CHRP_NETWORK"] };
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
  const pays = PAYS.includes(q.pays) ? q.pays : null;
  const transporteur = RESEAUX[q.transporteur] ? q.transporteur : null;
  const cp = texte(q.cp, 10);
  const ville = texte(q.ville, 60);
  if (!pays || !transporteur || (!cp && !ville)) return res.status(400).json({ ok: false, erreur: "recherche" });

  // La recherche de Boxtal est capricieuse selon les pays : on essaie le code postal seul,
  // puis la ville seule, puis les deux, pour chaque réseau, jusqu'à trouver des points.
  const essais = [];
  for (const reseau of RESEAUX[transporteur]) {
    if (cp) essais.push({ reseau, postalCode: cp });
    if (ville) essais.push({ reseau, city: ville });
    if (cp && ville) essais.push({ reseau, postalCode: cp, city: ville });
  }

  try {
    let trouves = [];
    for (const e of essais) {
      const params = new URLSearchParams({ countryIsoCode: pays, searchNetworks: e.reseau });
      if (e.postalCode) params.set("postalCode", e.postalCode);
      if (e.city) params.set("city", e.city);
      let r, tentative = 0;
      do {
        const t = await obtenirJeton();
        r = await fetch(`${HOTE}/shipping/v3.2/parcel-point-by-network?${params}`, { headers: { Authorization: "Bearer " + t, Accept: "application/json" } });
        if (r.status === 401) jeton = null;
      } while (r.status === 401 && ++tentative < 2);
      if (!r.ok) { console.error("relais", r.status, (await r.text()).slice(0, 300)); return res.status(502).json({ ok: false, erreur: "boxtal" }); }
      const d = await r.json();
      trouves = (d.content || []).map(x => ({ p: x.parcelPoint || x.parcelpoint || {}, distance: x.distanceFromSearchLocation }));
      if (trouves.length) break;
    }
    const points = trouves
      .sort((a, b) => (a.distance || 0) - (b.distance || 0))
      .slice(0, 15)
      .map(({ p, distance }) => {
        const l = p.location || {};
        const propreNom = v => String(v || "").replace(/''/g, "'");
        return {
          id: texte(p.code, 40),
          nom: texte(propreNom(p.name), 120),
          adresse: texte(propreNom([l.number, l.street].filter(Boolean).join(" ")), 160),
          cp: texte(l.postalCode, 10),
          ville: texte(l.city, 80),
          distance: Number(distance) || null,
          lat: Number(l.position && l.position.latitude) || null,
          lng: Number(l.position && l.position.longitude) || null,
          horaires: horaires(p.openingDays),
          reseau: transporteur,
        };
      });
    res.setHeader("Cache-Control", "private, max-age=300");
    return res.status(200).json({ ok: true, points });
  } catch (e) {
    console.error("relais", e.message, e.statut || "");
    return res.status(e.message === "config" ? 503 : 502).json({ ok: false, erreur: e.message === "config" ? "config" : "boxtal" });
  }
};
