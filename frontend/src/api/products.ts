// Services API (Axios) : toutes les communications avec le backend passent par ici
import axios from 'axios';

export interface Product {
  _id: string;
  name: string;
  description?: string;
  price: number;
  category: 'PC' | 'Tablette' | 'Fourniture';
  stock: number;
  imageUrl?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItem {
  product: string;
  name?: string;
  quantity: number;
  priceAtPurchase: number;
}

export interface Order {
  _id: string;
  items: OrderItem[];
  totalAmount: number;
  status: 'pending' | 'paid' | 'failed' | 'shipped' | 'delivered';
  createdAt: string;
  shippingAddress?: { name?: string; line1?: string; line2?: string; postalCode?: string; city?: string; country?: string; phone?: string };
}

export interface CheckoutResponse {
  url: string;
  orderId: string;
  totalAmount: number;
}

export const api = axios.create({ baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api' });

// Module 11 : le token JWT est envoyé à chaque requête
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Message lisible à partir d'une erreur Axios
export const errorMessage = (err: unknown, fallback: string) =>
  (axios.isAxiosError(err) && err.response?.data?.message) || fallback;

export const getProducts = () => api.get<Product[]>('/products');
export const getCart = () => api.get<{ items: CartItem[] }>('/cart');
export const addToCart = (productId: string, quantity: number) => api.post('/cart', { productId, quantity });
export const updateCartItem = (productId: string, quantity: number) => api.put(`/cart/${productId}`, { quantity });
export const removeFromCart = (productId: string) => api.delete(`/cart/${productId}`);
// Le montant est calculé par le serveur à partir du panier enregistré
export const checkout = () => api.post<CheckoutResponse>('/orders/checkout');
export const getOrders = () => api.get<Order[]>('/orders');
export const getOrder = (id: string) => api.get<Order>(`/orders/${id}`);
export const login = (email: string, password: string) => api.post('/auth/login', { email, password });
export const register = (name: string, email: string, password: string) =>
  api.post('/auth/register', { name, email, password });
