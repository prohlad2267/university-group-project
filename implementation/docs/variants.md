# Automatic Variant Generation & Product Subsystem

## Cartesian Product Combination Generation
When an admin creates a variable product (e.g. T-Shirt or Sneakers) with multiple attributes:
- Attribute 1: `Color` = `[Midnight Black, Pure White, Deep Navy]` (3 items)
- Attribute 2: `Size` = `[S, M, L, XL]` (4 items)

The variant matrix generator executes a Cartesian Product algorithm:
$$3 \times 4 = 12 \text{ unique combinations}$$

Each combination receives:
- Formatted SKU: `TEE-MID-S`, `TEE-MID-M`, `TEE-PUR-S`, etc.
- Default price inherited from product base price
- Dedicated inventory quantity tracking
- Unique barcode
- Default variant selection flag

## Real-Time Storefront Synchronization
On the customer storefront (`/product/:slug`), when a buyer clicks "Pure White" and "L", the component calculates matching attributes from the preloaded variants array. It instantaneously updates:
- Selected variant SKU
- Price & sale discount
- Live stock status (In Stock vs Low Stock vs Out of Stock)
- Selected high-res product photo
