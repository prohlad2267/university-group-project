// API Client for NovaStore
import {
  Product,
  ProductVariant,
  Category,
  Brand,
  AttributeDefinition,
  Cart,
  CartItem,
  Order,
  Review,
  Coupon,
  HomepageLayout,
  HomepageSection,
  HomepageVersion,
  ShippingMethod,
  User,
  UserRole,
  Address,
  CustomerGroup,
  Campaign,
  ShippingClass,
  CurrencyItem,
  ShippingZone,
  PaymentTransaction,
  TaxRate,
  CMSPage,
  BlogPost,
  MediaItem,
  AdminRole,
  AdminNotification,
  AuditLog,
  Webhook,
  StoreSettings,
} from '../server/db/types.js';

export interface CartCalculationResult {
  items: CartItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  coupon?: {
    code: string;
    description: string;
    discountAmount: number;
  };
  freeShippingQualified: boolean;
  freeShippingThreshold: number;
  amountNeededForFreeShipping: number;
}

const getHeaders = () => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  const token = localStorage.getItem('novastore_token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let guestId = localStorage.getItem('novastore_guest_id');
  if (!guestId) {
    guestId = 'guest_' + Math.random().toString(36).substring(2, 10);
    localStorage.setItem('novastore_guest_id', guestId);
  }
  headers['x-guest-id'] = guestId;

  return headers;
};

async function handleResponse<T>(res: Response): Promise<T> {
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || 'API request failed');
  }
  return json as T;
}

export const api = {
  // Auth
  auth: {
    login: async (email: string, password: string) => {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ email, password }),
      });
      return handleResponse<{ success: boolean; user: User; accessToken: string; refreshToken: string }>(res);
    },
    register: async (name: string, email: string, password: string, phone?: string) => {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ name, email, password, phone }),
      });
      return handleResponse<{ success: boolean; user: User; accessToken: string; refreshToken: string }>(res);
    },
    me: async () => {
      const res = await fetch('/api/auth/me', { headers: getHeaders() });
      return handleResponse<{ success: boolean; user: User }>(res);
    },
    updateProfile: async (data: {
      name?: string;
      email?: string;
      phone?: string;
      avatar?: string;
      addresses?: Address[];
      currentPassword?: string;
    }) => {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify(data),
      });
      return handleResponse<{
        success: boolean;
        message: string;
        user: User;
        accessToken: string;
        refreshToken: string;
      }>(res);
    },
    changePassword: async (data: { currentPassword: string; newPassword?: string; newEmail?: string }) => {
      const res = await fetch('/api/auth/password', {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify(data),
      });
      return handleResponse<{
        success: boolean;
        message: string;
        user: User;
        accessToken: string;
        refreshToken: string;
      }>(res);
    },
  },

  // Products
  products: {
    list: async (params?: Record<string, any>) => {
      const qs = new URLSearchParams(params || {}).toString();
      const res = await fetch(`/api/products?${qs}`, { headers: getHeaders() });
      return handleResponse<{
        success: boolean;
        products: Product[];
        pagination: { page: number; limit: number; total: number; totalPages: number };
      }>(res);
    },
    get: async (identifier: string) => {
      const res = await fetch(`/api/products/${identifier}`, { headers: getHeaders() });
      return handleResponse<{ success: boolean; product: Product & { variants: ProductVariant[] } }>(res);
    },
    recommendations: async (type = 'best_selling', limit = 8, category?: string) => {
      const qs = new URLSearchParams({ type, limit: String(limit), ...(category ? { category } : {}) }).toString();
      const res = await fetch(`/api/products/recommendations?${qs}`, { headers: getHeaders() });
      return handleResponse<{ success: boolean; products: Product[] }>(res);
    },
    generateVariants: async (attributes: any[], baseSku: string, basePrice: number, baseStock: number) => {
      const res = await fetch('/api/products/generate-variants', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ attributes, baseSku, basePrice, baseStock }),
      });
      return handleResponse<{ success: boolean; variants: any[] }>(res);
    },
    categories: async () => {
      const res = await fetch('/api/products/categories', { headers: getHeaders() });
      return handleResponse<{ success: boolean; categories: Category[] }>(res);
    },
    brands: async () => {
      const res = await fetch('/api/products/brands', { headers: getHeaders() });
      return handleResponse<{ success: boolean; brands: Brand[] }>(res);
    },
    attributes: async () => {
      const res = await fetch('/api/products/attributes', { headers: getHeaders() });
      return handleResponse<{ success: boolean; attributes: AttributeDefinition[] }>(res);
    },
  },

  // Cart
  cart: {
    get: async () => {
      const res = await fetch('/api/cart', { headers: getHeaders() });
      return handleResponse<{ success: boolean; cart: CartCalculationResult; cartId: string }>(res);
    },
    addItem: async (productId: string, variantId?: string, quantity = 1) => {
      const res = await fetch('/api/cart/items', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ productId, variantId, quantity }),
      });
      return handleResponse<{ success: boolean; cart: CartCalculationResult }>(res);
    },
    updateQuantity: async (itemId: string, quantity: number) => {
      const res = await fetch(`/api/cart/items/${itemId}`, {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify({ quantity }),
      });
      return handleResponse<{ success: boolean; cart: CartCalculationResult }>(res);
    },
    removeItem: async (itemId: string) => {
      const res = await fetch(`/api/cart/items/${itemId}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      return handleResponse<{ success: boolean; cart: CartCalculationResult }>(res);
    },
    applyCoupon: async (code: string) => {
      const res = await fetch('/api/cart/coupon', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ code }),
      });
      return handleResponse<{ success: boolean; cart: CartCalculationResult; message: string }>(res);
    },
    removeCoupon: async () => {
      const res = await fetch('/api/cart/coupon', {
        method: 'DELETE',
        headers: getHeaders(),
      });
      return handleResponse<{ success: boolean; cart: CartCalculationResult; message: string }>(res);
    },
    merge: async (guestId: string) => {
      const res = await fetch('/api/cart/merge', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ guestId }),
      });
      return handleResponse<{ success: boolean; cart: CartCalculationResult }>(res);
    },
  },

  // Wishlist
  wishlist: {
    get: async () => {
      const res = await fetch('/api/wishlist', { headers: getHeaders() });
      return handleResponse<{ success: boolean; productIds: string[]; products: Product[] }>(res);
    },
    toggle: async (productId: string) => {
      const res = await fetch('/api/wishlist/toggle', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ productId }),
      });
      return handleResponse<{ success: boolean; productIds: string[]; inWishlist: boolean }>(res);
    },
  },

  // Checkout & Orders
  orders: {
    shippingMethods: async () => {
      const res = await fetch('/api/orders/shipping-methods', { headers: getHeaders() });
      return handleResponse<{ success: boolean; shippingMethods: ShippingMethod[] }>(res);
    },
    checkout: async (payload: any) => {
      const res = await fetch('/api/orders/checkout', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      return handleResponse<{ success: boolean; order: Order }>(res);
    },
    myOrders: async () => {
      const res = await fetch('/api/orders/my-orders', { headers: getHeaders() });
      return handleResponse<{ success: boolean; orders: Order[] }>(res);
    },
    get: async (id: string) => {
      const res = await fetch(`/api/orders/${id}`, { headers: getHeaders() });
      return handleResponse<{ success: boolean; order: Order }>(res);
    },
  },

  // Reviews
  reviews: {
    getForProduct: async (productId: string) => {
      const res = await fetch(`/api/reviews/product/${productId}`, { headers: getHeaders() });
      return handleResponse<{
        success: boolean;
        reviews: Review[];
        stats: { total: number; average: number; distribution: Record<number, number> };
      }>(res);
    },
    checkEligibility: async (productId: string) => {
      const res = await fetch(`/api/reviews/product/${productId}/eligibility`, { headers: getHeaders() });
      return handleResponse<{
        success: boolean;
        eligible: boolean;
        verifiedPurchase: boolean;
        alreadyReviewed: boolean;
        existingStatus?: string;
        message: string;
      }>(res);
    },
    submit: async (productId: string, data: { rating: number; title: string; comment: string; images?: string[] }) => {
      const res = await fetch(`/api/reviews/product/${productId}`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data),
      });
      return handleResponse<{ success: boolean; review: Review; message: string }>(res);
    },
    markHelpful: async (reviewId: string) => {
      const res = await fetch(`/api/reviews/${reviewId}/helpful`, {
        method: 'POST',
        headers: getHeaders(),
      });
      return handleResponse<{ success: boolean }>(res);
    },
  },

  // Homepage Storefront & Visual Builder
  homepage: {
    getPublished: async () => {
      const res = await fetch('/api/homepage', { headers: getHeaders() });
      return handleResponse<{ success: boolean; layout: HomepageLayout }>(res);
    },
    getDraft: async () => {
      const res = await fetch('/api/homepage/admin', { headers: getHeaders() });
      return handleResponse<{ success: boolean; layout: HomepageLayout }>(res);
    },
    saveDraft: async (sections: HomepageSection[], title?: string) => {
      const res = await fetch('/api/homepage/admin', {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ sections, title }),
      });
      return handleResponse<{ success: boolean; layout: HomepageLayout; message: string }>(res);
    },
    publish: async (sections: HomepageSection[]) => {
      const res = await fetch('/api/homepage/admin/publish', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ sections }),
      });
      return handleResponse<{ success: boolean; layout: HomepageLayout; message: string }>(res);
    },
    getVersions: async () => {
      const res = await fetch('/api/homepage/admin/versions', { headers: getHeaders() });
      return handleResponse<{ success: boolean; versions: HomepageVersion[] }>(res);
    },
    restoreVersion: async (versionId: string) => {
      const res = await fetch('/api/homepage/admin/restore', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ versionId }),
      });
      return handleResponse<{ success: boolean; layout: HomepageLayout; message: string }>(res);
    },
    getActiveCampaigns: async () => {
      const res = await fetch('/api/homepage/campaigns', { headers: getHeaders() });
      return handleResponse<{ success: boolean; campaigns: Campaign[] }>(res);
    },
    getSettings: async () => {
      const res = await fetch('/api/homepage/settings', { headers: getHeaders() });
      return handleResponse<{ success: boolean; settings: StoreSettings }>(res);
    },
  },

  // Admin Suite
  admin: {
    dashboard: async () => {
      const res = await fetch('/api/admin/dashboard', { headers: getHeaders() });
      return handleResponse<{ success: boolean; stats: any }>(res);
    },
    products: {
      list: async (params?: Record<string, any>) => {
        const qs = new URLSearchParams(params || {}).toString();
        const res = await fetch(`/api/admin/products?${qs}`, { headers: getHeaders() });
        return handleResponse<{ success: boolean; products: Product[]; counts: any; pagination: any }>(res);
      },
      get: async (id: string) => {
        const res = await fetch(`/api/admin/products/${id}`, { headers: getHeaders() });
        return handleResponse<{ success: boolean; product: Product & { variants: ProductVariant[]; activityLogs?: any[] } }>(res);
      },
      create: async (product: Partial<Product>, variants?: Partial<ProductVariant>[]) => {
        const res = await fetch('/api/admin/products', {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify({ product, variants }),
        });
        return handleResponse<{ success: boolean; product: Product; message: string }>(res);
      },
      update: async (id: string, product: Partial<Product>, variants?: Partial<ProductVariant>[]) => {
        const res = await fetch(`/api/admin/products/${id}`, {
          method: 'PATCH',
          headers: getHeaders(),
          body: JSON.stringify({ product, variants }),
        });
        return handleResponse<{ success: boolean; product: Product; message: string }>(res);
      },
      delete: async (id: string) => {
        const res = await fetch(`/api/admin/products/${id}`, {
          method: 'DELETE',
          headers: getHeaders(),
        });
        return handleResponse<{ success: boolean; message: string }>(res);
      },
      duplicate: async (id: string) => {
        const res = await fetch(`/api/admin/products/${id}/duplicate`, {
          method: 'POST',
          headers: getHeaders(),
        });
        return handleResponse<{ success: boolean; product: Product; message: string }>(res);
      },
      publish: async (id: string) => {
        const res = await fetch(`/api/admin/products/${id}/publish`, {
          method: 'POST',
          headers: getHeaders(),
        });
        return handleResponse<{ success: boolean; product: Product; message: string }>(res);
      },
      unpublish: async (id: string) => {
        const res = await fetch(`/api/admin/products/${id}/unpublish`, {
          method: 'POST',
          headers: getHeaders(),
        });
        return handleResponse<{ success: boolean; product: Product; message: string }>(res);
      },
      bulk: async (ids: string[], action: string, payload?: any) => {
        const res = await fetch('/api/admin/products/bulk', {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify({ ids, action, payload }),
        });
        return handleResponse<{ success: boolean; affectedCount: number; message: string }>(res);
      },
      import: async (items: any[]) => {
        const res = await fetch('/api/admin/products/import', {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify({ items }),
        });
        return handleResponse<{ success: boolean; importedCount: number; failedCount: number; errors: any[] }>(res);
      },
      export: async (ids?: string[], format: 'json' | 'csv' = 'json') => {
        const qs = new URLSearchParams({ ...(ids ? { ids: ids.join(',') } : {}), format }).toString();
        const res = await fetch(`/api/admin/products/export?${qs}`, { headers: getHeaders() });
        if (format === 'csv') {
          return await res.text();
        }
        return handleResponse<{ success: boolean; products: Product[] }>(res);
      },
      activity: async (id: string) => {
        const res = await fetch(`/api/admin/products/${id}/activity`, { headers: getHeaders() });
        return handleResponse<{ success: boolean; activityLogs: any[] }>(res);
      },
    },
    categories: {
      create: async (data: Partial<Category>) => {
        const res = await fetch('/api/admin/categories', {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify(data),
        });
        return handleResponse<{ success: boolean; category: Category }>(res);
      },
      update: async (id: string, data: Partial<Category>) => {
        const res = await fetch(`/api/admin/categories/${id}`, {
          method: 'PATCH',
          headers: getHeaders(),
          body: JSON.stringify(data),
        });
        return handleResponse<{ success: boolean; category: Category; message: string }>(res);
      },
      delete: async (id: string) => {
        const res = await fetch(`/api/admin/categories/${id}`, {
          method: 'DELETE',
          headers: getHeaders(),
        });
        return handleResponse<{ success: boolean; message: string }>(res);
      },
    },
    brands: {
      create: async (data: Partial<Brand>) => {
        const res = await fetch('/api/admin/brands', {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify(data),
        });
        return handleResponse<{ success: boolean; brand: Brand }>(res);
      },
      update: async (id: string, data: Partial<Brand>) => {
        const res = await fetch(`/api/admin/brands/${id}`, {
          method: 'PATCH',
          headers: getHeaders(),
          body: JSON.stringify(data),
        });
        return handleResponse<{ success: boolean; brand: Brand; message: string }>(res);
      },
      delete: async (id: string) => {
        const res = await fetch(`/api/admin/brands/${id}`, {
          method: 'DELETE',
          headers: getHeaders(),
        });
        return handleResponse<{ success: boolean; message: string }>(res);
      },
    },
    attributes: {
      create: async (data: Partial<AttributeDefinition>) => {
        const res = await fetch('/api/admin/attributes', {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify(data),
        });
        return handleResponse<{ success: boolean; attribute: AttributeDefinition }>(res);
      },
      update: async (id: string, data: Partial<AttributeDefinition>) => {
        const res = await fetch(`/api/admin/attributes/${id}`, {
          method: 'PATCH',
          headers: getHeaders(),
          body: JSON.stringify(data),
        });
        return handleResponse<{ success: boolean; attribute: AttributeDefinition; message: string }>(res);
      },
      delete: async (id: string) => {
        const res = await fetch(`/api/admin/attributes/${id}`, {
          method: 'DELETE',
          headers: getHeaders(),
        });
        return handleResponse<{ success: boolean; message: string }>(res);
      },
    },
    inventory: {
      adjust: async (productId: string, variantId: string | undefined, delta: number, reason: string) => {
        const res = await fetch('/api/admin/inventory/adjust', {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify({ productId, variantId, delta, reason }),
        });
        return handleResponse<{ success: boolean; previousStock: number; newStock: number; message: string }>(res);
      },
      transactions: async () => {
        const res = await fetch('/api/admin/inventory/transactions', { headers: getHeaders() });
        return handleResponse<{ success: boolean; transactions: any[] }>(res);
      },
    },
    orders: {
      list: async (params?: { status?: string; search?: string }) => {
        const qs = new URLSearchParams(params || {}).toString();
        const res = await fetch(`/api/admin/orders?${qs}`, { headers: getHeaders() });
        return handleResponse<{ success: boolean; orders: Order[] }>(res);
      },
      updateStatus: async (orderId: string, status: string, note?: string) => {
        const res = await fetch(`/api/admin/orders/${orderId}/status`, {
          method: 'PATCH',
          headers: getHeaders(),
          body: JSON.stringify({ status, note }),
        });
        return handleResponse<{ success: boolean; order: Order; message: string }>(res);
      },
      refund: async (orderId: string, reason: string) => {
        const res = await fetch(`/api/admin/orders/${orderId}/refund`, {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify({ reason }),
        });
        return handleResponse<{ success: boolean; order: Order; message: string }>(res);
      },
    },
    customers: async () => {
      const res = await fetch('/api/admin/customers', { headers: getHeaders() });
      return handleResponse<{ success: boolean; customers: User[] }>(res);
    },
    users: {
      updateRole: async (userId: string, role: UserRole) => {
        const res = await fetch(`/api/admin/users/${userId}/role`, {
          method: 'PATCH',
          headers: getHeaders(),
          body: JSON.stringify({ role }),
        });
        return handleResponse<{ success: boolean; user: User; message: string }>(res);
      },
      create: async (data: { name: string; email: string; password: string; role: UserRole; phone?: string }) => {
        const res = await fetch('/api/admin/users', {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify(data),
        });
        return handleResponse<{ success: boolean; user: User; message: string }>(res);
      },
    },
    coupons: {
      list: async () => {
        const res = await fetch('/api/admin/coupons', { headers: getHeaders() });
        return handleResponse<{ success: boolean; coupons: Coupon[] }>(res);
      },
      create: async (data: Partial<Coupon>) => {
        const res = await fetch('/api/admin/coupons', {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify(data),
        });
        return handleResponse<{ success: boolean; coupon: Coupon }>(res);
      },
      delete: async (id: string) => {
        const res = await fetch(`/api/admin/coupons/${id}`, {
          method: 'DELETE',
          headers: getHeaders(),
        });
        return handleResponse<{ success: boolean; message: string }>(res);
      },
    },
    reviews: {
      list: async () => {
        const res = await fetch('/api/admin/reviews', { headers: getHeaders() });
        return handleResponse<{ success: boolean; reviews: Review[] }>(res);
      },
      updateStatus: async (id: string, status: 'APPROVED' | 'REJECTED') => {
        const res = await fetch(`/api/admin/reviews/${id}/status`, {
          method: 'PATCH',
          headers: getHeaders(),
          body: JSON.stringify({ status }),
        });
        return handleResponse<{ success: boolean; message: string }>(res);
      },
    },
    customerGroups: {
      list: async () => {
        const res = await fetch('/api/admin/customer-groups', { headers: getHeaders() });
        return handleResponse<{ success: boolean; groups: CustomerGroup[] }>(res);
      },
      create: async (data: Partial<CustomerGroup>) => {
        const res = await fetch('/api/admin/customer-groups', {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify(data),
        });
        return handleResponse<{ success: boolean; group: CustomerGroup }>(res);
      },
    },
    campaigns: {
      list: async () => {
        const res = await fetch('/api/admin/campaigns', { headers: getHeaders() });
        return handleResponse<{ success: boolean; campaigns: Campaign[] }>(res);
      },
      create: async (data: Partial<Campaign>) => {
        const res = await fetch('/api/admin/campaigns', {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify(data),
        });
        return handleResponse<{ success: boolean; campaign: Campaign }>(res);
      },
      update: async (id: string, data: Partial<Campaign>) => {
        const res = await fetch(`/api/admin/campaigns/${id}`, {
          method: 'PATCH',
          headers: getHeaders(),
          body: JSON.stringify(data),
        });
        return handleResponse<{ success: boolean; campaign: Campaign; message: string }>(res);
      },
      delete: async (id: string) => {
        const res = await fetch(`/api/admin/campaigns/${id}`, { method: 'DELETE', headers: getHeaders() });
        return handleResponse<{ success: boolean; message: string }>(res);
      },
    },
    shipping: {
      classes: async () => {
        const res = await fetch('/api/admin/shipping/classes', { headers: getHeaders() });
        return handleResponse<{ success: boolean; shippingClasses: ShippingClass[] }>(res);
      },
      createClass: async (data: Partial<ShippingClass>) => {
        const res = await fetch('/api/admin/shipping/classes', {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify(data),
        });
        return handleResponse<{ success: boolean; shippingClass: ShippingClass }>(res);
      },
      updateClass: async (id: string, data: Partial<ShippingClass>) => {
        const res = await fetch(`/api/admin/shipping/classes/${id}`, {
          method: 'PATCH',
          headers: getHeaders(),
          body: JSON.stringify(data),
        });
        return handleResponse<{ success: boolean; shippingClass: ShippingClass; message: string }>(res);
      },
      deleteClass: async (id: string) => {
        const res = await fetch(`/api/admin/shipping/classes/${id}`, { method: 'DELETE', headers: getHeaders() });
        return handleResponse<{ success: boolean; message: string }>(res);
      },
      zones: async () => {
        const res = await fetch('/api/admin/shipping/zones', { headers: getHeaders() });
        return handleResponse<{ success: boolean; zones: ShippingZone[] }>(res);
      },
      createZone: async (data: Partial<ShippingZone>) => {
        const res = await fetch('/api/admin/shipping/zones', {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify(data),
        });
        return handleResponse<{ success: boolean; zone: ShippingZone }>(res);
      },
      deleteZone: async (id: string) => {
        const res = await fetch(`/api/admin/shipping/zones/${id}`, { method: 'DELETE', headers: getHeaders() });
        return handleResponse<{ success: boolean; message: string }>(res);
      },
    },
    payments: {
      transactions: async () => {
        const res = await fetch('/api/admin/payments/transactions', { headers: getHeaders() });
        return handleResponse<{ success: boolean; transactions: PaymentTransaction[] }>(res);
      },
    },
    taxes: {
      list: async () => {
        const res = await fetch('/api/admin/taxes', { headers: getHeaders() });
        return handleResponse<{ success: boolean; taxRates: TaxRate[] }>(res);
      },
      create: async (data: Partial<TaxRate>) => {
        const res = await fetch('/api/admin/taxes', {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify(data),
        });
        return handleResponse<{ success: boolean; taxRate: TaxRate }>(res);
      },
      update: async (id: string, data: Partial<TaxRate>) => {
        const res = await fetch(`/api/admin/taxes/${id}`, {
          method: 'PATCH',
          headers: getHeaders(),
          body: JSON.stringify(data),
        });
        return handleResponse<{ success: boolean; taxRate: TaxRate; message: string }>(res);
      },
      delete: async (id: string) => {
        const res = await fetch(`/api/admin/taxes/${id}`, { method: 'DELETE', headers: getHeaders() });
        return handleResponse<{ success: boolean; message: string }>(res);
      },
    },
    pages: {
      list: async () => {
        const res = await fetch('/api/admin/pages', { headers: getHeaders() });
        return handleResponse<{ success: boolean; pages: CMSPage[] }>(res);
      },
      create: async (data: Partial<CMSPage>) => {
        const res = await fetch('/api/admin/pages', {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify(data),
        });
        return handleResponse<{ success: boolean; page: CMSPage }>(res);
      },
      delete: async (id: string) => {
        const res = await fetch(`/api/admin/pages/${id}`, { method: 'DELETE', headers: getHeaders() });
        return handleResponse<{ success: boolean; message: string }>(res);
      },
    },
    blog: {
      list: async () => {
        const res = await fetch('/api/admin/blog', { headers: getHeaders() });
        return handleResponse<{ success: boolean; posts: BlogPost[] }>(res);
      },
      create: async (data: Partial<BlogPost>) => {
        const res = await fetch('/api/admin/blog', {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify(data),
        });
        return handleResponse<{ success: boolean; post: BlogPost }>(res);
      },
      delete: async (id: string) => {
        const res = await fetch(`/api/admin/blog/${id}`, { method: 'DELETE', headers: getHeaders() });
        return handleResponse<{ success: boolean; message: string }>(res);
      },
    },
    media: {
      list: async () => {
        const res = await fetch('/api/admin/media', { headers: getHeaders() });
        return handleResponse<{ success: boolean; items: MediaItem[] }>(res);
      },
      create: async (data: Partial<MediaItem>) => {
        const res = await fetch('/api/admin/media', {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify(data),
        });
        return handleResponse<{ success: boolean; item: MediaItem }>(res);
      },
      delete: async (id: string) => {
        const res = await fetch(`/api/admin/media/${id}`, { method: 'DELETE', headers: getHeaders() });
        return handleResponse<{ success: boolean; message: string }>(res);
      },
    },
    roles: {
      list: async () => {
        const res = await fetch('/api/admin/roles', { headers: getHeaders() });
        return handleResponse<{ success: boolean; roles: AdminRole[] }>(res);
      },
      create: async (data: Partial<AdminRole>) => {
        const res = await fetch('/api/admin/roles', {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify(data),
        });
        return handleResponse<{ success: boolean; role: AdminRole }>(res);
      },
    },
    auditLogs: {
      list: async () => {
        const res = await fetch('/api/admin/audit-logs', { headers: getHeaders() });
        return handleResponse<{ success: boolean; logs: AuditLog[] }>(res);
      },
    },
    webhooks: {
      list: async () => {
        const res = await fetch('/api/admin/webhooks', { headers: getHeaders() });
        return handleResponse<{ success: boolean; webhooks: Webhook[] }>(res);
      },
      create: async (data: Partial<Webhook>) => {
        const res = await fetch('/api/admin/webhooks', {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify(data),
        });
        return handleResponse<{ success: boolean; webhook: Webhook }>(res);
      },
      delete: async (id: string) => {
        const res = await fetch(`/api/admin/webhooks/${id}`, { method: 'DELETE', headers: getHeaders() });
        return handleResponse<{ success: boolean; message: string }>(res);
      },
      ping: async (id: string) => {
        const res = await fetch(`/api/admin/webhooks/${id}/ping`, { method: 'POST', headers: getHeaders() });
        return handleResponse<{ success: boolean; message: string }>(res);
      },
    },
    settings: {
      get: async () => {
        const res = await fetch('/api/admin/settings', { headers: getHeaders() });
        return handleResponse<{ success: boolean; settings: StoreSettings }>(res);
      },
      update: async (data: Partial<StoreSettings>) => {
        const res = await fetch('/api/admin/settings', {
          method: 'PUT',
          headers: getHeaders(),
          body: JSON.stringify(data),
        });
        return handleResponse<{ success: boolean; message: string }>(res);
      },
    },
    notifications: {
      list: async () => {
        const res = await fetch('/api/admin/notifications', { headers: getHeaders() });
        return handleResponse<{ success: boolean; notifications: AdminNotification[] }>(res);
      },
      markRead: async (id: string) => {
        const res = await fetch(`/api/admin/notifications/${id}/read`, { method: 'PATCH', headers: getHeaders() });
        return handleResponse<{ success: boolean; message: string }>(res);
      },
      dismiss: async (id: string) => {
        const res = await fetch(`/api/admin/notifications/${id}`, { method: 'DELETE', headers: getHeaders() });
        return handleResponse<{ success: boolean; message: string }>(res);
      },
      markAllRead: async () => {
        const res = await fetch('/api/admin/notifications/read-all', { method: 'POST', headers: getHeaders() });
        return handleResponse<{ success: boolean; message: string }>(res);
      },
      triggerTest: async (type: 'order' | 'low_stock' | 'out_of_stock', stock: number = 2) => {
        const res = await fetch('/api/admin/notifications/trigger-test', {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify({ type, stock }),
        });
        return handleResponse<{ success: boolean; message: string; notification: AdminNotification }>(res);
      },
      realtimeStatus: async () => {
        const res = await fetch('/api/admin/notifications/realtime-status', { headers: getHeaders() });
        return handleResponse<{ success: boolean; activeClients: number; status: string }>(res);
      },
    },
    system: {
      status: async () => {
        const res = await fetch('/api/admin/system/status', { headers: getHeaders() });
        return handleResponse<{ success: boolean; status: any }>(res);
      },
      cacheClear: async () => {
        const res = await fetch('/api/admin/system/cache-clear', { method: 'POST', headers: getHeaders() });
        return handleResponse<{ success: boolean; message: string }>(res);
      },
      backup: async () => {
        const res = await fetch('/api/admin/system/backup', { method: 'POST', headers: getHeaders() });
        return handleResponse<{ success: boolean; message: string }>(res);
      },
    },
    search: async (q: string) => {
      const res = await fetch(`/api/admin/search?q=${encodeURIComponent(q)}`, { headers: getHeaders() });
      return handleResponse<{ success: boolean; results: any[] }>(res);
    },
  },
};
