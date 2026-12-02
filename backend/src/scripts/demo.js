// Démo sans MongoDB installé : base en mémoire + catalogue pré-rempli (npm run demo).
// Les données sont perdues à l'arrêt du serveur.
import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import Product from '../models/Product.js';
import { products } from './products.data.js';

// Réutilise le binaire MongoDB téléchargé à l'installation, quel que soit le dossier de lancement
process.env.MONGOMS_DOWNLOAD_DIR ??= fileURLToPath(new URL('../../node_modules/.cache/mongodb-memory-server', import.meta.url));
const mongo = await MongoMemoryServer.create();
await mongoose.connect(mongo.getUri());
await Product.insertMany(products);
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Démo (base en mémoire) sur http://localhost:${PORT}`));
