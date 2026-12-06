# Le Salon Poudré : instructions pour Claude

## Le projet

Site vitrine de **Le Salon Poudré**, une micro-entreprise de papeterie (vente surtout aux particuliers).
Produits au lancement : **carnet de recettes**, **carnet de budget**, **bloc-notes**.
Les clientes doivent acheter **directement sur le site** (pas via TikTok Shop). Paiement par **Stripe Checkout** (page de paiement hébergée par Stripe), en cours de test.
Prix de vente : carnet de recettes 24,90 €, carnet de budget 22,90 €, bloc-notes 12,90 € (calculés pour une marge d'environ 27 à 36 %).
Livraison : France métropolitaine, Belgique et Luxembourg (pas de livraison offerte). Expédition sous 48 à 72 h ouvrées.
Tarifs facturés (au moins le coût transporteur + ~14 % de cotisations et frais Stripe) :
Chronopost Shop2Shop relais 6,30 € (≤ 1 kg) / 9,10 € (1-2 kg) ; Mondial Relay relais 6,99 € / 9,30 € ; Colissimo domicile 11,90 € / 13,90 € ;
Belgique et Luxembourg : Mondial Relay relais 7,70 € / 9,70 €.

La propriétaire du projet n'est pas développeuse. Réponds-lui en français simple, sans jargon, et explique ce qui change visuellement plutôt que dans le code.

## Stack

- Site statique, sans framework, sans build, sans dépendance npm :
  - `index.html` : page d'accueil ; `histoire.html` : page « Mon histoire » (texte de la créatrice) ; `panier.html` : page « Mon panier ».
  - `style.css` : styles communs (palette en variables CSS en haut du fichier).
  - `produits.js` : collections et produits (la liste que la propriétaire modifie).
  - `site.js` : panier (gardé dans le navigateur, `localStorage`) et menu du téléphone.
  - `compte.html` : « Mon compte » (inscription, connexion, mot de passe oublié) avec Supabase Auth.
    Projet Supabase `le-salon-poudre` (id `jgsypsbkycjmmkykefqx`, région Paris). La clé publiable est dans la page, c'est normal.
    Prénom, nom et date d'acceptation des conditions sont stockés dans les métadonnées de l'utilisateur ; aucune table pour l'instant.
    E-mails envoyés via Resend (SMTP), domaine lesalonpoudre.com vérifié chez Resend.
  - `vendor/supabase.js` : bibliothèque supabase-js 2.45.4 copiée telle quelle (pas de CDN, pas de npm).
- Paiement Stripe :
  - `api/checkout.js` : fonction Vercel (Node, sans dépendance, appelle l'API Stripe avec `fetch`). Relit prix et frais de port dans `produits.js` (jamais ceux du navigateur) et crée une session Stripe Checkout.
  - Frais de port dans `produits.js` (`LIVRAISON`) ; tranche ≤ 1 kg seulement pour un seul article non marqué `lourd: true`, sinon 1-2 kg.
  - Clé secrète dans la variable Vercel `STRIPE_SECRET_KEY` (jamais dans le code ni dans la conversation). Sans clé, ou avec une clé `sk_test_` en production, le bouton « Passer au paiement » reste désactivé.
  - Point relais : la cliente écrit nom et ville dans un champ de la page Stripe. Retour sur `merci.html`, qui vide le panier.
  - Compte Stripe « Le salon poudré » créé, en mode test ; passage en production après les pages légales.
- `contact.html` : formulaire de contact ; toutes les adresses e-mail du site y renvoient (sauf sur la page elle-même).
  `api/contact.js` envoie le message à lesalonpoudre@gmail.com via l'API Resend (expéditeur contact@lesalonpoudre.com, « Répondre » écrit à la cliente). Clé dans la variable Vercel `RESEND_API_KEY`.
- Polices Google Fonts : **Cormorant Garamond** (titres) et **Jost** (texte).
- Garde cette simplicité. N'ajoute pas de framework ni d'outil de build sans le demander d'abord.

## Mise en ligne

- Dépôt GitHub : `JoshDev38/Lesalonpoudre`, branche `main`.
- Hébergement Vercel : projet `le-salon-poudre` (équipe `josh-dev3`), relié au dépôt.
- Nom de domaine : **lesalonpoudre.com** (acheté chez Cloudflare, DNS gérés chez Cloudflare, enregistrements en « DNS only »). `www.lesalonpoudre.com` redirige vers `lesalonpoudre.com`.
- **Chaque push sur `main` publie le site en production** sur https://lesalonpoudre.com (et https://le-salon-poudre.vercel.app).
  Vérifie donc le rendu (ordinateur et téléphone) avant de pousser, et ne pousse pas sur `main` sans accord.

## Charte graphique : vintage romantique, rose poudré

| Rôle | Couleur |
|---|---|
| Fond principal | `#FBF3F0` |
| Fond de section / cartes photo | `#F3E2DF` |
| Rose poudré (placeholders, bordures) | `#EFD8D5`, `#D9B5B5`, `#EAD5D1` |
| Accent bordeaux (boutons, liens) | `#7A3B47` (survol `#5A2833`) |
| Texte principal | `#4A2E34` |
| Rose secondaire (surtitres) | `#9A5A65` / `#8A4A55` |
| Pied de page | fond `#4A2E34`, texte `#F6E6E2` |

- Titres en Cormorant Garamond (500 à 600, italique pour les mots mis en valeur), texte en Jost.
- Boutons en pilule (`border-radius: 999px`), photo principale en arche, séparateurs fins avec un losange.
- Pas d'emoji, pas de dégradés. Contraste du texte d'au moins 4.5:1.
- Le site doit rester lisible sur téléphone (mises en page en `flex-wrap`).

## Contenu à compléter

Les textes entre crochets dans `index.html` attendent les vraies informations :
`[LIEN TIKTOK]`, `[@votrecompte]`. E-mail de contact : lesalonpoudre@gmail.com.
Le logo et les photos sont des cadres roses avec une étiquette, en attendant les vrais fichiers.

Règles :
- N'invente jamais de prix, d'avis clients, de chiffres, de caractéristiques produit ni de mentions comme « fabriqué en France ». S'il manque une information, laisse un placeholder entre crochets et demande-la.
- Mets les images dans un dossier `images/`, optimisées pour le web (WebP ou JPG compressé, largeur max ~1600 px), avec un texte `alt` descriptif en français.

## Mentions obligatoires (France)

Les liens « Mentions légales », « Conditions générales de vente » et « Livraison et retours » du pied de page pointent pour l'instant vers `#`. Avant le lancement, il faudra créer ces pages : mentions légales avec le SIRET de la micro-entreprise, l'hébergeur (Vercel) et le contact. Demande les informations à la propriétaire, ne les invente pas.

## Idées pour la suite

- Ajouter le logo, les photos et les vrais liens.
- Créer les pages légales.
- Plus tard, si besoin : vente directe sur le site (Shopify ou Stripe).
