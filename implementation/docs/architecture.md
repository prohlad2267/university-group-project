# NovaStore Architecture Specification

## 1. System Overview
NovaStore is an enterprise-grade full-stack e-commerce system architected with a decoupled REST API backend and a responsive, dynamic customer storefront powered by a Visual Drag-and-Drop Homepage Builder.

```
┌─────────────────────────────────────────────────────────────┐
│                 Client Layer (React / Vite)                 │
│  - Customer Storefront & Dynamic Homepage Renderer          │
│  - Product Detail with Interactive Variant Matrix Selector  │
│  - Cart Drawer with Framer Motion Fly-to-Cart Animation     │
│  - Multi-Step Checkout & Confetti Confirmation              │
│  - Full-Screen Visual Drag-and-Drop Homepage Builder        │
│  - Admin Dashboard & Inventory / Order Command Center       │
└──────────────────────────────┬──────────────────────────────┘
                               │ HTTP / REST / JSON
┌──────────────────────────────▼──────────────────────────────┐
│             Server & API Layer (Node.js / Express)          │
│  - JWT & Refresh Token Authentication Middleware            │
│  - Role-Based Access Control (RBAC: Super Admin, Admin,...) │
│  - Cart Math Engine (Subtotal, Coupons, Tax, Free Shipping) │
│  - Atomic Order Checkout & Inventory Rollback               │
│  - Dynamic Homepage Resolver & Version History Engine       │
└──────────────────────────────┬──────────────────────────────┘
                               │ Mongoose / MongoDB Query Protocol
┌──────────────────────────────▼──────────────────────────────┐
│                    MongoDB Document Store                   │
│  - users, products, productVariants, categories, brands     │
│  - carts, orders, inventoryTransactions, coupons, reviews   │
│  - homepageLayouts, homepageVersions, auditLogs             │
└─────────────────────────────────────────────────────────────┘
```

## 2. Core Subsystems

### 2.1 Visual Homepage Builder Subsystem
The storefront homepage is **100% data-driven**. No layout sections are hardcoded in React.
- Admin opens `/admin/homepage`
- Sections can be reordered via `@dnd-kit/sortable`
- Inspector configures data sources: Best Sellers, Newest, Category filters, or Manual selection with drag order
- Changes are saved to `homepageLayouts` collection with draft / published separation and immutable version snapshots in `homepageVersions`.

### 2.2 Product & Variant Matrix Subsystem
- **Simple Products**: Single SKU, price, and stock.
- **Variable Products**: Cartesian product matrix generator (`Color` x `Size` -> 12 unique combinations). Each variant has individual SKU, price, sale price, stock, and barcode.
- Real-time inventory tracking: variant inventory changes atomically update the parent product total stock and status flags (`IN_STOCK`, `LOW_STOCK`, `OUT_OF_STOCK`).

### 2.3 Cart & Checkout Subsystem
- Server-authoritative: client-provided prices are never trusted.
- Coupons validated against minimum spend, expiry date, and maximum discount limits.
- Atomic checkout transaction ensures orders are created and warehouse stocks are deducted synchronously without race conditions or overselling.
