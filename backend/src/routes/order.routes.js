import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { checkout, getMyOrders, getOrder } from '../controllers/order.controller.js';

// Le webhook est monté dans app.js (il a besoin du corps brut, sans auth)
const router = Router();
router.use(auth);
router.post('/checkout', checkout);
router.get('/', getMyOrders);
router.get('/:id', getOrder);
export default router;
