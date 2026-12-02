// ProductList : catalogue avec ajout au panier (filtres, tri, recherche)
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { errorMessage, getProducts } from '../api/products';
import type { Product } from '../api/products';
import { useCart } from '../context/CartContext';
import { eur } from '../format';
import { CartIcon, ProductIcon } from './Icons';

export const CATEGORIES = [
  { value: 'PC', label: 'Ordinateurs' },
  { value: 'Tablette', label: 'Tablettes' },
  { value: 'Fourniture', label: 'Fournitures' },
];

interface Props {
  query?: string;
  category?: string;
  onCategory?: (c: string) => void;
}

const ProductList = ({ query = '', category, onCategory }: Props) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState({ text: '', ok: true });
  const [adding, setAdding] = useState('');
  const [localCat, setLocalCat] = useState('');
  const [inStock, setInStock] = useState(false);
  const [sort, setSort] = useState('default');
  const { user, add } = useCart();

  const cat = category ?? localCat;
  const setCat = onCategory ?? setLocalCat;

  useEffect(() => {
    getProducts()
      .then(res => setProducts(res.data))
      .catch(() => setError('Impossible de charger les produits. Vérifiez que le serveur est démarré.'))
      .finally(() => setLoading(false));
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter(p =>
      (!cat || p.category === cat) &&
      (!inStock || p.stock > 0) &&
      (!q || `${p.name} ${p.description || ''}`.toLowerCase().includes(q))
    );
    if (sort === 'asc') list.sort((a, b) => a.price - b.price);
    if (sort === 'desc') list.sort((a, b) => b.price - a.price);
    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [products, cat, inStock, sort, query]);

  const handleAdd = async (p: Product) => {
    setAdding(p._id);
    try {
      await add(p._id, 1);
      setMessage({ text: `« ${p.name} » ajouté au panier.`, ok: true });
    } catch (err) {
      setMessage({ text: errorMessage(err, "Erreur lors de l'ajout au panier."), ok: false });
    } finally {
      setAdding('');
    }
  };

  if (loading) return <p className="state" role="status">Chargement du catalogue…</p>;
  if (error) return <p className="state state--error" role="alert">{error}</p>;

  const count = (c: string) => products.filter(p => p.category === c).length;
  const title = query ? `Résultats pour « ${query} »` : CATEGORIES.find(c => c.value === cat)?.label || 'Tout le catalogue';

  return (
    <div className="shop">
      <div className="shop__head">
        <div>
          <p className="eyebrow">Catalogue</p>
          <h2 className="display">{title}</h2>
        </div>
        <p className="muted mono">{visible.length} produit{visible.length > 1 ? 's' : ''}</p>
      </div>

      <div className="toolbar">
        <fieldset className="chips">
          <legend className="visually-hidden">Catégorie</legend>
          <label className={!cat ? 'chip chip--on' : 'chip'}>
            <input type="radio" name="cat" checked={!cat} onChange={() => setCat('')} />
            Tout <span className="mono">{products.length}</span>
          </label>
          {CATEGORIES.map(c => (
            <label key={c.value} className={cat === c.value ? 'chip chip--on' : 'chip'}>
              <input type="radio" name="cat" checked={cat === c.value} onChange={() => setCat(c.value)} />
              {c.label} <span className="mono">{count(c.value)}</span>
            </label>
          ))}
        </fieldset>
        <div className="toolbar__right">
          <label className="check">
            <input type="checkbox" checked={inStock} onChange={e => setInStock(e.target.checked)} />
            En stock uniquement
          </label>
          <label className="sort">
            <span>Trier</span>
            <select value={sort} onChange={e => setSort(e.target.value)}>
              <option value="default">Par catégorie</option>
              <option value="asc">Prix croissant</option>
              <option value="desc">Prix décroissant</option>
              <option value="name">Nom (A-Z)</option>
            </select>
          </label>
        </div>
      </div>

      <p className={message.ok ? 'toast' : 'toast toast--error'} role="status" aria-live="polite">{message.text}</p>

      {!visible.length ? (
        <div className="empty-box">
          <p><strong>Aucun produit ne correspond.</strong></p>
          <p className="muted">Changez de catégorie ou retirez le filtre de disponibilité.</p>
        </div>
      ) : (
        <ul className="grid">
          {visible.map((p, i) => (
            <li key={p._id || i} className="product">
              <div className="product__media">
                {p.imageUrl ? <img src={p.imageUrl} alt="" loading="lazy" /> : <ProductIcon category={p.category} className="product__art" />}
                {p.stock <= 0
                  ? <span className="flag flag--out">Rupture</span>
                  : p.stock <= 3 && <span className="flag flag--low">Plus que {p.stock}</span>}
              </div>
              <div className="product__body">
                <span className="product__cat mono">{CATEGORIES.find(c => c.value === p.category)?.label || p.category}</span>
                <h3 className="product__name">{p.name}</h3>
                {p.description && <p className="product__desc">{p.description}</p>}
                <div className="product__foot">
                  <strong className="product__price mono">{eur(p.price)}</strong>
                  <span className={p.stock > 0 ? 'avail' : 'avail avail--out'}>{p.stock > 0 ? 'En stock' : 'Indisponible'}</span>
                </div>
                {user ? (
                  <button type="button" className="btn btn--ink btn--block" disabled={p.stock <= 0 || adding === p._id}
                    onClick={() => handleAdd(p)} aria-label={`Ajouter ${p.name} au panier`}>
                    <CartIcon className="ico" /> {adding === p._id ? 'Ajout…' : 'Ajouter au panier'}
                  </button>
                ) : (
                  <Link className="btn btn--line btn--block" to="/login" aria-label={`Se connecter pour ajouter ${p.name} au panier`}>
                    <CartIcon className="ico" /> Se connecter pour acheter
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default ProductList;
