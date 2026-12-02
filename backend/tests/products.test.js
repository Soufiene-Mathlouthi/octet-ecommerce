import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app';
import Product from '../src/models/Product';
import { startDb, clearDb, stopDb, makeProduct } from './helpers';

beforeAll(startDb);
afterEach(clearDb);
afterAll(stopDb);

describe('GET /api/products', () => {
  it('liste les produits', async () => {
    await makeProduct();
    await makeProduct({ name: 'Souris', price: 25, category: 'Fourniture' });
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
  });

  it('filtre par catégorie', async () => {
    await makeProduct();
    await makeProduct({ name: 'Souris', price: 25, category: 'Fourniture' });
    const res = await request(app).get('/api/products?category=Fourniture');
    expect(res.body.map(p => p.name)).toEqual(['Souris']);
  });

  it('renvoie 404 pour un produit inexistant et 400 pour un id invalide', async () => {
    expect((await request(app).get(`/api/products/${new mongoose.Types.ObjectId()}`)).status).toBe(404);
    expect((await request(app).get('/api/products/pas-un-id')).status).toBe(400);
  });
});

describe('Modèle Product', () => {
  it('refuse un prix négatif et une catégorie inconnue', async () => {
    await expect(Product.create({ name: 'X', price: -1, category: 'PC' })).rejects.toThrow();
    await expect(Product.create({ name: 'X', price: 10, category: 'Frigo' })).rejects.toThrow();
  });
});
