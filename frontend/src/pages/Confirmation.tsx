// Page de remerciement : attend la validation du paiement par le webhook Stripe
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getOrder } from '../api/products';
import type { Order } from '../api/products';
import { useCart } from '../context/CartContext';
import { eur } from '../format';
import StatusBadge from './StatusBadge';

const POLL_MS = 2000;
const MAX_POLLS = 10;

const Confirmation = () => {
  const { id } = useParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const { refresh } = useCart();

  useEffect(() => {
    if (!id) return;
    let polls = 0;
    let timer: ReturnType<typeof setTimeout>;
    const load = () => getOrder(id)
      .then(({ data }) => {
        setOrder(data);
        if (data.status === 'pending' && ++polls < MAX_POLLS) timer = setTimeout(load, POLL_MS);
        else refresh().catch(() => {}); // le webhook a vidé le panier côté serveur
      })
      .catch(() => setError('Commande introuvable.'));
    load();
    return () => clearTimeout(timer);
  }, [id, refresh]);

  if (error) return <p className="state state--error" role="alert">{error}</p>;
  if (!order) return <p className="state" role="status">Chargement de la commande…</p>;

  const failed = order.status === 'failed';
  const pending = order.status === 'pending';
  const address = order.shippingAddress;
  return (
    <section className="sheet confirm" aria-labelledby="confirm-title">
      {!failed && !pending && <span className="confirm__check" aria-hidden="true">✓</span>}
      <p className="eyebrow">{failed ? 'Paiement non abouti' : pending ? 'Paiement en cours de validation' : 'Paiement confirmé'}</p>
      <h1 id="confirm-title" className="display">{failed ? 'Le paiement n’a pas abouti' : 'Merci pour votre commande !'}</h1>
      <p className="confirm__meta">
        Commande <code className="mono">#{order._id.slice(-8).toUpperCase()}</code>
        <StatusBadge status={order.status} />
      </p>
      {pending && <p className="muted" role="status">Nous attendons la confirmation de Stripe. Vous la retrouverez dans « Mes commandes ».</p>}
      <h2>Vos articles</h2>
      <ul className="recap">
        {order.items.map((it, i) => (
          <li key={i}><span>{it.quantity} × {it.name || 'Produit'}</span><span className="mono">{eur(it.quantity * it.priceAtPurchase)}</span></li>
        ))}
      </ul>
      <p className="confirm__total"><span>Total TTC</span><span className="mono">{eur(order.totalAmount)}</span></p>
      {address && (
        <>
          <h2>Livraison</h2>
          <address>
            {address.name}<br />
            {address.line1}{address.line2 ? `, ${address.line2}` : ''}<br />
            {address.postalCode} {address.city} ({address.country})
            {address.phone && <><br />{address.phone}</>}
          </address>
        </>
      )}
      {!failed && !pending && <p className="muted">Prochaine étape : préparation du colis, livraison sous 48 h.</p>}
      <div className="row">
        {failed
          ? <Link className="btn btn--rust" to="/cart">Revenir au panier</Link>
          : <Link className="btn btn--rust" to="/orders">Suivre mes commandes</Link>}
        <Link className="btn btn--line" to="/#catalogue">Continuer mes achats</Link>
      </div>
    </section>
  );
};

export default Confirmation;
