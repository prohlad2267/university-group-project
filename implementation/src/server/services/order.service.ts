import { db } from '../db/connection.js';
import {
  Order,
  OrderItemSnapshot,
  OrderStatus,
  PaymentStatus,
  Address,
  ShippingMethod,
  ShippingClass,
  InventoryTransaction,
  Product,
  ProductVariant,
  Cart,
} from '../db/types.js';
import { CartService } from './cart.service.js';
import { realtimeNotifications } from '../realtime/notification.service.js';

export interface CheckoutPayload {
  userId?: string;
  guestId?: string;
  customer: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  };
  shippingAddress: Address;
  billingAddress: Address;
  shippingMethodId: string;
  paymentMethod: string;
  paymentDetails?: {
    cardLast4?: string;
    brand?: string;
    transactionId?: string;
  };
}

export class OrderService {
  public static async createOrderFromCheckout(payload: CheckoutPayload): Promise<Order> {
    const cartCol = db.collection<Cart>('carts');
    const productCol = db.collection<Product>('products');
    const variantCol = db.collection<ProductVariant>('productVariants');
    const orderCol = db.collection<Order>('orders');
    const txCol = db.collection<InventoryTransaction>('inventoryTransactions');
    const shippingCol = db.collection<ShippingMethod>('shippingMethods');
    const shippingClassCol = db.collection<ShippingClass>('shippingClasses');

    // 1. Load active cart
    const cart = await CartService.getOrCreateCart(payload.userId, payload.guestId);
    if (!cart.items || cart.items.length === 0) {
      throw new Error('Your cart is empty. Please add items before checking out.');
    }

    // 2. Re-calculate totals on server
    const calculated = await CartService.calculateCart(cart);

    // 3. Find shipping method
    let shippingMethod = shippingCol.findOne({ id: payload.shippingMethodId }) as any;
    if (!shippingMethod && payload.shippingMethodId) {
      const sc = shippingClassCol.findOne({ $or: [{ slug: payload.shippingMethodId }, { _id: payload.shippingMethodId }] });
      if (sc) {
        shippingMethod = {
          id: sc.slug || sc._id,
          name: sc.name,
          carrier: 'Regional Delivery',
          price: sc.cost || 0,
          estimatedDays: sc.estimatedDays || '24–48 Hours',
        };
      }
    }
    if (!shippingMethod) {
      shippingMethod = {
        id: 'ship_standard',
        name: 'Standard Ground Shipping',
        carrier: 'FedEx Ground',
        price: calculated.shipping,
        estimatedDays: '3–5 business days',
      };
    }

    const shippingPrice = Number(shippingMethod.price ?? calculated.shipping ?? 0);
    const finalTotal = Number((calculated.subtotal - (calculated.discount || 0) + shippingPrice + (calculated.tax || 0)).toFixed(2));

    // 4. Use atomic transaction for inventory deduction and order insertion
    const newOrder = await db.withTransaction(async () => {
      // Validate and deduct stock for each item
      const orderItemsSnapshot: OrderItemSnapshot[] = [];

      for (const item of cart.items) {
        const prod = productCol.findById(item.productId);
        if (!prod) {
          throw new Error(`Product "${item.productName}" is no longer available.`);
        }

        let sku = prod.sku;
        let price = item.price;
        let variantTitle = item.variantTitle;

        if (item.variantId) {
          const variant = variantCol.findById(item.variantId);
          if (!variant) {
            throw new Error(`Variant "${item.variantTitle}" for ${prod.name} not found.`);
          }
          if (variant.stock < item.quantity) {
            throw new Error(
              `Insufficient stock for "${prod.name} - ${variant.title}". Only ${variant.stock} left in stock.`
            );
          }
          // deduct variant stock
          const prev = variant.stock;
          const next = prev - item.quantity;
          variantCol.updateOne({ _id: variant._id }, { $set: { stock: next } });

          // sync total product stock
          const allVars = variantCol.find({ productId: prod._id }).toArray();
          const totalStock = allVars.reduce(
            (sum, v) => sum + (v._id === variant._id ? next : v.stock),
            0
          );
          productCol.updateOne(
            { _id: prod._id },
            {
              $set: {
                'inventory.stock': totalStock,
                'inventory.status': totalStock > 0 ? (totalStock <= 5 ? 'LOW_STOCK' : 'IN_STOCK') : 'OUT_OF_STOCK',
              },
            }
          );

          sku = variant.sku;
        } else {
          if (prod.inventory.stock < item.quantity) {
            throw new Error(
              `Insufficient stock for "${prod.name}". Only ${prod.inventory.stock} left in stock.`
            );
          }
          const prev = prod.inventory.stock;
          const next = prev - item.quantity;
          productCol.updateOne(
            { _id: prod._id },
            {
              $set: {
                'inventory.stock': next,
                'inventory.status': next > 0 ? (next <= prod.inventory.lowStockThreshold ? 'LOW_STOCK' : 'IN_STOCK') : 'OUT_OF_STOCK',
              },
            }
          );
        }

        orderItemsSnapshot.push({
          productId: item.productId,
          variantId: item.variantId,
          name: prod.name,
          sku,
          variantTitle,
          image: item.image,
          price,
          quantity: item.quantity,
          total: Number((price * item.quantity).toFixed(2)),
        });
      }

      // Generate order number
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const orderNumber = `ORD-${dateStr}-${randomSuffix}`;

      const now = new Date().toISOString();
      const newOrder: Order = {
        _id: 'order_' + Math.random().toString(36).substring(2, 10),
        orderNumber,
        userId: payload.userId,
        customer: payload.customer,
        items: orderItemsSnapshot,
        shippingAddress: payload.shippingAddress,
        billingAddress: payload.billingAddress,
        shippingMethod,
        subtotal: calculated.subtotal,
        discount: calculated.discount,
        shipping: shippingPrice,
        tax: calculated.tax,
        total: finalTotal,
        couponCode: cart.couponCode,
        status: 'CONFIRMED',
        paymentStatus: 'PAID',
        paymentMethod: payload.paymentMethod || 'Credit / Debit Card',
        paymentDetails: payload.paymentDetails || {
          transactionId: 'txn_' + Math.random().toString(36).substring(2, 12),
          cardLast4: '4242',
          brand: 'Visa',
        },
        trackingNumber: 'TRK' + Math.floor(1000000000 + Math.random() * 9000000000),
        carrier: shippingMethod.carrier,
        timeline: [
          {
            status: 'PENDING',
            timestamp: now,
            note: 'Order placed by customer.',
          },
          {
            status: 'CONFIRMED',
            timestamp: now,
            note: 'Payment authorization successful.',
          },
        ],
        createdAt: now,
        updatedAt: now,
      };

      orderCol.insertOne(newOrder);

      // Record inventory transactions
      for (const item of orderItemsSnapshot) {
        txCol.insertOne({
          _id: 'tx_' + Math.random().toString(36).substring(2, 10),
          productId: item.productId,
          variantId: item.variantId,
          productName: item.name,
          sku: item.sku,
          type: 'SALE',
          quantityDelta: -item.quantity,
          previousStock: 0,
          newStock: 0,
          orderId: newOrder._id,
          reason: `Customer order ${orderNumber}`,
          createdAt: now,
        });
      }

      // Empty cart
      cartCol.updateOne({ _id: cart._id }, { $set: { items: [], couponCode: null, updatedAt: now } });

      return newOrder;
    });

    // 5. Emit Real-Time Notifications to Admin Dashboard
    try {
      // Broadcast New Order
      await realtimeNotifications.emitNewOrder(newOrder);

      // Check for Low Stock / Out of Stock on ordered items
      for (const item of newOrder.items) {
        const prod = productCol.findById(item.productId);
        if (!prod) continue;

        const threshold = prod.inventory?.lowStockThreshold ?? 5;
        if (item.variantId) {
          const variant = variantCol.findById(item.variantId);
          if (variant && variant.stock <= threshold) {
            await realtimeNotifications.emitLowStockAlert(
              prod,
              variant.stock,
              threshold,
              variant.title,
              variant.sku
            );
          }
        } else {
          const currentStock = prod.inventory?.stock ?? 0;
          if (currentStock <= threshold) {
            await realtimeNotifications.emitLowStockAlert(
              prod,
              currentStock,
              threshold,
              undefined,
              prod.sku
            );
          }
        }
      }
    } catch (notifErr) {
      console.error('[Realtime Notification] Error dispatching alerts:', notifErr);
    }

    return newOrder;
  }

  public static async updateOrderStatus(
    orderId: string,
    newStatus: OrderStatus,
    note?: string
  ): Promise<Order | null> {
    const orderCol = db.collection<Order>('orders');
    const order = orderCol.findById(orderId);
    if (!order) return null;

    const now = new Date().toISOString();
    order.status = newStatus;
    order.timeline.push({
      status: newStatus,
      timestamp: now,
      note: note || `Status updated to ${newStatus}`,
    });

    orderCol.updateOne(
      { _id: orderId },
      { $set: { status: newStatus, timeline: order.timeline, updatedAt: now } }
    );

    return order;
  }

  public static async processRefund(orderId: string, reason: string): Promise<Order | null> {
    const orderCol = db.collection<Order>('orders');
    const productCol = db.collection<Product>('products');
    const variantCol = db.collection<ProductVariant>('productVariants');
    const txCol = db.collection<InventoryTransaction>('inventoryTransactions');

    const order = orderCol.findById(orderId);
    if (!order) return null;

    return await db.withTransaction(async () => {
      // Restock inventory
      const now = new Date().toISOString();
      for (const item of order.items) {
        if (item.variantId) {
          const variant = variantCol.findById(item.variantId);
          if (variant) {
            const next = variant.stock + item.quantity;
            variantCol.updateOne({ _id: variant._id }, { $set: { stock: next } });

            const allVars = variantCol.find({ productId: item.productId }).toArray();
            const total = allVars.reduce(
              (sum, v) => sum + (v._id === variant._id ? next : v.stock),
              0
            );
            productCol.updateOne({ _id: item.productId }, { $set: { 'inventory.stock': total } });
          }
        } else {
          const prod = productCol.findById(item.productId);
          if (prod) {
            const next = prod.inventory.stock + item.quantity;
            productCol.updateOne({ _id: prod._id }, { $set: { 'inventory.stock': next } });
          }
        }

        txCol.insertOne({
          _id: 'tx_' + Math.random().toString(36).substring(2, 10),
          productId: item.productId,
          variantId: item.variantId,
          productName: item.name,
          sku: item.sku,
          type: 'RETURN',
          quantityDelta: item.quantity,
          previousStock: 0,
          newStock: 0,
          orderId: order._id,
          reason: `Restocked after order refund: ${reason}`,
          createdAt: now,
        });
      }

      order.paymentStatus = 'REFUNDED';
      order.status = 'REFUNDED';
      order.timeline.push({
        status: 'REFUNDED',
        timestamp: now,
        note: `Order fully refunded. Reason: ${reason}`,
      });

      orderCol.updateOne(
        { _id: orderId },
        {
          $set: {
            paymentStatus: 'REFUNDED',
            status: 'REFUNDED',
            timeline: order.timeline,
            updatedAt: now,
          },
        }
      );

      return order;
    });
  }

  public static async getOrdersForUser(userId: string): Promise<Order[]> {
    const orderCol = db.collection<Order>('orders');
    return orderCol.find({ userId }).sort({ createdAt: -1 }).toArray();
  }

  public static async getAllOrders(filter?: { status?: string; search?: string }): Promise<Order[]> {
    const orderCol = db.collection<Order>('orders');
    let orders = orderCol.find({}).sort({ createdAt: -1 }).toArray();

    if (filter?.status && filter.status !== 'all') {
      orders = orders.filter(o => o.status === filter.status);
    }

    if (filter?.search) {
      const q = filter.search.toLowerCase();
      orders = orders.filter(
        o =>
          o.orderNumber.toLowerCase().includes(q) ||
          o.customer.email.toLowerCase().includes(q) ||
          o.customer.firstName.toLowerCase().includes(q) ||
          o.customer.lastName.toLowerCase().includes(q)
      );
    }

    return orders;
  }
}
