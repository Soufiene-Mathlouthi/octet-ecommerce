import Product from '../models/Product.js';

export const getProducts = async (req, res) => {
  const filter = req.query.category ? { category: String(req.query.category) } : {};
  res.json(await Product.find(filter).sort({ category: 1, price: 1 }));
};

export const getProduct = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: 'Produit introuvable' });
  res.json(product);
};
