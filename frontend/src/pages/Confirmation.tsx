// Page de confirmation : attend la validation du paiement par le webhook Stripe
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

  const paid = order && order.status !== 'pending' && order.status !== 'failed';
  return (
    <section className="sheet confirm" aria-labelledby="confirm-title">
      <p className="eyebrow">{paid ? 'Paiement confirmé' : order?.status === 'failed' ? 'Paiement refusé' : 'Paiement en cours de validation'}</p>
      <h1 id="confirm-title" className="display">{order?.status === 'failed' ? 'Le paiement a échoué' : 'Merci pour votre commande'}</h1>
      {order ? (
        <>
          <p className="confirm__meta">
            Commande <code className="mono">#{order._id.slice(-8).toUpperCase()}</code>
            <strong className="mono">{eur(order.totalAmount)}</strong>
            <StatusBadge status={order.status} />
          </p>
          <ul className="recap">
            {order.items.map((it, i) => (
              <li key={i}><span>{it.quantity} × {it.name || 'Produit'}</span><span className="mono">{eur(it.quantity * it.priceAtPurchase)}</span></li>
            ))}
          </ul>
          {order.status === 'pending' && (
            <p className="muted" role="status">Le statut passe à « Payée » dès la confirmation de Stripe (webhook).</p>
          )}
        </>
      ) : <p className="state" role="status">Chargement de la commande…</p>}
      <div className="row">
        <Link className="btn btn--rust" to="/orders">Suivre mes commandes</Link>
        <Link className="btn btn--line" to="/#catalogue">Continuer mes achats</Link>
      </div>
    </section>
  );
};

export default Confirmation;
