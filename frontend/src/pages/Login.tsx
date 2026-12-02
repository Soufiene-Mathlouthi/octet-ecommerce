// Module 11 : connexion / inscription (JWT)
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { errorMessage, login as apiLogin, register as apiRegister } from '../api/products';
import { useCart } from '../context/CartContext';

const Login = () => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const { login } = useCart();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from || '/';

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      const { data } = mode === 'login'
        ? await apiLogin(form.email, form.password)
        : await apiRegister(form.name, form.email, form.password);
      login(data.token, data.user);
      navigate(from, { replace: true });
    } catch (err) {
      setError(errorMessage(err, 'Une erreur est survenue.'));
      setSending(false);
    }
  };

  return (
    <section className="sheet auth" aria-labelledby="auth-title">
      <p className="eyebrow">Mon compte</p>
      <h1 id="auth-title" className="display">{mode === 'login' ? 'Connexion' : 'Créer un compte'}</h1>
      <p className="muted">Le panier est enregistré sur votre compte.</p>
      <form onSubmit={onSubmit} className="form">
        {mode === 'register' && (
          <label className="label">Nom
            <input className="input" name="name" value={form.name} onChange={onChange} required autoComplete="name" />
          </label>
        )}
        <label className="label">Email
          <input className="input" type="email" name="email" value={form.email} onChange={onChange} required autoComplete="email" />
        </label>
        <label className="label">Mot de passe
          <input className="input" type="password" name="password" value={form.password} onChange={onChange} required minLength={6}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'} aria-describedby="pwd-hint" />
          <span id="pwd-hint" className="hint">6 caractères minimum</span>
        </label>
        {error && <p className="state state--error" role="alert">{error}</p>}
        <button className="btn btn--rust btn--lg" type="submit" disabled={sending}>
          {sending ? 'Envoi…' : mode === 'login' ? 'Se connecter' : "S'inscrire"}
        </button>
      </form>
      <button type="button" className="link-btn" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
        {mode === 'login' ? 'Pas encore de compte ? Inscrivez-vous' : 'Déjà inscrit ? Connectez-vous'}
      </button>
    </section>
  );
};

export default Login;
