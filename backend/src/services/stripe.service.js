import Stripe from 'stripe';

// Instanciation paresseuse : l'application (et les tests) démarre sans clé Stripe
let client;
export const getStripe = () => {
  if (!client) {
    if (!process.env.STRIPE_SECRET_KEY) throw new Error('STRIPE_SECRET_KEY manquante');
    client = new Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return client;
};

export const toCents = (amount) => Math.round(Number(amount) * 100);

export const createPaymentIntent = async (amount, metadata = {}, currency = 'eur') => {
  const cents = toCents(amount);
  if (!Number.isFinite(cents) || cents < 50) throw new Error('Montant invalide (minimum 0,50 €)');
  return getStripe().paymentIntents.create({
    amount: cents, // Stripe travaille en centimes
    currency,
    metadata,
    automatic_payment_methods: { enabled: true }
  });
};

// Vérifie la signature Stripe sur le corps brut de la requête
export const constructWebhookEvent = (rawBody, signature) =>
  getStripe().webhooks.constructEvent(rawBody, signature, process.env.STRIPE_WEBHOOK_SECRET);
