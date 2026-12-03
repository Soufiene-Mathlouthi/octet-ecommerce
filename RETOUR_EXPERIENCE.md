# Rapport de retour d'expérience

## Déroulement

| Jours | Travail réalisé |
|---|---|
| 1-2 | Monorepo, scripts npm, modèles Mongoose (Product, Cart, Order, User) et leurs contraintes de validation |
| 3-5 | API produits et panier, authentification JWT, intégration Stripe (Checkout, webhook, Stripe CLI), tests backend |
| 6-7 | Frontend React/TypeScript : services Axios, routage, Context, composants, redirection vers Stripe Checkout, tests frontend |
| 8 | Dockerfiles, docker-compose, pipeline GitHub Actions, déploiement Render et Vercel |
| 9-10 | Bonus (stock, suivi des commandes), système de design et accessibilité, documentation, préparation de la soutenance |

## Difficultés rencontrées et solutions

**1. Signature du webhook Stripe toujours invalide.**
`stripe.webhooks.constructEvent` exige le corps brut de la requête, mais `express.json()` l'avait déjà transformé en objet. La route du webhook est donc déclarée avec `express.raw()` *avant* `express.json()` dans `app.js`.

**2. Confiance dans le montant envoyé par le client.**
Au départ, le frontend envoyait les articles et le total au checkout : un utilisateur pouvait modifier la requête et payer 1 €. Le serveur recalcule désormais le total à partir du panier en base et des prix des produits. Un test le vérifie (`orders.test.js` : le `totalAmount` envoyé par le client est ignoré).

**3. Webhook rejoué : stock décrémenté deux fois.**
Stripe peut renvoyer le même événement. La mise à jour ne cible que les commandes encore `pending` (`findOneAndUpdate({ …, status: 'pending' })`) : au second passage, aucune commande ne correspond et le stock reste juste. Un test couvre ce cas.

**4. Tests dépendants d'une base MongoDB installée.**
Les tests échouaient sur un poste sans MongoDB et nécessitaient un service dans la CI. Avec `mongodb-memory-server`, chaque suite démarre sa propre base en mémoire : les tests sont isolés et tournent partout sans configuration.

**5. Le SDK Stripe plantait au chargement sans clé.**
`new Stripe(undefined)` lève une exception à l'import du module, ce qui bloquait le démarrage des tests et de la CI. Le client est maintenant créé à la demande (`getStripe()`), avec un message d'erreur explicite si la clé manque.

**6. Mocker les modules ES avec Jest.**
Le backend est en modules ES (`"type": "module"`). `jest.mock` a besoin d'une transformation Babel (`babel.config.cjs`), et les variables utilisées dans une factory `jest.mock` doivent être préfixées par `mock` pour être autorisées lors du hoisting.

**7. Page de confirmation affichée avant le webhook.**
Le navigateur arrive sur la confirmation avant que Stripe n'ait appelé le webhook : la commande est encore `pending`. La page interroge l'API toutes les 2 secondes (10 essais au maximum) et affiche le statut réel.

## Ce que j'ai appris

- Le paiement en ligne est asynchrone : le webhook signé fait foi, pas le navigateur.
- Tout ce qui vient du client doit être revalidé côté serveur (quantités entières, stock, prix).
- Des tests isolés (base en mémoire, Stripe mocké) rendent la CI fiable et rapide.
- L'accessibilité se prévoit dès le système de design : couleurs réservées aux fonds quand le contraste du texte est insuffisant, focus visible, cibles tactiles suffisantes.

## Pistes d'amélioration

- Interface d'administration (CRUD produits, passage des commandes en `shipped` / `delivered`).
- Réservation du stock pendant le paiement, pour éviter qu'un même dernier article soit payé deux fois.
- Panier invité (stocké localement) fusionné avec le panier du compte à la connexion.
- Tests de bout en bout (Playwright) sur le parcours complet avec Stripe en mode test.
