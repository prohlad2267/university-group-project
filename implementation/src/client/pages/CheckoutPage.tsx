import React, { useState, useEffect } from 'react';
import { ShieldCheck, Lock, Truck, CreditCard, Check, ArrowRight, ArrowLeft } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useCart } from '../context/CartContext.js';
import { useAuth } from '../context/AuthContext.js';
import { useCurrency } from '../context/CurrencyContext.js';
import { api } from '../api.js';
import { ShippingMethod, Order } from '../../server/db/types.js';

interface CheckoutPageProps {
  onNavigate: (route: string) => void;
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({ onNavigate }) => {
  const { cart } = useCart();
  const { user } = useAuth();
  const { formatPrice } = useCurrency();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([]);
  const [selectedShippingMethod, setSelectedShippingMethod] = useState<string>('ship_standard');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Dynamic selected shipping fee and dynamic grand total
  const activeShippingObj = shippingMethods.find(m => m.id === selectedShippingMethod) || shippingMethods[0];
  const activeShippingFee = activeShippingObj ? (activeShippingObj.price || 0) : (cart?.shipping || 0);
  const checkoutGrandTotal = cart
    ? Number((cart.subtotal - (cart.discount || 0) + activeShippingFee + (cart.tax || 0)).toFixed(2))
    : 0;

  // Form states
  const [customer, setCustomer] = useState({
    firstName: user ? user.name.split(' ')[0] : '',
    lastName: user ? user.name.split(' ').slice(1).join(' ') : '',
    email: user ? user.email : '',
    phone: user?.phone || '',
  });

  const [address, setAddress] = useState({
    street: user?.addresses?.[0]?.street || '',
    apartment: user?.addresses?.[0]?.apartment || '',
    city: user?.addresses?.[0]?.city || '',
    state: user?.addresses?.[0]?.state || '',
    postalCode: user?.addresses?.[0]?.postalCode || '',
    country: user?.addresses?.[0]?.country || 'United States',
  });

  // Card details
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvc, setCardCvc] = useState('888');

  useEffect(() => {
    if (user) {
      setCustomer(prev => ({
        firstName: prev.firstName || user.name.split(' ')[0] || '',
        lastName: prev.lastName || user.name.split(' ').slice(1).join(' ') || '',
        email: prev.email || user.email || '',
        phone: prev.phone || user.phone || '',
      }));
      if (user.addresses?.[0]) {
        const a = user.addresses[0];
        setAddress(prev => ({
          street: prev.street || a.street || '',
          apartment: prev.apartment || a.apartment || '',
          city: prev.city || a.city || '',
          state: prev.state || a.state || '',
          postalCode: prev.postalCode || a.postalCode || '',
          country: prev.country || a.country || 'United States',
        }));
      }
    }
  }, [user]);

  useEffect(() => {
    api.orders.shippingMethods().then(res => {
      setShippingMethods(res.shippingMethods || []);
    });
  }, []);

  if (!cart || cart.items.length === 0) {
    return (
      <div className="max-w-md mx-auto py-24 px-4 text-center">
        <h2 className="text-xl font-bold text-slate-900">Your cart is empty</h2>
        <p className="text-xs text-slate-500 mt-1 mb-4">Add products to your cart before proceeding to checkout.</p>
        <button
          onClick={() => onNavigate('/products')}
          className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-bold"
        >
          Explore Catalog
        </button>
      </div>
    );
  }

  const handlePlaceOrder = async () => {
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const orderPayload = {
        userId: user?._id,
        customer,
        shippingAddress: { ...address, firstName: customer.firstName, lastName: customer.lastName, phone: customer.phone },
        billingAddress: { ...address, firstName: customer.firstName, lastName: customer.lastName, phone: customer.phone },
        shippingMethodId: selectedShippingMethod,
        paymentMethod: 'Stripe Credit Card',
        paymentDetails: {
          transactionId: 'txn_' + Math.random().toString(36).substring(2, 12),
          cardLast4: '4242',
          brand: 'Visa',
        },
      };

      const res = await api.orders.checkout(orderPayload);

      // Launch celebratory confetti
      confetti({
        particleCount: 90,
        spread: 70,
        origin: { y: 0.6 },
      });

      onNavigate(`/order/${res.order._id}`);
    } catch (err: any) {
      setErrorMessage(err.message || 'Payment processing failed. Please check stock and card details.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center justify-between pb-6 border-b border-slate-200 mb-8">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Express Checkout</h1>
          <p className="text-xs text-slate-500 mt-0.5">Encrypted with 256-bit SSL certificate</p>
        </div>

        {/* Stepper indicator */}
        <div className="hidden sm:flex items-center gap-3 text-xs font-bold">
          <span className={`px-2.5 py-1 rounded-full ${step >= 1 ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
            1. Shipping
          </span>
          <span className="text-slate-300">→</span>
          <span className={`px-2.5 py-1 rounded-full ${step >= 2 ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
            2. Delivery
          </span>
          <span className="text-slate-300">→</span>
          <span className={`px-2.5 py-1 rounded-full ${step >= 3 ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
            3. Payment
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left Form Area */}
        <div className="lg:col-span-7 space-y-6">
          {errorMessage && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-700">
              {errorMessage}
            </div>
          )}

          {/* STEP 1: Shipping Address */}
          {step === 1 && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Truck className="w-5 h-5 text-indigo-600" />
                  <span>Contact &amp; Shipping Address</span>
                </h2>
                {!user && (
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                    Guest Checkout Enabled •{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('/login?redirect=/checkout')}
                      className="underline font-bold text-indigo-700"
                    >
                      Sign In
                    </button>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">First Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="First name"
                    value={customer.firstName}
                    onChange={e => setCustomer({ ...customer, firstName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Last Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Last name"
                    value={customer.lastName}
                    onChange={e => setCustomer({ ...customer, lastName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={customer.email}
                    onChange={e => setCustomer({ ...customer, email: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    placeholder="+1 (555) 000-0000"
                    value={customer.phone}
                    onChange={e => setCustomer({ ...customer, phone: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Street Address *</label>
                <input
                  type="text"
                  required
                  placeholder="House number and street name"
                  value={address.street}
                  onChange={e => setAddress({ ...address, street: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">City *</label>
                  <input
                    type="text"
                    required
                    placeholder="City"
                    value={address.city}
                    onChange={e => setAddress({ ...address, city: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">State / Province</label>
                  <input
                    type="text"
                    placeholder="State / Region"
                    value={address.state}
                    onChange={e => setAddress({ ...address, state: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Postal Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="Postal code"
                    value={address.postalCode}
                    onChange={e => setAddress({ ...address, postalCode: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <button
                onClick={() => {
                  if (
                    !customer.firstName.trim() ||
                    !customer.lastName.trim() ||
                    !customer.email.trim() ||
                    !address.street.trim() ||
                    !address.city.trim() ||
                    !address.postalCode.trim()
                  ) {
                    setErrorMessage('Please fill in your name, email, street address, city, and postal code.');
                    return;
                  }
                  setErrorMessage(null);
                  setStep(2);
                }}
                className="w-full mt-4 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition"
              >
                <span>Continue to Shipping Method</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* STEP 2: Shipping Method */}
          {step === 2 && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Truck className="w-5 h-5 text-indigo-600" />
                <span>Select Shipping Method</span>
              </h2>

              <div className="space-y-3">
                {shippingMethods.map(method => (
                  <div
                    key={method.id}
                    onClick={() => setSelectedShippingMethod(method.id)}
                    className={`p-4 rounded-xl border-2 cursor-pointer flex items-center justify-between transition ${
                      selectedShippingMethod === method.id
                        ? 'border-indigo-600 bg-indigo-50/50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">{method.name}</h4>
                      <p className="text-[11px] text-slate-500">{method.carrier} • {method.estimatedDays}</p>
                    </div>
                    <span className="text-xs font-bold text-slate-900">
                      {formatPrice(method.price)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => setStep(1)}
                  className="px-5 py-3 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <button
                  onClick={() => setStep(3)}
                  className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  <span>Continue to Payment</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Payment */}
          {step === 3 && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-indigo-600" />
                  <span>Stripe Payment Intent</span>
                </h2>
                <span className="text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-bold flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> PCI DSS Compliant
                </span>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600">
                <span>Demo sandbox: preloaded with Stripe official test credentials. Click Place Order to verify real-time inventory deduction and order snapshotting!</span>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Card Number</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={e => setCardNumber(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-mono focus:ring-2 focus:ring-indigo-500"
                    />
                    <CreditCard className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Expiration</label>
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={e => setCardExpiry(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-mono focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">CVC / CVV</label>
                    <input
                      type="text"
                      value={cardCvc}
                      onChange={e => setCardCvc(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-mono focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => setStep(2)}
                  className="px-5 py-3 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <button
                  onClick={handlePlaceOrder}
                  disabled={isProcessing}
                  className="flex-1 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30 disabled:opacity-50"
                >
                  <Lock className="w-4 h-4" />
                  <span>{isProcessing ? 'Authorizing & Deducting Stock...' : `Pay ${formatPrice(checkoutGrandTotal)}`}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Sticky Order Summary Card */}
        <div className="lg:col-span-5">
          <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200 sticky top-24 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-3">
              Order Summary ({cart.items.length} items)
            </h3>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1 divide-y divide-slate-100">
              {cart.items.map(item => (
                <div key={item.id} className="pt-3 first:pt-0 flex gap-3">
                  <img
                    src={item.image}
                    alt={item.productName}
                    className="w-14 h-14 rounded-lg object-cover border border-slate-200 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-semibold text-slate-900 truncate">{item.productName}</h4>
                    {item.variantTitle && (
                      <p className="text-[11px] text-slate-500 font-medium">{item.variantTitle}</p>
                    )}
                    <div className="flex justify-between items-baseline mt-1 text-xs">
                      <span className="text-slate-500">Qty: {item.quantity}</span>
                      <span className="font-bold text-slate-900">{formatPrice(item.price * item.quantity)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-200 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-semibold text-slate-800">{formatPrice(cart.subtotal)}</span>
              </div>
              {cart.discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>Coupon ({cart.coupon?.code})</span>
                  <span>-{formatPrice(cart.discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Shipping ({activeShippingObj?.name || 'Selected'})</span>
                <span>{activeShippingFee === 0 ? 'FREE' : formatPrice(activeShippingFee)}</span>
              </div>
              <div className="flex justify-between">
                <span>Sales Tax (8.25%)</span>
                <span>{formatPrice(cart.tax)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-slate-900 pt-3 border-t border-slate-200">
                <span>Grand Total</span>
                <span>{formatPrice(checkoutGrandTotal)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
