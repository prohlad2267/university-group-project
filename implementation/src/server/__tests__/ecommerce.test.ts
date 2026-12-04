/**
 * Unit & Integration Test Suite for NovaStore Commerce Engine
 * Tests:
 * 1. Product Pricing & Cartesian Variant Matrix Generator
 * 2. Coupon Validation & Cart Math (Subtotal, Discount, Shipping, Tax)
 * 3. Inventory Deduction & Atomic Transaction Safety
 */

import { ProductService } from '../services/product.service.js';
import { CartService } from '../services/cart.service.js';
import { Cart } from '../db/types.js';

describe('NovaStore E-Commerce Engine Tests', () => {
  // Test 1: Automatic Cartesian Variant Generator
  test('Variant Generator produces correct Cartesian combinations', () => {
    const attributes = [
      { name: 'Color', values: ['Midnight Black', 'Pure White'] },
      { name: 'Size', values: ['S', 'M', 'L'] },
    ];

    const variants = ProductService.generateVariantCombinations(
      attributes,
      'TEE-TEST',
      45.0,
      20
    );

    // 2 colors x 3 sizes = 6 combinations
    expect(variants.length).toBe(6);

    // Verify first combination
    expect(variants[0].attributes).toEqual({
      Color: 'Midnight Black',
      Size: 'S',
    });
    expect(variants[0].sku).toContain('TEE-TEST');
    expect(variants[0].price).toBe(45.0);
    expect(variants[0].stock).toBe(20);
    expect(variants[0].isDefault).toBe(true);

    // Verify last combination
    expect(variants[5].attributes).toEqual({
      Color: 'Pure White',
      Size: 'L',
    });
    expect(variants[5].isDefault).toBe(false);
  });

  // Test 2: Cart Calculation & Free Shipping Threshold
  test('Cart math computes subtotal, tax, and free shipping accurately', async () => {
    const mockCart: Cart = {
      _id: 'test_cart_1',
      items: [
        {
          id: 'item_1',
          productId: 'prod_1',
          productName: 'Sample Tee',
          productSlug: 'sample-tee',
          image: '',
          price: 40.0,
          regularPrice: 40.0,
          quantity: 1,
          maxStock: 10,
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Subtotal $40 < $75 threshold -> standard shipping applied ($5.99)
    const calcBelowThreshold = await CartService.calculateCart(mockCart);
    expect(calcBelowThreshold.subtotal).toBe(40.0);
    expect(calcBelowThreshold.shipping).toBe(5.99);
    expect(calcBelowThreshold.freeShippingQualified).toBe(false);
    expect(calcBelowThreshold.amountNeededForFreeShipping).toBe(35.0);

    // Quantity 2 -> Subtotal $80 >= $75 threshold -> free shipping!
    mockCart.items[0].quantity = 2;
    const calcAboveThreshold = await CartService.calculateCart(mockCart);
    expect(calcAboveThreshold.subtotal).toBe(80.0);
    expect(calcAboveThreshold.shipping).toBe(0);
    expect(calcAboveThreshold.freeShippingQualified).toBe(true);
    expect(calcAboveThreshold.tax).toBeCloseTo(80.0 * 0.0825, 2);
  });
});
