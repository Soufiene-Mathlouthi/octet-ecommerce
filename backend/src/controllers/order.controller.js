import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Cart from '../models/Cart.js';
import { createCheckoutSession, constructWebhookEvent } from '../services/stripe.service.js';

// Le montant est recalculé côté serveur à partir du panier en base :
// le client ne peut modifier ni les prix ni le total.
export const checkout = async (req, res) => {
  const cart = await Cart.findOne({ user: req.user.id }).populate('items.product');
  const lines = (cart?.items || []).filter(i => i.product);
  if (!lines.length) return res.status(400).json({ message: 'Panier vide' });

  const outOfStock = lines.find(i => i.quantity > i.product.stock);
  if (outOfStock) return res.status(409).json({ message: `Stock insuffisant pour ${outOfStock.product.name}` });

  const items = lines.map(i => ({
    product: i.product._id,
    name: i.product.name,
    quantity: i.quantity,
    priceAtPurchase: i.product.price
  }));
  // arrondi au centime pour éviter les erreurs de virgule flottante
  const totalAmount = Math.round(items.reduce((s, i) => s + i.quantity * i.priceAtPurchase, 0) * 100) / 100;

  // l'identifiant est généré avant l'appel : Stripe en a besoin pour l'URL de retour
  const orderId = new mongoose.Types.ObjectId();
  const siteUrl = (process.env.FRONTEND_URL || 'http://localhost:3000').split(',')[0].trim().replace(/\/$/, '');
  const session = await createCheckoutSession({ orderId: String(orderId), userId: String(req.user.id), items, siteUrl });
  await Order.create({ _id: orderId, user: req.user.id, items, totalAmount, stripeSessionId: session.id });
  res.status(201).json({ url: session.url, orderId, totalAmount });
};

// Adresse saisie sur la page Stripe (son emplacement dépend de la version d'API du webhook)
const toAddress = (session) => {
  const shipping = session.shipping_details || session.collected_information?.shipping_details;
  if (!shipping?.address) return undefined;
  const { line1, line2, postal_code: postalCode, city, country } = shipping.address;
  return { name: shipping.name, line1, line2, postalCode, city, country, phone: session.customer_details?.phone };
};

// Webhook Stripe : seule source de vérité pour passer une commande à "paid"
export const stripeWebhook = async (req, res) => {
  let event;
  try {
    event = constructWebhookEvent(req.body, req.headers['stripe-signature']);
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  const session = event.data.object;
  if (event.type === 'checkout.session.completed' && session.payment_status === 'paid') {
    // Une commande "failed" peut encore être payée ; une commande déjà "paid" est ignorée,
    // donc un webhook rejoué ne décrémente pas le stock deux fois
    const order = await Order.findOneAndUpdate(
      { stripeSessionId: session.id, status: { $in: ['pending', 'failed'] } },
      { status: 'paid', stripePaymentIntentId: session.payment_intent, shippingAddress: toAddress(session) }
    );
    if (order) {
      // Module 11 (bonus) : décrémentation du stock après paiement
      await Promise.all(order.items.map(item =>
        Product.updateOne({ _id: item.product }, { $inc: { stock: -item.quantity } })
      ));
      await Cart.deleteOne({ user: order.user });
    }
  } else if (event.type === 'checkout.session.expired') {
    // Une carte refusée reste réessayable sur la page Stripe : seul l'abandon met la commande en échec
    await Order.updateOne({ stripeSessionId: session.id, status: 'pending' }, { status: 'failed' });
  }
  res.json({ received: true });
};

// Module 11 (bonus) : suivi des commandes de l'utilisateur connecté
export const getMyOrders = async (req, res) => {
  res.json(await Order.find({ user: req.user.id }).sort({ createdAt: -1 }));
};

export const getOrder = async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user.id });
  if (!order) return res.status(404).json({ message: 'Commande introuvable' });
  res.json(order);
};
