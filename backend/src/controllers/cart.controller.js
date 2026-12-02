import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';

const sendCart = async (res, userId) => {
  const cart = await Cart.findOne({ user: userId }).populate('items.product');
  // un produit supprimé de la base revient à null après populate : on l'ignore
  res.json({ items: (cart?.items || []).filter(i => i.product) });
};

const parseQuantity = (value) => {
  const q = Number(value);
  return Number.isInteger(q) ? q : null;
};

export const getCart = (req, res) => sendCart(res, req.user.id);

export const addToCart = async (req, res) => {
  const { productId } = req.body;
  const quantity = parseQuantity(req.body.quantity ?? 1);
  if (!mongoose.isValidObjectId(productId)) return res.status(400).json({ message: 'Produit invalide' });
  if (!quantity || quantity < 1) return res.status(400).json({ message: 'Quantité invalide' });

  const product = await Product.findById(productId);
  if (!product) return res.status(404).json({ message: 'Produit introuvable' });

  const cart = (await Cart.findOne({ user: req.user.id })) || new Cart({ user: req.user.id, items: [] });
  const item = cart.items.find(i => i.product.toString() === productId);
  const wanted = (item?.quantity || 0) + quantity;
  if (wanted > product.stock) return res.status(409).json({ message: 'Stock insuffisant' });

  if (item) item.quantity = wanted;
  else cart.items.push({ product: productId, quantity });
  await cart.save();
  await sendCart(res, req.user.id);
};

export const updateCartItem = async (req, res) => {
  const quantity = parseQuantity(req.body.quantity);
  if (quantity === null) return res.status(400).json({ message: 'Quantité invalide' });

  const cart = await Cart.findOne({ user: req.user.id });
  const item = cart?.items.find(i => i.product.toString() === req.params.productId);
  if (!item) return res.status(404).json({ message: 'Article introuvable dans le panier' });

  if (quantity <= 0) {
    cart.items = cart.items.filter(i => i !== item);
  } else {
    const product = await Product.findById(req.params.productId);
    if (!product || quantity > product.stock) return res.status(409).json({ message: 'Stock insuffisant' });
    item.quantity = quantity;
  }
  await cart.save();
  await sendCart(res, req.user.id);
};

export const removeFromCart = async (req, res) => {
  const cart = await Cart.findOne({ user: req.user.id });
  if (!cart) return res.status(404).json({ message: 'Panier introuvable' });
  cart.items = cart.items.filter(i => i.product.toString() !== req.params.productId);
  await cart.save();
  await sendCart(res, req.user.id);
};
