import mongoose from 'mongoose';

export const CATEGORIES = ['PC', 'Tablette', 'Fourniture'];

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  price: { type: Number, required: true, min: 0 },
  category: { type: String, enum: CATEGORIES, required: true },
  stock: { type: Number, default: 0, min: 0 },
  imageUrl: String // image du produit (chemin public ou URL)
}, { timestamps: true });

export default mongoose.model('Product', productSchema);
