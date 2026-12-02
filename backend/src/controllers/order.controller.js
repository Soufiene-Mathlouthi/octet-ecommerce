import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Cart from '../models/Cart.js';
import { createPaymentIntent, constructWebhookEvent } from '../services/stripe.service.js';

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

  const paymentIntent = await createPaymentIntent(totalAmount, { userId: String(req.user.id) });
  const order = await Order.create({
    user: req.user.id,
    items,
    totalAmount,
    stripePaymentIntentId: paymentIntent.id,
    status: 'pending'
  });
  res.status(201).json({ clientSecret: paymentIntent.client_secret, orderId: order._id, totalAmount });
};

// Webhook Stripe : seule source de vérité pour passer une commande à "paid"
export const stripeWebhook = async (req, res) => {
  let event;
  try {
    event = constructWebhookEvent(req.body, req.headers['stripe-signature']);
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  const paymentIntent = event.data.object;
  if (event.type === 'payment_intent.succeeded') {
    // Filtre sur 'pending' : un webhook rejoué ne décrémente pas le stock deux fois
    const order = await Order.findOneAndUpdate(
      { stripePaymentIntentId: paymentIntent.id, status: 'pending' },
      { status: 'paid' }
    );
    if (order) {
      // Module 11 (bonus) : décrémentation du stock après paiement
      await Promise.all(order.items.map(item =>
        Product.updateOne({ _id: item.product }, { $inc: { stock: -item.quantity } })
      ));
      await Cart.deleteOne({ user: order.user });
    }
  } else if (event.type === 'payment_intent.payment_failed') {
    await Order.updateOne({ stripePaymentIntentId: paymentIntent.id, status: 'pending' }, { status: 'failed' });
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
