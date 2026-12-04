import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { CartCalculationResult, api } from '../api.js';

interface FlyItem {
  id: string;
  image: string;
  startX: number;
  startY: number;
}

interface CartContextType {
  cart: CartCalculationResult | null;
  loading: boolean;
  isCartDrawerOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (productId: string, variantId?: string, quantity?: number, event?: React.MouseEvent) => Promise<void>;
  updateQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  applyCoupon: (code: string) => Promise<string>;
  removeCoupon: () => Promise<void>;
  totalItemsCount: number;
  cartIconBouncing: boolean;
  flyItems: FlyItem[];
  cartToast: string | null;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartCalculationResult | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState<boolean>(false);
  const [cartIconBouncing, setCartIconBouncing] = useState<boolean>(false);
  const [flyItems, setFlyItems] = useState<FlyItem[]>([]);
  const [cartToast, setCartToast] = useState<string | null>(null);

  const fetchCart = useCallback(async () => {
    try {
      const res = await api.cart.get();
      setCart(res.cart);
    } catch (err) {
      console.warn('Error fetching cart:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const triggerFlyAnimation = (image: string, event?: React.MouseEvent) => {
    let startX = window.innerWidth / 2;
    let startY = window.innerHeight / 2;

    if (event) {
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
      startX = rect.left + rect.width / 2;
      startY = rect.top + rect.height / 2;
    }

    const flyId = 'fly_' + Math.random().toString(36).substring(2, 9);
    setFlyItems(prev => [...prev, { id: flyId, image, startX, startY }]);

    // Trigger bounce on cart icon when animation lands
    setTimeout(() => {
      setCartIconBouncing(true);
      setTimeout(() => setCartIconBouncing(false), 600);
      setFlyItems(prev => prev.filter(item => item.id !== flyId));
    }, 750);
  };

  const addToCart = async (
    productId: string,
    variantId?: string,
    quantity = 1,
    event?: React.MouseEvent
  ) => {
    try {
      const res = await api.cart.addItem(productId, variantId, quantity);
      setCart(res.cart);

      // Find item image for flying animation
      const addedItem = res.cart.items.find(
        i => i.productId === productId && (variantId ? i.variantId === variantId : true)
      );
      if (addedItem?.image) {
        triggerFlyAnimation(addedItem.image, event);
      }

      setCartToast(`Added ${quantity > 1 ? quantity + ' items' : 'item'} to cart`);
      setTimeout(() => setCartToast(null), 3000);
    } catch (err: any) {
      setCartToast(err.message || 'Failed to add item to cart');
      setTimeout(() => setCartToast(null), 3500);
      throw err;
    }
  };

  const updateQuantity = async (itemId: string, quantity: number) => {
    try {
      const res = await api.cart.updateQuantity(itemId, quantity);
      setCart(res.cart);
    } catch (err: any) {
      console.error('Update quantity failed', err);
    }
  };

  const removeItem = async (itemId: string) => {
    try {
      const res = await api.cart.removeItem(itemId);
      setCart(res.cart);
    } catch (err: any) {
      console.error('Remove item failed', err);
    }
  };

  const applyCoupon = async (code: string): Promise<string> => {
    const res = await api.cart.applyCoupon(code);
    setCart(res.cart);
    return res.message;
  };

  const removeCoupon = async () => {
    const res = await api.cart.removeCoupon();
    setCart(res.cart);
  };

  const totalItemsCount = cart?.items.reduce((sum, item) => sum + item.quantity, 0) || 0;

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        isCartDrawerOpen,
        openCart: () => setIsCartDrawerOpen(true),
        closeCart: () => setIsCartDrawerOpen(false),
        addToCart,
        updateQuantity,
        removeItem,
        applyCoupon,
        removeCoupon,
        totalItemsCount,
        cartIconBouncing,
        flyItems,
        cartToast,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
};
