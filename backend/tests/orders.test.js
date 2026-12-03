import request from 'supertest';
import app from '../src/app';
import Order from '../src/models/Order';
import Product from '../src/models/Product';
import Cart from '../src/models/Cart';
import { createCheckoutSession, constructWebhookEvent } from '../src/services/stripe.service';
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
  it('crée une session Stripe Checkout et une commande en attente à partir du panier', async () => {
    await fillCart();
    createCheckoutSession.mockResolvedValue({ url: 'https://checkout.stripe.test/c', id: 'cs_123' });

    const res = await checkout().send({ totalAmount: 1 }); // un total envoyé par le client est ignoré
    expect(res.status).toBe(201);
    expect(res.body.url).toBe('https://checkout.stripe.test/c');
    expect(res.body.totalAmount).toBe(1551);
    expect(createCheckoutSession).toHaveBeenCalledWith(expect.objectContaining({ userId, orderId: res.body.orderId }));

    const order = await Order.findById(res.body.orderId);
    expect(order.status).toBe('pending');
    expect(order.stripeSessionId).toBe('cs_123');
    expect(order.items).toHaveLength(2);
  });

  it('refuse un panier vide', async () => {
    expect((await checkout()).status).toBe(400);
    expect(createCheckoutSession).not.toHaveBeenCalled();
  });

  it('refuse si le stock a baissé depuis l\'ajout au panier', async () => {
    const { pc } = await fillCart();
    await Product.updateOne({ _id: pc.id }, { stock: 0 });
    expect((await checkout()).status).toBe(409);
  });

  it('renvoie 500 si Stripe échoue, sans créer de commande', async () => {
    await fillCart();
    createCheckoutSession.mockRejectedValue(new Error('Stripe down'));
    jest.spyOn(console, 'error').mockImplementation(() => {});
    expect((await checkout()).status).toBe(500);
    expect(await Order.countDocuments()).toBe(0);
  });
});

describe('POST /api/orders/webhook', () => {
  const session = {
    id: 'cs_123', payment_status: 'paid', payment_intent: 'pi_123', customer_details: { phone: '+33600000000' },
    shipping_details: { name: 'Ada', address: { line1: '1 rue A', postal_code: '75001', city: 'Paris', country: 'FR' } }
  };
  const sendEvent = (type) => {
    constructWebhookEvent.mockReturnValue({ type, data: { object: session } });
    return request(app).post('/api/orders/webhook')
      .set('stripe-signature', 'sig').set('Content-Type', 'application/json').send('{}');
  };

  const pendingOrder = async () => {
    const { pc } = await fillCart();
    await Order.create({
      user: userId, totalAmount: 1500, stripeSessionId: 'cs_123',
      items: [{ product: pc.id, quantity: 2, priceAtPurchase: 1500 }]
    });
    return pc;
  };

  it('rejette une signature invalide', async () => {
    constructWebhookEvent.mockImplementation(() => { throw new Error('bad signature'); });
    const res = await request(app).post('/api/orders/webhook').set('Content-Type', 'application/json').send('{}');
    expect(res.status).toBe(400);
  });

  it('checkout.session.completed : commande payée, stock décrémenté, panier vidé', async () => {
    const pc = await pendingOrder();
    const res = await sendEvent('checkout.session.completed');
    expect(res.status).toBe(200);
    expect((await Order.findOne()).status).toBe('paid');
    expect((await Product.findById(pc.id)).stock).toBe(3);
    expect(await Cart.countDocuments()).toBe(0);
  });

  it('un webhook rejoué ne décrémente pas le stock deux fois', async () => {
    const pc = await pendingOrder();
    await sendEvent('checkout.session.completed');
    await sendEvent('checkout.session.completed');
    expect((await Product.findById(pc.id)).stock).toBe(3);
  });

  it('enregistre l\'adresse de livraison saisie sur Stripe', async () => {
    await pendingOrder();
    await sendEvent('checkout.session.completed');
    expect((await Order.findOne()).shippingAddress).toMatchObject({ name: 'Ada', city: 'Paris', phone: '+33600000000' });
  });

  it('checkout.session.expired : commande en échec', async () => {
    await pendingOrder();
    await sendEvent('checkout.session.expired');
    expect((await Order.findOne()).status).toBe('failed');
  });

  it('une commande en échec finalement payée passe à "paid"', async () => {
    const pc = await pendingOrder();
    await Order.updateOne({}, { status: 'failed' });
    await sendEvent('checkout.session.completed');
    expect((await Order.findOne()).status).toBe('paid');
    expect((await Product.findById(pc.id)).stock).toBe(3);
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
