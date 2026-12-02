// Gestion de l'état du panier via React Context (partagé entre les pages)
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as api from '../api/products';
import type { CartItem } from '../api/products';

export interface User { id: string; name: string; email: string }

interface CartState {
  user: User | null;
  items: CartItem[];
  count: number;
  total: number;
  login: (token: string, user: User) => void;
  logout: () => void;
  refresh: () => Promise<void>;
  add: (productId: string, quantity?: number) => Promise<void>;
  update: (productId: string, quantity: number) => Promise<void>;
  remove: (productId: string) => Promise<void>;
}

const noop = async () => {};
// Valeur par défaut : permet de rendre les composants sans Provider (tests)
const CartContext = createContext<CartState>({
  user: null, items: [], count: 0, total: 0,
  login: () => {}, logout: () => {}, refresh: noop, add: noop, update: noop, remove: noop
});

const readUser = (): User | null => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
};

export const CartProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(readUser);
  const [items, setItems] = useState<CartItem[]>([]);

  const refresh = useCallback(async () => {
    if (!localStorage.getItem('token')) return setItems([]);
    const { data } = await api.getCart();
    setItems(data.items || []);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setItems([]);
  }, []);

  // Token expiré ou invalide : on déconnecte proprement
  useEffect(() => {
    refresh().catch(err => { if (err?.response?.status === 401) logout(); else setItems([]); });
  }, [refresh, logout, user]);

  const login = (token: string, u: User) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(u));
    setUser(u);
  };

  const add = async (productId: string, quantity = 1) => { await api.addToCart(productId, quantity); await refresh(); };
  const update = async (productId: string, quantity: number) => { await api.updateCartItem(productId, quantity); await refresh(); };
  const remove = async (productId: string) => { await api.removeFromCart(productId); await refresh(); };

  const count = items.reduce((n, i) => n + i.quantity, 0);
  const total = Math.round(items.reduce((s, i) => s + i.quantity * i.product.price, 0) * 100) / 100;

  return (
    <CartContext.Provider value={{ user, items, count, total, login, logout, refresh, add, update, remove }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
