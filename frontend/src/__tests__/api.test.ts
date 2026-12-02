// Tests des appels API : on remplace l'adaptateur HTTP d'Axios pour inspecter les requêtes
import type { InternalAxiosRequestConfig } from 'axios';
import { api, addToCart, checkout, errorMessage, getProducts, updateCartItem } from '../api/products';

// Fonction simple (CRA réinitialise les implémentations jest.fn avant chaque test)
let requests: InternalAxiosRequestConfig[] = [];
api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
  requests.push(config);
  return { data: { ok: true }, status: 200, statusText: 'OK', headers: {}, config };
};

beforeEach(() => { requests = []; localStorage.clear(); });

const lastRequest = () => requests[requests.length - 1];

test('GET /products sans token quand l\'utilisateur n\'est pas connecté', async () => {
  await getProducts();
  expect(lastRequest().url).toBe('/products');
  expect(lastRequest().method).toBe('get');
  expect(lastRequest().headers.Authorization).toBeUndefined();
});

test('ajoute le token JWT dans l\'en-tête Authorization', async () => {
  localStorage.setItem('token', 'abc');
  await addToCart('p1', 2);
  expect(lastRequest().headers.Authorization).toBe('Bearer abc');
  expect(JSON.parse(lastRequest().data)).toEqual({ productId: 'p1', quantity: 2 });
});

test('PUT /cart/:id pour modifier une quantité', async () => {
  await updateCartItem('p1', 5);
  expect(lastRequest().method).toBe('put');
  expect(lastRequest().url).toBe('/cart/p1');
});

test('le checkout n\'envoie ni prix ni total (calculés par le serveur)', async () => {
  await checkout();
  expect(lastRequest().method).toBe('post');
  expect(lastRequest().url).toBe('/orders/checkout');
  expect(lastRequest().data).toBeUndefined();
});

test('errorMessage extrait le message du serveur ou utilise le message par défaut', () => {
  expect(errorMessage({ isAxiosError: true, response: { data: { message: 'Panier vide' } } }, 'défaut')).toBe('Panier vide');
  expect(errorMessage(new Error('x'), 'défaut')).toBe('défaut');
});
