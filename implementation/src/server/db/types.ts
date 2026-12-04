export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'MANAGER' | 'STAFF' | 'CUSTOMER';

export interface User {
  _id: string;
  email: string;
  passwordHash: string;
  name: string;
  role: UserRole;
  permissions: string[];
  avatar?: string;
  phone?: string;
  addresses?: Address[];
  createdAt: string;
  updatedAt: string;
}

export interface Address {
  _id?: string;
  firstName: string;
  lastName: string;
  street: string;
  apartment?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
  isDefault?: boolean;
}

export type ProductType = 'simple' | 'variable' | 'grouped' | 'external' | 'virtual' | 'downloadable' | 'subscription';
export type ProductStatus = 'DRAFT' | 'PUBLISHED' | 'SCHEDULED' | 'ARCHIVED';
export type ProductVisibility = 'visible' | 'catalog' | 'search' | 'hidden';
export type StockStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'ON_BACKORDER' | 'PRE_ORDER';
export type BackorderMode = 'no' | 'notify' | 'yes';

export interface AttributeDefinition {
  _id: string;
  name: string;
  slug: string;
  type: 'select' | 'color' | 'button';
  values: { id: string; name: string; value: string }[];
  isVariantGenerator: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductAttributeSelection {
  name: string;
  values: string[];
  isVariantGenerator: boolean;
}

export interface ProductVariant {
  _id: string;
  productId: string;
  sku: string;
  title: string;
  attributes: Record<string, string>; // e.g. { "Color": "Black", "Size": "M" }
  price: number;
  salePrice?: number;
  costPrice?: number;
  stock: number;
  weight?: number;
  dimensions?: { length: number; width: number; height: number };
  image?: string;
  barcode?: string;
  isDefault?: boolean;
  enabled?: boolean;
  shippingClass?: string;
  taxClass?: string;
  description?: string;
  backorders?: BackorderMode;
  stockStatus?: StockStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ProductSpecificationGroup {
  groupName: string;
  specs: { key: string; value: string }[];
}

export interface ProductFAQItem {
  id?: string;
  question: string;
  answer: string;
  sortOrder?: number;
  published?: boolean;
}

export interface ProductBadgeItem {
  text: string;
  type: 'new' | 'sale' | 'bestseller' | 'featured' | 'trending' | 'limited' | 'preorder' | 'custom';
  startDate?: string;
  endDate?: string;
}

export interface ProductCustomizationOption {
  id: string;
  label: string;
  type: 'text' | 'dropdown' | 'checkbox' | 'radio' | 'file';
  required?: boolean;
  options?: string[];
  additionalPrice?: number;
  maxLength?: number;
}

export interface ProductActivityLog {
  _id: string;
  productId: string;
  productName: string;
  user: string;
  action: string;
  previousValue?: any;
  newValue?: any;
  timestamp: string;
}

export interface Product {
  _id: string;
  name: string;
  slug: string;
  type: ProductType;
  isVirtual?: boolean;
  isDownloadable?: boolean;
  sku: string;
  barcode?: string;
  gtin?: string;
  upc?: string;
  ean?: string;
  mpn?: string;
  shortDescription: string;
  description: string; // Rich HTML
  brand: string;
  category: string;
  categories?: string[];
  subCategory?: string;
  tags: string[];
  regularPrice: number;
  salePrice?: number;
  costPrice?: number;
  msrp?: number; // Compare-at / MSRP
  saleStartDate?: string;
  saleEndDate?: string;
  taxable?: boolean;
  taxClass: string;
  inventory: {
    stock: number;
    lowStockThreshold: number;
    status: StockStatus;
    trackInventory: boolean;
    reservedQuantity?: number;
    backorders?: BackorderMode;
    soldIndividually?: boolean;
  };
  images: string[];
  videoUrl?: string;
  attributes: ProductAttributeSelection[];
  specifications: { key: string; value: string }[];
  specificationsGrouped?: ProductSpecificationGroup[];
  faqs: ProductFAQItem[];
  shipping: {
    weight: number;
    dimensions: { length: number; width: number; height: number };
    shippingClass?: string;
    shippingClasses?: string[];
    freeShippingEligible?: boolean;
  };
  seo: {
    title: string;
    metaDescription: string;
    focusKeyword?: string;
    canonicalUrl?: string;
    ogTitle?: string;
    ogDescription?: string;
    ogImage?: string;
    noIndex?: boolean;
  };
  isFeatured: boolean;
  status: ProductStatus;
  visibility?: ProductVisibility;
  publishedAt?: string;
  scheduledPublishDate?: string;
  ratings: {
    average: number;
    count: number;
  };
  externalProduct?: {
    externalUrl: string;
    buttonText: string;
  };
  downloadableProduct?: {
    files: { id: string; name: string; url: string }[];
    downloadLimit?: number;
    downloadExpiryDays?: number;
  };
  groupedProductIds?: string[];
  bundles?: {
    productId: string;
    quantity: number;
    optional?: boolean;
  }[];
  linkedProducts?: {
    upsellIds?: string[];
    crossSellIds?: string[];
    frequentlyBoughtTogetherIds?: string[];
    relatedStrategy?: 'auto' | 'manual';
    manualRelatedIds?: string[];
  };
  badges?: ProductBadgeItem[];
  subscription?: {
    subscriptionPrice: number;
    billingInterval: 'day' | 'week' | 'month' | 'year';
    trialPeriodDays?: number;
    duration?: string;
  };
  quantityRules?: {
    min: number;
    max?: number;
    step?: number;
  };
  preorder?: {
    enabled: boolean;
    releaseDate?: string;
    message?: string;
    allowPrepay?: boolean;
    maxQuantity?: number;
  };
  warranty?: {
    hasWarranty: boolean;
    duration?: string;
    policy?: string;
    returnable?: boolean;
    returnWindowDays?: number;
    returnConditions?: string;
  };
  customizations?: ProductCustomizationOption[];
  reviewSettings?: {
    allowReviews: boolean;
    allowRatings: boolean;
    requireVerifiedPurchase?: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  parentId?: string;
  featured?: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface Brand {
  _id: string;
  name: string;
  slug: string;
  logo?: string;
  description?: string;
  featured?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  id: string; // unique item line id
  productId: string;
  variantId?: string;
  productName: string;
  productSlug: string;
  variantTitle?: string;
  image: string;
  price: number;
  regularPrice: number;
  quantity: number;
  attributes?: Record<string, string>;
  maxStock: number;
}

export interface Cart {
  _id: string;
  userId?: string;
  guestId?: string;
  items: CartItem[];
  couponCode?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Wishlist {
  _id: string;
  userId: string;
  productIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  _id: string;
  code: string;
  description: string;
  type: 'percentage' | 'fixed' | 'free_shipping';
  value: number; // e.g. 15 for 15% or 20 for $20
  minOrderAmount: number;
  maxDiscountAmount?: number;
  usageLimit: number;
  usedCount: number;
  expiresAt?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'PACKED'
  | 'SHIPPED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'RETURN_REQUESTED'
  | 'RETURNED'
  | 'REFUNDED';

export type PaymentStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'PAID'
  | 'FAILED'
  | 'CANCELLED'
  | 'REFUNDED'
  | 'PARTIALLY_REFUNDED';

export interface OrderItemSnapshot {
  productId: string;
  variantId?: string;
  name: string;
  sku: string;
  variantTitle?: string;
  image: string;
  price: number;
  quantity: number;
  total: number;
}

export interface ShippingMethod {
  id: string;
  name: string;
  carrier: string;
  price: number;
  estimatedDays: string;
}

export interface Order {
  _id: string;
  orderNumber: string;
  userId?: string;
  customer: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  };
  items: OrderItemSnapshot[];
  shippingAddress: Address;
  billingAddress: Address;
  shippingMethod: ShippingMethod;
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  couponCode?: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  paymentDetails?: {
    transactionId?: string;
    cardLast4?: string;
    brand?: string;
  };
  trackingNumber?: string;
  carrier?: string;
  notes?: string;
  timeline: {
    status: OrderStatus;
    timestamp: string;
    note?: string;
  }[];
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  _id: string;
  productId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  rating: number; // 1 - 5
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  images: string[];
  helpfulCount: number;
  status: 'APPROVED' | 'PENDING' | 'REJECTED';
  createdAt: string;
  updatedAt: string;
}

export interface InventoryTransaction {
  _id: string;
  productId: string;
  variantId?: string;
  productName: string;
  sku: string;
  type: 'STOCK_IN' | 'SALE' | 'RETURN' | 'DAMAGE' | 'ADJUSTMENT';
  quantityDelta: number; // positive or negative
  previousStock: number;
  newStock: number;
  orderId?: string;
  reason?: string;
  createdAt: string;
}

// Visual Homepage Builder Types
export type SectionType =
  | 'hero'
  | 'productGrid'
  | 'productCarousel'
  | 'categoryGrid'
  | 'categoryCarousel'
  | 'banner'
  | 'flashSale'
  | 'brandGrid'
  | 'testimonials'
  | 'faq'
  | 'newsletter'
  | 'richText'
  | 'spacer';

export interface HomepageSectionSettings {
  // General / layout
  title?: string;
  subtitle?: string;
  badge?: string;
  align?: 'left' | 'center' | 'right';
  containerSize?: 'full' | 'container' | 'narrow';
  paddingTop?: number;
  paddingBottom?: number;
  backgroundColor?: string;
  textColor?: string;
  backgroundImage?: string;
  overlayOpacity?: number;

  // Animation
  animation?: 'none' | 'fade' | 'fade-up' | 'fade-down' | 'fade-left' | 'fade-right' | 'zoom' | 'slide';
  animationDuration?: number;
  animationDelay?: number;

  // Visibility
  hideOnMobile?: boolean;
  hideOnDesktop?: boolean;

  // Block specific
  // Hero
  ctaText?: string;
  ctaLink?: string;
  secondaryCtaText?: string;
  secondaryCtaLink?: string;
  height?: 'medium' | 'large' | 'fullscreen';

  // Product Grid & Carousel
  productSource?: 'featured' | 'best_selling' | 'latest' | 'on_sale' | 'category' | 'manual';
  categoryFilter?: string;
  manualProductIds?: string[];
  limit?: number;
  columns?: 2 | 3 | 4 | 5 | 6;

  // Carousel
  autoplay?: boolean;
  autoplaySpeed?: number;
  showArrows?: boolean;
  showDots?: boolean;

  // Banner
  bannerLayout?: 'simple' | 'split' | 'card';
  buttonStyle?: 'primary' | 'secondary' | 'outline' | 'dark';

  // Flash Sale
  saleEndTime?: string;
  saleDiscountLabel?: string;

  // Testimonials / FAQs / Categories
  items?: any[];
  contentHtml?: string;
}

export interface HomepageSection {
  id: string;
  type: SectionType;
  name: string;
  enabled: boolean;
  settings: HomepageSectionSettings;
}

export interface HomepageLayout {
  _id: string;
  status: 'published' | 'draft';
  version: number;
  title: string;
  sections: HomepageSection[];
  publishedAt?: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface HomepageVersion {
  _id: string;
  version: number;
  name: string;
  sections: HomepageSection[];
  createdAt: string;
  createdBy: string;
}

// Enterprise Admin Models

export interface CustomerGroup {
  _id: string;
  name: string;
  slug: string;
  description: string;
  discountPercentage?: number;
  color: string;
  memberCount: number;
  createdAt: string;
}

export interface Campaign {
  _id: string;
  title: string;
  type: 'discount' | 'flash_sale' | 'bundle' | 'newsletter' | 'loyalty';
  status: 'active' | 'scheduled' | 'expired' | 'draft';
  discountValue: number;
  discountType: 'percentage' | 'fixed';
  bannerText: string;
  thumbnailImage?: string;
  displayDurationSeconds?: number;
  countdownEnd?: string;
  actionUrl?: string;
  buttonText?: string;
  startDate: string;
  endDate: string;
  targetCategory?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ShippingClass {
  _id: string;
  name: string;
  slug: string;
  cost: number;
  freeThreshold?: number;
  estimatedDays: string;
  description?: string;
  isDefault?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CurrencyItem {
  code: string;
  symbol: string;
  name: string;
  position: 'before' | 'after';
  isDefault?: boolean;
}

export interface ShippingZone {
  _id: string;
  name: string;
  countries: string[];
  rates: {
    id: string;
    name: string;
    rateType: 'flat' | 'weight' | 'free_threshold';
    cost: number;
    threshold?: number;
    carrier: string;
    estimatedDays: string;
  }[];
  enabled: boolean;
}

export interface PaymentTransaction {
  _id: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  gateway: 'stripe' | 'paypal' | 'cod' | 'bank_transfer';
  amount: number;
  currency: string;
  status: 'SUCCEEDED' | 'PENDING' | 'FAILED' | 'REFUNDED';
  referenceId: string;
  failureReason?: string;
  createdAt: string;
}

export interface TaxRate {
  _id: string;
  name: string;
  country: string;
  state?: string;
  ratePercent: number;
  taxClass: 'standard' | 'reduced' | 'zero';
  isCompound: boolean;
  priority: number;
}

export interface CMSPage {
  _id: string;
  title: string;
  slug: string;
  content: string;
  metaTitle?: string;
  metaDescription?: string;
  status: 'published' | 'draft';
  updatedAt: string;
}

export interface BlogPost {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImage: string;
  author: string;
  category: string;
  tags: string[];
  status: 'published' | 'draft';
  readTime: string;
  publishedAt: string;
}

export interface MediaItem {
  _id: string;
  filename: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  folder: string;
  altText: string;
  createdAt: string;
}

export interface AdminRole {
  _id: string;
  name: string;
  description: string;
  permissions: string[];
  userCount: number;
}

export interface AdminNotification {
  _id: string;
  title: string;
  message: string;
  type: 'order' | 'stock' | 'review' | 'system' | 'customer';
  read: boolean;
  actionUrl?: string;
  createdAt: string;
}

export interface AuditLog {
  _id: string;
  user: string;
  userRole: string;
  action: string;
  resource: string;
  details: string;
  ipAddress: string;
  timestamp: string;
}

export interface Webhook {
  _id: string;
  name: string;
  targetUrl: string;
  events: string[];
  secretKey: string;
  isActive: boolean;
  deliveryCount: number;
  lastDeliveredAt?: string;
  lastStatus?: '200 OK' | '500 Error' | 'Timeout';
}

export interface StoreSettings {
  _id: string;
  storeName: string;
  storeEmail: string;
  supportPhone: string;
  currencyCode: string;
  currencySymbol: string;
  currencies?: CurrencyItem[];
  timezone: string;
  orderNumberPrefix: string;
  enableGuestCheckout: boolean;
  taxIncludedInPrices: boolean;
  defaultTaxRate?: number;
  freeShippingThreshold: number;
  maintenanceMode: boolean;
  socialLinks: {
    twitter?: string;
    instagram?: string;
    facebook?: string;
    github?: string;
  };
}
