// Base MongoDB en mémoire : chaque fichier de test est isolé et ne dépend d'aucun serveur externe
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Product from '../src/models/Product';

let mongo;

export const startDb = async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
};

export const clearDb = async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map(c => c.deleteMany({})));
};

export const stopDb = async () => {
  await mongoose.disconnect();
  await mongo.stop();
};

export const userId = new mongoose.Types.ObjectId().toString();
export const authHeader = (id = userId) => `Bearer ${jwt.sign({ id, name: 'Test' }, process.env.JWT_SECRET)}`;

export const makeProduct = (over = {}) =>
  Product.create({ name: 'PC Gamer', price: 1500, category: 'PC', stock: 5, ...over });
