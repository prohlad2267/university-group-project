import React, { useState } from 'react';
import { Star, Heart, ShoppingBag, Eye } from 'lucide-react';
import { motion } from 'framer-motion';
import { Product } from '../../server/db/types.js';
import { useCart } from '../context/CartContext.js';
import { useWishlist } from '../context/WishlistContext.js';
import { useCurrency } from '../context/CurrencyContext.js';

interface ProductCardProps {
  product: Product;
  onNavigate: (route: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onNavigate }) => {
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { formatPrice } = useCurrency();

  const [isAdding, setIsAdding] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);

  const isSale = product.salePrice && product.salePrice < product.regularPrice;
  const discountPercent = isSale
    ? Math.round(((product.regularPrice - (product.salePrice || 0)) / product.regularPrice) * 100)
    : 0;

  const inWishlist = isInWishlist(product._id);

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (product.type === 'variable') {
      // If variable, direct customer to product detail to pick variants
      onNavigate(`/product/${product.slug}`);
      return;
    }

    setIsAdding(true);
    try {
      await addToCart(product._id, undefined, 1, e);
    } catch (err) {
      console.warn('Quick add failed', err);
    } finally {
      setIsAdding(false);
    }
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleWishlist(product._id);
  };

  const currentImage = product.images[imageIndex] || product.images[0] || '';

  return (
    <div
      onClick={() => onNavigate(`/product/${product.slug}`)}
      className="group relative bg-white rounded-2xl border border-slate-100 hover:border-slate-200 overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col cursor-pointer"
    >
      {/* Image container */}
      <div
        className="relative aspect-square w-full bg-slate-100 overflow-hidden"
        onMouseEnter={() => product.images.length > 1 && setImageIndex(1)}
        onMouseLeave={() => setImageIndex(0)}
      >
        <img
          src={currentImage}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
          loading="lazy"
        />

        {/* Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 z-10">
          {isSale && (
            <span className="bg-rose-500 text-white text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full tracking-wider shadow-sm">
              -{discountPercent}%
            </span>
          )}
          {product.isFeatured && (
            <span className="bg-amber-400 text-slate-900 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full tracking-wider shadow-sm">
              Featured
            </span>
          )}
          {product.type === 'variable' && (
            <span className="bg-slate-900/80 backdrop-blur-xs text-white text-[9px] font-bold uppercase px-2 py-0.5 rounded-full tracking-wider">
              Variants
            </span>
          )}
        </div>

        {/* Wishlist button */}
        <button
          onClick={handleWishlist}
          className={`absolute top-2.5 right-2.5 p-2 rounded-full transition-all duration-200 z-10 ${
            inWishlist
              ? 'bg-rose-50 text-rose-500 scale-105'
              : 'bg-white/80 backdrop-blur-xs text-slate-600 hover:text-rose-500 hover:bg-white shadow-xs'
          }`}
          title="Wishlist"
        >
          <Heart className={`w-4 h-4 ${inWishlist ? 'fill-current' : ''}`} />
        </button>

        {/* Quick action overlay on hover */}
        <div className="absolute inset-x-2 bottom-2 z-10 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-200 flex gap-1.5">
          <button
            onClick={handleQuickAdd}
            disabled={isAdding || product.inventory.stock <= 0}
            className="flex-1 py-2 bg-slate-900/90 backdrop-blur-xs hover:bg-slate-900 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 shadow-md transition disabled:opacity-40"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>
              {product.inventory.stock <= 0
                ? 'Out of Stock'
                : product.type === 'variable'
                ? 'Select Options'
                : isAdding
                ? 'Adding...'
                : 'Quick Add'}
            </span>
          </button>
          <button
            onClick={e => {
              e.stopPropagation();
              onNavigate(`/product/${product.slug}`);
            }}
            className="p-2 bg-white/90 backdrop-blur-xs hover:bg-white text-slate-800 rounded-xl shadow-md transition"
            title="View Details"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Info content */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium mb-1">
            <span>{product.brand}</span>
            <div className="flex items-center gap-1 text-amber-500">
              <Star className="w-3 h-3 fill-current" />
              <span className="font-bold text-slate-800 text-[11px]">{product.ratings.average.toFixed(1)}</span>
              <span className="text-slate-400">({product.ratings.count})</span>
            </div>
          </div>

          <h3 className="font-semibold text-slate-900 text-sm line-clamp-1 group-hover:text-indigo-600 transition">
            {product.name}
          </h3>

          <p className="text-slate-500 text-xs line-clamp-2 mt-1 leading-relaxed">
            {product.shortDescription}
          </p>
        </div>

        {/* Price & stock */}
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-baseline justify-between">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-extrabold text-slate-900">
              {formatPrice(product.salePrice ?? product.regularPrice)}
            </span>
            {isSale && (
              <span className="text-xs text-slate-400 line-through">
                {formatPrice(product.regularPrice)}
              </span>
            )}
          </div>

          {product.inventory.stock <= 5 && product.inventory.stock > 0 && (
            <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">
              Only {product.inventory.stock} left
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
