import { Router, Request, Response } from 'express';
import { db } from '../db/connection.js';
import { Review, Product, Order, AdminNotification } from '../db/types.js';
import { authenticate, optionalAuthenticate, AuthenticatedRequest } from '../auth/middleware.js';
import { realtimeNotifications } from '../realtime/notification.service.js';

export const reviewRouter = Router();

// GET /api/reviews/product/:productId
reviewRouter.get('/product/:productId', async (req: Request, res: Response): Promise<void> => {
  try {
    const reviewCol = db.collection<Review>('reviews');
    // Only return APPROVED reviews on storefront
    const reviews = reviewCol
      .find({ productId: req.params.productId, status: 'APPROVED' })
      .sort({ createdAt: -1 })
      .toArray();

    const total = reviews.length;
    const avg = total > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / total : 5.0;

    // Distribution
    const distribution: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach(r => {
      distribution[r.rating] = (distribution[r.rating] || 0) + 1;
    });

    res.json({
      success: true,
      reviews,
      stats: {
        total,
        average: Number(avg.toFixed(1)),
        distribution,
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/reviews/product/:productId/eligibility (Check if current user can review)
reviewRouter.get('/product/:productId/eligibility', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const orderCol = db.collection<Order>('orders');
    const allOrders = orderCol.find({}).toArray();
    const userEmail = (req.user!.email || '').toLowerCase();
    const hasPurchased = allOrders.some(
      o =>
        o.status !== 'CANCELLED' &&
        (o.userId === req.user!.userId || o.customer?.email?.toLowerCase() === userEmail) &&
        o.items?.some(i => i.productId === req.params.productId)
    );

    const reviewCol = db.collection<Review>('reviews');
    const existing = reviewCol.findOne({ productId: req.params.productId, userId: req.user!.userId });

    res.json({
      success: true,
      eligible: true,
      verifiedPurchase: hasPurchased,
      alreadyReviewed: Boolean(existing),
      existingStatus: existing?.status,
      message: hasPurchased
        ? 'Verified buyer — your review will carry a Verified Purchase badge.'
        : 'Signed in — your review will be sent to store admins for approval.',
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/reviews/product/:productId (Login / Signup required via authenticate middleware)
reviewRouter.post('/product/:productId', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { rating, title, comment, images } = req.body;
    if (typeof title !== 'string' || typeof comment !== 'string' || !rating || !title.trim() || !comment.trim()) {
      res.status(400).json({ success: false, message: 'Rating, title, and comment are required.' });
      return;
    }

    // Check if user purchased this product (either via account or guest order with matching email)
    const orderCol = db.collection<Order>('orders');
    const allOrders = orderCol.find({}).toArray();
    const userEmail = (req.user!.email || '').toLowerCase();
    const hasPurchased = allOrders.some(
      o =>
        o.status !== 'CANCELLED' &&
        (o.userId === req.user!.userId || o.customer?.email?.toLowerCase() === userEmail) &&
        o.items?.some(i => i.productId === req.params.productId)
    );

    const reviewCol = db.collection<Review>('reviews');
    const productCol = db.collection<Product>('products');
    const product = productCol.findById(req.params.productId);
    const productName = product?.name || 'Product';

    // CREATE REVIEW AS 'PENDING' FOR ADMIN APPROVAL
    const newReview: Review = {
      _id: 'rev_' + Math.random().toString(36).substring(2, 9),
      productId: req.params.productId,
      userId: req.user!.userId,
      userName: req.user!.name || 'Customer',
      rating: Math.min(5, Math.max(1, Number(rating))),
      title: title.trim(),
      comment: comment.trim(),
      verifiedPurchase: hasPurchased,
      images: Array.isArray(images) ? images : [],
      helpfulCount: 0,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    reviewCol.insertOne(newReview);

    // NOTIFY ADMIN IN REAL TIME
    const notifCol = db.collection<AdminNotification>('adminNotifications');
    const notification: AdminNotification = {
      _id: 'notif_rev_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      title: 'New Customer Review Pending',
      message: `${hasPurchased ? 'Verified buyer' : 'Member'} ${newReview.userName} gave ${newReview.rating}★ for "${productName}": "${newReview.title}"`,
      type: 'review',
      read: false,
      actionUrl: '/admin?tab=products_reviews',
      createdAt: new Date().toISOString(),
    };
    notifCol.insertOne(notification);

    // Real-time WebSocket broadcast
    realtimeNotifications.broadcast('NEW_REVIEW', {
      notification,
      review: newReview,
      product: { _id: product?._id, name: productName },
    });

    res.status(201).json({
      success: true,
      review: newReview,
      message: 'Review submitted successfully! It is awaiting admin approval.',
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/reviews/:reviewId/helpful
reviewRouter.post('/:reviewId/helpful', optionalAuthenticate, async (req: Request, res: Response): Promise<void> => {
  const reviewCol = db.collection<Review>('reviews');
  reviewCol.updateOne({ _id: req.params.reviewId }, { $inc: { helpfulCount: 1 } });
  res.json({ success: true });
});
