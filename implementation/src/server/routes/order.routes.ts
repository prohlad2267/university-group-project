import { Router, Request, Response } from 'express';
import { OrderService } from '../services/order.service.js';
import { optionalAuthenticate, authenticate, AuthenticatedRequest } from '../auth/middleware.js';
import { db } from '../db/connection.js';
import { Order, ShippingMethod, ShippingClass } from '../db/types.js';

export const orderRouter = Router();

// GET /api/orders/shipping-methods
orderRouter.get('/shipping-methods', async (_req: Request, res: Response): Promise<void> => {
  const shippingCol = db.collection<ShippingMethod>('shippingMethods');
  const classCol = db.collection<ShippingClass>('shippingClasses');

  const methods = shippingCol.find({}).toArray();
  const classes = classCol.find({}).toArray();

  const classMethods: ShippingMethod[] = classes.map(sc => ({
    id: sc.slug || sc._id,
    name: sc.name,
    carrier: 'Regional Delivery',
    price: sc.cost || 0,
    estimatedDays: sc.estimatedDays || '24–48 Hours',
    freeThreshold: sc.freeThreshold,
    isDefault: sc.isDefault,
  }));

  const combined = [...methods];
  for (const cm of classMethods) {
    if (!combined.some(m => m.id === cm.id || m.name === cm.name)) {
      combined.push(cm);
    }
  }

  res.json({ success: true, shippingMethods: combined });
});

// POST /api/checkout
orderRouter.post('/checkout', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const guestId = req.headers['x-guest-id'] as string;
    const userId = req.user?.userId;

    const {
      customer,
      shippingAddress,
      billingAddress,
      shippingMethodId,
      paymentMethod,
      paymentDetails,
    } = req.body;

    if (!customer?.email || !customer?.firstName || !customer?.lastName) {
      res.status(400).json({ success: false, message: 'Customer information is incomplete.' });
      return;
    }

    if (!shippingAddress?.street || !shippingAddress?.city || !shippingAddress?.postalCode) {
      res.status(400).json({ success: false, message: 'Valid shipping address is required.' });
      return;
    }

    const order = await OrderService.createOrderFromCheckout({
      userId,
      guestId,
      customer,
      shippingAddress,
      billingAddress: billingAddress || shippingAddress,
      shippingMethodId: shippingMethodId || 'ship_standard',
      paymentMethod: paymentMethod || 'Credit / Debit Card',
      paymentDetails,
    });

    res.status(201).json({ success: true, order });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message || 'Checkout failed.' });
  }
});

// GET /api/orders/my-orders
orderRouter.get('/my-orders', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const orders = await OrderService.getOrdersForUser(req.user!.userId);
    res.json({ success: true, orders });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/orders/:id
orderRouter.get('/:id', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const orderCol = db.collection<Order>('orders');
    let order = orderCol.findById(req.params.id);
    if (!order) {
      order = orderCol.findOne({ orderNumber: req.params.id });
    }

    if (!order) {
      res.status(404).json({ success: false, message: 'Order not found.' });
      return;
    }

    // Permission check: if order belongs to a user, must be that user or admin
    if (order.userId && (!req.user || (req.user.userId !== order.userId && req.user.role === 'CUSTOMER'))) {
      res.status(403).json({ success: false, message: 'Unauthorized to view this order.' });
      return;
    }

    res.json({ success: true, order });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Payments router
export const paymentRouter = Router();

paymentRouter.post('/create-intent', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { amount, currency = 'usd' } = req.body;
    if (!amount || amount <= 0) {
      res.status(400).json({ success: false, message: 'Valid amount is required.' });
      return;
    }

    // Server-side payment intent generation
    const clientSecret = `pi_${Math.random().toString(36).substring(2, 14)}_secret_${Math.random().toString(36).substring(2, 14)}`;

    res.json({
      success: true,
      clientSecret,
      publishableKey: process.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_sample_mock_stripe_key_novastore',
      amount,
      currency,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

paymentRouter.post('/webhook', async (req: Request, res: Response): Promise<void> => {
  // Webhook handler simulation for Stripe events
  const event = req.body;
  console.log('[Stripe Webhook] Received event:', event?.type || 'payment_intent.succeeded');
  res.json({ received: true });
});
