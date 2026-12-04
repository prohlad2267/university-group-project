import { WebSocketServer, WebSocket } from 'ws';
import type { Server } from 'http';
import { db } from '../db/connection.js';
import { AdminNotification, Order, Product } from '../db/types.js';

export interface ExtendedAdminNotification extends AdminNotification {
  category?: 'NEW_ORDER' | 'LOW_STOCK' | 'SYSTEM' | 'GENERAL';
  link?: string;
  metadata?: {
    orderId?: string;
    orderNumber?: string;
    orderTotal?: number;
    customerName?: string;
    productId?: string;
    productName?: string;
    sku?: string;
    stock?: number;
    threshold?: number;
    variantTitle?: string;
  };
}

class RealtimeNotificationService {
  private wss: WebSocketServer | null = null;
  private clients: Set<WebSocket> = new Set();
  private recentAlertKeys: Map<string, number> = new Map(); // de-duplication cache

  public init(server: Server): void {
    if (this.wss) return;

    this.wss = new WebSocketServer({ server, path: '/ws' });

    this.wss.on('connection', (ws: WebSocket, req) => {
      this.clients.add(ws);
      console.log(`[Realtime WS] Admin client connected. Total active clients: ${this.clients.size}`);

      // Send initial welcome & connection handshake
      ws.send(
        JSON.stringify({
          type: 'CONNECTED',
          message: 'Connected to NovaStore Real-Time Notification Stream',
          timestamp: new Date().toISOString(),
          activeClients: this.clients.size,
        })
      );

      // Handle incoming messages from admin clients
      ws.on('message', (message: string) => {
        try {
          const data = JSON.parse(message.toString());
          if (data.type === 'PING') {
            ws.send(JSON.stringify({ type: 'PONG', timestamp: Date.now() }));
          }
        } catch (err) {
          // ignore invalid packets
        }
      });

      ws.on('close', () => {
        this.clients.delete(ws);
        console.log(`[Realtime WS] Admin client disconnected. Remaining clients: ${this.clients.size}`);
      });

      ws.on('error', (err) => {
        console.warn('[Realtime WS] Client connection error:', err.message);
        this.clients.delete(ws);
      });
    });

    // Heartbeat ping interval to keep connections alive
    setInterval(() => {
      if (!this.wss) return;
      this.clients.forEach((ws) => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.ping();
        } else {
          this.clients.delete(ws);
        }
      });
    }, 30000);
  }

  public getConnectedClientsCount(): number {
    return this.clients.size;
  }

  public broadcast(event: string, payload: any): void {
    const message = JSON.stringify({ event, payload, timestamp: new Date().toISOString() });
    this.clients.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(message);
      }
    });
  }

  /**
   * Broadcast a new order notification and persist to database
   */
  public async emitNewOrder(order: Order): Promise<ExtendedAdminNotification> {
    const notifCol = db.collection<ExtendedAdminNotification>('adminNotifications');

    const customerName = order.customer
      ? `${order.customer.firstName || ''} ${order.customer.lastName || ''}`.trim() || 'Guest Customer'
      : 'Customer';

    const notification: ExtendedAdminNotification = {
      _id: 'notif_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      title: 'New Order Received',
      message: `Order #${order.orderNumber} placed by ${customerName} for $${(order.total || 0).toFixed(2)} (${order.items?.length || 1} item${(order.items?.length || 1) > 1 ? 's' : ''})`,
      type: 'order',
      category: 'NEW_ORDER',
      read: false,
      link: '/admin?tab=orders',
      metadata: {
        orderId: order._id,
        orderNumber: order.orderNumber,
        orderTotal: order.total,
        customerName,
      },
      createdAt: new Date().toISOString(),
    };

    notifCol.insertOne(notification);

    console.log(`[Realtime Notification] Broadcasting NEW_ORDER: #${order.orderNumber}`);
    this.broadcast('NEW_ORDER', {
      notification,
      order,
    });

    return notification;
  }

  /**
   * Broadcast a low inventory alert and persist to database
   */
  public async emitLowStockAlert(
    product: Product,
    currentStock: number,
    threshold: number,
    variantTitle?: string,
    sku?: string,
    force = false
  ): Promise<ExtendedAdminNotification | null> {
    const itemSku = sku || product.sku;
    const deDupKey = `${product._id}_${itemSku}`;
    const now = Date.now();
    const lastAlert = this.recentAlertKeys.get(deDupKey);

    // Debounce alerts for the same item within 3 minutes unless stock dropped to 0 or force is true
    if (!force && lastAlert && now - lastAlert < 180000 && currentStock > 0) {
      return null;
    }
    this.recentAlertKeys.set(deDupKey, now);

    const notifCol = db.collection<ExtendedAdminNotification>('adminNotifications');

    const isOutOfStock = currentStock <= 0;
    const itemLabel = variantTitle ? `${product.name} (${variantTitle})` : product.name;

    const notification: ExtendedAdminNotification = {
      _id: 'notif_stock_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      title: isOutOfStock ? 'Critical: Out of Stock' : 'Warning: Low Stock Alert',
      message: isOutOfStock
        ? `${itemLabel} [SKU: ${itemSku}] is now completely OUT OF STOCK! Immediate restock required.`
        : `${itemLabel} [SKU: ${itemSku}] stock is down to ${currentStock} unit${currentStock === 1 ? '' : 's'} (Threshold: ${threshold}).`,
      type: 'stock',
      category: 'LOW_STOCK',
      read: false,
      link: '/admin?tab=inventory',
      metadata: {
        productId: product._id,
        productName: product.name,
        sku: itemSku,
        stock: currentStock,
        threshold,
        variantTitle,
      },
      createdAt: new Date().toISOString(),
    };

    notifCol.insertOne(notification);

    console.log(`[Realtime Notification] Broadcasting LOW_STOCK: ${itemLabel} (${currentStock} left)`);
    this.broadcast('LOW_STOCK', {
      notification,
      product: {
        _id: product._id,
        name: product.name,
        sku: itemSku,
        stock: currentStock,
        threshold,
        isOutOfStock,
      },
    });

    return notification;
  }
}

export const realtimeNotifications = new RealtimeNotificationService();
