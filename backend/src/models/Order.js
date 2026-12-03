import mongoose from 'mongoose';

export const ORDER_STATUSES = ['pending', 'paid', 'failed', 'shipped', 'delivered'];

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: {
    type: [{
      product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
      name: String, // copie du nom : la commande reste lisible si le produit disparaît
      quantity: { type: Number, required: true, min: 1 },
      priceAtPurchase: { type: Number, required: true, min: 0 }
    }],
    validate: { validator: v => v.length > 0, message: 'Une commande contient au moins un article' }
  },
  totalAmount: { type: Number, required: true, min: 0 },
  stripeSessionId: { type: String, index: true },
  stripePaymentIntentId: String,
  shippingAddress: { name: String, line1: String, line2: String, postalCode: String, city: String, country: String, phone: String },
  status: { type: String, enum: ORDER_STATUSES, default: 'pending' }
}, { timestamps: true });

export default mongoose.model('Order', orderSchema);
