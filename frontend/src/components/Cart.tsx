// Cart : contenu du panier, modification des quantités, suppression
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { errorMessage } from '../api/products';
import { useCart } from '../context/CartContext';
import { eur } from '../format';
import { CartIcon, ProductIcon, ShieldIcon } from './Icons';

const Cart = () => {
  const { items, total, count, update, remove } = useCart();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const run = async (id: string, action: () => Promise<void>) => {
    setBusy(id);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(errorMessage(err, 'La mise à jour du panier a échoué.'));
    } finally {
      setBusy('');
    }
  };

  if (!items.length) {
    return (
      <section className="sheet empty-state" aria-labelledby="cart-title">
        <CartIcon className="empty-state__ico" />
        <h1 id="cart-title" className="display">Votre panier est vide</h1>
        <p className="muted">Parcourez le catalogue et ajoutez vos produits.</p>
        <Link className="btn btn--rust" to="/#catalogue">Découvrir les produits</Link>
      </section>
    );
  }

  return (
    <div className="page">
      <p className="eyebrow">Étape 1 sur 3</p>
      <h1 className="display page__title">Mon panier <span className="muted mono">({count} article{count > 1 ? 's' : ''})</span></h1>
      {error && <p className="state state--error" role="alert">{error}</p>}
      <div className="two-col">
        <section className="sheet" aria-label="Articles du panier">
          <ul className="lines">
            {items.map(({ product, quantity }) => (
              <li key={product._id} className="line" aria-busy={busy === product._id}>
                <div className="line__thumb">{product.imageUrl ? <img src={product.imageUrl} alt="" /> : <ProductIcon category={product.category} />}</div>
                <div className="line__info">
                  <strong>{product.name}</strong>
                  <span className="muted mono">{eur(product.price)} / unité</span>
                  <button type="button" className="link-btn" disabled={!!busy}
                    onClick={() => run(product._id, () => remove(product._id))}>Supprimer<span className="visually-hidden"> {product.name}</span></button>
                </div>
                <div className="stepper" role="group" aria-label={`Quantité de ${product.name}`}>
                  <button type="button" aria-label="Diminuer la quantité" disabled={!!busy}
                    onClick={() => run(product._id, () => update(product._id, quantity - 1))}>−</button>
                  <span className="mono" aria-live="polite">{quantity}</span>
                  <button type="button" aria-label="Augmenter la quantité" disabled={!!busy || quantity >= product.stock}
                    onClick={() => run(product._id, () => update(product._id, quantity + 1))}>+</button>
                </div>
                <strong className="line__total mono">{eur(product.price * quantity)}</strong>
              </li>
            ))}
          </ul>
        </section>

        <aside className="sheet summary" aria-label="Récapitulatif">
          <h2>Récapitulatif</h2>
          <dl>
            <div><dt>Sous-total</dt><dd className="mono">{eur(total)}</dd></div>
            <div><dt>Livraison</dt><dd className="ok">Offerte</dd></div>
            <div className="summary__total"><dt>Total TTC</dt><dd className="mono">{eur(total)}</dd></div>
          </dl>
          <Link className="btn btn--rust btn--block btn--lg" to="/checkout">Passer la commande</Link>
          <Link className="btn btn--line btn--block" to="/#catalogue">Continuer mes achats</Link>
          <p className="secure"><ShieldIcon className="ico" /> Paiement sécurisé par Stripe</p>
        </aside>
      </div>
    </div>
  );
};

export default Cart;
