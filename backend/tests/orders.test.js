import request from 'supertest';
import app from '../src/app';
import Order from '../src/models/Order';
import Product from '../src/models/Product';
import Cart from '../src/models/Cart';
import { createPaymentIntent, constructWebhookEvent } from '../src/services/stripe.service';
import { startDb, clearDb, stopDb, makeProduct, authHeader, userId } from './helpers';

// Stripe est entièrement mocké : aucun appel réseau
jest.mock('../src/services/stripe.service');

beforeAll(startDb);
afterEach(async () => { await clearDb(); jest.clearAllMocks(); });
afterAll(stopDb);

const fillCart = async () => {
  const pc = await makeProduct({ price: 1500, stock: 5 });
  const mouse = await makeProduct({ name: 'Souris', price: 25.5, category: 'Fourniture', stock: 10 });
  await Cart.create({ user: userId, items: [{ product: pc.id, quantity: 1 }, { product: mouse.id, quantity: 2 }] });
  return { pc, mouse };
};

const checkout = () => request(app).post('/api/orders/checkout').set('Authorization', authHeader());

describe('POST /api/orders/checkout', () => {
  it('crée une intention de paiement et une commande en attente à partir du panier', async () => {
    await fillCart();
    createPaymentIntent.mockResolvedValue({ client_secret: 'mock_secret', id: 'pi_123' });

    const res = await checkout().send({ totalAmount: 1 }); // un total envoyé par le client est ignoré
    expect(res.status).toBe(201);
    expect(res.body.clientSecret).toBe('mock_secret');
    expect(res.body.totalAmount).toBe(1551);
    expect(createPaymentIntent).toHaveBeenCalledWith(1551, { userId });

    const order = await Order.findById(res.body.orderId);
    expect(order.status).toBe('pending');
    expect(order.stripePaymentIntentId).toBe('pi_123');
    expect(order.items).toHaveLength(2);
  });

  it('refuse un panier vide', async () => {
    expect((await checkout()).status).toBe(400);
    expect(createPaymentIntent).not.toHaveBeenCalled();
  });

  it('refuse si le stock a baissé depuis l\'ajout au panier', async () => {
    const { pc } = await fillCart();
    await Product.updateOne({ _id: pc.id }, { stock: 0 });
    expect((await checkout()).status).toBe(409);
  });

  it('renvoie 500 si Stripe échoue, sans créer de commande', async () => {
    await fillCart();
    createPaymentIntent.mockRejectedValue(new Error('Stripe down'));
    jest.spyOn(console, 'error').mockImplementation(() => {});
    expect((await checkout()).status).toBe(500);
    expect(await Order.countDocuments()).toBe(0);
  });
});

describe('POST /api/orders/webhook', () => {
  const sendEvent = (type, id = 'pi_123') => {
    constructWebhookEvent.mockReturnValue({ type, data: { object: { id } } });
    return request(app).post('/api/orders/webhook')
      .set('stripe-signature', 'sig').set('Content-Type', 'application/json').send('{}');
  };

  const pendingOrder = async () => {
    const { pc } = await fillCart();
    await Order.create({
      user: userId, totalAmount: 1500, stripePaymentIntentId: 'pi_123',
      items: [{ product: pc.id, quantity: 2, priceAtPurchase: 1500 }]
    });
    return pc;
  };

  it('rejette une signature invalide', async () => {
    constructWebhookEvent.mockImplementation(() => { throw new Error('bad signature'); });
    const res = await request(app).post('/api/orders/webhook').set('Content-Type', 'application/json').send('{}');
    expect(res.status).toBe(400);
  });

  it('payment_intent.succeeded : commande payée, stock décrémenté, panier vidé', async () => {
    const pc = await pendingOrder();
    const res = await sendEvent('payment_intent.succeeded');
    expect(res.status).toBe(200);
    expect((await Order.findOne()).status).toBe('paid');
    expect((await Product.findById(pc.id)).stock).toBe(3);
    expect(await Cart.countDocuments()).toBe(0);
  });

  it('un webhook rejoué ne décrémente pas le stock deux fois', async () => {
    const pc = await pendingOrder();
    await sendEvent('payment_intent.succeeded');
    await sendEvent('payment_intent.succeeded');
    expect((await Product.findById(pc.id)).stock).toBe(3);
  });

  it('payment_intent.payment_failed : commande en échec', async () => {
    await pendingOrder();
    await sendEvent('payment_intent.payment_failed');
    expect((await Order.findOne()).status).toBe('failed');
  });
});

describe('Suivi des commandes', () => {
  it('ne renvoie que les commandes de l\'utilisateur connecté', async () => {
    const { pc } = await fillCart();
    const items = [{ product: pc.id, quantity: 1, priceAtPurchase: 1500 }];
    const mine = await Order.create({ user: userId, totalAmount: 1500, items });
    const other = await Order.create({ user: pc.id, totalAmount: 1500, items });

    const list = await request(app).get('/api/orders').set('Authorization', authHeader());
    expect(list.body.map(o => o._id)).toEqual([mine.id]);
    expect((await request(app).get(`/api/orders/${other.id}`).set('Authorization', authHeader())).status).toBe(404);
  });
});
