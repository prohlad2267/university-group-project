import React, { useState, useEffect, useRef } from 'react';
import {
  ShoppingBag,
  Heart,
  Search,
  User as UserIcon,
  ShieldCheck,
  Menu,
  X,
  ChevronDown,
  Sparkles,
  ArrowRight,
  LogOut,
  LayoutTemplate,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext.js';
import { useCart } from '../context/CartContext.js';
import { useWishlist } from '../context/WishlistContext.js';
import { api } from '../api.js';
import { Product } from '../../server/db/types.js';

interface NavbarProps {
  onNavigate: (route: string) => void;
  currentRoute: string;
}

export const Navbar: React.FC<NavbarProps> = ({ onNavigate, currentRoute }) => {
  const { user, isAdmin, logout } = useAuth();
  const { openCart, totalItemsCount, cartIconBouncing } = useCart();
  const { productIds } = useWishlist();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchSuggestions, setSearchSuggestions] = useState<Product[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);

  // Search autocomplete
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchSuggestions([]);
      setShowSearchDropdown(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await api.products.list({ search: searchQuery.trim(), limit: 5 });
        setSearchSuggestions(res.products);
        setShowSearchDropdown(true);
      } catch (err) {
        console.warn(err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Click outside search
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setShowSearchDropdown(false);
      onNavigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100 shadow-xs">
      {/* Top micro bar */}
      <div className="bg-slate-950 text-slate-300 text-xs py-1.5 px-4 font-medium flex items-center justify-between">
        <div className="hidden sm:flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
          <span>Complimentary Express Delivery on orders over $75 with code <strong className="text-white">FREESHIP</strong></span>
        </div>
        <div className="flex items-center gap-4 ml-auto text-xs">
          {user ? (
            <button
              onClick={() => onNavigate('/account?tab=profile')}
              className="text-slate-300 hover:text-white font-semibold transition"
            >
              Signed in as <span className="text-white">{user.name}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => onNavigate('/login')}
                className="text-slate-200 hover:text-white font-semibold transition"
              >
                Sign In
              </button>
              <span className="text-slate-600">|</span>
              <button
                onClick={() => onNavigate('/login?mode=register')}
                className="text-indigo-300 hover:text-indigo-200 font-semibold transition"
              >
                Create Account
              </button>
            </div>
          )}
          {isAdmin && (
            <button
              onClick={() => onNavigate('/admin/homepage')}
              className="hidden md:inline-flex items-center gap-1 text-amber-400 hover:text-amber-300 font-semibold"
            >
              <LayoutTemplate className="w-3.5 h-3.5" />
              <span>Homepage Builder</span>
            </button>
          )}
        </div>
      </div>

      {/* Main navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Mobile menu toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Logo */}
          <div
            onClick={() => onNavigate('/')}
            className="flex items-center gap-2.5 cursor-pointer select-none group"
          >
            <div className="w-9 h-9 rounded-xl bg-slate-950 text-white flex items-center justify-center font-black tracking-tight text-lg shadow-sm group-hover:bg-indigo-600 transition">
              N
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-slate-900">Nova<span className="text-indigo-600">Store</span></span>
              <span className="hidden sm:block text-[9px] uppercase tracking-widest text-slate-400 font-semibold -mt-1">Commerce Engine</span>
            </div>
          </div>

          {/* Desktop navigation links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              onClick={() => onNavigate('/')}
              className={`transition hover:text-indigo-600 ${currentRoute === '/' ? 'text-indigo-600 font-semibold' : ''}`}
            >
              Home
            </button>
            <button
              onClick={() => onNavigate('/products')}
              className={`transition hover:text-indigo-600 ${currentRoute.startsWith('/products') ? 'text-indigo-600 font-semibold' : ''}`}
            >
              All Products
            </button>
            <button
              onClick={() => onNavigate('/products?category=Electronics')}
              className="transition hover:text-indigo-600"
            >
              Electronics
            </button>
            <button
              onClick={() => onNavigate('/products?category=Apparel & Fashion')}
              className="transition hover:text-indigo-600"
            >
              Apparel
            </button>
            <button
              onClick={() => onNavigate('/products?category=Footwear')}
              className="transition hover:text-indigo-600"
            >
              Footwear
            </button>
            {isAdmin && (
              <button
                onClick={() => onNavigate('/admin')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold uppercase tracking-wider ${
                  currentRoute.startsWith('/admin')
                    ? 'bg-indigo-100 text-indigo-700'
                    : 'bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-600'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin Panel
              </button>
            )}
          </nav>

          {/* Search bar */}
          <div ref={searchRef} className="flex-1 max-w-xs relative hidden sm:block">
            <form onSubmit={handleSearchSubmit} className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search products, SKUs, audio, apparel..."
                className="w-full bg-slate-50 border border-slate-200 text-xs rounded-full pl-9 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            </form>

            {/* Live Autocomplete suggestions */}
            <AnimatePresence>
              {showSearchDropdown && searchSuggestions.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  className="absolute left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-slate-100 overflow-hidden z-50 divide-y divide-slate-100"
                >
                  <div className="p-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    Product Suggestions
                  </div>
                  {searchSuggestions.map(item => (
                    <div
                      key={item._id}
                      onClick={() => {
                        setShowSearchDropdown(false);
                        setSearchQuery('');
                        onNavigate(`/product/${item.slug}`);
                      }}
                      className="p-2.5 flex items-center gap-3 hover:bg-slate-50 cursor-pointer transition"
                    >
                      <img src={item.images[0]} alt={item.name} className="w-10 h-10 object-cover rounded-md border" />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">{item.name}</div>
                        <div className="text-[11px] text-slate-500">{item.brand} • ${item.salePrice ?? item.regularPrice}</div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                  ))}
                  <button
                    onClick={handleSearchSubmit}
                    className="w-full py-2 bg-slate-50 hover:bg-slate-100 text-center text-xs font-semibold text-indigo-600 transition"
                  >
                    View all matching results
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Action icons */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Wishlist */}
            <button
              onClick={() => onNavigate('/account?tab=wishlist')}
              className="relative p-2 text-slate-600 hover:text-slate-900 rounded-full hover:bg-slate-100 transition"
              title="Wishlist"
            >
              <Heart className="w-5 h-5" />
              {productIds.length > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {productIds.length}
                </span>
              )}
            </button>

            {/* Shopping Cart button with bounce animation */}
            <motion.button
              onClick={openCart}
              animate={cartIconBouncing ? { scale: [1, 1.25, 0.9, 1.15, 1], rotate: [0, -10, 10, -5, 0] } : {}}
              transition={{ duration: 0.55 }}
              className="relative p-2 text-slate-600 hover:text-slate-900 rounded-full hover:bg-slate-100 transition"
              title="Shopping Cart"
            >
              <ShoppingBag className="w-5 h-5" />
              {totalItemsCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-indigo-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-xs">
                  {totalItemsCount}
                </span>
              )}
            </motion.button>

            {/* User Profile / Menu */}
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-1.5 p-1.5 text-slate-700 hover:text-slate-900 rounded-full hover:bg-slate-100 transition"
              >
                {user?.avatar ? (
                  <img src={user.avatar} alt={user.name} className="w-7 h-7 rounded-full object-cover border border-slate-200" />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
                    <UserIcon className="w-4 h-4" />
                  </div>
                )}
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <AnimatePresence>
                {showUserMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-100 py-1 z-50 divide-y divide-slate-100"
                  >
                    {user ? (
                      <>
                        <div className="px-4 py-3">
                          <div className="text-xs font-semibold text-slate-900 truncate">{user.name}</div>
                          <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
                          <div className="mt-1 inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 uppercase">
                            {user.role}
                          </div>
                        </div>

                        <div className="py-1 text-xs text-slate-700 font-medium">
                          <button
                            onClick={() => {
                              setShowUserMenu(false);
                              onNavigate('/account');
                            }}
                            className="w-full text-left px-4 py-2 hover:bg-slate-50 transition"
                          >
                            My Account & Orders
                          </button>
                          <button
                            onClick={() => {
                              setShowUserMenu(false);
                              onNavigate('/account?tab=orders');
                            }}
                            className="w-full text-left px-4 py-2 hover:bg-slate-50 transition"
                          >
                            Order History
                          </button>
                          <button
                            onClick={() => {
                              setShowUserMenu(false);
                              onNavigate('/account?tab=wishlist');
                            }}
                            className="w-full text-left px-4 py-2 hover:bg-slate-50 transition"
                          >
                            Wishlist ({productIds.length})
                          </button>
                        </div>

                        {isAdmin && (
                          <div className="py-1 text-xs text-slate-700 font-medium bg-indigo-50/50">
                            <button
                              onClick={() => {
                                setShowUserMenu(false);
                                onNavigate('/admin');
                              }}
                              className="w-full text-left px-4 py-2 text-indigo-700 hover:bg-indigo-100 font-semibold flex items-center gap-2"
                            >
                              <ShieldCheck className="w-4 h-4 text-indigo-600" />
                              Admin Dashboard
                            </button>
                            <button
                              onClick={() => {
                                setShowUserMenu(false);
                                onNavigate('/admin/homepage');
                              }}
                              className="w-full text-left px-4 py-2 text-indigo-700 hover:bg-indigo-100 font-semibold flex items-center gap-2"
                            >
                              <LayoutTemplate className="w-4 h-4 text-indigo-600" />
                              Visual Homepage Builder
                            </button>
                          </div>
                        )}

                        <div className="py-1">
                          <button
                            onClick={() => {
                              setShowUserMenu(false);
                              logout();
                            }}
                            className="w-full text-left px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 font-medium flex items-center gap-2"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            Sign Out
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="p-3 text-xs space-y-2">
                        <p className="text-slate-600">Sign in to write product reviews, track orders &amp; update your profile.</p>
                        <button
                          onClick={() => {
                            setShowUserMenu(false);
                            onNavigate('/login');
                          }}
                          className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold text-center transition"
                        >
                          Sign In
                        </button>
                        <button
                          onClick={() => {
                            setShowUserMenu(false);
                            onNavigate('/login?mode=register');
                          }}
                          className="w-full py-2 border border-slate-200 hover:bg-slate-50 text-slate-800 rounded-lg font-semibold text-center transition"
                        >
                          Create Account
                        </button>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile nav drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden border-t border-slate-100 bg-white px-4 py-3 space-y-2 text-sm font-medium"
          >
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate('/');
              }}
              className="block w-full text-left py-1.5 text-slate-800"
            >
              Home
            </button>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate('/products');
              }}
              className="block w-full text-left py-1.5 text-slate-800"
            >
              All Products
            </button>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate('/products?category=Electronics');
              }}
              className="block w-full text-left py-1.5 text-slate-800"
            >
              Electronics
            </button>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate('/products?category=Apparel & Fashion');
              }}
              className="block w-full text-left py-1.5 text-slate-800"
            >
              Apparel
            </button>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate('/products?category=Footwear');
              }}
              className="block w-full text-left py-1.5 text-slate-800"
            >
              Footwear
            </button>
            {isAdmin && (
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate('/admin/homepage');
                }}
                className="block w-full text-left py-2 font-bold text-indigo-600"
              >
                Visual Homepage Builder
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
