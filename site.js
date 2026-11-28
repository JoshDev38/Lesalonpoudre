/* Fonctions communes aux pages : panier et menu du téléphone */

const PANIER_CLE = "lesalonpoudre-panier";

function lirePanier() {
  try { return JSON.parse(localStorage.getItem(PANIER_CLE)) || {}; } catch (e) { return {}; }
}
function ecrirePanier(panier) {
  try { localStorage.setItem(PANIER_CLE, JSON.stringify(panier)); } catch (e) {}
  majBadgePanier();
}
function ajouterAuPanier(id) {
  const panier = lirePanier();
  panier[id] = (panier[id] || 0) + 1;
  ecrirePanier(panier);
}
function nombreArticles() {
  return Object.values(lirePanier()).reduce((a, b) => a + b, 0);
}
function majBadgePanier() {
  const el = document.getElementById("nb-panier");
  if (el) { const n = nombreArticles(); el.textContent = n ? "(" + n + ")" : ""; }
}
function prixNombre(p) {
  const n = parseFloat(String(p.prix).replace(",", "."));
  return isFinite(n) ? n : null;
}
function formatPrix(n) {
  return n.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
}
function affichePrix(p) {
  const n = prixNombre(p);
  return n === null ? p.prix + " €" : formatPrix(n);
}

document.addEventListener("DOMContentLoaded", () => {
  majBadgePanier();
  const menu = document.getElementById("menu");
  const burger = document.getElementById("burger");
  if (!menu || !burger) return;
  const fermer = () => {
    menu.classList.remove("open");
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Ouvrir le menu");
  };
  burger.addEventListener("click", () => {
    const ouvert = menu.classList.toggle("open");
    burger.setAttribute("aria-expanded", ouvert);
    burger.setAttribute("aria-label", ouvert ? "Fermer le menu" : "Ouvrir le menu");
  });
  menu.querySelectorAll("a").forEach(a => a.addEventListener("click", fermer));
});
/* Mise à jour du compteur si le panier change dans un autre onglet */
window.addEventListener("storage", majBadgePanier);
