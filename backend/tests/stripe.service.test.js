// Tests unitaires du service Stripe : le SDK est mocké
import Stripe from 'stripe';
import { createPaymentIntent, constructWebhookEvent, toCents } from '../src/services/stripe.service';

const mockCreate = jest.fn();
const mockConstructEvent = jest.fn();
jest.mock('stripe', () => jest.fn(() => ({ paymentIntents: { create: mockCreate }, webhooks: { constructEvent: mockConstructEvent } })));

beforeEach(() => jest.clearAllMocks());

describe('stripe.service', () => {
  it('convertit les euros en centimes sans erreur d\'arrondi', () => {
    expect(toCents(19.99)).toBe(1999);
    expect(toCents(0.1 + 0.2)).toBe(30);
  });

  it('crée un PaymentIntent en EUR, en centimes', async () => {
    mockCreate.mockResolvedValue({ id: 'pi_1', client_secret: 'secret' });
    const pi = await createPaymentIntent(1551, { userId: 'u1' });
    expect(pi.id).toBe('pi_1');
    expect(mockCreate).toHaveBeenCalledWith({
      amount: 155100, currency: 'eur', metadata: { userId: 'u1' }, automatic_payment_methods: { enabled: true }
    });
    expect(Stripe).toHaveBeenCalledWith('sk_test_placeholder');
  });

  it('refuse un montant inférieur au minimum Stripe', async () => {
    await expect(createPaymentIntent(0.2)).rejects.toThrow('Montant invalide');
    await expect(createPaymentIntent('abc')).rejects.toThrow('Montant invalide');
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('vérifie la signature du webhook avec le secret configuré', () => {
    mockConstructEvent.mockReturnValue({ type: 'payment_intent.succeeded' });
    const body = Buffer.from('{}');
    expect(constructWebhookEvent(body, 'sig').type).toBe('payment_intent.succeeded');
    expect(mockConstructEvent).toHaveBeenCalledWith(body, 'sig', 'whsec_test');
  });
});
