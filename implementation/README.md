# NovaStore — Full-Stack E-Commerce Engine & Visual Homepage Builder

NovaStore is a modern full-stack enterprise e-commerce platform featuring a decoupled REST API backend, MongoDB document storage, and an interactive **Visual Drag-and-Drop Homepage Builder**.

---

## Key Features

### 🛒 Customer-Facing Storefront
- **Dynamic Homepage Renderer**: Driven entirely by MongoDB layout documents. Renders Hero, Product Grids, Carousels, Category Grids, Banners, Flash Sales with countdown timers, Testimonials, and FAQs.
- **Product Catalog**: Faceted sidebar filtering by category, brand, price slider, and sorting (Newest, Popular, Highest Rated, Price Low-High).
- **Product Detail**: High-res image gallery with zoom, rating breakdowns, specifications table, and product-specific FAQs.
- **Variable Product Selector**: Real-time attribute swatch selection (Color, Size) with dynamic price, SKU, and live stock updates.
- **Framer Motion Add-to-Cart Animation**: Polished flying thumbnail particle that moves towards the cart icon with a subtle pulse/bounce.
- **Cart Drawer & Page**: Real-time calculations for subtotal, coupon discounts, tax, and free shipping progress bar.
- **Multi-Step Checkout**: Contact, shipping address, shipping methods, simulated Stripe card payment, and order summary.
- **Order Tracking**: Fulfillment timeline with status badges and celebratory confetti.
- **Customer Dashboard**: Order history, saved wishlist with move-to-cart, and profile details.

### 🎨 Visual Homepage Builder (Admin Feature)
- Accessible at `/admin/homepage`.
- **Left Block Library**: Hero, Product Grid, Product Carousel, Category Grid, Promotional Banner, Flash Sale Countdown, Testimonials, FAQ Accordion, Newsletter.
- **Center Canvas**: Live rendered storefront canvas with `@dnd-kit` drag handles, duplicate, delete, and device viewports (Desktop 100%, Tablet 768px, Mobile 375px).
- **Right Inspector**: Real-time configuration of titles, CTAs, product data queries (`best_selling`, `latest`, `featured`, `on_sale`, or manual product selector with drag-reorder), background colors, paddings, and Framer Motion entrance animations.
- **Draft & Publish Engine**: Save working drafts, preview mode, publish live to production, and full revision version history with one-click restore.

### ⚙️ Admin Command Center
- **Dashboard**: Revenue metrics, average order value, active customer counts, 7-day sales trend chart, and top 5 products.
- **Catalog Manager**: Create & edit simple and variable products, manage reusable attributes, and run the **Automatic Cartesian Variant Generator**.
- **Inventory Ledger**: Real-time stock counts, low stock alerts, and atomic transaction audit logs.
- **Order Fulfillment**: Track order status (`CONFIRMED` → `PROCESSING` → `SHIPPED` → `DELIVERED`), inspect item snapshots, and process refunds with automatic inventory restocking.
- **Coupons**: Percentage and fixed dollar discount codes with min-order rules.

---

## Quick Start & Credentials

### Pre-Seeded Accounts
- **Super Admin Account**: `admin@novastore.com` / `admin123`
- **Customer Account**: `customer@novastore.com` / `customer123`
- **Quick Role Switcher**: Click the "Admin" or "Customer" pill in the top navigation bar to instantaneously switch roles for testing!

### Running in Development
```bash
npm run dev
# Starts full-stack Express server + Vite middleware on http://0.0.0.0:3000
```

### Production Build & Run
```bash
npm run build
npm start
```

### Docker Deployment
```bash
docker-compose up --build
```
