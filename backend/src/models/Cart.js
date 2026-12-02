import mongoose from 'mongoose';

const CART_TTL_MS = 24 * 60 * 60 * 1000; // un panier inactif expire après 24 h

const cartItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  quantity: { type: Number, required: true, min: 1, validate: Number.isInteger }
}, { _id: false });

const cartSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  items: [cartItemSchema],
  // Index TTL : MongoDB supprime le document une fois expiresAt dépassé
  expiresAt: { type: Date, default: () => new Date(Date.now() + CART_TTL_MS), expires: 0 }
}, { timestamps: true });

// Chaque modification du panier repousse son expiration
cartSchema.pre('save', function () {
  this.expiresAt = new Date(Date.now() + CART_TTL_MS);
});

export default mongoose.model('Cart', cartSchema);
