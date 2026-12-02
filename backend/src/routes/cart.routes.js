import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { getCart, addToCart, updateCartItem, removeFromCart } from '../controllers/cart.controller.js';

const router = Router();
router.use(auth);
router.get('/', getCart);
router.post('/', addToCart);
router.put('/:productId', updateCartItem);
router.delete('/:productId', removeFromCart);
export default router;
