# Pokelist

Garder la liste de ses cartes Pokémon, possédées et recherchées, série par série.

- Une case par version (normale, reverse, holo), en images ou en checklist, à imprimer aussi.
- Les séries recherchées : tout ce qui y manque forme la liste de recherche.
- Les séries françaises et leurs vrais visuels, fournis par [TCGdex](https://tcgdex.dev).
- Saisie rapide par numéro : `25 26r 31x2 40-45`.
- Une seule recherche pour les séries et les cartes, par nom ou numéro, fautes de frappe comprises.
- Connexion Google facultative : les cartes sont synchronisées dans le Drive de chacun.
- Installable sur téléphone et ordinateur, et utilisable sans réseau après une première visite.
- Sans compte, elles restent dans le navigateur. Export et import dans un fichier.

## Démarrer

Node 26 (`nvm use`), puis :

```sh
make install
make start   # http://localhost:2525
```

La connexion Google demande un fichier `.env.local` avec `GOOGLE_CLIENT_ID`,
`GOOGLE_CLIENT_SECRET` et `SESSION_SECRET` (`openssl rand -base64 32`). Le reste marche sans.

`make help` liste les autres commandes. Documentation du projet : [AGENTS.md](./AGENTS.md).

Pokelist n'est pas affilié à Nintendo, Creatures, GAME FREAK ou The Pokémon Company.
