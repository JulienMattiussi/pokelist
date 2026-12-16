<div align="center">

<a href="https://pokelist.yavadeus.dev"><img src="docs/readme/banner.webp" alt="Pokelist : toutes tes cartes Pokémon, celles que tu as et celles qui te manquent. Trois écrans de l'application sur téléphone." width="100%"></a>

<br>

**Coche tes cartes, l'application te dit ce qui manque.**<br>
Gratuit, en français, sur téléphone et ordinateur, sans compte obligatoire.

[![Ouvrir l'application](https://img.shields.io/badge/Ouvrir_Pokelist-ffcb2e?style=for-the-badge)](https://pokelist.yavadeus.dev)

![React 19](https://img.shields.io/badge/React-19-2456c9?style=flat-square)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-2456c9?style=flat-square)
![Installable](https://img.shields.io/badge/PWA-installable-2456c9?style=flat-square)
[![Licence MIT](https://img.shields.io/badge/licence-MIT-cf1f28?style=flat-square)](LICENSE)

</div>

## Pourquoi

Une collection, ce sont des classeurs, des feuilles à cocher et toujours la même question devant
l'étal : « celle-là, je l'ai déjà ? ». Pokelist remplace la feuille. Tu coches ce que tu as, tu
choisis les séries que tu veux finir, et tout ce qui y manque devient ta liste de recherche.

## Aperçu

<div align="center">
<table>
  <tr>
    <td align="center"><img src="docs/readme/home.webp" alt="Liste des séries avec leur progression" height="440"></td>
    <td align="center"><img src="docs/readme/card-dark.webp" alt="Fiche de Pikachu, en thème sombre" height="440"></td>
    <td align="center"><img src="docs/readme/print.webp" alt="Checklist imprimée de Fable Nébuleuse" height="440"></td>
  </tr>
  <tr>
    <td align="center">Ta progression, série par série</td>
    <td align="center">Chaque version, chaque double</td>
    <td align="center">Une série sur une page A4</td>
  </tr>
</table>
</div>

## Ce qu'elle sait faire

| Fonction | En bref |
|---|---|
| 📚 **Catalogue français** | Plus de 200 séries et 22 000 cartes, avec leurs vrais visuels. |
| ✅ **Une case par version** | Normale, reverse et holo se cochent séparément, avec le nombre d'exemplaires. |
| 🎯 **Liste de recherche automatique** | Ajoute une série aux recherchées : ce qui y manque est listé tout seul. |
| 🖼️ **Images ou checklist** | Le classeur ou la feuille à cocher : une bascule, sur tous les écrans. |
| ⚡ **Saisie rapide** | Une série entière en une ligne de numéros. |
| 📷 **Lecture d'une feuille** | Prends en photo ta liste cochée à la main : les cases sont lues sur ton appareil, tu vérifies, c'est ajouté. |
| 🔎 **Recherche tolérante** | Séries et cartes, par nom ou par numéro, fautes de frappe comprises. |
| 🖨️ **Impression** | La checklist d'une série, déjà cochée, prête à emporter. |
| ☁️ **Synchronisation** | Tes cartes sur tous tes appareils, dans ton propre Google Drive. |
| ✈️ **Hors connexion** | Installée, elle s'ouvre sans réseau après une première visite. |

### La saisie rapide

```text
25 26r 10h 31x2 40-45
```

| Tu écris | Tu ajoutes |
|---|---|
| `25` | la carte 25, version normale |
| `26r` | la 26 en reverse |
| `10h` | la 10 en holo |
| `31x2` | deux exemplaires de la 31 |
| `40-45` | toutes les cartes de 40 à 45 |

## L'installer

Ouvre [pokelist.yavadeus.dev](https://pokelist.yavadeus.dev), puis :

- **Android** (Chrome) : menu ⋮, « Installer l'application ».
- **iPhone** (Safari) : bouton Partager, « Sur l'écran d'accueil ».
- **Ordinateur** (Chrome, Edge) : l'icône d'installation dans la barre d'adresse.

Les mises à jour arrivent toutes seules, en rouvrant l'application.

## Tes cartes restent à toi

Pokelist n'a **pas de base de données**. Sans compte, tes cartes restent dans ton navigateur. Avec
un compte Google, elles vont directement dans un fichier de ton Drive, le seul que l'application
puisse voir.

```mermaid
flowchart LR
  A["📱 Pokelist<br>dans ton navigateur"]
  A <-->|"tes cartes"| B["☁️ Ton Google Drive<br>pokelist.json"]
  C["📚 TCGdex"] -->|"catalogue et images"| A
  A -.->|"connexion seulement"| D["🔑 Fonctions Vercel"]
```

Tu peux aussi exporter et importer tes cartes dans un fichier, à tout moment. Le détail est dans la
[page de confidentialité](https://pokelist.yavadeus.dev/confidentialite.html).

## Et ensuite

- [x] Collection, recherche, checklist et impression
- [x] Connexion Google et synchronisation
- [x] Application installable, utilisable hors connexion
- [x] Lire une feuille cochée à partir d'une photo
- [ ] Reconnaître une vraie carte à partir d'une photo

## Pour les développeurs

React 19, TypeScript, Vite, Tailwind CSS 4, et quatre petites fonctions Vercel pour la connexion.
Il faut Node 26 (`nvm use`), puis :

```sh
make install
make start      # http://localhost:2525
make check      # compilation, lint, format et tests
make help       # toutes les commandes
```

Tout marche sans configuration, sauf la connexion Google, qui demande un fichier `.env.local` :

```sh
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
SESSION_SECRET=...   # openssl rand -base64 32
```

L'architecture, les choix et les règles du projet sont décrits dans [AGENTS.md](AGENTS.md).

## Crédits

Catalogue et images : [TCGdex](https://tcgdex.dev). Code sous [licence MIT](LICENSE), qui ne couvre
pas les images des cartes.

<sub>Projet de fan, gratuit et non officiel. Pokelist n'est pas affilié à Nintendo, Creatures, GAME FREAK ou
The Pokémon Company. Pokémon et les visuels des cartes appartiennent à leurs propriétaires respectifs.</sub>
