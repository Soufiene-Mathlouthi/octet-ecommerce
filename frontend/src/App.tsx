import { useEffect, useState } from 'react';
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { CartProvider, useCart } from './context/CartContext';
import ProductList, { CATEGORIES } from './components/ProductList';
import Cart from './components/Cart';
import Checkout from './components/Checkout';
import Login from './pages/Login';
import Confirmation from './pages/Confirmation';
import Orders from './pages/Orders';
import { eur } from './format';
import { BoxIcon, CartIcon, SearchIcon, UserIcon } from './components/Icons';

// Routes réservées aux utilisateurs connectés (panier lié au compte via JWT)
const Private = ({ children }: { children: JSX.Element }) => {
  const { user } = useCart();
  const location = useLocation();
  return user ? children : <Navigate to="/login" replace state={{ from: location.pathname }} />;
};

const Header = () => {
  const { user, count, total, logout } = useCart();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const navigate = useNavigate();
  const cat = params.get('cat') || '';

  useEffect(() => { setQ(params.get('q') || ''); }, [params]);

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(q.trim() ? `/?q=${encodeURIComponent(q.trim())}#catalogue` : '/');
  };

  return (
    <header className="site-header">
      <a href="#contenu" className="skip">Aller au contenu</a>
      <div className="mainbar wrap">
        <Link to="/" className="brand" aria-label="Octet, accueil">
          <span className="brand__mark" aria-hidden="true">O</span>octet
        </Link>
        <form className="search" role="search" onSubmit={search}>
          <label htmlFor="q" className="visually-hidden">Rechercher un produit</label>
          <input id="q" type="search" placeholder="PC, tablette, clavier…" value={q} onChange={e => setQ(e.target.value)} />
          <button type="submit" aria-label="Lancer la recherche"><SearchIcon className="ico" /></button>
        </form>
        <nav className="actions" aria-label="Mon compte">
          {user ? (
            <>
              <NavLink to="/orders" className="action"><BoxIcon className="ico" /><span>Commandes</span></NavLink>
              <button type="button" className="action" onClick={logout}>
                <UserIcon className="ico" /><span>Déconnexion<small>{user.name}</small></span>
              </button>
            </>
          ) : (
            <NavLink to="/login" className="action"><UserIcon className="ico" /><span>Connexion</span></NavLink>
          )}
          <NavLink to="/cart" className="cart-btn" aria-label={`Panier : ${count} article${count > 1 ? 's' : ''}, ${eur(total)}`}>
            <CartIcon className="ico" />
            <span className="mono">{eur(total)}</span>
            {count > 0 && <b className="cart-btn__count">{count}</b>}
          </NavLink>
        </nav>
      </div>
      <nav className="catbar" aria-label="Catégories">
        <div className="wrap catbar__inner">
          <Link to="/#catalogue" className={!cat ? 'on' : ''}>Tout</Link>
          {CATEGORIES.map(c => (
            <Link key={c.value} to={`/?cat=${c.value}#catalogue`} className={cat === c.value ? 'on' : ''}>{c.label}</Link>
          ))}
        </div>
      </nav>
    </header>
  );
};

const Home = () => {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const cat = params.get('cat') || '';
  return (
    <main id="contenu">
      {!q && !cat && (
        <>
          <section className="band band--rust hero" aria-labelledby="hero-title">
            <div className="wrap hero__inner">
              <div className="hero__text">
                <p className="eyebrow eyebrow--light">Matériel informatique · Paiement sécurisé</p>
                <h1 id="hero-title">Du PC gamer<br />à la souris.<br /><span>Tout est là.</span></h1>
                <p className="hero__lead">Ordinateurs, tablettes et fournitures, prix en euros TTC, paiement par carte via Stripe.</p>
                <div className="hero__cta">
                  <Link to="/?cat=PC#catalogue" className="btn btn--amber btn--lg">Voir les ordinateurs</Link>
                  <Link to="/?cat=Tablette#catalogue" className="btn btn--line-light btn--lg">Tablettes</Link>
                </div>
              </div>
              <figure className="hero__poster">
                <img src="/products/pc-gamer-rtx-4070.jpg" alt="PC Gamer avec carte graphique RTX 4070" />
                <figcaption><span>PC Gamer</span><strong className="mono">1 500 €</strong></figcaption>
              </figure>
            </div>
          </section>
          <section className="band band--cream" aria-label="Nos engagements">
            <ol className="wrap perks">
              <li><span className="perks__n mono">01</span><strong>Livraison 48 h</strong><span>Expédition rapide en France.</span></li>
              <li><span className="perks__n mono">02</span><strong>Paiement Stripe</strong><span>Carte bancaire, données jamais stockées.</span></li>
              <li><span className="perks__n mono">03</span><strong>Suivi de commande</strong><span>Le statut depuis votre compte.</span></li>
            </ol>
          </section>
        </>
      )}
      <section className="band band--paper" id="catalogue">
        <div className="wrap">
          <ProductList query={q} category={cat} onCategory={c => setParams(c ? { cat: c } : {})} />
        </div>
      </section>
    </main>
  );
};

const Page = ({ children }: { children: React.ReactNode }) => (
  <main id="contenu" className="band band--cream band--page"><div className="wrap">{children}</div></main>
);

const Footer = () => (
  <footer className="site-footer">
    <div className="wrap site-footer__cols">
      <div>
        <Link to="/" className="brand brand--light"><span className="brand__mark" aria-hidden="true">O</span>octet</Link>
        <p>Boutique en ligne de matériel informatique.</p>
      </div>
      <nav aria-label="Catalogue">
        <h2>Catalogue</h2>
        {CATEGORIES.map(c => <Link key={c.value} to={`/?cat=${c.value}#catalogue`}>{c.label}</Link>)}
      </nav>
      <nav aria-label="Compte">
        <h2>Compte</h2>
        <Link to="/login">Connexion</Link>
        <Link to="/orders">Mes commandes</Link>
        <Link to="/cart">Panier</Link>
      </nav>
    </div>
    <p className="wrap site-footer__legal">© {new Date().getFullYear()} Octet · Projet de workshop · Stripe en mode test</p>
  </footer>
);

const App = () => (
  <CartProvider>
    <BrowserRouter>
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Page><Login /></Page>} />
        <Route path="/cart" element={<Private><Page><Cart /></Page></Private>} />
        <Route path="/checkout" element={<Private><Page><Checkout /></Page></Private>} />
        <Route path="/confirmation/:id" element={<Private><Page><Confirmation /></Page></Private>} />
        <Route path="/orders" element={<Private><Page><Orders /></Page></Private>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Footer />
    </BrowserRouter>
  </CartProvider>
);

export default App;
