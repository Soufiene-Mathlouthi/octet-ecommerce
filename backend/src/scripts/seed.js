// Insère le catalogue de démonstration dans MONGODB_URI : npm run seed
import 'dotenv/config';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import { products } from './products.data.js';

await mongoose.connect(process.env.MONGODB_URI);
await Product.deleteMany({});
await Product.insertMany(products);
console.log(`${products.length} produits insérés`);
await mongoose.disconnect();
