# Le Salon Poudré : instructions pour Claude

## Le projet

Site vitrine de **Le Salon Poudré**, une micro-entreprise de papeterie (vente surtout aux particuliers).
Produits au lancement : **carnet de recettes**, **carnet de budget**, **bloc-notes**.
Les clientes doivent acheter **directement sur le site** (pas via TikTok Shop). Le panier existe ; le paiement Stripe est en test (pas encore ouvert sur le vrai site).
Prix de vente : carnet de recettes 24,90 €, carnet de budget 22,90 €, bloc-notes 12,90 € (calculés pour une marge d'environ 27 à 36 %).
Livraison : France métropolitaine, Belgique et Luxembourg (pas de livraison offerte). Expédition sous 48 à 72 h ouvrées.
Tarifs facturés (au moins le coût transporteur + ~14 % de cotisations et frais Stripe), étiquettes achetées via Boxtal (grille HT, + 20 % de TVA non récupérable) :
Transporteur le moins cher pour chaque pays et chaque tranche (le site devra afficher la carte de points relais du bon réseau selon le poids du panier) :
France : Mondial Relay partout. Point relais 4,50 € (≤ 500 g) / 4,99 € (≤ 1 kg) / 6,90 € (1-2 kg) ; domicile 7,90 € / 8,90 € / 10,90 €.
Belgique, point relais : 4,99 € (Mondial Relay) / 5,90 € (Chronopost 2Shop Europe) / 6,50 € (Chronopost).
Luxembourg, point relais : Mondial Relay partout, 4,99 € / 6,10 € / 9,90 € (Chronopost écarté : Boxtal ne renvoie presque pas de points Chronopost au Luxembourg).
Coût des étiquettes Boxtal TTC : France relais 3,77 / 4,21 / 5,88 € ; France domicile 6,66 / 7,48 / 8,71 € ;
Belgique 4,26 / 5,00 / 5,45 € ; Luxembourg 4,26 / 5,20 / 8,42 €.
Poids des colis emballés : bloc-notes seul ≈ 388 g, carnet de budget seul ≈ 717 g, carnet de recettes seul ≈ 935 g (peu de marge sous 1 kg), deux carnets ou plus : 1 à 2 kg.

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
  - `contact.html` : page « Contact » (photo, formulaire, questions fréquentes).
    Le formulaire envoie à `api/contact.js` (fonction Vercel, sans npm) qui transmet le message à lesalonpoudre@gmail.com via l'API Resend
    (expéditeur contact@lesalonpoudre.com, « Répondre » va à la cliente). La clé est la variable d'environnement Vercel `RESEND_API_KEY`, jamais dans le code.
  - `vendor/supabase.js` : bibliothèque supabase-js 2.45.4 copiée telle quelle (pas de CDN, pas de npm).
- Paiement Stripe Checkout (en test sur la version de test, pas encore en production) :
  - `panier.html` : choix du pays et du mode de livraison, frais calculés avec `livraison-tarifs.js` (tarifs partagés, à garder identiques à `livraison.html`), case CGV, puis `api/paiement.js`.
  - `api/paiement.js` recalcule prix (depuis `produits.js`, champs `poids` et `grandFormat`) et frais de port côté serveur, puis crée la session Stripe (colis limité à 2 kg).
  - `merci.html` appelle `api/commande.js`, qui vérifie le paiement chez Stripe et envoie une seule fois l'e-mail de commande à la boutique et la confirmation à la cliente (Resend, commandes@lesalonpoudre.com).
  - `api/_commun.js` : appels Stripe et Resend sans npm. Clé `STRIPE_SECRET_KEY` dans Vercel (Preview pour l'instant), jamais dans le code.
  - Points relais : `api/relais.js` cherche via l'API Boxtal v3 (jeton `/iam/account-app/token`, recherche `/shipping/v3.2/parcel-point-by-network` avec MONR_NETWORK (Mondial Relay) et CHRP_SHOP_ONLY_NETWORK puis CHRP_NETWORK (Chronopost), en essayant code postal seul, ville seule puis les deux (le Luxembourg exige la ville), vérifié avec les vraies clés) ; la cliente choisit son point dans le panier, en « Liste » ou en « Carte » (Leaflet 1.9.4 copié dans `vendor/leaflet/`, fond OpenStreetMap avec attribution, chargé seulement si la carte est choisie). Clés Vercel `BOXTAL_ACCESS_KEY` et `BOXTAL_SECRET_KEY` ; tant qu'elles manquent, le point relais n'est pas obligatoire pour payer.
  - À faire avant la mise en vente : vérifier les points relais avec les vraies clés Boxtal, activation du compte Stripe et clé live en Production, CGV visibles (médiateur), webhook Stripe recommandé.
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
aucun pour l'instant. E-mail de contact : lesalonpoudre@gmail.com. Réseau social : Instagram @lesalonpoudre (https://www.instagram.com/lesalonpoudre/), pas de TikTok pour l'instant.
Le logo et les photos sont des cadres roses avec une étiquette, en attendant les vrais fichiers.

Règles :
- N'invente jamais de prix, d'avis clients, de chiffres, de caractéristiques produit ni de mentions comme « fabriqué en France ». S'il manque une information, laisse un placeholder entre crochets et demande-la.
- Mets les images dans un dossier `images/`, optimisées pour le web (WebP ou JPG compressé, largeur max ~1600 px), avec un texte `alt` descriptif en français.

## Mentions obligatoires (France)

Pages légales créées : `mentions-legales.html`, `cgv.html` (avec garanties légales et formulaire de rétractation), `confidentialite.html`.
Elles sont reliées dans le pied de page de toutes les pages et dans la case à cocher de `compte.html`, sauf `cgv.html` : ses liens pointent vers `#` et la page est en noindex tant que le médiateur manque (remettre les liens `cgv.html` et retirer le noindex ensuite).
Reste à compléter : le médiateur de la consommation (placeholder entre crochets dans `cgv.html`, article 10). Ne l'invente pas.
Si le paiement, les prestataires ou les données collectées changent, mets à jour `cgv.html` et `confidentialite.html`.

## Idées pour la suite

- Ajouter le logo, les photos et les vrais liens.
- Créer les pages légales.
- Plus tard, si besoin : vente directe sur le site (Shopify ou Stripe).
