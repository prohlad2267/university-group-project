import React, { useState, useEffect, useMemo } from 'react';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  LayoutTemplate,
  Target,
  Truck,
  CreditCard,
  Percent,
  BarChart3,
  FileText,
  Search,
  ShieldCheck,
  Plug,
  Settings,
  Cpu,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  Bell,
  Store,
  Command,
  ArrowRight,
  LogOut,
  FolderPlus,
  Building2,
  Sliders,
  Tag,
  Star,
  HelpCircle,
  Layers,
  Clock,
  CheckCircle,
  Truck as TruckIcon,
  RotateCcw,
  XCircle,
  UserCheck,
  Palette,
  Image,
  Gift,
  Megaphone,
  Percent as PercentIcon,
  Receipt,
  Globe,
  Lock,
  Wrench,
  Database,
  Archive,
  RefreshCw,
  Volume2,
  VolumeX,
  AlertTriangle,
  Radio,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.js';
import { api } from '../../api.js';
import { useRealtimeNotifications } from '../../hooks/useRealtimeNotifications.js';
import { RealtimeNotificationToasts } from '../../components/admin/RealtimeNotificationToasts.js';

export interface AdminNavItem {
  id: string;
  label: string;
  icon: any;
  badge?: string | number;
  children?: { id: string; label: string; icon?: any; badge?: string | number }[];
}

export const ADMIN_MENU_CONFIG: AdminNavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
  },
  {
    id: 'products',
    label: 'Products',
    icon: Package,
    children: [
      { id: 'products_all', label: 'All Products', icon: Package },
      { id: 'products_add', label: 'Add Product', icon: FolderPlus },
      { id: 'products_categories', label: 'Categories', icon: FolderPlus },
      { id: 'products_brands', label: 'Brands', icon: Building2 },
      { id: 'products_attributes', label: 'Attributes', icon: Sliders },
      { id: 'products_tags', label: 'Tags', icon: Tag },
      { id: 'products_reviews', label: 'Reviews', icon: Star },
      { id: 'products_faqs', label: 'FAQs', icon: HelpCircle },
      { id: 'products_specifications', label: 'Specifications', icon: Sliders },
      { id: 'products_bundles', label: 'Bundles', icon: Layers },
      { id: 'products_inventory', label: 'Inventory', icon: Layers },
    ],
  },
  {
    id: 'orders',
    label: 'Orders',
    icon: ShoppingBag,
    children: [
      { id: 'orders_all', label: 'All Orders', icon: ShoppingBag },
      { id: 'orders_pending', label: 'Pending', icon: Clock },
      { id: 'orders_processing', label: 'Processing', icon: RefreshCw },
      { id: 'orders_shipped', label: 'Shipped', icon: Truck },
      { id: 'orders_delivered', label: 'Delivered', icon: CheckCircle },
      { id: 'orders_cancelled', label: 'Cancelled', icon: XCircle },
      { id: 'orders_refunded', label: 'Refunded', icon: RotateCcw },
      { id: 'orders_returns', label: 'Returns', icon: RotateCcw },
    ],
  },
  {
    id: 'customers',
    label: 'Customers',
    icon: Users,
    children: [
      { id: 'customers_all', label: 'All Customers', icon: Users },
      { id: 'customers_groups', label: 'Customer Groups', icon: UserCheck },
      { id: 'customers_segments', label: 'Segments', icon: Sliders },
      { id: 'customers_activity', label: 'Customer Activity', icon: Clock },
    ],
  },
  {
    id: 'website',
    label: 'Website',
    icon: LayoutTemplate,
    children: [
      { id: 'website_builder', label: 'Homepage Builder', icon: Palette },
      { id: 'website_pages', label: 'Pages', icon: FileText },
      { id: 'website_header', label: 'Header', icon: LayoutTemplate },
      { id: 'website_footer', label: 'Footer', icon: LayoutTemplate },
      { id: 'website_menus', label: 'Menus', icon: Menu },
      { id: 'website_banners', label: 'Banners', icon: Image },
      { id: 'website_popups', label: 'Popups', icon: Megaphone },
      { id: 'website_media', label: 'Media Library', icon: Image },
    ],
  },
  {
    id: 'marketing',
    label: 'Marketing',
    icon: Target,
    children: [
      { id: 'marketing_campaigns', label: 'Campaigns', icon: Megaphone },
      { id: 'marketing_coupons', label: 'Coupons', icon: Tag },
      { id: 'marketing_discounts', label: 'Discounts', icon: Percent },
      { id: 'marketing_flash_sales', label: 'Flash Sales', icon: Clock },
      { id: 'marketing_abandoned_carts', label: 'Abandoned Carts', icon: ShoppingBag },
      { id: 'marketing_upsells', label: 'Upsells', icon: Target },
      { id: 'marketing_cross_sells', label: 'Cross-sells', icon: Target },
      { id: 'marketing_loyalty', label: 'Loyalty', icon: Star },
      { id: 'marketing_gift_cards', label: 'Gift Cards', icon: Gift },
    ],
  },
  {
    id: 'shipping',
    label: 'Shipping',
    icon: Truck,
    children: [
      { id: 'shipping_zones', label: 'Shipping Zones', icon: Globe },
      { id: 'shipping_methods', label: 'Methods', icon: Truck },
      { id: 'shipping_rates', label: 'Rates', icon: Receipt },
      { id: 'shipping_providers', label: 'Providers', icon: Truck },
      { id: 'shipping_tracking', label: 'Tracking', icon: Search },
    ],
  },
  {
    id: 'payments',
    label: 'Payments',
    icon: CreditCard,
    children: [
      { id: 'payments_methods', label: 'Payment Methods', icon: CreditCard },
      { id: 'payments_transactions', label: 'Transactions', icon: Receipt },
      { id: 'payments_refunds', label: 'Refunds', icon: RotateCcw },
      { id: 'payments_failed', label: 'Failed Payments', icon: XCircle },
    ],
  },
  {
    id: 'taxes',
    label: 'Taxes',
    icon: Percent,
    children: [
      { id: 'taxes_rates', label: 'Tax Rates', icon: Percent },
      { id: 'taxes_classes', label: 'Tax Classes', icon: Sliders },
      { id: 'taxes_reports', label: 'Tax Reports', icon: FileText },
    ],
  },
  {
    id: 'analytics',
    label: 'Analytics',
    icon: BarChart3,
    children: [
      { id: 'analytics_overview', label: 'Overview', icon: BarChart3 },
      { id: 'analytics_sales', label: 'Sales', icon: Receipt },
      { id: 'analytics_orders', label: 'Orders', icon: ShoppingBag },
      { id: 'analytics_customers', label: 'Customers', icon: Users },
      { id: 'analytics_products', label: 'Products', icon: Package },
      { id: 'analytics_inventory', label: 'Inventory', icon: Layers },
      { id: 'analytics_reports', label: 'Reports', icon: FileText },
    ],
  },
  {
    id: 'content',
    label: 'Content',
    icon: FileText,
    children: [
      { id: 'content_pages', label: 'Pages', icon: FileText },
      { id: 'content_blog', label: 'Blog', icon: FileText },
      { id: 'content_faqs', label: 'FAQs', icon: HelpCircle },
      { id: 'content_testimonials', label: 'Testimonials', icon: Star },
      { id: 'content_media', label: 'Media', icon: Image },
    ],
  },
  {
    id: 'seo',
    label: 'SEO',
    icon: Search,
    children: [
      { id: 'seo_dashboard', label: 'SEO Dashboard', icon: Search },
      { id: 'seo_products', label: 'Products', icon: Package },
      { id: 'seo_categories', label: 'Categories', icon: FolderPlus },
      { id: 'seo_pages', label: 'Pages', icon: FileText },
      { id: 'seo_sitemap', label: 'Sitemap', icon: Globe },
      { id: 'seo_redirects', label: 'Redirects', icon: RotateCcw },
      { id: 'seo_structured_data', label: 'Structured Data', icon: Sliders },
    ],
  },
  {
    id: 'staff',
    label: 'Staff & Permissions',
    icon: ShieldCheck,
    children: [
      { id: 'staff_users', label: 'Admin Users', icon: Users },
      { id: 'staff_roles', label: 'Roles', icon: ShieldCheck },
      { id: 'staff_permissions', label: 'Permissions', icon: Lock },
      { id: 'staff_activity', label: 'Activity Logs', icon: Clock },
    ],
  },
  {
    id: 'integrations',
    label: 'Integrations',
    icon: Plug,
    children: [
      { id: 'integrations_payments', label: 'Payments', icon: CreditCard },
      { id: 'integrations_shipping', label: 'Shipping', icon: Truck },
      { id: 'integrations_email', label: 'Email', icon: Target },
      { id: 'integrations_analytics', label: 'Analytics', icon: BarChart3 },
      { id: 'integrations_social', label: 'Social', icon: Globe },
      { id: 'integrations_crm', label: 'CRM', icon: Users },
      { id: 'integrations_webhooks', label: 'Webhooks', icon: Plug },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: Settings,
    children: [
      { id: 'settings_general', label: 'General', icon: Settings },
      { id: 'settings_products', label: 'Products', icon: Package },
      { id: 'settings_orders', label: 'Orders', icon: ShoppingBag },
      { id: 'settings_customers', label: 'Customers', icon: Users },
      { id: 'settings_checkout', label: 'Checkout', icon: CreditCard },
      { id: 'settings_payments', label: 'Payments', icon: CreditCard },
      { id: 'settings_shipping', label: 'Shipping', icon: Truck },
      { id: 'settings_tax', label: 'Tax', icon: Percent },
      { id: 'settings_emails', label: 'Emails', icon: FileText },
      { id: 'settings_security', label: 'Security', icon: Lock },
    ],
  },
  {
    id: 'system',
    label: 'System',
    icon: Cpu,
    children: [
      { id: 'system_status', label: 'System Status', icon: Cpu },
      { id: 'system_logs', label: 'Logs', icon: FileText },
      { id: 'system_backups', label: 'Backups', icon: Archive },
      { id: 'system_cache', label: 'Cache', icon: RefreshCw },
      { id: 'system_database', label: 'Database', icon: Database },
      { id: 'system_maintenance', label: 'Maintenance', icon: Wrench },
    ],
  },
];

interface AdminLayoutProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onNavigate: (route: string) => void;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  currentTab,
  onSelectTab,
  onNavigate,
  children,
}) => {
  const { user, loading: authLoading, isAdmin, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [menuFilterQuery, setMenuFilterQuery] = useState('');
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() => {
    // Open the parent of the currently active tab by default
    const initial: Record<string, boolean> = { products: true, orders: true };
    for (const group of ADMIN_MENU_CONFIG) {
      if (group.id === currentTab || group.children?.some(c => c.id === currentTab)) {
        initial[group.id] = true;
      }
    }
    return initial;
  });

  // Real-Time Notifications
  const {
    notifications,
    activeToasts,
    connectionStatus,
    soundEnabled,
    toggleSound,
    unreadCount,
    lowStockCount,
    newOrderCount,
    markAsRead,
    markAllAsRead,
    dismissNotification,
    dismissToast,
  } = useRealtimeNotifications();

  const [notificationFilter, setNotificationFilter] = useState<'ALL' | 'ORDERS' | 'STOCK'>('ALL');
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  // Command Search Modal state
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Auto-expand group when currentTab changes
  useEffect(() => {
    for (const group of ADMIN_MENU_CONFIG) {
      if (group.id === currentTab || group.children?.some(c => c.id === currentTab)) {
        setOpenSections(prev => ({ ...prev, [group.id]: true }));
      }
    }
  }, [currentTab]);

  // Command + K shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Live search inside command palette
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(() => {
      setIsSearching(true);
      api.admin
        .search(searchQuery.trim())
        .then(res => setSearchResults(res.results || []))
        .finally(() => setIsSearching(false));
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Compute breadcrumbs
  const breadcrumb = useMemo(() => {
    if (currentTab === 'dashboard') return { parent: 'Dashboard', child: null };
    for (const group of ADMIN_MENU_CONFIG) {
      if (group.id === currentTab) {
        return { parent: group.label, child: null };
      }
      if (group.children) {
        const found = group.children.find(c => c.id === currentTab);
        if (found) {
          return { parent: group.label, child: found.label };
        }
      }
    }
    return { parent: 'Admin', child: currentTab };
  }, [currentTab]);

  // Filtered menu groups
  const filteredNavConfig = useMemo(() => {
    if (!menuFilterQuery.trim()) return ADMIN_MENU_CONFIG;
    const q = menuFilterQuery.toLowerCase().trim();
    return ADMIN_MENU_CONFIG.filter(group => {
      if (group.label.toLowerCase().includes(q)) return true;
      if (group.children?.some(c => c.label.toLowerCase().includes(q))) return true;
      return false;
    });
  }, [menuFilterQuery]);

  const toggleGroup = (groupId: string) => {
    setOpenSections(prev => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const handleSelectNav = (tabId: string) => {
    onSelectTab(tabId);
    setMobileMenuOpen(false);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">
        <div className="w-9 h-9 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 text-center shadow-2xl space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-black text-slate-900">Administrator Access Required</h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            {user
              ? `Your current account (${user.email}) has role "${user.role}" and does not have permission to access the Admin Suite.`
              : 'Please sign in with an administrator account to access store management.'}
          </p>
          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <button
              onClick={() => onNavigate(`/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`)}
              className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition"
            >
              Sign In as Admin
            </button>
            <button
              onClick={() => onNavigate('/')}
              className="flex-1 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition"
            >
              Return to Store
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Top Main Admin Header */}
      <header className="h-16 bg-slate-950 border-b border-slate-800 text-white flex items-center justify-between px-4 sm:px-6 sticky top-0 z-40 shrink-0">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="md:hidden p-2 text-slate-400 hover:text-white"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Store Brand / Logo */}
          <div
            onClick={() => handleSelectNav('dashboard')}
            className="flex items-center gap-3 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-linear-to-br from-indigo-500 to-indigo-700 text-white flex items-center justify-center font-black text-lg shadow-md shadow-indigo-600/30">
              N
            </div>
            <div>
              <span className="font-bold text-white tracking-tight text-sm block leading-none">
                NovaStore Admin
              </span>
              <span className="text-[10px] text-indigo-400 font-semibold uppercase tracking-wider block mt-0.5">
                WooCommerce Edition
              </span>
            </div>
          </div>
        </div>

        {/* Global Command Search Bar */}
        <div className="hidden md:flex items-center flex-1 max-w-md mx-8">
          <button
            onClick={() => setSearchModalOpen(true)}
            className="w-full flex items-center justify-between px-3.5 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-400 hover:border-slate-700 hover:text-slate-200 transition"
          >
            <div className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <span>Search products, orders, customers...</span>
            </div>
            <span className="px-1.5 py-0.5 bg-slate-800 text-slate-400 rounded text-[10px] font-mono">
              ⌘K
            </span>
          </button>
        </div>

        {/* Right Action Icons: Storefront, Notifications, Profile */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate('/')}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white rounded-xl text-xs font-semibold border border-slate-800 transition"
          >
            <Store className="w-3.5 h-3.5 text-emerald-400" />
            <span>Storefront</span>
          </button>

          {/* Notifications Dropdown with Real-Time WebSocket alerts */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-900 relative transition"
              title="Real-Time Alerts"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-rose-500 rounded-full animate-ping" />
              )}
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-rose-500 rounded-full flex items-center justify-center text-[8px] text-white font-black">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-96 bg-white text-slate-900 rounded-3xl shadow-2xl border border-slate-200 p-4 space-y-3 z-50 animate-in fade-in zoom-in-95">
                {/* Header with real-time status and audio toggle */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-slate-900">Live Alerts</span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold ${
                        connectionStatus === 'connected'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          connectionStatus === 'connected' ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                        }`}
                      />
                      {connectionStatus === 'connected' ? 'WS Live' : 'Reconnecting'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={toggleSound}
                      title={soundEnabled ? 'Chime Enabled' : 'Chime Muted'}
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                    >
                      {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-indigo-600" /> : <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
                    </button>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllAsRead}
                        className="text-[10px] text-indigo-600 hover:underline font-bold"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                </div>

                {/* Filter Tabs */}
                <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-[11px] font-semibold">
                  <button
                    onClick={() => setNotificationFilter('ALL')}
                    className={`flex-1 py-1 rounded-lg text-center transition ${
                      notificationFilter === 'ALL'
                        ? 'bg-white text-slate-900 font-bold shadow-xs'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    All ({notifications.length})
                  </button>
                  <button
                    onClick={() => setNotificationFilter('ORDERS')}
                    className={`flex-1 py-1 rounded-lg text-center transition flex items-center justify-center gap-1 ${
                      notificationFilter === 'ORDERS'
                        ? 'bg-white text-emerald-700 font-bold shadow-xs'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    Orders {newOrderCount > 0 && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                  </button>
                  <button
                    onClick={() => setNotificationFilter('STOCK')}
                    className={`flex-1 py-1 rounded-lg text-center transition flex items-center justify-center gap-1 ${
                      notificationFilter === 'STOCK'
                        ? 'bg-white text-amber-700 font-bold shadow-xs'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    Low Stock {lowStockCount > 0 && <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />}
                  </button>
                </div>

                {/* Notifications List */}
                <div className="max-h-72 overflow-y-auto space-y-2 text-xs pr-1">
                  {notifications
                    .filter((n) => {
                      if (notificationFilter === 'ORDERS') return n.category === 'NEW_ORDER' || n.type === 'success';
                      if (notificationFilter === 'STOCK') return n.category === 'LOW_STOCK' || n.type === 'warning' || n.type === 'error';
                      return true;
                    })
                    .length === 0 ? (
                    <div className="text-center py-6 text-slate-400 text-xs">
                      No notifications in this filter
                    </div>
                  ) : (
                    notifications
                      .filter((n) => {
                        if (notificationFilter === 'ORDERS') return n.category === 'NEW_ORDER' || n.type === 'success';
                        if (notificationFilter === 'STOCK') return n.category === 'LOW_STOCK' || n.type === 'warning' || n.type === 'error';
                        return true;
                      })
                      .map((n) => {
                        const isOrder = n.category === 'NEW_ORDER' || n.type === 'success';
                        const isStock = n.category === 'LOW_STOCK' || n.type === 'warning' || n.type === 'error';

                        return (
                          <div
                            key={n._id || n.id}
                            className={`p-3 rounded-2xl border transition group relative ${
                              n.read
                                ? 'bg-slate-50/80 border-slate-100 text-slate-600'
                                : isOrder
                                ? 'bg-emerald-50/50 border-emerald-200/60 font-semibold'
                                : isStock
                                ? 'bg-amber-50/50 border-amber-200/60 font-semibold'
                                : 'bg-indigo-50/50 border-indigo-100'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                {isOrder ? (
                                  <ShoppingBag className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                ) : isStock ? (
                                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                ) : (
                                  <Bell className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                )}
                                <span className="font-bold text-slate-900 text-xs">{n.title}</span>
                              </div>

                              <button
                                onClick={() => dismissNotification(n._id || n.id || '')}
                                title="Dismiss"
                                className="text-slate-400 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition p-0.5"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>

                            <p className="text-[11px] text-slate-600 mt-1 font-normal leading-relaxed">
                              {n.message}
                            </p>

                            <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-200/50 text-[10px]">
                              <span className="text-slate-400">
                                {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>

                              <div className="flex items-center gap-2">
                                {!n.read && (
                                  <button
                                    onClick={() => markAsRead(n._id || n.id || '')}
                                    className="text-slate-500 hover:text-indigo-600 font-semibold"
                                  >
                                    Mark Read
                                  </button>
                                )}
                                <button
                                  onClick={() => {
                                    setShowNotifications(false);
                                    if (isOrder) {
                                      onNavigate('/admin?tab=orders');
                                    } else {
                                      onNavigate('/admin?tab=inventory');
                                    }
                                  }}
                                  className="font-bold text-indigo-600 hover:underline flex items-center gap-0.5"
                                >
                                  <span>{isOrder ? 'View Order' : 'Restock'}</span>
                                  <ChevronRight className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                  )}
                </div>

                {/* Bottom Test Alert Action */}
                <div className="border-t border-slate-100 pt-2 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400 text-[10px]">Test WebSockets:</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={async () => {
                        await api.admin.notifications.triggerTest('order');
                      }}
                      className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-[10px] font-bold"
                    >
                      + Order
                    </button>
                    <button
                      onClick={async () => {
                        await api.admin.notifications.triggerTest('low_stock', 2);
                      }}
                      className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg text-[10px] font-bold"
                    >
                      + Low Stock
                    </button>
                    <button
                      onClick={async () => {
                        await api.admin.notifications.triggerTest('out_of_stock' as any, 0);
                      }}
                      className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-[10px] font-bold"
                    >
                      + Out Stock
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* User Profile Menu */}
          <div className="relative">
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-900 transition"
            >
              <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white font-bold flex items-center justify-center text-xs">
                {user?.name?.[0] || 'A'}
              </div>
              <span className="hidden sm:block text-xs font-semibold text-slate-300">
                {user?.name || 'Administrator'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-white text-slate-900 rounded-2xl shadow-xl border border-slate-200 p-2 space-y-1 z-50 text-xs">
                <div className="px-3 py-2 border-b border-slate-100">
                  <span className="font-bold block text-slate-900">{user?.name}</span>
                  <span className="text-[10px] text-indigo-600 uppercase font-bold">{user?.role}</span>
                </div>
                <button
                  onClick={() => {
                    setShowProfileMenu(false);
                    handleSelectNav('staff_users');
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-50 font-medium"
                >
                  Admin Profile
                </button>
                <button
                  onClick={() => {
                    setShowProfileMenu(false);
                    handleSelectNav('settings_general');
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-50 font-medium"
                >
                  Store Settings
                </button>
                <button
                  onClick={() => {
                    logout();
                    onNavigate('/login');
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-rose-50 text-rose-600 font-bold flex items-center gap-2"
                >
                  <LogOut className="w-3.5 h-3.5" /> Log Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Body with Sidebar + Content */}
      <div className="flex-1 flex flex-col md:flex-row min-h-[calc(100vh-64px)]">
        {/* Sidebar Desktop */}
        <aside className="hidden md:flex w-72 bg-slate-950 text-slate-300 shrink-0 flex-col border-r border-slate-800/80">
          {/* Quick Menu Filter Input */}
          <div className="p-3 border-b border-slate-900">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
              <input
                type="text"
                value={menuFilterQuery}
                onChange={e => setMenuFilterQuery(e.target.value)}
                placeholder="Filter admin navigation..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
              {menuFilterQuery && (
                <button
                  onClick={() => setMenuFilterQuery('')}
                  className="absolute right-2.5 top-2 text-slate-400 hover:text-white text-xs"
                >
                  ×
                </button>
              )}
            </div>
          </div>

          {/* Navigation Items List */}
          <nav className="flex-1 overflow-y-auto p-3 space-y-1 custom-scrollbar text-xs">
            {filteredNavConfig.map(group => {
              const Icon = group.icon;
              const hasChildren = group.children && group.children.length > 0;
              const isGroupActive =
                currentTab === group.id || group.children?.some(c => c.id === currentTab);
              const isOpen = openSections[group.id] || Boolean(menuFilterQuery);

              if (!hasChildren) {
                // Flat item (e.g. Dashboard)
                return (
                  <button
                    key={group.id}
                    onClick={() => handleSelectNav(group.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl font-semibold transition ${
                      currentTab === group.id
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-4 h-4" />
                      <span>{group.label}</span>
                    </div>
                  </button>
                );
              }

              return (
                <div key={group.id} className="space-y-0.5">
                  {/* Parent Collapsible Header */}
                  <button
                    onClick={() => toggleGroup(group.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl font-semibold transition ${
                      isGroupActive
                        ? 'text-white bg-slate-900/80 font-bold'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 ${isGroupActive ? 'text-indigo-400' : 'text-slate-400'}`} />
                      <span>{group.label}</span>
                    </div>
                    {isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                    )}
                  </button>

                  {/* Sub-items */}
                  {isOpen && (
                    <div className="pl-6 pr-1 py-1 space-y-0.5 border-l border-slate-800 ml-4">
                      {group.children!.map(child => {
                        const isChildActive = currentTab === child.id;
                        return (
                          <button
                            key={child.id}
                            onClick={() => handleSelectNav(child.id)}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition text-left ${
                              isChildActive
                                ? 'bg-indigo-600 text-white font-bold shadow-xs'
                                : 'text-slate-400 hover:text-white hover:bg-slate-900'
                            }`}
                          >
                            <span>{child.label}</span>
                            {child.badge && (
                              <span className="px-1.5 py-0.5 bg-slate-800 text-[9px] rounded-md font-bold">
                                {child.badge}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Quick link to Visual Homepage Builder Banner */}
          <div className="p-3 border-t border-slate-900">
            <div className="p-3 bg-linear-to-r from-indigo-950 to-purple-950 border border-indigo-500/20 rounded-2xl space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-300">
                <Palette className="w-4 h-4 text-indigo-400" />
                <span>Homepage Builder</span>
              </div>
              <p className="text-[10px] text-slate-300 leading-tight">
                Live visual drag-and-drop designer with real storefront preview.
              </p>
              <button
                onClick={() => onNavigate('/admin/homepage')}
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1 transition shadow-md shadow-indigo-600/30"
              >
                <span>Launch Builder</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile Slide-Out Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <div
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
            />
            <div className="relative w-72 bg-slate-950 text-slate-300 flex flex-col z-10 p-4 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <span className="font-bold text-white text-sm">Navigation Menu</span>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-1 text-xs">
                {ADMIN_MENU_CONFIG.map(group => (
                  <div key={group.id} className="space-y-1">
                    <button
                      onClick={() => {
                        if (!group.children) handleSelectNav(group.id);
                        else toggleGroup(group.id);
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-slate-300 font-bold hover:bg-slate-900"
                    >
                      <div className="flex items-center gap-2">
                        <group.icon className="w-4 h-4 text-indigo-400" />
                        <span>{group.label}</span>
                      </div>
                      {group.children && <ChevronDown className="w-3.5 h-3.5 text-slate-500" />}
                    </button>

                    {group.children && openSections[group.id] && (
                      <div className="pl-6 space-y-1">
                        {group.children.map(child => (
                          <button
                            key={child.id}
                            onClick={() => handleSelectNav(child.id)}
                            className={`w-full text-left px-2 py-1.5 rounded-lg text-xs ${
                              currentTab === child.id ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400'
                            }`}
                          >
                            {child.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col p-4 sm:p-8 max-w-7xl mx-auto w-full space-y-6">
          {/* Breadcrumb Header Bar */}
          <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <span
                onClick={() => handleSelectNav('dashboard')}
                className="hover:text-indigo-600 cursor-pointer"
              >
                Admin
              </span>
              <ChevronRight className="w-3 h-3 text-slate-400" />
              <span className="text-slate-700">{breadcrumb.parent}</span>
              {breadcrumb.child && (
                <>
                  <ChevronRight className="w-3 h-3 text-slate-400" />
                  <span className="text-indigo-600 font-bold">{breadcrumb.child}</span>
                </>
              )}
            </div>

            <div className="text-[11px] text-slate-400">
              NovaStore Engine • <span className="font-semibold text-emerald-600">MySQL 8.0 (InnoDB) Online</span>
            </div>
          </div>

          {/* Children Slot */}
          <div className="flex-1">{children}</div>
        </main>
      </div>

      {/* Global Command Search Modal */}
      {searchModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-start justify-center pt-20 p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden space-y-2 p-4">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3 px-2">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Type to search products, orders, customers, or pages..."
                className="flex-1 text-sm bg-transparent focus:outline-none text-slate-900"
              />
              <button
                onClick={() => setSearchModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg text-xs"
              >
                ESC
              </button>
            </div>

            {/* Live Search Results */}
            <div className="max-h-72 overflow-y-auto space-y-1 p-1 text-xs">
              {isSearching && (
                <div className="p-4 text-center text-slate-400">Searching store database...</div>
              )}
              {!isSearching && searchResults.length === 0 && searchQuery && (
                <div className="p-4 text-center text-slate-400">No matching records found.</div>
              )}
              {searchResults.map((res, i) => (
                <div
                  key={i}
                  onClick={() => {
                    setSearchModalOpen(false);
                    onNavigate(res.route);
                  }}
                  className="p-3 rounded-2xl hover:bg-slate-50 flex items-center justify-between cursor-pointer group"
                >
                  <div>
                    <span className="font-bold text-slate-900 block group-hover:text-indigo-600">
                      {res.title}
                    </span>
                    <span className="text-[11px] text-slate-400">{res.subtitle}</span>
                  </div>
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] uppercase font-bold">
                    {res.type}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {/* Floating Real-Time Notifications Toast Banner */}
      <RealtimeNotificationToasts
        toasts={activeToasts}
        onDismiss={dismissToast}
        onNavigate={onNavigate}
        soundEnabled={soundEnabled}
        onToggleSound={toggleSound}
      />
    </div>
  );
};
