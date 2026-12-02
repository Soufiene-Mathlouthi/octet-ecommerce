// Formulaire de paiement intégrant Stripe Elements (CardElement)
import { useState } from 'react';
import { CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { useNavigate } from 'react-router-dom';
import { eur } from '../format';

interface Props { clientSecret: string; orderId: string; amount: number }

const CheckoutForm = ({ clientSecret, orderId, amount }: Props) => {
  const stripe = useStripe();
  const elements = useElements();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [paying, setPaying] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const card = elements?.getElement(CardElement);
    if (!stripe || !card) return;
    setPaying(true);
    setError('');
    const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, { payment_method: { card } });
    if (error) {
      setError(error.message || 'Le paiement a échoué.');
      setPaying(false);
    } else if (paymentIntent && ['succeeded', 'processing'].includes(paymentIntent.status)) {
      // La commande passe à "payée" via le webhook Stripe
      navigate(`/confirmation/${orderId}`);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="pay">
      <span className="label" id="card-label">Carte bancaire</span>
      <div className="card-input" role="group" aria-labelledby="card-label">
        <CardElement options={{
          hidePostalCode: true,
          style: { base: { fontSize: '16px', color: '#111827', fontFamily: '"Chakra Petch", system-ui, sans-serif' }, invalid: { color: '#B91C1C' } }
        }} />
      </div>
      <p className="hint">Mode test : <span className="mono">4242 4242 4242 4242</span>, date future, CVC quelconque.</p>
      {error && <p className="state state--error" role="alert">{error}</p>}
      <button className="btn btn--rust btn--lg" type="submit" disabled={!stripe || paying}>
        {paying ? 'Paiement en cours…' : `Payer ${eur(amount)}`}
      </button>
    </form>
  );
};

export default CheckoutForm;
