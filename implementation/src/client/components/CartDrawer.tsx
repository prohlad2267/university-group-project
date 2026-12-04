import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight, Tag, Truck, Check } from 'lucide-react';
import { useCart } from '../context/CartContext.js';
import { useCurrency } from '../context/CurrencyContext.js';

interface CartDrawerProps {
  onNavigate: (route: string) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ onNavigate }) => {
  const {
    cart,
    isCartDrawerOpen,
    closeCart,
    updateQuantity,
    removeItem,
    applyCoupon,
    removeCoupon,
  } = useCart();
  const { formatPrice } = useCurrency();

  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setCouponLoading(true);
    setCouponError(null);
    try {
      await applyCoupon(couponInput.trim());
      setCouponInput('');
    } catch (err: any) {
      setCouponError(err.message || 'Invalid coupon code');
    } finally {
      setCouponLoading(false);
    }
  };

  const progressPercent = cart
    ? Math.min(100, ((cart.subtotal) / cart.freeShippingThreshold) * 100)
    : 0;

  return (
    <AnimatePresence>
      {isCartDrawerOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="w-screen max-w-md bg-white shadow-2xl flex flex-col"
            >
              {/* Header */}
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-indigo-600" />
                  <h2 className="text-base font-bold text-slate-900">Your Cart</h2>
                  <span className="text-xs bg-slate-100 text-slate-600 font-semibold px-2 py-0.5 rounded-full">
                    {cart?.items.length || 0}
                  </span>
                </div>
                <button
                  onClick={closeCart}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Free shipping bar */}
              <div className="bg-slate-50 px-4 py-3 border-b border-slate-100 text-xs">
                <div className="flex items-center gap-2 mb-1.5 font-medium text-slate-700">
                  <Truck className="w-4 h-4 text-indigo-600 shrink-0" />
                  {cart?.freeShippingQualified ? (
                    <span className="text-emerald-700 font-semibold flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Qualified for Free Express Shipping!
                    </span>
                  ) : (
                    <span>
                      Add <strong>{formatPrice(cart?.amountNeededForFreeShipping)}</strong> more for <strong>Free Express Shipping</strong>
                    </span>
                  )}
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Items List */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 divide-y divide-slate-100">
                {!cart || cart.items.length === 0 ? (
                  <div className="text-center py-16">
                    <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <h3 className="text-sm font-semibold text-slate-800">Your cart is empty</h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                      Discover new tech, apparel, and footwear from our latest arrivals.
                    </p>
                    <button
                      onClick={() => {
                        closeCart();
                        onNavigate('/products');
                      }}
                      className="mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs transition"
                    >
                      Browse Products
                    </button>
                  </div>
                ) : (
                  cart.items.map(item => (
                    <div key={item.id} className="pt-4 first:pt-0 flex gap-3">
                      <img
                        src={item.image}
                        alt={item.productName}
                        className="w-18 h-18 rounded-lg object-cover border border-slate-100 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-1">
                          <h4
                            onClick={() => {
                              closeCart();
                              onNavigate(`/product/${item.productSlug}`);
                            }}
                            className="text-xs font-semibold text-slate-900 hover:text-indigo-600 cursor-pointer truncate"
                          >
                            {item.productName}
                          </h4>
                          <button
                            onClick={() => removeItem(item.id)}
                            className="text-slate-400 hover:text-rose-500 p-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {item.variantTitle && (
                          <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                            {item.variantTitle}
                          </div>
                        )}

                        <div className="flex items-center justify-between mt-2.5">
                          <div className="flex items-center border border-slate-200 rounded-md bg-white">
                            <button
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              className="px-2 py-1 text-slate-500 hover:bg-slate-50 text-xs"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2 text-xs font-semibold text-slate-800">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              disabled={item.quantity >= item.maxStock}
                              className="px-2 py-1 text-slate-500 hover:bg-slate-50 text-xs disabled:opacity-30"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <div className="text-right">
                            <span className="text-xs font-bold text-slate-900">
                              {formatPrice(item.price * item.quantity)}
                            </span>
                            {item.regularPrice > item.price && (
                              <div className="text-[10px] text-slate-400 line-through">
                                {formatPrice(item.regularPrice * item.quantity)}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Coupon & Totals footer */}
              {cart && cart.items.length > 0 && (
                <div className="p-4 border-t border-slate-100 bg-slate-50/70 space-y-3">
                  {/* Coupon section */}
                  {cart.coupon ? (
                    <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 text-xs">
                      <div className="flex items-center gap-1.5 text-emerald-800 font-medium">
                        <Tag className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Code <strong>{cart.coupon.code}</strong> applied (-{formatPrice(cart.discount)})</span>
                      </div>
                      <button
                        onClick={removeCoupon}
                        className="text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleApplyCoupon} className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={e => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="Coupon code (e.g. WELCOME10)"
                        className="flex-1 bg-white border border-slate-200 text-xs rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <button
                        type="submit"
                        disabled={couponLoading || !couponInput.trim()}
                        className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold disabled:opacity-50 transition"
                      >
                        {couponLoading ? 'Checking...' : 'Apply'}
                      </button>
                    </form>
                  )}
                  {couponError && <p className="text-[11px] text-rose-600 font-medium">{couponError}</p>}

                  {/* Calculations */}
                  <div className="space-y-1.5 text-xs text-slate-600 pt-1">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span className="font-semibold text-slate-800">{formatPrice(cart.subtotal)}</span>
                    </div>
                    {cart.discount > 0 && (
                      <div className="flex justify-between text-emerald-600">
                        <span>Discount</span>
                        <span className="font-semibold">-{formatPrice(cart.discount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Estimated Shipping</span>
                      <span>
                        {cart.shipping === 0 ? (
                          <span className="text-emerald-600 font-semibold">FREE</span>
                        ) : (
                          formatPrice(cart.shipping)
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Estimated Tax (8.25%)</span>
                      <span>{formatPrice(cart.tax)}</span>
                    </div>
                    <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-200">
                      <span>Estimated Total</span>
                      <span>{formatPrice(cart.total)}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      closeCart();
                      onNavigate('/checkout');
                    }}
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-md shadow-indigo-600/20 transition"
                  >
                    <span>Proceed to Checkout</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};
