// Checkout : création de la commande puis paiement avec Stripe Elements
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import { checkout, errorMessage } from '../api/products';
import type { CheckoutResponse } from '../api/products';
import { useCart } from '../context/CartContext';
import CheckoutForm from './CheckoutForm';
import { eur } from '../format';
import { ShieldIcon } from './Icons';

const stripeKey = process.env.REACT_APP_STRIPE_PUBLIC_KEY;
const stripePromise = stripeKey ? loadStripe(stripeKey) : null;

const Checkout = () => {
  const { items, total } = useCart();
  const [payment, setPayment] = useState<CheckoutResponse | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!items.length && !payment) {
    return (
      <section className="sheet empty-state">
        <h1 className="display">Rien à payer</h1>
        <p className="muted">Votre panier est vide.</p>
        <Link className="btn btn--rust" to="/#catalogue">Voir le catalogue</Link>
      </section>
    );
  }

  const startPayment = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await checkout();
      setPayment(data);
    } catch (err) {
      setError(errorMessage(err, 'Impossible de créer la commande. Réessayez.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <ol className="steps" aria-label="Étapes de la commande">
        <li className="done">Panier</li>
        <li className={payment ? 'done' : 'current'} aria-current={!payment ? 'step' : undefined}>Commande</li>
        <li className={payment ? 'current' : ''} aria-current={payment ? 'step' : undefined}>Paiement</li>
      </ol>
      <div className="two-col">
        <section className="sheet" aria-labelledby="checkout-title">
          <h1 id="checkout-title" className="display box-title">{payment ? 'Paiement par carte' : 'Confirmer la commande'}</h1>
          {payment ? (
            stripePromise ? (
              <Elements stripe={stripePromise}>
                <CheckoutForm clientSecret={payment.clientSecret} orderId={payment.orderId} amount={payment.totalAmount} />
              </Elements>
            ) : (
              <p className="state state--error" role="alert">Clé publique Stripe manquante (REACT_APP_STRIPE_PUBLIC_KEY).</p>
            )
          ) : (
            <>
              <p className="muted">Vérifiez vos articles puis validez : la commande est créée en attente et le formulaire de paiement s'affiche.</p>
              {error && <p className="state state--error" role="alert">{error}</p>}
              <button type="button" className="btn btn--rust btn--lg" onClick={startPayment} disabled={loading}>
                {loading ? 'Création de la commande…' : 'Valider et payer'}
              </button>
            </>
          )}
        </section>
        <aside className="sheet summary" aria-label="Récapitulatif">
          <h2>Votre commande</h2>
          <ul className="recap">
            {items.map(i => (
              <li key={i.product._id}><span>{i.quantity} × {i.product.name}</span><span className="mono">{eur(i.quantity * i.product.price)}</span></li>
            ))}
          </ul>
          <dl>
            <div><dt>Livraison</dt><dd className="ok">Offerte</dd></div>
            <div className="summary__total"><dt>Total TTC</dt><dd className="mono">{eur(payment?.totalAmount ?? total)}</dd></div>
          </dl>
          <p className="secure"><ShieldIcon className="ico" /> Paiement sécurisé par Stripe</p>
        </aside>
      </div>
    </div>
  );
};

export default Checkout;
