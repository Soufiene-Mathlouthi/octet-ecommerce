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

const SHIPPING_COUNTRIES = ['FR', 'BE', 'CH', 'LU', 'TN'];

// Page de paiement hébergée par Stripe : elle collecte aussi l'adresse de livraison et le téléphone
export const createCheckoutSession = ({ orderId, userId, items, siteUrl }) =>
  getStripe().checkout.sessions.create({
    mode: 'payment',
    payment_method_types: ['card'],
    locale: 'fr',
    line_items: items.map(i => ({
      quantity: i.quantity,
      price_data: { currency: 'eur', unit_amount: toCents(i.priceAtPurchase), product_data: { name: i.name } }
    })),
    shipping_address_collection: { allowed_countries: SHIPPING_COUNTRIES },
    phone_number_collection: { enabled: true },
    client_reference_id: orderId,
    metadata: { orderId, userId },
    success_url: `${siteUrl}/confirmation/${orderId}`,
    cancel_url: `${siteUrl}/checkout?cancelled=1`
  });

// Vérifie la signature Stripe sur le corps brut de la requête
export const constructWebhookEvent = (rawBody, signature) =>
  getStripe().webhooks.constructEvent(rawBody, signature, process.env.STRIPE_WEBHOOK_SECRET);
