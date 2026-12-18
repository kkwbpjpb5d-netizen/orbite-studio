# Site portfolio — [TON NOM] studio

Site statique (HTML, CSS, JS) : accueil en 3D (Three.js), réalisations, modules, offres, méthode et formulaire de diagnostic en 5 étapes.

## À remplacer avant la mise en ligne
- `[TON NOM]`, `[TON E-MAIL]`, `[LIEN LINKEDIN]`, `[PRIX]` dans `index.html`.

## Brancher le formulaire
1. Dans un projet Supabase dédié, lancer `supabase/diagnostics.sql` (SQL Editor).
2. Mettre l'URL du projet et la clé « publishable » dans `config.js`.
Sans ces réglages, le formulaire fonctionne en mode démo (rien n'est envoyé).

## Voir en local
`python3 -m http.server 8080` puis ouvrir http://localhost:8080
