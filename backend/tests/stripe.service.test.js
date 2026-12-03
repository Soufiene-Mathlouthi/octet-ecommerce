// Tests unitaires du service Stripe : le SDK est mocké
import Stripe from 'stripe';
import { createCheckoutSession, constructWebhookEvent, toCents } from '../src/services/stripe.service';

const mockCreate = jest.fn();
const mockConstructEvent = jest.fn();
jest.mock('stripe', () => jest.fn(() => ({ checkout: { sessions: { create: mockCreate } }, webhooks: { constructEvent: mockConstructEvent } })));

beforeEach(() => jest.clearAllMocks());

describe('stripe.service', () => {
  it('convertit les euros en centimes sans erreur d\'arrondi', () => {
    expect(toCents(19.99)).toBe(1999);
    expect(toCents(0.1 + 0.2)).toBe(30);
  });

  it('crée une session Checkout en EUR, en centimes, avec adresse de livraison', async () => {
    mockCreate.mockResolvedValue({ id: 'cs_1', url: 'u' });
    await createCheckoutSession({ orderId: 'o1', userId: 'u1', siteUrl: 'http://site', items: [{ name: 'PC', quantity: 2, priceAtPurchase: 19.99 }] });
    expect(mockCreate).toHaveBeenCalledWith(expect.objectContaining({
      mode: 'payment',
      line_items: [{ quantity: 2, price_data: { currency: 'eur', unit_amount: 1999, product_data: { name: 'PC' } } }],
      shipping_address_collection: expect.anything(),
      success_url: 'http://site/confirmation/o1'
    }));
    expect(Stripe).toHaveBeenCalledWith('sk_test_placeholder');
  });

  it('vérifie la signature du webhook avec le secret configuré', () => {
    mockConstructEvent.mockReturnValue({ type: 'checkout.session.completed' });
    const body = Buffer.from('{}');
    expect(constructWebhookEvent(body, 'sig').type).toBe('checkout.session.completed');
    expect(mockConstructEvent).toHaveBeenCalledWith(body, 'sig', 'whsec_test');
  });
});
