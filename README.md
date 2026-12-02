# Octet : plateforme e-commerce fullstack (React, Node.js, MongoDB, Stripe)

Boutique en ligne de produits informatiques (ordinateurs, tablettes, fournitures) : catalogue, panier, paiement par carte avec Stripe Elements (mode test) et confirmation de commande.

- **Backend** : Node.js / Express 5, Mongoose (MongoDB Atlas), Stripe (PaymentIntents + webhook), JWT
- **Frontend** : React 18 + TypeScript, React Router, Axios, React Context, Stripe Elements
- **Qualité** : Jest + Supertest (backend), Jest + Testing Library (frontend)
- **DevOps** : scripts npm, Docker, docker-compose, GitHub Actions, Render + Vercel

## Lancement rapide (pas à pas)

Prérequis : Node.js 20+ et npm. Les fichiers `.env` sont déjà fournis (clés Stripe de test).

1. Dézipper l'archive puis ouvrir un terminal dans le dossier du projet :
   ```
   cd octet-ecommerce
   ```
2. Installer les dépendances (racine, backend, frontend) :
   ```
   npm run install-all
   ```
3. Lancer l'application (API + site, base MongoDB en mémoire déjà remplie de produits) :
   ```
   npm run demo
   ```
   Le premier lancement télécharge un binaire MongoDB (~600 Mo), cela peut prendre quelques minutes.
4. Ouvrir http://localhost:3000 (API sur http://localhost:5000). Créer un compte, ajouter des produits au panier, payer avec la carte de test `4242 4242 4242 4242`, date future, CVC quelconque.
5. Lancer les tests (optionnel) :
   ```
   npm test
   ```

---

## 1. Architecture

```
.
├── backend/                     API REST Express
│   ├── src/
│   │   ├── app.js               Middlewares, routes, gestion centralisée des erreurs
│   │   ├── server.js            Connexion MongoDB puis démarrage HTTP
│   │   ├── models/              Product, Cart, Order, User (Mongoose)
│   │   ├── controllers/         Logique métier (produits, panier, commandes, auth)
│   │   ├── routes/              Déclaration des routes REST
│   │   ├── middleware/auth.js   Vérification du JWT
│   │   ├── services/stripe.service.js  PaymentIntent + vérification de signature webhook
│   │   └── scripts/             seed (catalogue), demo (MongoDB en mémoire)
│   └── tests/                   Jest + Supertest + mongodb-memory-server
├── frontend/                    React + TypeScript (Create React App)
│   ├── public/products/         Photos des produits
│   └── src/
│       ├── api/products.ts      Services Axios (+ intercepteur JWT)
│       ├── context/CartContext.tsx  État global du panier et de l'utilisateur
│       ├── components/          ProductList, Cart, Checkout, CheckoutForm (Stripe Elements)
│       ├── pages/               Login, Confirmation, Orders (suivi des commandes)
│       ├── index.css            Système de design (tokens, composants)
│       └── __tests__/           Tests de composants et d'appels API
├── Dockerfile.backend           Image API (Node 20 alpine)
├── Dockerfile.frontend          Build React multi-stage puis nginx
├── docker-compose.yml           MongoDB + API + frontend en local
├── render.yaml                  Blueprint Render (backend)
├── .github/workflows/deploy.yml Pipeline CI/CD
└── RETOUR_EXPERIENCE.md         Rapport de retour d'expérience
```

### Parcours d'achat

```
React (Vercel)                       API Express (Render)                 Stripe        MongoDB Atlas
──────────────                       ───────────────────                  ──────        ─────────────
Catalogue    GET  /api/products  ──▶ liste des produits ───────────────────────────────▶ products
Panier       POST/PUT/DELETE /api/cart ─▶ contrôle du stock, panier lié à l'utilisateur ▶ carts (TTL 24 h)
Commande     POST /api/orders/checkout ─▶ total recalculé depuis le panier
                                     ──▶ PaymentIntent ──────────────────▶ client_secret
                                     ──▶ commande "pending" ─────────────────────────────▶ orders
Paiement     stripe.confirmCardPayment(client_secret)  ─────────────────▶ débit test
Webhook                              ◀── payment_intent.succeeded ───────
                                     ──▶ commande "paid", stock décrémenté, panier vidé ▶ orders/products
Confirmation GET /api/orders/:id (interrogé jusqu'à ce que le statut change)
```

### API REST

| Méthode | Route | Auth | Rôle |
|---|---|---|---|
| GET | `/api/health` | | Sonde de santé (Render) |
| POST | `/api/auth/register` · `/api/auth/login` | | Inscription / connexion, renvoie un JWT |
| GET | `/api/products` (`?category=PC`) · `/api/products/:id` | | Catalogue |
| GET | `/api/cart` | JWT | Consulter le panier |
| POST | `/api/cart` `{ productId, quantity }` | JWT | Ajouter un article (quantités cumulées, stock vérifié) |
| PUT | `/api/cart/:productId` `{ quantity }` | JWT | Modifier la quantité (0 retire l'article) |
| DELETE | `/api/cart/:productId` | JWT | Supprimer un article |
| POST | `/api/orders/checkout` | JWT | Crée le PaymentIntent et la commande `pending` |
| POST | `/api/orders/webhook` | Signature Stripe | `payment_intent.succeeded` → `paid` ; `payment_failed` → `failed` |
| GET | `/api/orders` · `/api/orders/:id` | JWT | Suivi des commandes de l'utilisateur |

### Modèle de données (Mongoose)

| Modèle | Champs | Contraintes |
|---|---|---|
| **Product** | name, description, price, category, stock, imageUrl | prix ≥ 0, stock ≥ 0, catégorie ∈ {PC, Tablette, Fourniture} |
| **Cart** | user → User, items [{ product → Product, quantity }], expiresAt | 1 panier par utilisateur, quantité entière ≥ 1, index TTL : expire 24 h après la dernière modification |
| **Order** | user → User, items [{ product, name, quantity, priceAtPurchase }], totalAmount, stripePaymentIntentId, status | au moins un article ; statut ∈ {pending, paid, failed, shipped, delivered} |
| **User** | name, email, password | email unique, mot de passe haché (bcrypt) |

`priceAtPurchase` et `name` sont copiés dans la commande : un changement de prix ou la suppression d'un produit ne modifie pas l'historique.

---

## 2. Choix techniques

| Choix | Raison |
|---|---|
| **Panier persisté en base et lié à l'utilisateur (JWT)** | Le panier suit l'utilisateur d'un appareil à l'autre et le serveur dispose d'une source fiable pour calculer le montant. L'authentification JWT (bonus du module 11) est donc intégrée au parcours principal. |
| **Total calculé côté serveur** | Le client n'envoie ni prix ni total au checkout : le montant du PaymentIntent est calculé à partir du panier en base, ce qui empêche toute manipulation du prix. |
| **Webhook = seule source de vérité du paiement** | La redirection du navigateur n'est pas une preuve de paiement. Seul le webhook (signature vérifiée sur le corps brut) passe une commande à `paid`. Le filtre `status: 'pending'` rend le webhook idempotent : un événement rejoué ne décrémente pas le stock deux fois. |
| **Express 5** | Les erreurs des handlers `async` sont transmises automatiquement au middleware d'erreurs : pas de `try/catch` répété dans chaque contrôleur. |
| **Client Stripe instancié à la demande** | L'application et les tests démarrent sans clé Stripe ; une clé manquante produit une erreur explicite au premier paiement. |
| **React Context plutôt que Redux Toolkit** | Un seul état global (utilisateur + panier) : Context suffit, sans dépendance supplémentaire. |
| **Tests backend avec mongodb-memory-server** | Chaque fichier de test démarre sa propre base MongoDB en mémoire : tests isolés, reproductibles, sans serveur à installer, en local comme en CI. Stripe est mocké (`jest.mock`). |
| **Système de design « Impeccable »** | Affiche éditoriale : bandes crème / orange brûlé, ambre `#CC8800` réservé aux fonds (texte encre dessus), Chakra Petch + JetBrains Mono pour les prix. Contrastes WCAG AA, focus visible, cibles ≥ 40 px, navigation clavier, lien d'évitement. |

---

## 3. Installation

Prérequis : Node.js 20+, npm, Git, un compte Stripe (mode test), un cluster MongoDB Atlas (ou MongoDB local).

```bash
git clone <url-du-depot> && cd <depot>
npm run install-all          # racine + backend + frontend
```

### Variables d'environnement

Copier les modèles puis les renseigner (les `.env` ne sont jamais versionnés) :

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

| Fichier | Variable | Description |
|---|---|---|
| backend/.env | `PORT` | Port de l'API (5000) |
| | `MONGODB_URI` | Chaîne de connexion Atlas `mongodb+srv://…/ecommerce` |
| | `STRIPE_SECRET_KEY` | `sk_test_…` (Dashboard Stripe > Développeurs > Clés API) |
| | `STRIPE_WEBHOOK_SECRET` | `whsec_…` (affiché par `stripe listen` ou par le Dashboard) |
| | `JWT_SECRET` | Chaîne aléatoire longue |
| | `FRONTEND_URL` | Origine(s) autorisée(s) par CORS, séparées par des virgules |
| frontend/.env | `REACT_APP_API_URL` | URL de l'API, ex. `http://localhost:5000/api` |
| | `REACT_APP_STRIPE_PUBLIC_KEY` | `pk_test_…` |

### Données de démonstration

```bash
npm run seed                 # insère 9 produits dans MONGODB_URI
```

## 4. Lancement

```bash
npm run dev                  # API (nodemon, :5000) + React (:3000) en simultané
npm run demo                 # idem, avec une base MongoDB en mémoire déjà remplie (sans Atlas)
```

**Webhook Stripe en local** (Stripe CLI) :

```bash
stripe login
stripe listen --forward-to localhost:5000/api/orders/webhook
# copier le whsec_… affiché dans STRIPE_WEBHOOK_SECRET puis redémarrer l'API
stripe trigger payment_intent.succeeded   # (facultatif) événement de test
```

Carte de test : `4242 4242 4242 4242`, date d'expiration future, CVC quelconque. Paiement refusé : `4000 0000 0000 0002`.

**Avec Docker** :

```bash
REACT_APP_STRIPE_PUBLIC_KEY=pk_test_... docker compose up --build
# MongoDB :27017, API :5000, frontend :3000 (puis : docker compose exec backend node src/scripts/seed.js)
```

## 5. Tests

```bash
npm test                     # backend puis frontend
npm test --prefix backend    # Jest + Supertest : produits, panier, checkout, webhook, service Stripe
npm test --prefix frontend   # Testing Library : ProductList, Cart, appels API
```

| Suite | Ce qui est vérifié |
|---|---|
| `backend/tests/products.test.js` | Liste, filtre par catégorie, 404 / 400, validation du modèle |
| `backend/tests/cart.test.js` | Auth requise, ajout et cumul, contrôle du stock, quantités invalides, PUT/DELETE |
| `backend/tests/orders.test.js` | Checkout (total serveur, panier vide, stock, échec Stripe), webhook (signature, paid, idempotence, failed), isolation des commandes par utilisateur |
| `backend/tests/stripe.service.test.js` | Conversion en centimes, paramètres du PaymentIntent, montant minimum, vérification de signature |
| `frontend/src/__tests__/ProductList.test.tsx` | Chargement, erreur API, rupture de stock, ajout au panier, erreur serveur, visiteur, filtres |
| `frontend/src/__tests__/Cart.test.tsx` | État vide, total, boutons +/−, limite de stock, suppression, erreur API |
| `frontend/src/__tests__/api.test.ts` | URLs et méthodes, en-tête JWT, checkout sans montant, extraction des messages d'erreur |

## 6. CI/CD (GitHub Actions)

`.github/workflows/deploy.yml`, à chaque push et pull request :

1. **backend** : `npm ci` puis `npm test` (MongoDB en mémoire, aucun secret requis)
2. **frontend** : `npm ci`, `npm test`, `npm run build`
3. **docker** : construction des deux images
4. **deploy** (push sur `main` uniquement, si tout est vert) : Deploy Hook Render pour le backend, `vercel deploy --prod` pour le frontend

Secrets GitHub à créer (Settings > Secrets and variables > Actions) : `RENDER_DEPLOY_HOOK_URL`, `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`.

## 7. Déploiement

### Backend sur Render

1. MongoDB Atlas : créer un cluster, un utilisateur, autoriser l'accès réseau (`0.0.0.0/0` pour Render), récupérer `MONGODB_URI`.
2. Render > **New > Blueprint** et sélectionner le dépôt : `render.yaml` crée le service `ecommerce-backend` (racine `backend`, `npm start`, sonde `/api/health`).
3. Renseigner `MONGODB_URI`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `FRONTEND_URL` (URL Vercel).
4. Settings > Deploy Hook : copier l'URL dans le secret GitHub `RENDER_DEPLOY_HOOK_URL`.
5. Peupler la base : `MONGODB_URI=… npm run seed --prefix backend` depuis votre poste.

### Webhook Stripe en production

Dashboard Stripe (mode test) > Développeurs > Webhooks > **Ajouter un endpoint** :
`https://<service>.onrender.com/api/orders/webhook`, événements `payment_intent.succeeded` et `payment_intent.payment_failed`. Copier le secret de signature dans `STRIPE_WEBHOOK_SECRET` sur Render.

### Frontend sur Vercel

1. Vercel > **Add New Project** et importer le dépôt, **Root Directory** : `frontend` (preset Create React App).
2. Variables : `REACT_APP_API_URL=https://<service>.onrender.com/api`, `REACT_APP_STRIPE_PUBLIC_KEY=pk_test_…`.
3. `vercel.json` redirige toutes les routes vers `index.html` (React Router).
4. Pour la CI : `npx vercel link` dans `frontend/`, puis reporter `orgId` et `projectId` (`.vercel/project.json`) dans les secrets GitHub.

### Vérification de bout en bout

Catalogue affiché → inscription → ajout au panier → modification des quantités → « Valider et payer » → carte `4242…` → page de confirmation passant de « En attente » à « Payée » → stock décrémenté dans le catalogue → commande visible dans « Mes commandes ».

---

## 8. Correspondance avec les modules du workshop

| Module | Réalisation |
|---|---|
| 1. Initialisation | Monorepo `backend/` + `frontend/`, scripts npm, `.env.example`, `.gitignore` |
| 2. Modélisation | `Product`, `Cart` (items, quantités, expiration TTL), `Order` (utilisateur, items, total, id Stripe, statut), `User` |
| 3. API Produits et Panier | Liste des produits, ajout, consultation, modification des quantités, suppression |
| 4. Intégration Stripe | PaymentIntent, commande `pending`, webhook signé, Stripe CLI |
| 5. Tests backend | 4 suites Jest + Supertest, Stripe mocké, base isolée en mémoire |
| 6. Initialisation frontend | React + TypeScript, services Axios, React Router, variables `REACT_APP_*` |
| 7. Composants principaux | `ProductList`, `Cart`, `Checkout` + `CheckoutForm` (Stripe Elements), `Confirmation`, panier via React Context |
| 8. Tests frontend | Testing Library + Jest : rendu conditionnel, interactions, erreurs, appels API |
| 9. Automatisation et CI/CD | Scripts `install-all`, `build`, `start`, `dev` (concurrently), `test` ; Dockerfiles ; docker-compose ; GitHub Actions |
| 10. Déploiement | Render (`render.yaml`) + Vercel (`vercel.json`), procédure ci-dessus |
| 11. Bonus | Décrémentation du stock après paiement, page « Mes commandes », authentification JWT liant le panier à l'utilisateur |

Rapport de retour d'expérience : [RETOUR_EXPERIENCE.md](RETOUR_EXPERIENCE.md).
