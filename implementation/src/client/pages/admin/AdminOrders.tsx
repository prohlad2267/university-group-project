import React, { useState, useEffect } from 'react';
import {
  ShoppingBag,
  Package,
  Truck,
  RotateCcw,
  Search,
  Eye,
  Check,
  AlertCircle,
  FileText,
  Printer,
  X,
  CreditCard,
  MapPin,
  Calendar,
  Clock,
  Send,
  DollarSign,
  ChevronRight,
} from 'lucide-react';
import { Order, OrderStatus } from '../../../server/db/types.js';
import { api } from '../../api.js';
import { useRealtimeNotifications } from '../../hooks/useRealtimeNotifications.js';

interface AdminOrdersProps {
  initialStatus?: string;
  onNavigate?: (route: string) => void;
}

export const AdminOrders: React.FC<AdminOrdersProps> = ({ initialStatus = 'all' }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>(initialStatus);
  const [searchQuery, setSearchQuery] = useState('');

  // Selected Order for Detail Drawer / Modal
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Invoice / Packing Slip Modal
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [invoiceMode, setInvoiceMode] = useState<'invoice' | 'packing_slip'>('invoice');

  // Refund Modal
  const [refundOrderId, setRefundOrderId] = useState<string | null>(null);
  const [refundReason, setRefundReason] = useState('Customer returned unworn items');
  const [isRefunding, setIsRefunding] = useState(false);

  // New Note
  const [newNote, setNewNote] = useState('');

  const { subscribeToEvents } = useRealtimeNotifications();

  const fetchOrders = () => {
    setLoading(true);
    api.admin.orders
      .list({
        status: activeTab !== 'all' ? activeTab : undefined,
        search: searchQuery || undefined,
      })
      .then(res => setOrders(res.orders || []))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchOrders();
  }, [activeTab, searchQuery]);

  // Real-time automatic order refresh when customer places order
  useEffect(() => {
    const unsubscribe = subscribeToEvents((event) => {
      if (event === 'NEW_ORDER') {
        fetchOrders();
      }
    });
    return unsubscribe;
  }, [subscribeToEvents]);

  const handleUpdateStatus = async (orderId: string, newStatus: string) => {
    try {
      await api.admin.orders.updateStatus(orderId, newStatus, `Status updated to ${newStatus}`);
      fetchOrders();
      if (selectedOrder?._id === orderId) {
        setSelectedOrder(prev => (prev ? { ...prev, status: newStatus as OrderStatus } : null));
      }
    } catch (err: any) {
      alert(err.message || 'Status update failed');
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !newNote.trim()) return;
    try {
      await fetch(`/api/admin/orders/${selectedOrder._id}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('novastore_token')}` },
        body: JSON.stringify({ note: newNote.trim() }),
      });
      setNewNote('');
      const updated = await fetch(`/api/admin/orders/${selectedOrder._id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('novastore_token')}` },
      }).then(r => r.json());
      if (updated.order) setSelectedOrder(updated.order);
      fetchOrders();
    } catch (err: any) {
      alert(err.message || 'Failed to add note');
    }
  };

  const handleProcessRefund = async () => {
    if (!refundOrderId) return;
    setIsRefunding(true);
    try {
      await api.admin.orders.refund(refundOrderId, refundReason);
      setRefundOrderId(null);
      setRefundReason('');
      fetchOrders();
      if (selectedOrder?._id === refundOrderId) {
        setSelectedOrder(prev => (prev ? { ...prev, status: 'REFUNDED', paymentStatus: 'REFUNDED' } : null));
      }
    } catch (err: any) {
      alert(err.message || 'Refund failed');
    } finally {
      setIsRefunding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Orders &amp; Fulfillment</h1>
          <p className="text-xs text-slate-500 mt-1">
            Track customer orders, manage processing statuses, dispatch shipments, and generate packing slips.
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search by order #, email, customer..."
            className="w-full bg-white border border-slate-200 rounded-2xl pl-9 pr-3 py-2 text-xs font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Order Status Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 text-xs font-bold text-slate-600 scrollbar-none">
        {[
          { id: 'all', label: 'All Orders' },
          { id: 'PENDING', label: 'Pending' },
          { id: 'PROCESSING', label: 'Processing' },
          { id: 'SHIPPED', label: 'Shipped' },
          { id: 'DELIVERED', label: 'Delivered' },
          { id: 'CANCELLED', label: 'Cancelled' },
          { id: 'REFUNDED', label: 'Refunded' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-2 rounded-xl transition shrink-0 ${
              activeTab === tab.id
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="p-4">Order</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Items</th>
                <th className="p-4">Total</th>
                <th className="p-4">Payment</th>
                <th className="p-4">Fulfillment</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-slate-400">
                    <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    <span>Loading orders from MySQL...</span>
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-slate-400">
                    No orders found matching the criteria.
                  </td>
                </tr>
              ) : (
                orders.map(o => (
                  <tr key={o._id} className="hover:bg-slate-50/80 transition">
                    <td className="p-4">
                      <span className="font-mono font-bold text-slate-900 block">{o.orderNumber}</span>
                      <span className="text-[11px] text-slate-400 font-medium">
                        {new Date(o.createdAt).toLocaleDateString()}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className="font-bold text-slate-900 block">
                        {o.customer.firstName} {o.customer.lastName}
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono">{o.customer.email}</span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-800">{o.items.length} items</span>
                        <span className="text-slate-400">•</span>
                        <span className="text-[11px] text-slate-500 line-clamp-1 max-w-[160px]">
                          {o.items[0]?.name}
                        </span>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="font-bold text-slate-900 block">${o.total.toFixed(2)}</span>
                      <span className="text-[10px] text-slate-400">{o.shippingMethod?.name || 'Standard'}</span>
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-block ${
                          o.paymentStatus === 'PAID'
                            ? 'bg-emerald-50 text-emerald-700'
                            : o.paymentStatus === 'REFUNDED'
                            ? 'bg-purple-50 text-purple-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {o.paymentStatus}
                      </span>
                    </td>
                    <td className="p-4">
                      <select
                        value={o.status}
                        onChange={e => handleUpdateStatus(o._id, e.target.value)}
                        className={`px-2.5 py-1 rounded-xl text-xs font-bold border transition ${
                          o.status === 'DELIVERED'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : o.status === 'SHIPPED'
                            ? 'bg-blue-50 border-blue-200 text-blue-700'
                            : o.status === 'PROCESSING'
                            ? 'bg-amber-50 border-amber-200 text-amber-700'
                            : o.status === 'REFUNDED'
                            ? 'bg-purple-50 border-purple-200 text-purple-700'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        <option value="PENDING">PENDING</option>
                        <option value="PROCESSING">PROCESSING</option>
                        <option value="SHIPPED">SHIPPED</option>
                        <option value="DELIVERED">DELIVERED</option>
                        <option value="CANCELLED">CANCELLED</option>
                        <option value="REFUNDED">REFUNDED</option>
                      </select>
                    </td>
                    <td className="p-4 text-right space-x-1">
                      <button
                        onClick={() => setSelectedOrder(o)}
                        className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                        title="View Order Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          setInvoiceOrder(o);
                          setInvoiceMode('invoice');
                        }}
                        className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg transition"
                        title="Print Invoice"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 1. ORDER DETAILS DRAWER */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-6">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-black text-slate-900">Order #{selectedOrder.orderNumber}</h3>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700">
                    {selectedOrder.status}
                  </span>
                </div>
                <span className="text-xs text-slate-400">Placed on {new Date(selectedOrder.createdAt).toLocaleString()}</span>
              </div>
              <button onClick={() => setSelectedOrder(null)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Customer & Shipping Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                <span className="font-bold text-slate-500 uppercase tracking-wider block text-[10px]">Customer Details</span>
                <span className="font-bold text-slate-900 block text-sm">
                  {selectedOrder.customer.firstName} {selectedOrder.customer.lastName}
                </span>
                <span className="text-slate-600 block">{selectedOrder.customer.email}</span>
                <span className="text-slate-600 block">{selectedOrder.customer.phone}</span>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                <span className="font-bold text-slate-500 uppercase tracking-wider block text-[10px]">Shipping Destination</span>
                <span className="font-bold text-slate-900 block">
                  {selectedOrder.shippingAddress.street}
                </span>
                <span className="text-slate-600 block">
                  {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state} {selectedOrder.shippingAddress.postalCode}
                </span>
                <span className="text-slate-600 block">{selectedOrder.shippingAddress.country}</span>
              </div>
            </div>

            {/* Line Items */}
            <div className="space-y-2">
              <span className="font-bold text-xs text-slate-700 uppercase tracking-wider block">Line Items</span>
              <div className="border border-slate-200 rounded-2xl divide-y divide-slate-100 overflow-hidden">
                {selectedOrder.items.map((item, idx) => (
                  <div key={idx} className="p-3.5 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      <img src={item.image} alt={item.name} className="w-10 h-10 rounded-xl object-cover border" />
                      <div>
                        <h4 className="font-bold text-slate-900">{item.name}</h4>
                        {item.variantTitle && (
                          <span className="text-indigo-600 font-semibold text-[11px] block">{item.variantTitle}</span>
                        )}
                        <span className="text-slate-400 font-mono text-[10px]">SKU: {item.sku}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-slate-900 block">
                        ${item.price.toFixed(2)} × {item.quantity}
                      </span>
                      <span className="text-xs text-indigo-600 font-extrabold">${item.total.toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Financial Breakdown */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>${selectedOrder.subtotal.toFixed(2)}</span>
              </div>
              {selectedOrder.discount > 0 && (
                <div className="flex justify-between text-rose-600 font-bold">
                  <span>Discount ({selectedOrder.couponCode || 'Promo'})</span>
                  <span>-${selectedOrder.discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Shipping ({selectedOrder.shippingMethod?.carrier || 'Ground'})</span>
                <span>${selectedOrder.shipping.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Estimated Sales Tax</span>
                <span>${selectedOrder.tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-900 font-black text-sm pt-2 border-t border-slate-200">
                <span>Total Settled</span>
                <span>${selectedOrder.total.toFixed(2)}</span>
              </div>
            </div>

            {/* Timeline Notes */}
            <div className="space-y-3">
              <span className="font-bold text-xs text-slate-700 uppercase tracking-wider block">Fulfillment Audit Timeline</span>
              <div className="space-y-2 max-h-36 overflow-y-auto text-xs">
                {selectedOrder.timeline?.map((t, idx) => (
                  <div key={idx} className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-900 block">{t.note || `Status: ${t.status}`}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{new Date(t.timestamp).toLocaleString()}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-black bg-slate-200 text-slate-700">
                      {t.status}
                    </span>
                  </div>
                ))}
              </div>

              {/* Add Note Form */}
              <form onSubmit={handleAddNote} className="flex gap-2">
                <input
                  type="text"
                  value={newNote}
                  onChange={e => setNewNote(e.target.value)}
                  placeholder="Add administrative order note..."
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium"
                />
                <button type="submit" className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-1">
                  <Send className="w-3.5 h-3.5" />
                  <span>Add Note</span>
                </button>
              </form>
            </div>

            {/* Drawer Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              {selectedOrder.status !== 'REFUNDED' && (
                <button
                  type="button"
                  onClick={() => setRefundOrderId(selectedOrder._id)}
                  className="text-xs text-rose-600 hover:underline font-bold"
                >
                  Issue Full Refund
                </button>
              )}
              <div className="flex gap-2 ml-auto">
                <button
                  onClick={() => {
                    setInvoiceOrder(selectedOrder);
                    setInvoiceMode('packing_slip');
                  }}
                  className="px-4 py-2 border rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Packing Slip
                </button>
                <button
                  onClick={() => {
                    setInvoiceOrder(selectedOrder);
                    setInvoiceMode('invoice');
                  }}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-600/30"
                >
                  View Invoice
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. INVOICE / PACKING SLIP MODAL */}
      {invoiceOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-8 shadow-2xl border border-slate-200 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start pb-4 border-b border-slate-200">
              <div>
                <span className="text-xl font-black tracking-tight text-slate-900 block">NovaStore Global Inc.</span>
                <span className="text-xs text-slate-500">Official Store Order Document</span>
              </div>
              <div className="text-right">
                <span className="text-sm font-black text-indigo-600 block uppercase">
                  {invoiceMode === 'invoice' ? 'Commercial Invoice' : 'Packing Slip'}
                </span>
                <span className="text-xs font-mono text-slate-600">Order: {invoiceOrder.orderNumber}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="font-bold text-slate-400 uppercase tracking-wider block text-[10px]">Billed To:</span>
                <strong className="text-slate-900 block">{invoiceOrder.customer.firstName} {invoiceOrder.customer.lastName}</strong>
                <span className="text-slate-600 block">{invoiceOrder.customer.email}</span>
                <span className="text-slate-600 block">{invoiceOrder.shippingAddress.street}</span>
                <span className="text-slate-600 block">{invoiceOrder.shippingAddress.city}, {invoiceOrder.shippingAddress.state}</span>
              </div>
              <div>
                <span className="font-bold text-slate-400 uppercase tracking-wider block text-[10px]">Order Information:</span>
                <span className="text-slate-600 block">Date: {new Date(invoiceOrder.createdAt).toLocaleDateString()}</span>
                <span className="text-slate-600 block">Method: {invoiceOrder.shippingMethod?.name}</span>
                <span className="text-slate-600 block">Tracking: {invoiceOrder.trackingNumber || 'Pending Dispatch'}</span>
              </div>
            </div>

            <table className="w-full text-xs text-left border-y border-slate-200">
              <thead>
                <tr className="bg-slate-50 font-bold text-slate-500 uppercase">
                  <th className="p-2.5">Item</th>
                  <th className="p-2.5 text-center">Qty</th>
                  {invoiceMode === 'invoice' && <th className="p-2.5 text-right">Price</th>}
                  {invoiceMode === 'invoice' && <th className="p-2.5 text-right">Total</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {invoiceOrder.items.map((it, i) => (
                  <tr key={i}>
                    <td className="p-2.5 font-bold text-slate-800">
                      {it.name} {it.variantTitle && `(${it.variantTitle})`}
                    </td>
                    <td className="p-2.5 text-center">{it.quantity}</td>
                    {invoiceMode === 'invoice' && <td className="p-2.5 text-right">${it.price.toFixed(2)}</td>}
                    {invoiceMode === 'invoice' && <td className="p-2.5 text-right font-bold">${it.total.toFixed(2)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>

            {invoiceMode === 'invoice' && (
              <div className="flex justify-end">
                <div className="w-64 space-y-1 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal:</span>
                    <span>${invoiceOrder.subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Shipping:</span>
                    <span>${invoiceOrder.shipping.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Tax:</span>
                    <span>${invoiceOrder.tax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-900 font-black text-sm pt-2 border-t">
                    <span>Total Paid:</span>
                    <span>${invoiceOrder.total.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-between items-center pt-4 border-t border-slate-200">
              <button onClick={() => setInvoiceOrder(null)} className="px-4 py-2 border rounded-xl text-xs font-bold">
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="px-5 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Document</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. REFUND CONFIRMATION MODAL */}
      {refundOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Process Order Refund</h3>
            <p className="text-xs text-slate-500">
              Processing a refund will mark the order as REFUNDED, record a negative inventory adjustment, and restore item quantities to the warehouse stock.
            </p>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Reason for Refund</label>
              <textarea
                rows={2}
                value={refundReason}
                onChange={e => setRefundReason(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-medium"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setRefundOrderId(null)} className="px-4 py-2 border rounded-xl text-xs font-bold">
                Cancel
              </button>
              <button
                onClick={handleProcessRefund}
                disabled={isRefunding}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-600/30"
              >
                {isRefunding ? 'Refunding...' : 'Confirm Full Refund'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
