import { db } from '../db/connection.js';
import { Order, Product, User } from '../db/types.js';

export class AnalyticsService {
  public static async getDashboardStats() {
    const orderCol = db.collection<Order>('orders');
    const productCol = db.collection<Product>('products');
    const userCol = db.collection<User>('users');

    const orders = orderCol.find({}).toArray();
    const products = productCol.find({}).toArray();
    const customers = userCol.find({ role: 'CUSTOMER' }).toArray();

    const validOrders = orders.filter(o => o.status !== 'CANCELLED' && o.status !== 'REFUNDED');
    const totalRevenue = validOrders.reduce((sum, o) => sum + o.total, 0);
    const totalOrdersCount = orders.length;
    const averageOrderValue = validOrders.length > 0 ? totalRevenue / validOrders.length : 0;

    const lowStockCount = products.filter(
      p => p.inventory.stock <= (p.inventory.lowStockThreshold || 5)
    ).length;

    // Sales by day (last 7 days)
    const salesByDayMap = new Map<string, number>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      salesByDayMap.set(key, 0);
    }

    orders.forEach(o => {
      const d = new Date(o.createdAt);
      const key = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      if (salesByDayMap.has(key) && o.status !== 'CANCELLED' && o.status !== 'REFUNDED') {
        salesByDayMap.set(key, (salesByDayMap.get(key) || 0) + o.total);
      }
    });

    const salesTrend = Array.from(salesByDayMap.entries()).map(([date, revenue]) => ({
      date,
      revenue: Number(revenue.toFixed(2)),
    }));

    // Top products
    const productSalesMap = new Map<string, { name: string; units: number; revenue: number; image: string }>();

    orders.forEach(o => {
      if (o.status === 'CANCELLED' || o.status === 'REFUNDED') return;
      o.items.forEach(item => {
        const existing = productSalesMap.get(item.productId) || {
          name: item.name,
          units: 0,
          revenue: 0,
          image: item.image,
        };
        existing.units += item.quantity;
        existing.revenue += item.total;
        productSalesMap.set(item.productId, existing);
      });
    });

    const topProducts = Array.from(productSalesMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    // Recent orders
    const recentOrders = orderCol.find({}).sort({ createdAt: -1 }).limit(6);

    return {
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalOrdersCount,
      averageOrderValue: Number(averageOrderValue.toFixed(2)),
      totalCustomers: customers.length,
      lowStockCount,
      salesTrend,
      topProducts,
      recentOrders,
    };
  }
}
