// Module 11 (bonus) : page de suivi des commandes
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getOrders } from '../api/products';
import type { Order } from '../api/products';
import { eur } from '../format';
import StatusBadge from './StatusBadge';

const Orders = () => {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getOrders().then(res => setOrders(res.data)).catch(() => setError('Impossible de charger vos commandes.'));
  }, []);

  if (error) return <p className="state state--error" role="alert">{error}</p>;
  if (!orders) return <p className="state" role="status">Chargement…</p>;

  return (
    <section aria-labelledby="orders-title">
      <p className="eyebrow">Mon compte</p>
      <h1 id="orders-title" className="display page__title">Mes commandes</h1>
      {!orders.length && (
        <div className="sheet empty-state">
          <p>Aucune commande pour le moment.</p>
          <Link className="btn btn--rust" to="/#catalogue">Voir le catalogue</Link>
        </div>
      )}
      <ul className="orders">
        {orders.map(o => (
          <li key={o._id} className="sheet order">
            <div className="order__head">
              <code className="mono">#{o._id.slice(-8).toUpperCase()}</code>
              <time dateTime={o.createdAt}>{new Date(o.createdAt).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}</time>
              <StatusBadge status={o.status} />
              <strong className="mono order__total">{eur(o.totalAmount)}</strong>
            </div>
            <ul className="order__items">
              {o.items.map((it, i) => (
                <li key={i}><span>{it.quantity} × {it.name || 'Produit'}</span><span className="mono">{eur(it.priceAtPurchase)}</span></li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default Orders;
