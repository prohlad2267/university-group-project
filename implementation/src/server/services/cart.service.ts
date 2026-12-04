import { db } from '../db/connection.js';
import { Cart, CartItem, Product, ProductVariant, Coupon } from '../db/types.js';

export interface CartCalculationResult {
  items: CartItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  coupon?: {
    code: string;
    description: string;
    discountAmount: number;
  };
  freeShippingQualified: boolean;
  freeShippingThreshold: number;
  amountNeededForFreeShipping: number;
}

export class CartService {
  private static FREE_SHIPPING_THRESHOLD = 75;
  private static STANDARD_SHIPPING_PRICE = 5.99;
  private static TAX_RATE = 0.0825; // 8.25% standard

  public static async getOrCreateCart(userId?: string, guestId?: string): Promise<Cart> {
    const cartCol = db.collection<Cart>('carts');
    let cart: Cart | null = null;

    if (userId) {
      cart = cartCol.findOne({ userId });
    } else if (guestId) {
      cart = cartCol.findOne({ guestId });
    }

    if (!cart) {
      const now = new Date().toISOString();
      cart = {
        _id: 'cart_' + Math.random().toString(36).substring(2, 10),
        userId,
        guestId: userId ? undefined : (guestId || 'guest_' + Math.random().toString(36).substring(2, 10)),
        items: [],
        createdAt: now,
        updatedAt: now,
      };
      cartCol.insertOne(cart);
    }

    return cart;
  }

  public static async addItem(
    cartRef: { userId?: string; guestId?: string },
    productId: string,
    variantId?: string,
    quantity = 1
  ) {
    const cartCol = db.collection<Cart>('carts');
    const productCol = db.collection<Product>('products');
    const variantCol = db.collection<ProductVariant>('productVariants');

    const product = productCol.findById(productId);
    if (!product || product.status !== 'PUBLISHED') {
      throw new Error('Product is unavailable or does not exist');
    }

    let variant: ProductVariant | null = null;
    let effectivePrice = product.salePrice ?? product.regularPrice;
    let effectiveStock = product.inventory.stock;
    let variantTitle = '';
    let itemImage = product.images[0] || '';
    let attributesMap: Record<string, string> | undefined;

    if (variantId) {
      variant = variantCol.findById(variantId);
      if (!variant) throw new Error('Variant not found');
      effectivePrice = variant.salePrice ?? variant.price;
      effectiveStock = variant.stock;
      variantTitle = variant.title;
      if (variant.image) itemImage = variant.image;
      attributesMap = variant.attributes;
    }

    if (effectiveStock < 1) {
      throw new Error('Product or selected variant is out of stock');
    }

    const cart = await this.getOrCreateCart(cartRef.userId, cartRef.guestId);
    const existingIndex = cart.items.findIndex(
      i => i.productId === productId && (variantId ? i.variantId === variantId : true)
    );

    const now = new Date().toISOString();

    if (existingIndex > -1) {
      const existing = cart.items[existingIndex];
      const newQty = Math.min(effectiveStock, existing.quantity + quantity);
      existing.quantity = newQty;
      // always sync latest price and title from server
      existing.price = effectivePrice;
      existing.regularPrice = variant ? variant.price : product.regularPrice;
      existing.maxStock = effectiveStock;
    } else {
      const newItem: CartItem = {
        id: 'ci_' + Math.random().toString(36).substring(2, 9),
        productId,
        variantId,
        productName: product.name,
        productSlug: product.slug,
        variantTitle,
        image: itemImage,
        price: effectivePrice,
        regularPrice: variant ? variant.price : product.regularPrice,
        quantity: Math.min(effectiveStock, Math.max(1, quantity)),
        attributes: attributesMap,
        maxStock: effectiveStock,
      };
      cart.items.push(newItem);
    }

    cartCol.updateOne({ _id: cart._id }, { $set: { items: cart.items, updatedAt: now } });
    return this.calculateCart(cart);
  }

  public static async updateQuantity(
    cartRef: { userId?: string; guestId?: string },
    itemId: string,
    quantity: number
  ) {
    const cartCol = db.collection<Cart>('carts');
    const cart = await this.getOrCreateCart(cartRef.userId, cartRef.guestId);

    if (quantity <= 0) {
      cart.items = cart.items.filter(i => i.id !== itemId);
    } else {
      const item = cart.items.find(i => i.id === itemId);
      if (item) {
        item.quantity = Math.min(item.maxStock, quantity);
      }
    }

    cartCol.updateOne({ _id: cart._id }, { $set: { items: cart.items, updatedAt: new Date().toISOString() } });
    return this.calculateCart(cart);
  }

  public static async removeItem(cartRef: { userId?: string; guestId?: string }, itemId: string) {
    const cartCol = db.collection<Cart>('carts');
    const cart = await this.getOrCreateCart(cartRef.userId, cartRef.guestId);
    cart.items = cart.items.filter(i => i.id !== itemId);
    cartCol.updateOne({ _id: cart._id }, { $set: { items: cart.items, updatedAt: new Date().toISOString() } });
    return this.calculateCart(cart);
  }

  public static async applyCoupon(cartRef: { userId?: string; guestId?: string }, code: string) {
    const couponCol = db.collection<Coupon>('coupons');
    const coupon = couponCol.findOne({ code: code.toUpperCase().trim(), isActive: true });

    if (!coupon) {
      throw new Error('Invalid or inactive coupon code');
    }

    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
      throw new Error('This coupon code has expired');
    }

    const cartCol = db.collection<Cart>('carts');
    const cart = await this.getOrCreateCart(cartRef.userId, cartRef.guestId);

    // Check minimum order
    const subtotal = cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    if (subtotal < coupon.minOrderAmount) {
      throw new Error(`Coupon requires a minimum order of $${coupon.minOrderAmount.toFixed(2)}`);
    }

    cartCol.updateOne({ _id: cart._id }, { $set: { couponCode: coupon.code, updatedAt: new Date().toISOString() } });
    cart.couponCode = coupon.code;
    return this.calculateCart(cart);
  }

  public static async removeCoupon(cartRef: { userId?: string; guestId?: string }) {
    const cartCol = db.collection<Cart>('carts');
    const cart = await this.getOrCreateCart(cartRef.userId, cartRef.guestId);
    delete cart.couponCode;
    cartCol.updateOne({ _id: cart._id }, { $set: { couponCode: null, updatedAt: new Date().toISOString() } });
    return this.calculateCart(cart);
  }

  public static async mergeGuestCart(guestId: string, userId: string) {
    const cartCol = db.collection<Cart>('carts');
    const guestCart = cartCol.findOne({ guestId });
    if (!guestCart || guestCart.items.length === 0) return;

    const userCart = await this.getOrCreateCart(userId);

    for (const gItem of guestCart.items) {
      const match = userCart.items.find(
        u => u.productId === gItem.productId && u.variantId === gItem.variantId
      );
      if (match) {
        match.quantity = Math.min(match.maxStock, match.quantity + gItem.quantity);
      } else {
        userCart.items.push(gItem);
      }
    }

    if (guestCart.couponCode && !userCart.couponCode) {
      userCart.couponCode = guestCart.couponCode;
    }

    cartCol.updateOne({ _id: userCart._id }, { $set: { items: userCart.items, couponCode: userCart.couponCode } });
    cartCol.deleteOne({ _id: guestCart._id });
  }

  public static async calculateCart(cart: Cart): Promise<CartCalculationResult> {
    const couponCol = db.collection<Coupon>('coupons');

    const subtotal = cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    let discount = 0;
    let couponInfo: any = undefined;
    let isFreeShippingCoupon = false;

    if (cart.couponCode) {
      const coupon = couponCol.findOne({ code: cart.couponCode, isActive: true });
      if (coupon && subtotal >= coupon.minOrderAmount) {
        if (coupon.type === 'percentage') {
          discount = (subtotal * coupon.value) / 100;
          if (coupon.maxDiscountAmount && discount > coupon.maxDiscountAmount) {
            discount = coupon.maxDiscountAmount;
          }
        } else if (coupon.type === 'fixed') {
          discount = Math.min(subtotal, coupon.value);
        } else if (coupon.type === 'free_shipping') {
          isFreeShippingCoupon = true;
        }

        couponInfo = {
          code: coupon.code,
          description: coupon.description,
          discountAmount: Number(discount.toFixed(2)),
        };
      }
    }

    const freeShippingQualified = subtotal >= this.FREE_SHIPPING_THRESHOLD || isFreeShippingCoupon || subtotal === 0;
    const shipping = cart.items.length === 0 ? 0 : freeShippingQualified ? 0 : this.STANDARD_SHIPPING_PRICE;
    const taxableAmount = Math.max(0, subtotal - discount);
    const tax = taxableAmount * this.TAX_RATE;
    const total = taxableAmount + shipping + tax;

    const amountNeededForFreeShipping = Math.max(0, this.FREE_SHIPPING_THRESHOLD - subtotal);

    return {
      items: cart.items,
      subtotal: Number(subtotal.toFixed(2)),
      discount: Number(discount.toFixed(2)),
      shipping: Number(shipping.toFixed(2)),
      tax: Number(tax.toFixed(2)),
      total: Number(total.toFixed(2)),
      coupon: couponInfo,
      freeShippingQualified,
      freeShippingThreshold: this.FREE_SHIPPING_THRESHOLD,
      amountNeededForFreeShipping: Number(amountNeededForFreeShipping.toFixed(2)),
    };
  }
}
