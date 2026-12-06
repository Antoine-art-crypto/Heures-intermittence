# Heures intermittence — logiciel Windows

Code sous licence AGPL-3.0 (fichier LICENSE). Versions modifiées : même licence, autre nom.

Ce dossier contient tout le nécessaire pour fabriquer le logiciel Windows sur GitHub, gratuitement.

- `appli/` : l'appli elle-même (la même que la version web).
- `src-tauri/` : l'« enveloppe » qui en fait un logiciel Windows (enregistrement automatique dans
  un dossier au choix, Documents › Heures intermittence par défaut ; mises à jour automatiques).
- `.github/workflows/publier.yml` : la fabrication automatique sur GitHub.

## Première mise en place (une seule fois, environ 30 minutes)

1. **Créer un compte GitHub** : https://github.com/signup . Activer la double authentification
   (Settings › Password and authentication).
2. **Créer un dépôt** : bouton « + » en haut à droite › « New repository ».
   - Nom : `heures-intermittence`
   - Visibilité : **Public** (nécessaire pour que les logiciels installés trouvent les mises à jour
     et le barème ; le dépôt ne contient aucune donnée personnelle).
   - Cocher « Add a README file », puis « Create repository ».
3. **Déposer les fichiers** : dans le dépôt, « Add file » › « Upload files ». Glisser **tout le contenu**
   de ce dossier (`appli`, `src-tauri`, `.github`, `package.json`, `.gitignore`, `LISEZMOI.md`).
   Puis « Commit changes ».
4. **Enregistrer la clé de mise à jour** (fichier `cle-mise-a-jour.txt`, fourni à part) :
   Settings › Secrets and variables › Actions › « New repository secret ».
   - Nom `TAURI_SIGNING_PRIVATE_KEY` : coller la clé (longue ligne).
   - Nom `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` : coller le mot de passe.
5. **Fabriquer le logiciel** : onglet « Actions » › « Publier une version » › « Run workflow ».
   Environ 15 à 20 minutes la première fois.
6. **Télécharger** : sur la page du dépôt, « Releases » (à droite) › fichier
   `Heures.intermittence_1.0.0_x64-setup.exe`. C'est le fichier à diffuser.

## Installation sur un ordinateur

Ouvrir le fichier `…setup.exe`. Le logiciel n'est pas encore signé par un certificat :
Windows affiche « Windows a protégé votre ordinateur ». Cliquer **« Informations complémentaires »**
puis **« Exécuter quand même »**. Aucun droit administrateur nécessaire.

## Publier une mise à jour

1. Demander la modification à Claude en donnant ce dossier : Claude rend le dossier modifié,
   avec un numéro de version augmenté (`src-tauri/tauri.conf.json`).
2. Déposer les fichiers modifiés dans le dépôt (« Add file » › « Upload files »).
3. « Actions » › « Publier une version » › « Run workflow ».
Les logiciels installés proposent la mise à jour au lancement suivant. Les données sont conservées.

Barème (SMIC, plafonds) : modifier seulement `appli/bareme.json` dans le dépôt suffit ;
pas besoin de nouvelle version du logiciel.

## Clé de mise à jour

Garder `cle-mise-a-jour.txt` en lieu sûr (gestionnaire de mots de passe, clé USB) et **ne jamais
la déposer dans le dépôt**. Sans elle, les mises à jour automatiques ne peuvent plus être publiées
(il faudrait réinstaller le logiciel à la main sur chaque ordinateur).

## Licence

Copyright 2026, Heures intermittence, licensed under the EUPL-1.2
(licence publique de l'Union européenne, fichier `LICENSE` ; version officielle française
sur le site Interoperable Europe de la Commission européenne, de même valeur juridique).

Le nom « Heures intermittence » n'est pas couvert par la licence : toute version modifiée
diffusée doit porter un autre nom.

Bibliothèques et polices incluses : SheetJS (Apache 2.0), JSZip (MIT), polices Inter et
Fraunces (SIL Open Font License 1.1).
