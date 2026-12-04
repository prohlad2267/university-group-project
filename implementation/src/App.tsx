import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './client/context/AuthContext.js';
import { CartProvider } from './client/context/CartContext.js';
import { WishlistProvider } from './client/context/WishlistContext.js';
import { RealtimeNotificationProvider } from './client/context/RealtimeNotificationContext.js';
import { CurrencyProvider } from './client/context/CurrencyContext.js';
import { Navbar } from './client/components/Navbar.js';
import { CartDrawer } from './client/components/CartDrawer.js';
import { AddToCartAnimation } from './client/components/AddToCartAnimation.js';
import { CampaignPopup } from './client/components/CampaignPopup.js';
import { Footer } from './client/components/Footer.js';

// Storefront Pages
import { HomePage } from './client/pages/HomePage.js';
import { ProductListingPage } from './client/pages/ProductListingPage.js';
import { ProductDetailPage } from './client/pages/ProductDetailPage.js';
import { CheckoutPage } from './client/pages/CheckoutPage.js';
import { OrderConfirmationPage } from './client/pages/OrderConfirmationPage.js';
import { AccountPage } from './client/pages/AccountPage.js';
import { LoginPage } from './client/pages/LoginPage.js';

// Admin Pages
import { VisualHomepageBuilder } from './client/pages/admin/VisualHomepageBuilder.js';
import { AdminLayout } from './client/pages/admin/AdminLayout.js';
import { AdminDashboard } from './client/pages/admin/AdminDashboard.js';
import { AdminProducts } from './client/pages/admin/AdminProducts.js';
import { ProductEditor } from './client/pages/admin/ProductEditor.js';
import { AdminInventory } from './client/pages/admin/AdminInventory.js';
import { AdminOrders } from './client/pages/admin/AdminOrders.js';
import { AdminCoupons } from './client/pages/admin/AdminCoupons.js';
import { AdminCategoriesBrands } from './client/pages/admin/AdminCategoriesBrands.js';
import { AdminExtendedSections } from './client/pages/admin/AdminExtendedSections.js';

const MainApp: React.FC = () => {
  const [currentRoute, setCurrentRoute] = useState<string>(() => {
    return window.location.pathname + window.location.search || '/';
  });

  const [adminTab, setAdminTab] = useState<string>('dashboard');

  // Handle browser back/forward buttons
  useEffect(() => {
    const handlePopState = () => {
      setCurrentRoute(window.location.pathname + window.location.search || '/');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (route: string) => {
    window.history.pushState({}, '', route);
    setCurrentRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const pathname = currentRoute.split('?')[0];
  const searchParams = new URLSearchParams(currentRoute.split('?')[1] || '');

  // Route: /admin/homepage -> Full-Screen Visual Homepage Builder
  if (pathname === '/admin/homepage') {
    return <VisualHomepageBuilder onNavigate={navigate} />;
  }

  // Route: /admin/products/new -> Add Product / Duplicate Product Editor
  if (pathname === '/admin/products/new') {
    const duplicateId = searchParams.get('duplicate');
    return (
      <AdminLayout
        currentTab="products"
        onSelectTab={(tab) => {
          setAdminTab(tab);
          navigate(tab === 'products' ? '/admin/products' : '/admin');
        }}
        onNavigate={navigate}
      >
        <ProductEditor duplicateId={duplicateId} onNavigate={navigate} onSaved={() => navigate('/admin/products')} />
      </AdminLayout>
    );
  }

  // Route: /admin/products/edit/:id -> Edit Product Editor
  if (pathname.startsWith('/admin/products/edit/')) {
    const editId = pathname.replace('/admin/products/edit/', '');
    return (
      <AdminLayout
        currentTab="products"
        onSelectTab={(tab) => {
          setAdminTab(tab);
          navigate(tab === 'products' ? '/admin/products' : '/admin');
        }}
        onNavigate={navigate}
      >
        <ProductEditor productId={editId} onNavigate={navigate} onSaved={() => navigate('/admin/products')} />
      </AdminLayout>
    );
  }

  // Route: /admin -> Admin Suite
  if (pathname.startsWith('/admin')) {
    const tabParam = searchParams.get('tab');
    let effectiveTab = tabParam || adminTab;
    if (pathname === '/admin/products') effectiveTab = 'products_all';

    const handleSelectAdminTab = (tab: string) => {
      setAdminTab(tab);
      if (tab === 'products_add') {
        navigate('/admin/products/new');
      } else if (tab === 'website_builder') {
        navigate('/admin/homepage');
      } else if (tab === 'products' || tab === 'products_all') {
        navigate('/admin/products');
      } else {
        navigate(`/admin?tab=${tab}`);
      }
    };

    return (
      <AdminLayout
        currentTab={effectiveTab}
        onSelectTab={handleSelectAdminTab}
        onNavigate={navigate}
      >
        {effectiveTab === 'dashboard' && <AdminDashboard onNavigate={navigate} />}
        {(effectiveTab === 'products' || effectiveTab === 'products_all') && <AdminProducts onNavigate={navigate} />}
        {effectiveTab === 'products_categories' && (
          <AdminCategoriesBrands initialSubTab="categories" onNavigate={navigate} />
        )}
        {effectiveTab === 'products_brands' && (
          <AdminCategoriesBrands initialSubTab="brands" onNavigate={navigate} />
        )}
        {effectiveTab === 'products_attributes' && (
          <AdminCategoriesBrands initialSubTab="attributes" onNavigate={navigate} />
        )}
        {effectiveTab === 'products_reviews' && (
          <AdminCategoriesBrands initialSubTab="reviews" onNavigate={navigate} />
        )}
        {(effectiveTab === 'products_inventory' || effectiveTab === 'inventory') && <AdminInventory />}
        {(effectiveTab === 'orders' || effectiveTab === 'orders_all') && (
          <AdminOrders initialStatus="all" onNavigate={navigate} />
        )}
        {effectiveTab === 'orders_pending' && (
          <AdminOrders initialStatus="PENDING" onNavigate={navigate} />
        )}
        {effectiveTab === 'orders_processing' && (
          <AdminOrders initialStatus="PROCESSING" onNavigate={navigate} />
        )}
        {effectiveTab === 'orders_shipped' && (
          <AdminOrders initialStatus="SHIPPED" onNavigate={navigate} />
        )}
        {effectiveTab === 'orders_delivered' && (
          <AdminOrders initialStatus="DELIVERED" onNavigate={navigate} />
        )}
        {effectiveTab === 'orders_cancelled' && (
          <AdminOrders initialStatus="CANCELLED" onNavigate={navigate} />
        )}
        {effectiveTab === 'orders_refunded' && (
          <AdminOrders initialStatus="REFUNDED" onNavigate={navigate} />
        )}
        {effectiveTab === 'orders_returns' && (
          <AdminOrders initialStatus="REFUNDED" onNavigate={navigate} />
        )}
        {(effectiveTab === 'coupons' || effectiveTab === 'marketing_coupons') && <AdminCoupons />}
        {![
          'dashboard',
          'products',
          'products_all',
          'products_categories',
          'products_brands',
          'products_attributes',
          'products_reviews',
          'products_inventory',
          'inventory',
          'orders',
          'orders_all',
          'orders_pending',
          'orders_processing',
          'orders_shipped',
          'orders_delivered',
          'orders_cancelled',
          'orders_refunded',
          'orders_returns',
          'coupons',
          'marketing_coupons',
        ].includes(effectiveTab) && (
          <AdminExtendedSections subTab={effectiveTab} onNavigate={navigate} />
        )}
      </AdminLayout>
    );
  }

  // Customer Storefront Layout
  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 font-sans selection:bg-indigo-600 selection:text-white">
      <Navbar onNavigate={navigate} currentRoute={currentRoute} />

      <main className="flex-1">
        {pathname === '/' && <HomePage onNavigate={navigate} />}

        {pathname === '/products' && (
          <ProductListingPage
            onNavigate={navigate}
            initialCategory={searchParams.get('category') || undefined}
            initialSearch={searchParams.get('search') || undefined}
          />
        )}

        {pathname.startsWith('/product/') && (
          <ProductDetailPage slug={pathname.replace('/product/', '')} onNavigate={navigate} />
        )}

        {pathname === '/checkout' && <CheckoutPage onNavigate={navigate} />}

        {pathname.startsWith('/order/') && (
          <OrderConfirmationPage orderId={pathname.replace('/order/', '')} onNavigate={navigate} />
        )}

        {pathname === '/account' && (
          <AccountPage onNavigate={navigate} initialTab={searchParams.get('tab') || undefined} />
        )}

        {pathname === '/login' && <LoginPage onNavigate={navigate} />}
      </main>

      <Footer onNavigate={navigate} />
      <CartDrawer onNavigate={navigate} />
      <AddToCartAnimation />
      <CampaignPopup onNavigate={navigate} />
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <WishlistProvider>
          <RealtimeNotificationProvider>
            <CurrencyProvider>
              <MainApp />
            </CurrencyProvider>
          </RealtimeNotificationProvider>
        </WishlistProvider>
      </CartProvider>
    </AuthProvider>
  );
}
