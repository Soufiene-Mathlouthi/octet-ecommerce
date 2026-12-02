import request from 'supertest';
import app from '../src/app';
import { startDb, clearDb, stopDb, makeProduct, authHeader } from './helpers';

beforeAll(startDb);
afterEach(clearDb);
afterAll(stopDb);

const add = (productId, quantity) =>
  request(app).post('/api/cart').set('Authorization', authHeader()).send({ productId, quantity });

describe('API Panier', () => {
  it('exige une authentification', async () => {
    expect((await request(app).get('/api/cart')).status).toBe(401);
  });

  it('renvoie un panier vide par défaut', async () => {
    const res = await request(app).get('/api/cart').set('Authorization', authHeader());
    expect(res.status).toBe(200);
    expect(res.body.items).toEqual([]);
  });

  it('ajoute un article puis cumule les quantités', async () => {
    const p = await makeProduct();
    await add(p.id, 1);
    const res = await add(p.id, 2);
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].quantity).toBe(3);
    expect(res.body.items[0].product.name).toBe('PC Gamer');
  });

  it('refuse une quantité supérieure au stock', async () => {
    const p = await makeProduct({ stock: 1 });
    expect((await add(p.id, 2)).status).toBe(409);
  });

  it('refuse une quantité ou un produit invalide', async () => {
    const p = await makeProduct();
    expect((await add(p.id, 0)).status).toBe(400);
    expect((await add(p.id, 1.5)).status).toBe(400);
    expect((await add('abc', 1)).status).toBe(400);
  });

  it('modifie la quantité puis supprime l\'article', async () => {
    const p = await makeProduct();
    await add(p.id, 1);
    const put = await request(app).put(`/api/cart/${p.id}`).set('Authorization', authHeader()).send({ quantity: 4 });
    expect(put.body.items[0].quantity).toBe(4);
    const del = await request(app).delete(`/api/cart/${p.id}`).set('Authorization', authHeader());
    expect(del.body.items).toEqual([]);
  });

  it('une quantité à 0 retire l\'article', async () => {
    const p = await makeProduct();
    await add(p.id, 1);
    const res = await request(app).put(`/api/cart/${p.id}`).set('Authorization', authHeader()).send({ quantity: 0 });
    expect(res.body.items).toEqual([]);
  });

  it('renvoie 404 en modifiant un article absent du panier', async () => {
    const p = await makeProduct();
    const res = await request(app).put(`/api/cart/${p.id}`).set('Authorization', authHeader()).send({ quantity: 2 });
    expect(res.status).toBe(404);
  });
});
