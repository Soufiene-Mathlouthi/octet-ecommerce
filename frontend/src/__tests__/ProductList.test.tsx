import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ProductList from '../components/ProductList';
import { getProducts } from '../api/products';
import { useCart } from '../context/CartContext';

jest.mock('../api/products', () => ({
  ...jest.requireActual('../api/products'),
  getProducts: jest.fn(),
}));
jest.mock('../context/CartContext', () => ({ useCart: jest.fn() }));

const products = [
  { _id: '1', name: 'PC Portable', price: 999, category: 'PC', stock: 4 },
  { _id: '2', name: 'Galaxy Tab', price: 799, category: 'Tablette', stock: 0 },
  { _id: '3', name: 'Souris', price: 25, category: 'Fourniture', stock: 2 },
];

const add = jest.fn();
const renderList = (user: object | null = { id: 'u1', name: 'Ali' }) => {
  (useCart as jest.Mock).mockReturnValue({ user, add });
  return render(<MemoryRouter><ProductList /></MemoryRouter>);
};

beforeEach(() => {
  jest.clearAllMocks();
  (getProducts as jest.Mock).mockResolvedValue({ data: products });
});

test('affiche la liste des produits avec leurs prix', async () => {
  renderList();
  expect(screen.getByText(/chargement du catalogue/i)).toBeInTheDocument();
  expect(await screen.findByText('PC Portable')).toBeInTheDocument();
  expect(screen.getByText('Souris')).toBeInTheDocument();
  expect(screen.getByText(/999,00/)).toBeInTheDocument();
});

test('affiche une erreur si l\'API est indisponible', async () => {
  (getProducts as jest.Mock).mockRejectedValue(new Error('Network Error'));
  renderList();
  expect(await screen.findByRole('alert')).toHaveTextContent(/impossible de charger les produits/i);
});

test('désactive l\'ajout pour un produit en rupture de stock', async () => {
  renderList();
  expect(await screen.findByRole('button', { name: /ajouter galaxy tab/i })).toBeDisabled();
  expect(screen.getByRole('button', { name: /ajouter pc portable/i })).toBeEnabled();
});

test('ajoute un produit au panier et confirme l\'ajout', async () => {
  add.mockResolvedValue(undefined);
  renderList();
  fireEvent.click(await screen.findByRole('button', { name: /ajouter pc portable/i }));
  await waitFor(() => expect(add).toHaveBeenCalledWith('1', 1));
  expect(await screen.findByText(/« PC Portable » ajouté au panier/)).toBeInTheDocument();
});

test('affiche le message d\'erreur du serveur si l\'ajout échoue', async () => {
  add.mockRejectedValue({ isAxiosError: true, response: { data: { message: 'Stock insuffisant' } } });
  renderList();
  fireEvent.click(await screen.findByRole('button', { name: /ajouter souris/i }));
  expect(await screen.findByText('Stock insuffisant')).toBeInTheDocument();
});

test('un visiteur non connecté est invité à se connecter', async () => {
  renderList(null);
  const link = await screen.findByRole('link', { name: /se connecter pour ajouter pc portable/i });
  expect(link).toHaveAttribute('href', '/login');
});

test('filtre par catégorie et par disponibilité', async () => {
  renderList();
  await screen.findByText('PC Portable');
  fireEvent.click(screen.getByLabelText(/tablettes/i));
  expect(screen.queryByText('PC Portable')).not.toBeInTheDocument();
  expect(screen.getByText('Galaxy Tab')).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText(/en stock uniquement/i));
  expect(screen.getByText(/aucun produit ne correspond/i)).toBeInTheDocument();
});
