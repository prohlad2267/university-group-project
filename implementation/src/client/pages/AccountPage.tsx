import React, { useState, useEffect } from 'react';
import {
  Package,
  Heart,
  User as UserIcon,
  MapPin,
  LogOut,
  ShieldCheck,
  Lock,
  Save,
  Upload,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { useWishlist } from '../context/WishlistContext.js';
import { useCart } from '../context/CartContext.js';
import { useCurrency } from '../context/CurrencyContext.js';
import { api } from '../api.js';
import { Order } from '../../server/db/types.js';

interface AccountPageProps {
  onNavigate: (route: string) => void;
  initialTab?: string;
}

export const AccountPage: React.FC<AccountPageProps> = ({ onNavigate, initialTab }) => {
  const { user, logout, isAdmin, updateProfile, changePassword } = useAuth();
  const { products: wishlistProducts, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { formatPrice } = useCurrency();

  const [tab, setTab] = useState<'orders' | 'wishlist' | 'profile'>(
    (initialTab as any) || 'orders'
  );
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  // Editable profile state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [avatar, setAvatar] = useState('');
  const [emailConfirmPassword, setEmailConfirmPassword] = useState('');

  // Default address state
  const [street, setStreet] = useState('');
  const [apartment, setApartment] = useState('');
  const [city, setCity] = useState('');
  const [stateVal, setStateVal] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('United States');

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [profileNotice, setProfileNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [passwordNotice, setPasswordNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (initialTab && ['orders', 'wishlist', 'profile'].includes(initialTab)) {
      setTab(initialTab as any);
    }
  }, [initialTab]);

  useEffect(() => {
    if (user) {
      setLoadingOrders(true);
      api.orders
        .myOrders()
        .then(res => setOrders(res.orders || []))
        .catch(err => console.warn(err))
        .finally(() => setLoadingOrders(false));

      setName(user.name || '');
      setEmail(user.email || '');
      setPhone(user.phone || '');
      setAvatar(user.avatar || '');

      const addr = user.addresses?.[0];
      setStreet(addr?.street || '');
      setApartment(addr?.apartment || '');
      setCity(addr?.city || '');
      setStateVal(addr?.state || '');
      setPostalCode(addr?.postalCode || '');
      setCountry(addr?.country || 'United States');
    }
  }, [user]);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setProfileNotice({ type: 'error', message: 'Image must be smaller than 2MB.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatar(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setProfileNotice(null);
    setSavingProfile(true);

    try {
      const nameParts = name.trim().split(/\s+/);
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ');

      const hasAddressData = street.trim() || city.trim() || postalCode.trim();
      const addresses = hasAddressData
        ? [
            {
              _id: user.addresses?.[0]?._id || 'addr_01',
              firstName,
              lastName,
              street: street.trim(),
              apartment: apartment.trim(),
              city: city.trim(),
              state: stateVal.trim(),
              postalCode: postalCode.trim(),
              country: country.trim() || 'United States',
              phone: phone.trim(),
              isDefault: true,
            },
          ]
        : user.addresses || [];

      const emailChanged = email.toLowerCase().trim() !== user.email.toLowerCase();
      const msg = await updateProfile({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        avatar: avatar.trim(),
        addresses,
        ...(emailChanged ? { currentPassword: emailConfirmPassword } : {}),
      });

      setEmailConfirmPassword('');
      setProfileNotice({ type: 'success', message: msg });
    } catch (err: any) {
      setProfileNotice({ type: 'error', message: err.message || 'Failed to update profile.' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordNotice(null);
    if (newPassword !== confirmNewPassword) {
      setPasswordNotice({ type: 'error', message: 'New passwords do not match.' });
      return;
    }
    setSavingPassword(true);
    try {
      const msg = await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordNotice({ type: 'success', message: msg });
    } catch (err: any) {
      setPasswordNotice({ type: 'error', message: err.message || 'Failed to update password.' });
    } finally {
      setSavingPassword(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto py-24 px-4 text-center">
        <UserIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-slate-900">Sign in to your account</h2>
        <p className="text-xs text-slate-500 mt-1 mb-6">
          Access your order history, saved addresses, and update your profile.
        </p>
        <button
          onClick={() => onNavigate('/login?redirect=/account')}
          className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold"
        >
          Sign In / Create Account
        </button>
      </div>
    );
  }

  const emailIsChanging = email.toLowerCase().trim() !== user.email.toLowerCase();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-slate-200 gap-4 mb-8">
        <div className="flex items-center gap-4">
          {user.avatar ? (
            <img src={user.avatar} alt={user.name} className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shadow-sm" />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-lg">
              {user.name[0]}
            </div>
          )}
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">{user.name}</h1>
            <p className="text-xs text-slate-500">{user.email} • Role: <strong className="text-indigo-600 uppercase">{user.role}</strong></p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isAdmin && (
            <button
              onClick={() => onNavigate('/admin')}
              className="px-4 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin Suite</span>
            </button>
          )}
          <button
            onClick={() => {
              logout();
              onNavigate('/');
            }}
            className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Navigation tabs */}
        <div className="md:col-span-3 space-y-1">
          <button
            onClick={() => setTab('orders')}
            className={`w-full text-left px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-3 transition ${
              tab === 'orders' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>My Orders ({orders.length})</span>
          </button>
          <button
            onClick={() => setTab('wishlist')}
            className={`w-full text-left px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-3 transition ${
              tab === 'wishlist' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Heart className="w-4 h-4" />
            <span>Wishlist ({wishlistProducts.length})</span>
          </button>
          <button
            onClick={() => setTab('profile')}
            className={`w-full text-left px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-3 transition ${
              tab === 'profile' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <UserIcon className="w-4 h-4" />
            <span>Profile &amp; Security</span>
          </button>
        </div>

        {/* Tab content area */}
        <div className="md:col-span-9">
          {/* ORDERS TAB */}
          {tab === 'orders' && (
            <div className="space-y-4">
              <h2 className="text-base font-bold text-slate-900">Your Order History</h2>

              {loadingOrders ? (
                <div className="py-12 text-center text-xs text-slate-400">Loading orders...</div>
              ) : orders.length === 0 ? (
                <div className="bg-slate-50 rounded-2xl p-12 text-center border border-dashed border-slate-200">
                  <Package className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <h3 className="text-xs font-bold text-slate-800">No orders placed yet</h3>
                  <p className="text-[11px] text-slate-500 mt-1">Start browsing our catalog to discover essentials.</p>
                  <button
                    onClick={() => onNavigate('/products')}
                    className="mt-4 px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-lg"
                  >
                    Shop Now
                  </button>
                </div>
              ) : (
                orders.map(order => (
                  <div
                    key={order._id}
                    onClick={() => onNavigate(`/order/${order._id}`)}
                    className="p-5 bg-white rounded-2xl border border-slate-200 hover:border-indigo-300 hover:shadow-md cursor-pointer transition space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <span className="text-xs font-bold text-slate-900 block font-mono">{order.orderNumber}</span>
                        <span className="text-[11px] text-slate-500">{new Date(order.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
                          {order.status}
                        </span>
                        <span className="text-sm font-extrabold text-slate-900">{formatPrice(order.total)}</span>
                      </div>
                    </div>

                    <div className="flex gap-3 overflow-x-auto pb-1">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-100 shrink-0">
                          <img src={item.image} alt={item.name} className="w-10 h-10 object-cover rounded-lg" />
                          <div className="text-[11px]">
                            <span className="font-semibold text-slate-900 line-clamp-1 max-w-[140px]">{item.name}</span>
                            <span className="text-slate-500">Qty: {item.quantity}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* WISHLIST TAB */}
          {tab === 'wishlist' && (
            <div className="space-y-4">
              <h2 className="text-base font-bold text-slate-900">Saved Wishlist</h2>

              {wishlistProducts.length === 0 ? (
                <div className="bg-slate-50 rounded-2xl p-12 text-center border border-dashed border-slate-200">
                  <Heart className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <h3 className="text-xs font-bold text-slate-800">Your wishlist is currently empty</h3>
                  <p className="text-[11px] text-slate-500 mt-1">Tap the heart on any product to save it for later.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {wishlistProducts.map(p => (
                    <div key={p._id} className="p-4 bg-white rounded-2xl border border-slate-200 flex flex-col justify-between space-y-3">
                      <div className="flex gap-3">
                        <img src={p.images[0]} alt={p.name} className="w-16 h-16 object-cover rounded-xl border" />
                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs font-bold text-slate-900 truncate">{p.name}</h4>
                          <span className="text-xs font-extrabold text-slate-900 block mt-1">
                            {formatPrice(p.salePrice ?? p.regularPrice)}
                          </span>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            addToCart(p._id);
                            toggleWishlist(p._id);
                          }}
                          className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold"
                        >
                          Move to Cart
                        </button>
                        <button
                          onClick={() => toggleWishlist(p._id)}
                          className="px-3 py-2 border border-slate-200 text-slate-500 hover:text-rose-500 rounded-lg text-xs"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PROFILE & SECURITY TAB */}
          {tab === 'profile' && (
            <div className="space-y-6">
              {/* Personal Info & Default Address Form */}
              <form onSubmit={handleSaveProfile} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5 text-xs">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Edit Profile &amp; Shipping Address</h3>
                    <p className="text-[11px] text-slate-500">Keep your personal details, avatar, and delivery address up to date.</p>
                  </div>
                </div>

                {profileNotice && (
                  <div
                    className={`p-3 rounded-xl border flex items-center gap-2 text-xs font-semibold ${
                      profileNotice.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : 'bg-rose-50 border-rose-200 text-rose-700'
                    }`}
                  >
                    {profileNotice.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{profileNotice.message}</span>
                  </div>
                )}

                {/* Avatar Upload / URL */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  {avatar ? (
                    <img src={avatar} alt={name} className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shrink-0" />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-black text-xl shrink-0">
                      {name?.[0] || 'U'}
                    </div>
                  )}
                  <div className="flex-1 space-y-2">
                    <label className="font-bold text-slate-700 block">Profile Photo (Upload or Image URL)</label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={avatar}
                        onChange={e => setAvatar(e.target.value)}
                        placeholder="https://... image URL"
                        className="flex-1 border border-slate-200 rounded-xl px-3 py-2 bg-white text-xs"
                      />
                      <label className="px-3 py-2 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl font-bold text-slate-700 cursor-pointer inline-flex items-center justify-center gap-1.5 shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload File</span>
                        <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                      </label>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={e => setName(e.target.value)}
                      className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Phone Number</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      placeholder="+1 (555) 000-0000"
                      className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  {emailIsChanging && (
                    <div>
                      <label className="font-bold text-amber-700 block mb-1">
                        Confirm Current Password to Change Email *
                      </label>
                      <input
                        type="password"
                        required
                        value={emailConfirmPassword}
                        onChange={e => setEmailConfirmPassword(e.target.value)}
                        placeholder="Enter current password"
                        className="w-full border border-amber-300 rounded-xl p-2.5 bg-amber-50/40 focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  )}
                </div>

                {/* Default Shipping Address */}
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5 uppercase tracking-wider">
                    <MapPin className="w-4 h-4 text-indigo-600" />
                    <span>Default Shipping Address</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="font-bold text-slate-700 block mb-1">Street Address</label>
                      <input
                        type="text"
                        value={street}
                        onChange={e => setStreet(e.target.value)}
                        placeholder="Street address"
                        className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Apartment / Suite</label>
                      <input
                        type="text"
                        value={apartment}
                        onChange={e => setApartment(e.target.value)}
                        placeholder="Apt, Suite, Floor"
                        className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">City</label>
                      <input
                        type="text"
                        value={city}
                        onChange={e => setCity(e.target.value)}
                        className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">State / Region</label>
                      <input
                        type="text"
                        value={stateVal}
                        onChange={e => setStateVal(e.target.value)}
                        className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Postal Code</label>
                      <input
                        type="text"
                        value={postalCode}
                        onChange={e => setPostalCode(e.target.value)}
                        className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Country</label>
                      <input
                        type="text"
                        value={country}
                        onChange={e => setCountry(e.target.value)}
                        className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center gap-2 shadow-sm disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    <span>{savingProfile ? 'Saving...' : 'Save Profile Changes'}</span>
                  </button>
                </div>
              </form>

              {/* Change Password Form */}
              <form onSubmit={handleChangePassword} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 text-xs">
                <div className="pb-3 border-b border-slate-100">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Lock className="w-4 h-4 text-indigo-600" />
                    <span>Change Password</span>
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">Update your account password securely.</p>
                </div>

                {passwordNotice && (
                  <div
                    className={`p-3 rounded-xl border flex items-center gap-2 text-xs font-semibold ${
                      passwordNotice.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : 'bg-rose-50 border-rose-200 text-rose-700'
                    }`}
                  >
                    {passwordNotice.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{passwordNotice.message}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Current Password *</label>
                    <input
                      type="password"
                      required
                      value={currentPassword}
                      onChange={e => setCurrentPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">New Password *</label>
                    <input
                      type="password"
                      required
                      minLength={5}
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      placeholder="Min 5 characters"
                      className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Confirm New Password *</label>
                    <input
                      type="password"
                      required
                      minLength={5}
                      value={confirmNewPassword}
                      onChange={e => setConfirmNewPassword(e.target.value)}
                      placeholder="Repeat new password"
                      className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold flex items-center gap-2 disabled:opacity-50"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{savingPassword ? 'Updating...' : 'Update Password'}</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
