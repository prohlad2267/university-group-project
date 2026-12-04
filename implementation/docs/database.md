# MongoDB Database Design & Collections

## MongoDB Schema Model
NovaStore uses document-oriented design patterns with targeted referencing and snapshot embedding.

### Collections & Access Patterns

1. **`users`**
   - User profiles, roles (`SUPER_ADMIN`, `ADMIN`, `MANAGER`, `STAFF`, `CUSTOMER`), hashed passwords (bcrypt), granular permissions, and embedded shipping addresses.

2. **`products`**
   - Catalog documents storing SKU, prices, inventory status, descriptions, specifications, FAQs, images, and category/brand links.

3. **`productVariants`**
   - Child collection for variable product combinations. Stores individual SKU, price, sale price, stock, image, barcode, and attributes dictionary (`{ Color: "Black", Size: "M" }`).

4. **`carts`**
   - Guest and logged-in user cart sessions. Stores items array, applied coupon, and expiry.

5. **`orders`**
   - Stores immutable snapshots of items (name, variant, price, quantity, sku) at the exact moment of checkout. Maintains payment status, shipping carrier, tracking codes, and status timeline array.

6. **`inventoryTransactions`**
   - Full ledger of stock changes (`STOCK_IN`, `SALE`, `RETURN`, `DAMAGE`, `ADJUSTMENT`) with previous and new stock quantities.

7. **`coupons`**
   - Discount vouchers with rule validations (`percentage`, `fixed`, `free_shipping`, min order amount, max discount, usage limits).

8. **`reviews`**
   - Customer feedback with 1-5 ratings, comments, verified buyer badge, and helpful votes.

9. **`homepageLayouts` & `homepageVersions`**
   - Draft and published documents containing the hierarchical sections array for storefront dynamic rendering.
