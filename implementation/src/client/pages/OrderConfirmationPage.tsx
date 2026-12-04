import React, { useState, useEffect } from 'react';
import { CheckCircle2, Package, Truck, ArrowRight, Clock, ShieldCheck } from 'lucide-react';
import { Order } from '../../server/db/types.js';
import { api } from '../api.js';
import { useCurrency } from '../context/CurrencyContext.js';

interface OrderConfirmationPageProps {
  orderId: string;
  onNavigate: (route: string) => void;
}

export const OrderConfirmationPage: React.FC<OrderConfirmationPageProps> = ({ orderId, onNavigate }) => {
  const { formatPrice } = useCurrency();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.orders
      .get(orderId)
      .then(res => setOrder(res.order))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-md mx-auto py-24 text-center">
        <h2 className="text-lg font-bold text-slate-900">Order not found</h2>
        <button
          onClick={() => onNavigate('/')}
          className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold"
        >
          Return to Storefront
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      {/* Success banner */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-8 text-center space-y-3">
        <div className="w-14 h-14 bg-emerald-500 text-white rounded-2xl flex items-center justify-center mx-auto shadow-md">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-emerald-950 tracking-tight">
          Payment Confirmed &amp; Order Placed!
        </h1>
        <p className="text-xs sm:text-sm text-emerald-800 max-w-lg mx-auto">
          Thank you, <strong>{order.customer.firstName}</strong>. We have received your order and dispatched confirmation details to <strong>{order.customer.email}</strong>.
        </p>

        <div className="pt-2 flex flex-wrap justify-center gap-4 text-xs font-mono font-bold text-slate-700">
          <span className="bg-white/80 px-3 py-1.5 rounded-lg border border-emerald-200">
            Order: {order.orderNumber}
          </span>
          <span className="bg-white/80 px-3 py-1.5 rounded-lg border border-emerald-200">
            Tracking: {order.trackingNumber} ({order.carrier})
          </span>
        </div>
      </div>

      {/* Fulfillment timeline */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Clock className="w-4 h-4 text-indigo-600" />
          <span>Fulfillment Progress</span>
        </h3>

        <div className="relative pl-6 border-l-2 border-indigo-600 space-y-6">
          {order.timeline.map((entry, idx) => (
            <div key={idx} className="relative">
              <span className="absolute -left-[31px] top-0.5 w-3.5 h-3.5 rounded-full bg-indigo-600 ring-4 ring-indigo-50" />
              <div className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                {entry.status}
              </div>
              <div className="text-[11px] text-slate-500">{new Date(entry.timestamp).toLocaleString()}</div>
              {entry.note && <p className="text-xs text-slate-600 mt-0.5">{entry.note}</p>}
            </div>
          ))}
        </div>
      </div>

      {/* Item snapshots */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Package className="w-4 h-4 text-indigo-600" />
          <span>Purchased Items Snapshot</span>
        </h3>

        <div className="divide-y divide-slate-100">
          {order.items.map((item, idx) => (
            <div key={idx} className="py-3 first:pt-0 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <img src={item.image} alt={item.name} className="w-12 h-12 object-cover rounded-lg border" />
                <div>
                  <h4 className="text-xs font-bold text-slate-900">{item.name}</h4>
                  {item.variantTitle && (
                    <span className="text-[11px] text-slate-500 font-medium block">{item.variantTitle}</span>
                  )}
                  <span className="text-[10px] text-slate-400 font-mono">SKU: {item.sku}</span>
                </div>
              </div>

              <div className="text-right text-xs">
                <span className="font-bold text-slate-900">{formatPrice(item.total)}</span>
                <span className="text-[11px] text-slate-500 block">Qty: {item.quantity}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-slate-200 space-y-1 text-xs text-slate-600">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatPrice(order.subtotal)}</span>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-emerald-600 font-semibold">
              <span>Discount</span>
              <span>-{formatPrice(order.discount)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span>Shipping</span>
            <span>{formatPrice(order.shipping)}</span>
          </div>
          <div className="flex justify-between">
            <span>Tax</span>
            <span>{formatPrice(order.tax)}</span>
          </div>
          <div className="flex justify-between font-bold text-slate-900 text-sm pt-2 border-t border-slate-100">
            <span>Total Paid</span>
            <span>{formatPrice(order.total)}</span>
          </div>
        </div>
      </div>

      <div className="flex justify-center gap-4">
        <button
          onClick={() => onNavigate('/')}
          className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-md transition"
        >
          <span>Continue Shopping</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
