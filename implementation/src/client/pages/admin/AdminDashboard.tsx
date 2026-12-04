import React, { useState, useEffect, useCallback } from 'react';
import {
  DollarSign,
  ShoppingBag,
  Users,
  AlertTriangle,
  TrendingUp,
  Package,
  ArrowRight,
  LayoutTemplate,
  Radio,
  Volume2,
  VolumeX,
  Zap,
  RefreshCw,
  Plus,
  CheckCircle,
  ExternalLink,
} from 'lucide-react';
import { api } from '../../api.js';
import { useRealtimeNotifications, RealtimeAlertItem } from '../../hooks/useRealtimeNotifications.js';

interface AdminDashboardProps {
  onNavigate: (route: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigate }) => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [restockingId, setRestockingId] = useState<string | null>(null);
  const [testAlertLoading, setTestAlertLoading] = useState<string | null>(null);

  const {
    notifications,
    connectionStatus,
    soundEnabled,
    toggleSound,
    unreadCount,
    lowStockCount,
    newOrderCount,
    subscribeToEvents,
    triggerTestAlert,
  } = useRealtimeNotifications();

  const loadDashboardData = useCallback(() => {
    api.admin.dashboard().then(res => {
      setStats(res.stats);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Subscribe to live WebSocket events to automatically refresh stats
  useEffect(() => {
    const unsubscribe = subscribeToEvents((event) => {
      if (event === 'NEW_ORDER' || event === 'LOW_STOCK') {
        loadDashboardData();
      }
    });
    return unsubscribe;
  }, [subscribeToEvents, loadDashboardData]);

  // Quick 1-click restock handler right from the dashboard
  const handleQuickRestock = async (productId: string, currentStock: number) => {
    try {
      setRestockingId(productId);
      await api.admin.inventory.adjust(productId, undefined, 25, 'Admin Dashboard Quick Restock');
      loadDashboardData();
    } catch (err: any) {
      console.error('Failed to restock:', err);
    } finally {
      setRestockingId(null);
    }
  };

  // Trigger test real-time alerts
  const handleTriggerTest = async (type: 'order' | 'low_stock' | 'out_of_stock') => {
    try {
      setTestAlertLoading(type);
      await triggerTestAlert(type, { stock: type === 'out_of_stock' ? 0 : 2 });
      loadDashboardData();
    } catch (err) {
      console.error('Failed to trigger test alert:', err);
    } finally {
      setTestAlertLoading(null);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-xs text-slate-400">Loading metrics...</div>;
  }

  const maxRevenue = Math.max(...(stats?.salesTrend?.map((s: any) => s.revenue) || [100]));

  // Filter low stock and order notifications
  const recentLowStockAlerts = notifications
    .filter(n => n.category === 'LOW_STOCK' || n.type === 'warning' || n.type === 'error')
    .slice(0, 4);

  const recentOrderAlerts = notifications
    .filter(n => n.category === 'NEW_ORDER' || n.type === 'success')
    .slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Top Welcome & Homepage Builder Banner */}
      <div className="p-6 bg-linear-to-r from-indigo-900 via-slate-900 to-indigo-950 text-white rounded-3xl shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-300">
              Store Command Center
            </span>
            <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[10px] font-mono font-bold">
              MySQL 8.0 Engine
            </span>
          </div>
          <h1 className="text-2xl font-black tracking-tight">Executive Dashboard</h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Real-time WebSocket event bus, live low inventory alerts, order notifications, and store diagnostics.
          </p>
        </div>
        <button
          onClick={() => onNavigate('/admin/homepage')}
          className="px-5 py-3 bg-indigo-500 hover:bg-indigo-400 text-white rounded-2xl font-bold text-xs uppercase tracking-wider shadow-lg shadow-indigo-500/30 flex items-center gap-2 shrink-0 transition"
        >
          <LayoutTemplate className="w-4 h-4" />
          <span>Launch Homepage Builder</span>
        </button>
      </div>

      {/* Real-Time Live Notification Center Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-6">
        {/* Real-time Status Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-slate-900 text-sm">Real-Time Notification Hub</h3>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                    connectionStatus === 'connected'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      connectionStatus === 'connected' ? 'bg-emerald-500 animate-ping' : 'bg-amber-500'
                    }`}
                  />
                  {connectionStatus === 'connected' ? 'WebSocket Live (ws://)' : 'Reconnecting...'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Instant push alerts for customer checkouts and inventory shortages across all devices.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={toggleSound}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${
                soundEnabled
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  : 'bg-slate-50 text-slate-500 border-slate-200'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{soundEnabled ? 'Chimes On' : 'Chimes Muted'}</span>
            </button>

            <button
              disabled={Boolean(testAlertLoading)}
              onClick={() => handleTriggerTest('order')}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{testAlertLoading === 'order' ? 'Simulating...' : 'Test Order Alert'}</span>
            </button>

            <button
              disabled={Boolean(testAlertLoading)}
              onClick={() => handleTriggerTest('low_stock')}
              className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{testAlertLoading === 'low_stock' ? 'Simulating...' : 'Test Low Stock'}</span>
            </button>

            <button
              disabled={Boolean(testAlertLoading)}
              onClick={() => handleTriggerTest('out_of_stock')}
              className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{testAlertLoading === 'out_of_stock' ? 'Simulating...' : 'Test Out of Stock'}</span>
            </button>
          </div>
        </div>

        {/* Live Alerts Split Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Column 1: Live Low Inventory Alerts Radar */}
          <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
                  Critical Low Inventory Radar
                </h4>
                {lowStockCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-black">
                    {lowStockCount} Action Required
                  </span>
                )}
              </div>
              <button
                onClick={() => onNavigate('/admin?tab=inventory')}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
              >
                <span>Full Inventory</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="space-y-2.5">
              {recentLowStockAlerts.length === 0 ? (
                <div className="bg-white p-5 rounded-xl text-center text-xs text-slate-400 border border-slate-100 flex flex-col items-center gap-1.5">
                  <CheckCircle className="w-6 h-6 text-emerald-500" />
                  <span className="font-semibold text-slate-700">All inventory levels healthy</span>
                  <span className="text-[11px] text-slate-400">Click &quot;Test Low Stock Alert&quot; above to simulate an inventory alert.</span>
                </div>
              ) : (
                recentLowStockAlerts.map(alert => {
                  const meta = alert.metadata || {};
                  const stock = meta.stock !== undefined ? meta.stock : 2;
                  const threshold = meta.threshold || 5;
                  const isZero = stock <= 0;

                  return (
                    <div
                      key={alert._id || alert.id}
                      className={`p-3 rounded-xl border bg-white shadow-2xs space-y-2 transition ${
                        isZero ? 'border-rose-300 ring-1 ring-rose-200' : 'border-amber-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                                isZero ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {isZero ? 'Out of Stock' : 'Low Stock'}
                            </span>
                            <span className="font-bold text-slate-900 text-xs truncate max-w-[200px]">
                              {meta.productName || alert.title}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                            SKU: {meta.sku || 'N/A'} • Threshold: {threshold} units
                          </span>
                        </div>

                        <button
                          disabled={restockingId === meta.productId}
                          onClick={() => handleQuickRestock(meta.productId || 'prod_macbook_m4', stock)}
                          className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-lg text-[10px] flex items-center gap-1 transition shrink-0"
                        >
                          <Plus className="w-3 h-3" />
                          <span>{restockingId === meta.productId ? 'Restocking...' : '+25 Units'}</span>
                        </button>
                      </div>

                      {/* Stock Bar */}
                      <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${Math.min(100, Math.max(8, (stock / threshold) * 100))}%` }}
                          className={`h-full rounded-full ${isZero ? 'bg-rose-600' : 'bg-amber-500'}`}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Column 2: Live Real-Time Orders Feed */}
          <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-emerald-600" />
                <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
                  Live Customer Orders Stream
                </h4>
                {newOrderCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-black">
                    +{newOrderCount} New
                  </span>
                )}
              </div>
              <button
                onClick={() => onNavigate('/admin?tab=orders')}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
              >
                <span>All Orders</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="space-y-2.5">
              {recentOrderAlerts.length === 0 ? (
                <div className="bg-white p-5 rounded-xl text-center text-xs text-slate-400 border border-slate-100 flex flex-col items-center gap-1.5">
                  <ShoppingBag className="w-6 h-6 text-slate-300" />
                  <span className="font-semibold text-slate-700">Waiting for live customer checkout...</span>
                  <span className="text-[11px] text-slate-400">Click &quot;Test Order Alert&quot; above to simulate an incoming customer purchase.</span>
                </div>
              ) : (
                recentOrderAlerts.map(alert => {
                  const meta = alert.metadata || {};
                  return (
                    <div
                      key={alert._id || alert.id}
                      className="p-3 rounded-xl border border-emerald-200 bg-white shadow-2xs space-y-1.5 transition"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-900 text-xs">
                            {meta.orderNumber || 'ORD-LIVE'}
                          </span>
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-100 text-emerald-700">
                            PAID
                          </span>
                        </div>
                        <span className="font-black text-slate-900 text-xs">
                          ${meta.orderTotal ? Number(meta.orderTotal).toFixed(2) : '199.99'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>Customer: {meta.customerName || 'Verified Buyer'}</span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(alert.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 block">Total Revenue</span>
            <span className="text-2xl font-black text-slate-900 mt-1 block">
              ${stats?.totalRevenue?.toFixed(2) || '0.00'}
            </span>
            <span className="text-[11px] font-bold text-emerald-600 mt-0.5 flex items-center gap-1">
              <TrendingUp className="w-3 h-3" /> +14.2% this week
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 block">Total Orders</span>
            <span className="text-2xl font-black text-slate-900 mt-1 block">
              {stats?.totalOrdersCount || 0}
            </span>
            <span className="text-[11px] text-slate-400 mt-0.5 block">
              Avg Order: ${stats?.averageOrderValue?.toFixed(2) || '0.00'}
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <ShoppingBag className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 block">Active Customers</span>
            <span className="text-2xl font-black text-slate-900 mt-1 block">
              {stats?.totalCustomers || 0}
            </span>
            <span className="text-[11px] font-bold text-indigo-600 mt-0.5 block">
              Verified accounts
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 block">Low Stock Alert</span>
            <span className="text-2xl font-black text-amber-600 mt-1 block">
              {stats?.lowStockCount || lowStockCount || 0}
            </span>
            <span className="text-[11px] text-slate-400 mt-0.5 block">
              Below threshold
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Sales Trend Bar Chart & Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sales Trend chart */}
        <div className="lg:col-span-8 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Revenue Trend (Last 7 Days)</h3>
              <p className="text-xs text-slate-500 mt-0.5">Daily gross checkout sales in USD</p>
            </div>
            <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full">
              Live MySQL Query Analytics
            </span>
          </div>

          <div className="h-56 flex items-end justify-between gap-3 pt-6 border-b border-slate-100">
            {stats?.salesTrend?.map((item: any, i: number) => {
              const heightPercent = maxRevenue > 0 ? (item.revenue / maxRevenue) * 100 : 0;
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                  <div className="text-[10px] font-bold text-slate-500 opacity-0 group-hover:opacity-100 transition">
                    ${item.revenue}
                  </div>
                  <div
                    className="w-full max-w-[42px] bg-indigo-600 group-hover:bg-indigo-500 rounded-t-xl transition-all duration-500"
                    style={{ height: `${Math.max(8, heightPercent)}%` }}
                  />
                  <span className="text-[10px] text-slate-500 font-semibold truncate max-w-[48px]">
                    {item.date.split(',')[0]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top 5 Products */}
        <div className="lg:col-span-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Top Selling Products</h3>
          <div className="space-y-3">
            {stats?.topProducts?.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">No sales recorded yet.</p>
            ) : (
              stats?.topProducts?.map((p: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img src={p.image} alt={p.name} className="w-10 h-10 rounded-lg object-cover border" />
                    <div className="min-w-0">
                      <span className="font-bold text-slate-900 block truncate">{p.name}</span>
                      <span className="text-[10px] text-slate-500">{p.units} units sold</span>
                    </div>
                  </div>
                  <span className="font-bold text-slate-900">${p.revenue.toFixed(2)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Recent Customer Orders</h3>
          <button
            onClick={() => onNavigate('/admin?tab=orders')}
            className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
          >
            <span>View All Orders</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider">
              <tr>
                <th className="p-3 rounded-l-xl">Order #</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Date</th>
                <th className="p-3">Total</th>
                <th className="p-3">Status</th>
                <th className="p-3 rounded-r-xl">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {stats?.recentOrders?.map((o: any) => (
                <tr key={o._id} className="hover:bg-slate-50">
                  <td className="p-3 font-mono font-bold text-slate-900">{o.orderNumber}</td>
                  <td className="p-3 text-slate-700">{o.customer.firstName} {o.customer.lastName}</td>
                  <td className="p-3 text-slate-500">{new Date(o.createdAt).toLocaleDateString()}</td>
                  <td className="p-3 font-bold text-slate-900">${o.total.toFixed(2)}</td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                      {o.status}
                    </span>
                  </td>
                  <td className="p-3">
                    <button
                      onClick={() => onNavigate(`/order/${o._id}`)}
                      className="text-indigo-600 hover:underline font-bold"
                    >
                      Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

