import { Router, Response } from 'express';
import { CartService } from '../services/cart.service.js';
import { optionalAuthenticate, AuthenticatedRequest, authenticate } from '../auth/middleware.js';
import { db } from '../db/connection.js';
import { Wishlist, Product } from '../db/types.js';

export const cartRouter = Router();

// GET /api/cart
cartRouter.get('/', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const guestId = req.headers['x-guest-id'] as string;
    const userId = req.user?.userId;

    const cart = await CartService.getOrCreateCart(userId, guestId);
    const calculated = await CartService.calculateCart(cart);

    res.json({ success: true, cart: calculated, cartId: cart._id, guestId: cart.guestId });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/cart/items
cartRouter.post('/items', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const guestId = req.headers['x-guest-id'] as string;
    const userId = req.user?.userId;
    const { productId, variantId, quantity } = req.body;

    if (!productId) {
      res.status(400).json({ success: false, message: 'productId is required.' });
      return;
    }

    const calculated = await CartService.addItem(
      { userId, guestId },
      productId,
      variantId,
      quantity ? Number(quantity) : 1
    );

    res.json({ success: true, cart: calculated });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PATCH /api/cart/items/:itemId
cartRouter.patch('/items/:itemId', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const guestId = req.headers['x-guest-id'] as string;
    const userId = req.user?.userId;
    const { quantity } = req.body;

    const calculated = await CartService.updateQuantity(
      { userId, guestId },
      req.params.itemId,
      Number(quantity)
    );

    res.json({ success: true, cart: calculated });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// DELETE /api/cart/items/:itemId
cartRouter.delete('/items/:itemId', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const guestId = req.headers['x-guest-id'] as string;
    const userId = req.user?.userId;

    const calculated = await CartService.removeItem({ userId, guestId }, req.params.itemId);
    res.json({ success: true, cart: calculated });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/cart/coupon
cartRouter.post('/coupon', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const guestId = req.headers['x-guest-id'] as string;
    const userId = req.user?.userId;
    const { code } = req.body;

    if (!code) {
      res.status(400).json({ success: false, message: 'Coupon code is required.' });
      return;
    }

    const calculated = await CartService.applyCoupon({ userId, guestId }, code);
    res.json({ success: true, cart: calculated, message: `Coupon "${code.toUpperCase()}" applied!` });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// DELETE /api/cart/coupon
cartRouter.delete('/coupon', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const guestId = req.headers['x-guest-id'] as string;
    const userId = req.user?.userId;

    const calculated = await CartService.removeCoupon({ userId, guestId });
    res.json({ success: true, cart: calculated, message: 'Coupon removed.' });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/cart/merge
cartRouter.post('/merge', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { guestId } = req.body;
    if (guestId && req.user?.userId) {
      await CartService.mergeGuestCart(guestId, req.user.userId);
    }
    const cart = await CartService.getOrCreateCart(req.user?.userId);
    const calculated = await CartService.calculateCart(cart);
    res.json({ success: true, cart: calculated });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Wishlist router
export const wishlistRouter = Router();

wishlistRouter.get('/', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const wishlistCol = db.collection<Wishlist>('wishlists');
    const productCol = db.collection<Product>('products');

    let wishlist = wishlistCol.findOne({ userId: req.user!.userId });
    if (!wishlist) {
      wishlist = {
        _id: 'wish_' + Math.random().toString(36).substring(2, 9),
        userId: req.user!.userId,
        productIds: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      wishlistCol.insertOne(wishlist);
    }

    const products = productCol.find({ _id: { $in: wishlist.productIds }, status: 'PUBLISHED' }).toArray();
    res.json({ success: true, productIds: wishlist.productIds, products });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

wishlistRouter.post('/toggle', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { productId } = req.body;
    if (!productId) {
      res.status(400).json({ success: false, message: 'productId is required.' });
      return;
    }

    const wishlistCol = db.collection<Wishlist>('wishlists');
    let wishlist = wishlistCol.findOne({ userId: req.user!.userId });

    if (!wishlist) {
      wishlist = {
        _id: 'wish_' + Math.random().toString(36).substring(2, 9),
        userId: req.user!.userId,
        productIds: [productId],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      wishlistCol.insertOne(wishlist);
    } else {
      const exists = wishlist.productIds.includes(productId);
      if (exists) {
        wishlist.productIds = wishlist.productIds.filter(id => id !== productId);
      } else {
        wishlist.productIds.push(productId);
      }
      wishlistCol.updateOne(
        { _id: wishlist._id },
        { $set: { productIds: wishlist.productIds, updatedAt: new Date().toISOString() } }
      );
    }

    res.json({ success: true, productIds: wishlist.productIds, inWishlist: wishlist.productIds.includes(productId) });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});
