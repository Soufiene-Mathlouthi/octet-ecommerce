// Checkout : création de la commande puis redirection vers la page de paiement Stripe
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { checkout, errorMessage } from '../api/products';
import { useCart } from '../context/CartContext';
import { eur } from '../format';
import { ShieldIcon } from './Icons';

const Checkout = () => {
  const { items, total } = useCart();
  const [params] = useSearchParams();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // retour arrière depuis Stripe : le navigateur peut restaurer la page avec le bouton bloqué
  useEffect(() => {
    const reset = () => setLoading(false);
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []);

  if (!items.length) {
    return (
      <section className="sheet empty-state">
        <h1 className="display">Rien à payer</h1>
        <p className="muted">Votre panier est vide.</p>
        <Link className="btn btn--rust" to="/#catalogue">Voir le catalogue</Link>
      </section>
    );
  }

  const pay = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await checkout();
      window.location.assign(data.url);
    } catch (err) {
      setError(errorMessage(err, 'Impossible de créer la commande. Réessayez.'));
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <ol className="steps" aria-label="Étapes de la commande">
        <li className="done">Panier</li>
        <li className="current" aria-current="step">Commande</li>
        <li>Paiement</li>
      </ol>
      <div className="two-col">
        <section className="sheet" aria-labelledby="checkout-title">
          <h1 id="checkout-title" className="display box-title">Confirmer la commande</h1>
          {params.get('cancelled') && <p className="state" role="status">Paiement annulé : aucun montant débité, votre panier est conservé.</p>}
          <p className="muted">Vous serez redirigé vers la page sécurisée de Stripe pour saisir votre adresse de livraison et votre carte.</p>
          <p className="muted">Mode test : <span className="mono">4242 4242 4242 4242</span>, date future, CVC quelconque.</p>
          {error && <p className="state state--error" role="alert">{error}</p>}
          <button type="button" className="btn btn--rust btn--lg" onClick={pay} disabled={loading}>
            {loading ? 'Redirection vers Stripe…' : `Payer ${eur(total)}`}
          </button>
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
            <div className="summary__total"><dt>Total TTC</dt><dd className="mono">{eur(total)}</dd></div>
          </dl>
          <p className="secure"><ShieldIcon className="ico" /> Paiement sécurisé par Stripe</p>
        </aside>
      </div>
    </div>
  );
};

export default Checkout;
