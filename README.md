# PLUVI’EAU — première interface

## Configuration déjà préparée
Le fichier `.env` contient l'URL Supabase et la clé publique communiquées dans la conversation.

## Lancer sur un ordinateur
1. Installer Node.js (version LTS) depuis https://nodejs.org/
2. Décompresser ce ZIP.
3. Ouvrir un terminal dans le dossier décompressé.
4. Exécuter `npm install`
5. Exécuter `npm run dev`
6. Ouvrir l'adresse locale indiquée par Vite.

## Important
- Utiliser uniquement la clé publique `sb_publishable_...` dans l'application.
- Ne jamais mettre une clé `service_role` ou `secret` dans le navigateur.
- Cette interface est un prototype de démarrage, pas une version prête à ouvrir au public.
- Les invitations, l'administration globale, les exports, les statistiques et les règles de sécurité finales restent à développer/vérifier.
- Le code suppose que les tables Supabase `profiles`, `rain_groups` et `rain_readings` existent avec les colonnes utilisées.
- Si une politique RLS bloque une opération, le message d'erreur s'affichera : il faudra ajuster les règles côté Supabase avant de déployer.
