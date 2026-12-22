# Bibliothèque de carnets (Todo App améliorée)

Application de carnets illustrés (Node.js, Express, SQLite) basée sur
`docker/getting-started-app`, enrichie pour un projet DevOps.
Chaque ancienne « tâche » est un carnet : on l'ouvre, on écrit dedans, et le texte est
enregistré automatiquement.

## Lancer l'application

```bash
# En local (Node.js 22 ou plus)
npm install
SQLITE_DB_LOCATION=/tmp/todo.db npm start     # http://localhost:3000

# Avec Docker
docker build -t todo-app:1.0 .
docker run -d --name todo-app -p 8081:3000 -v todo-data:/etc/todos todo-app:1.0

# Avec Docker Compose
docker compose up -d --build                  # http://localhost:8081
```

## Tests

```bash
npm test            # tous les tests
npm run test:ci     # avec couverture (coverage/lcov.info pour SonarQube)
```

## Points d'accès

| Méthode | Chemin | Rôle |
|---|---|---|
| GET | `/items` | liste des carnets (titre, état, couverture, icône ; sans le texte) |
| GET | `/items/:id` | un carnet complet, avec son texte |
| POST | `/items` | crée un carnet (`{"name": "..."}`, et en option `cover`, `icon`, `content`) |
| PUT | `/items/:id` | modifie un carnet (`name` obligatoire ; `completed`, `content`, `cover`, `icon` en option) |
| DELETE | `/items/:id` | supprime une tâche |
| GET | `/health` | sonde de santé (503 si la base est injoignable) |
| GET | `/version` | version, serveur, environnement |
| GET | `/metrics` | métriques au format Prometheus |

## Variables d'environnement

| Variable | Rôle | Défaut |
|---|---|---|
| `PORT` | port d'écoute | `3000` |
| `SQLITE_DB_LOCATION` | fichier de la base SQLite | `/etc/todos/todo.db` |
| `MYSQL_HOST`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DB` | utilise MySQL au lieu de SQLite | non défini |
| `APP_ENV` | nom de l'environnement affiché par `/version` | `development` |
| `APP_COMMIT` | identifiant du commit affiché par `/version` | non défini |

## Améliorations par rapport à l'original

- Sonde `/health`, informations `/version` et métriques `/metrics`.
- Validation des données (nom vide, trop long, JSON invalide) avec réponses JSON claires.
- Réponse 404 si la tâche à modifier n'existe pas ; gestion d'erreurs centralisée.
- Interface en français, compteur de tâches restantes, messages d'erreur, pied de page
  indiquant la version et le serveur.
- Tests : 9 tests d'origine conservés, 21 ajoutés (dont un test d'intégration complet).
- `Dockerfile` (utilisateur non root, `HEALTHCHECK`), `docker-compose.yml` avec volume.
- `sonar-project.properties` pour l'analyse SonarQube.

## Bibliothèque de carnets

- Valeurs autorisées : `cover` = `rose-clair`, `rose`, `lavande`, `violet`, `pois-blancs`,
  `pois-pastel` ; `icon` = `lune`, `etoile`, `coeur`, `fleur`, `nuage` ; texte de 20 000 caractères
  au maximum. Toute autre valeur est refusée (erreur 400).
- Base de données : au démarrage, une migration ajoute les colonnes `content`, `cover` et `icon`
  si elles manquent. Les anciennes tâches sont conservées ; leurs champs vides reçoivent une
  couverture rose et une icône lune à l'affichage.
- Interface : fichiers statiques (`src/static`), React compilé dans le navigateur, sans
  ressource chargée depuis Internet (la police Nunito, licence OFL, est incluse dans `src/static/fonts`).
- Adresses de l'interface : `#/` (bibliothèque) et `#/carnet/<id>` (un carnet).
