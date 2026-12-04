import React, { useState, useEffect } from 'react';
import { Package, Plus, Minus, History, AlertTriangle, ArrowUpDown, Check } from 'lucide-react';
import { Product, InventoryTransaction } from '../../../server/db/types.js';
import { api } from '../../api.js';
import { useRealtimeNotifications } from '../../hooks/useRealtimeNotifications.js';

export const AdminInventory: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<InventoryTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  const { subscribeToEvents } = useRealtimeNotifications();

  // Adjustment Modal
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [adjustDelta, setAdjustDelta] = useState<number>(10);
  const [adjustReason, setAdjustReason] = useState<string>('Restock received from supplier');
  const [isAdjusting, setIsAdjusting] = useState(false);

  const fetchInventory = () => {
    setLoading(true);
    Promise.all([
      api.admin.products.list({ limit: 50 }),
      api.admin.inventory.transactions(),
    ])
      .then(([prodRes, txRes]) => {
        setProducts(prodRes.products || []);
        setTransactions(txRes.transactions || []);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  // Auto-refresh inventory when orders or low stock events occur
  useEffect(() => {
    const unsubscribe = subscribeToEvents((event) => {
      if (event === 'LOW_STOCK' || event === 'NEW_ORDER') {
        fetchInventory();
      }
    });
    return unsubscribe;
  }, [subscribeToEvents]);

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setIsAdjusting(true);
    try {
      await api.admin.inventory.adjust(
        selectedProduct._id,
        undefined,
        adjustDelta,
        adjustReason
      );
      setShowAdjustModal(false);
      fetchInventory();
    } catch (err: any) {
      alert(err.message || 'Inventory adjustment failed');
    } finally {
      setIsAdjusting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight">Inventory Control &amp; Audit Logs</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor real-time warehouse stock, track low-stock thresholds, and log stock adjustments.
          </p>
        </div>
      </div>

      {/* Stock Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Current Stock Levels</h3>
          <span className="text-xs text-slate-400">{products.length} Products Tracked</span>
        </div>

        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
            <tr>
              <th className="p-4">Product Name</th>
              <th className="p-4">SKU</th>
              <th className="p-4">Stock on Hand</th>
              <th className="p-4">Threshold</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Quick Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium">
            {products.map(p => {
              const isLow = p.inventory.stock <= (p.inventory.lowStockThreshold || 5);
              return (
                <tr key={p._id} className="hover:bg-slate-50">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <img src={p.images[0]} alt={p.name} className="w-10 h-10 rounded-lg object-cover border" />
                      <span className="font-bold text-slate-900">{p.name}</span>
                    </div>
                  </td>
                  <td className="p-4 font-mono text-slate-600">{p.sku}</td>
                  <td className="p-4 font-bold text-base text-slate-900">{p.inventory.stock}</td>
                  <td className="p-4 text-slate-500">{p.inventory.lowStockThreshold} units</td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                      p.inventory.stock === 0
                        ? 'bg-rose-50 text-rose-700'
                        : isLow
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}>
                      {p.inventory.stock === 0 ? 'OUT OF STOCK' : isLow ? 'LOW STOCK' : 'HEALTHY'}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => {
                        setSelectedProduct(p);
                        setShowAdjustModal(true);
                      }}
                      className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg font-bold transition"
                    >
                      Adjust Stock
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Audit Log / Inventory Transactions */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
            <History className="w-4 h-4 text-indigo-600" />
            <span>Inventory Transaction Audit Trail</span>
          </h3>
          <span className="text-[11px] text-slate-400">Atomic MySQL Transaction Log</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="p-4">Timestamp</th>
                <th className="p-4">SKU / Item</th>
                <th className="p-4">Type</th>
                <th className="p-4">Change Delta</th>
                <th className="p-4">Reason / Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400">No inventory transactions logged yet.</td>
                </tr>
              ) : (
                transactions.map(tx => (
                  <tr key={tx._id} className="hover:bg-slate-50">
                    <td className="p-4 text-slate-500">{new Date(tx.createdAt).toLocaleString()}</td>
                    <td className="p-4 font-mono font-bold text-slate-800">{tx.sku}</td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 uppercase">
                        {tx.type}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`font-mono font-bold ${tx.quantityDelta > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {tx.quantityDelta > 0 ? `+${tx.quantityDelta}` : tx.quantityDelta}
                      </span>
                    </td>
                    <td className="p-4 text-slate-600">{tx.reason}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Modal */}
      {showAdjustModal && selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">Adjust Inventory Stock</h3>
            <p className="text-xs text-slate-500">{selectedProduct.name} (Current: {selectedProduct.inventory.stock} units)</p>

            <form onSubmit={handleAdjustSubmit} className="space-y-4 pt-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Adjustment Delta (+ or -)</label>
                <input
                  type="number"
                  value={adjustDelta}
                  onChange={e => setAdjustDelta(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-mono font-bold"
                />
                <span className="text-[11px] text-slate-400 mt-1 block">
                  New resulting stock: <strong>{Math.max(0, selectedProduct.inventory.stock + adjustDelta)} units</strong>
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reason / Note</label>
                <input
                  type="text"
                  required
                  value={adjustReason}
                  onChange={e => setAdjustReason(e.target.value)}
                  placeholder="e.g. Stock shipment received"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdjustModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAdjusting}
                  className="px-5 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold"
                >
                  {isAdjusting ? 'Saving...' : 'Confirm Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
