import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product } from '../../server/db/types.js';
import { api } from '../api.js';
import { useAuth } from './AuthContext.js';

interface WishlistContextType {
  productIds: string[];
  products: Product[];
  loading: boolean;
  toggleWishlist: (productId: string) => Promise<boolean>;
  isInWishlist: (productId: string) => boolean;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export const WishlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [productIds, setProductIds] = useState<string[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    if (user) {
      setLoading(true);
      api.wishlist
        .get()
        .then(res => {
          setProductIds(res.productIds || []);
          setProducts(res.products || []);
        })
        .catch(err => console.warn('Wishlist load error:', err))
        .finally(() => setLoading(false));
    } else {
      setProductIds([]);
      setProducts([]);
    }
  }, [user]);

  const toggleWishlist = async (productId: string): Promise<boolean> => {
    if (!user) {
      alert('Please sign in to save items to your wishlist.');
      return false;
    }
    const res = await api.wishlist.toggle(productId);
    setProductIds(res.productIds);
    return res.inWishlist;
  };

  const isInWishlist = (productId: string) => productIds.includes(productId);

  return (
    <WishlistContext.Provider
      value={{
        productIds,
        products,
        loading,
        toggleWishlist,
        isInWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (!context) throw new Error('useWishlist must be used within a WishlistProvider');
  return context;
};
