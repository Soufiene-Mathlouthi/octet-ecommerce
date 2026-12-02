import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Cart from '../components/Cart';
import { useCart } from '../context/CartContext';

jest.mock('../context/CartContext', () => ({ useCart: jest.fn() }));

const update = jest.fn();
const remove = jest.fn();
const product = { _id: 'p1', name: 'Clavier', price: 59, category: 'Fourniture', stock: 3 };

const renderCart = (items: object[]) => {
  const total = items.length ? 118 : 0;
  (useCart as jest.Mock).mockReturnValue({ items, total, count: items.length ? 2 : 0, update, remove });
  return render(<MemoryRouter><Cart /></MemoryRouter>);
};

beforeEach(() => jest.clearAllMocks());

test('affiche un état vide quand le panier est vide', () => {
  renderCart([]);
  expect(screen.getByRole('heading', { name: /votre panier est vide/i })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /passer la commande/i })).not.toBeInTheDocument();
});

test('affiche les articles, le total et le lien de commande', () => {
  renderCart([{ product, quantity: 2 }]);
  expect(screen.getByRole('listitem')).toHaveTextContent('Clavier');
  expect(screen.getAllByText(/118,00/).length).toBeGreaterThan(0);
  expect(screen.getByRole('link', { name: /passer la commande/i })).toHaveAttribute('href', '/checkout');
});

test('modifie la quantité avec les boutons + et −', async () => {
  update.mockResolvedValue(undefined);
  renderCart([{ product, quantity: 2 }]);
  fireEvent.click(screen.getByRole('button', { name: /augmenter/i }));
  await waitFor(() => expect(update).toHaveBeenCalledWith('p1', 3));
  // les boutons sont désactivés pendant la requête
  await waitFor(() => expect(screen.getByRole('button', { name: /diminuer/i })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: /diminuer/i }));
  await waitFor(() => expect(update).toHaveBeenCalledWith('p1', 1));
});

test('bloque l\'augmentation au-delà du stock', () => {
  renderCart([{ product, quantity: 3 }]);
  expect(screen.getByRole('button', { name: /augmenter/i })).toBeDisabled();
});

test('supprime un article', async () => {
  remove.mockResolvedValue(undefined);
  renderCart([{ product, quantity: 2 }]);
  fireEvent.click(screen.getByRole('button', { name: /supprimer clavier/i }));
  await waitFor(() => expect(remove).toHaveBeenCalledWith('p1'));
});

test('affiche l\'erreur renvoyée par l\'API', async () => {
  update.mockRejectedValue({ isAxiosError: true, response: { data: { message: 'Stock insuffisant' } } });
  renderCart([{ product, quantity: 1 }]);
  fireEvent.click(screen.getByRole('button', { name: /augmenter/i }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Stock insuffisant');
});
