# Kairos Notes — TP3 Docker Compose

Application de prise de notes full-stack conteneurisée avec Docker Compose. Le projet regroupe un frontend React/Vite, une API Express, une base de données MongoDB et un reverse proxy nginx, le tout orchestré dans un environnement Docker.

---

## Architecture

Le projet est découpé en 4 services Docker :

```
Browser
   │
   ▼
nginx (port 8080)
   ├── /api  →  api (Express :5000)
   │                 └── database (MongoDB :27017)
   │
   └── /     →  client (Vite :5173)  ← dev seulement
                 dist/ statique       ← prod seulement
```

| Service    | Rôle                          | Image / Build     |
|------------|-------------------------------|-------------------|
| `client`   | Frontend React + Vite         | build local       |
| `api`      | Backend Express               | build local       |
| `database` | Base de données MongoDB       | `mongo:7`         |
| `nginx`    | Reverse proxy                 | `nginx:stable-alpine` |

---

## Lancement en développement

Le mode dev utilise le serveur Vite avec hot reload, proxyfié par nginx.

```bash
docker compose up --build
```

L'application est accessible sur : [http://localhost:8080](http://localhost:8080)

L'API est aussi accessible directement sur : [http://localhost:5000](http://localhost:5000)

> Pour tout arrêter proprement :
> ```bash
> docker compose down
> ```

---

## Lancement en production

En production, nginx sert directement les fichiers statiques buildés, sans passer par le serveur Vite.

**Étape 1 — Builder le frontend :**

```bash
cd client
npm install
npm run build
cd ..
```

**Étape 2 — Lancer les services prod :**

```bash
docker compose -f docker-compose.prod.yml up --build
```

L'application est accessible sur : [http://localhost:8080](http://localhost:8080)

> En prod, le service `client` n'existe plus. nginx sert le dossier `client/dist/` directement.

---

## Variables d'environnement

Les variables sont définies directement dans `docker-compose.yml` pour l'environnement dev.

| Variable    | Valeur                                      | Service |
|-------------|---------------------------------------------|---------|
| `MONGO_URL` | `mongodb://database:27017/kairosnotes`      | `api`   |
| `PORT`      | `5000`                                      | `api`   |

Un fichier `api/.env` peut être utilisé en développement local (hors Docker) :

```env
MONGO_URL=mongodb://localhost:27017/kairosnotes
PORT=5000
```

---

## Routes de l'API

Base URL : `http://localhost:8080/api`

| Méthode | Route          | Description                        | Body attendu          |
|---------|----------------|------------------------------------|-----------------------|
| GET     | `/api/health`  | Vérifie que l'API est en ligne     | —                     |
| GET     | `/api/items`   | Retourne toutes les notes          | —                     |
| POST    | `/api/items`   | Crée une nouvelle note             | `{ "title": "..." }` |

**Exemple de réponse — GET `/api/health` :**
```json
{
  "status": "ok",
  "message": "API fonctionnelle"
}
```

**Exemple de réponse — POST `/api/items` :**
```json
{
  "_id": "664a1f...",
  "title": "Ma note",
  "createdAt": "2026-05-18T..."
}
```

---

## Problèmes rencontrés

### nginx affichait sa page par défaut

Au premier lancement, nginx montrait sa page de bienvenue au lieu du frontend. Le problème venait du fait que le fichier de config était monté dans `/etc/nginx/conf.d/default.conf` mais le fichier existant n'était pas écrasé correctement. La solution était de bien nommer le volume dans `docker-compose.yml` et de vérifier que le chemin du fichier local était correct.

### Reverse proxy avec Vite — erreur "Blocked request"

C'est le problème le plus tricky du projet. Quand nginx proxy les requêtes vers le serveur Vite (`http://client:5173`), Vite reçoit un header `Host` qu'il ne reconnaît pas et bloque la requête avec :

```
Blocked request. This host ("client") is not allowed.
```

Depuis Vite 5.x, il y a une vérification de sécurité sur les hosts autorisés. Le fix était d'ajouter dans `vite.config.js` :

```js
server: {
  host: '0.0.0.0',
  allowedHosts: ['client', 'localhost'],
  hmr: { clientPort: 8080 },
}
```

Le `hmr.clientPort: 8080` est aussi important : sans ça, le hot reload casse parce que Vite essaie de connecter le websocket sur le port 5173, qui n'est pas accessible depuis le navigateur (c'est nginx sur 8080 qui est en frontal).

### Conflit sur le port 80

En essayant de lancer nginx sur le port 80 en direct, le port était déjà utilisé par un autre processus sur la machine hôte (WSL2). La solution a été de mapper nginx sur le port `8080` côté hôte (`8080:80` dans docker-compose), ce qui évite tout conflit sans avoir besoin des droits root.

### Erreur de build lightningcss sous WSL/Linux

Lors du `npm run build` du frontend en dehors de Docker (directement sous WSL), une erreur apparaissait liée à `lightningcss` qui ne trouvait pas le bon binaire pour la plateforme Linux. La cause : le dossier `node_modules` avait été installé sous Windows et les binaires natifs ne correspondaient pas. La solution était de supprimer `node_modules` et de refaire un `npm install` directement dans l'environnement WSL, ou simplement de faire le build depuis le container Docker qui lui est bien sous Linux.

---

## Conclusion

Le projet tourne correctement en dev et en prod via Docker Compose. Le plus gros challenge était la configuration du reverse proxy nginx avec Vite, notamment à cause des nouvelles restrictions de sécurité introduites dans Vite 5. Une fois le `vite.config.js` correctement configuré et les headers WebSocket ajoutés dans `nginx.conf`, tout s'est mis en place. L'architecture dev/prod est bien séparée : en dev on garde le hot reload via Vite, en prod nginx sert directement les fichiers statiques.
