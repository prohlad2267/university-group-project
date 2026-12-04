import React, { useState, useEffect } from 'react';
import {
  Star,
  Heart,
  ShoppingBag,
  Truck,
  RotateCcw,
  ShieldCheck,
  Check,
  Plus,
  Minus,
  Share2,
  ChevronDown,
  MessageSquarePlus,
  AlertCircle,
  ThumbsUp,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Product, ProductVariant, Review } from '../../server/db/types.js';
import { api } from '../api.js';
import { useCart } from '../context/CartContext.js';
import { useWishlist } from '../context/WishlistContext.js';
import { useAuth } from '../context/AuthContext.js';
import { useCurrency } from '../context/CurrencyContext.js';
import { ProductCard } from '../components/ProductCard.js';

interface ProductDetailPageProps {
  slug: string;
  onNavigate: (route: string) => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ slug, onNavigate }) => {
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { user } = useAuth();
  const { formatPrice } = useCurrency();

  const [product, setProduct] = useState<(Product & { variants: ProductVariant[] }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'desc' | 'specs' | 'reviews' | 'faq' | 'shipping'>('desc');
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);

  // Variable product attribute selections: { "Color": "Midnight Black", "Size": "M" }
  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>({});
  const [activeVariant, setActiveVariant] = useState<ProductVariant | null>(null);

  // Reviews state
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewStats, setReviewStats] = useState<any>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);

  // Accordion open faq item
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  useEffect(() => {
    setLoading(true);
    api.products
      .get(slug)
      .then(res => {
        const prod = res.product;
        setProduct(prod);
        setSelectedImage(prod.images[0] || '');

        // If variable product, select default variant or first variant
        if (prod.type === 'variable' && prod.variants?.length > 0) {
          const defaultVar = prod.variants.find(v => v.isDefault) || prod.variants[0];
          setActiveVariant(defaultVar);
          setSelectedAttributes(defaultVar.attributes);
          if (defaultVar.image) setSelectedImage(defaultVar.image);
        }

        // Fetch related products
        api.products
          .recommendations('best_selling', 4, prod.category)
          .then(rel => setRelatedProducts(rel.products.filter(p => p._id !== prod._id)));

        // Fetch reviews
        api.reviews.getForProduct(prod._id).then(revData => {
          setReviews(revData.reviews || []);
          setReviewStats(revData.stats);
        });
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, [slug]);

  // When user selects an attribute option (e.g. Color or Size)
  const handleSelectAttribute = (attrName: string, value: string) => {
    if (!product || product.type !== 'variable') return;

    const newSelections = { ...selectedAttributes, [attrName]: value };
    setSelectedAttributes(newSelections);

    // Find variant that matches all current selections
    const matched = product.variants.find(variant => {
      return Object.entries(newSelections).every(([k, v]) => variant.attributes[k] === v);
    });

    if (matched) {
      setActiveVariant(matched);
      if (matched.image) {
        setSelectedImage(matched.image);
      }
    }
  };

  const handleAddToCart = async (e: React.MouseEvent) => {
    if (!product) return;
    try {
      await addToCart(product._id, activeVariant?._id, quantity, e);
    } catch (err: any) {
      alert(err.message || 'Could not add to cart');
    }
  };

  const handleBuyNow = async (e: React.MouseEvent) => {
    if (!product) return;
    try {
      await addToCart(product._id, activeVariant?._id, quantity, e);
      onNavigate('/checkout');
    } catch (err: any) {
      alert(err.message || 'Could not add to cart');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || !user) return;
    setReviewSubmitting(true);
    setReviewError(null);
    try {
      const res = await api.reviews.submit(product._id, {
        rating: reviewRating,
        title: reviewTitle,
        comment: reviewComment,
      });
      setReviewSuccess(res.message || 'Review submitted! It is awaiting admin approval.');
      setTimeout(() => {
        setShowReviewModal(false);
        setReviewSuccess(null);
        setReviewTitle('');
        setReviewComment('');
      }, 1800);
    } catch (err: any) {
      setReviewError(err.message || 'Review submission failed');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleHelpfulVote = async (reviewId: string) => {
    await api.reviews.markHelpful(reviewId);
    setReviews(prev =>
      prev.map(r => (r._id === reviewId ? { ...r, helpfulCount: r.helpfulCount + 1 } : r))
    );
  };

  if (loading || !product) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Dynamic pricing and inventory based on active variant or product
  const effectivePrice = activeVariant ? (activeVariant.salePrice ?? activeVariant.price) : (product.salePrice ?? product.regularPrice);
  const regularPrice = activeVariant ? activeVariant.price : product.regularPrice;
  const isSale = effectivePrice < regularPrice;
  const currentStock = activeVariant ? activeVariant.stock : product.inventory.stock;
  const currentSku = activeVariant ? activeVariant.sku : product.sku;
  const inWishlist = isInWishlist(product._id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Breadcrumb */}
      <nav className="text-xs text-slate-500 mb-6 flex items-center gap-2">
        <button onClick={() => onNavigate('/')} className="hover:text-slate-900">Home</button>
        <span>/</span>
        <button onClick={() => onNavigate(`/products?category=${encodeURIComponent(product.category)}`)} className="hover:text-slate-900">
          {product.category}
        </button>
        <span>/</span>
        <span className="text-slate-900 font-semibold truncate max-w-xs">{product.name}</span>
      </nav>

      {/* Main product showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 pb-16">
        {/* Left: Gallery */}
        <div className="space-y-4">
          <div className="aspect-square w-full rounded-3xl overflow-hidden bg-slate-100 border border-slate-200/80 shadow-md relative group">
            <img
              src={selectedImage || product.images[0]}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            {isSale && (
              <span className="absolute top-4 left-4 bg-rose-500 text-white text-xs font-black uppercase px-3 py-1 rounded-full shadow-md">
                SALE
              </span>
            )}
          </div>

          {/* Thumbnails */}
          {product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {product.images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedImage(img)}
                  className={`w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition ${
                    selectedImage === img ? 'border-indigo-600 shadow-md' : 'border-slate-200 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt={`Thumbnail ${i}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Product Details & Variant Selection */}
        <div className="space-y-6">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span className="font-bold uppercase tracking-wider text-indigo-600">{product.brand}</span>
              <span className="font-mono">SKU: {currentSku}</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {product.name}
            </h1>

            {/* Rating overview */}
            <div className="flex items-center gap-2 mt-2">
              <div className="flex items-center text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < Math.floor(product.ratings.average) ? 'fill-current' : 'text-slate-200'
                    }`}
                  />
                ))}
              </div>
              <span className="text-sm font-bold text-slate-800">{product.ratings.average.toFixed(1)}</span>
              <button
                onClick={() => setActiveTab('reviews')}
                className="text-xs text-indigo-600 hover:underline font-medium"
              >
                ({product.ratings.count} customer reviews)
              </button>
            </div>
          </div>

          {/* Pricing */}
          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-slate-900">
              {formatPrice(effectivePrice)}
            </span>
            {isSale && (
              <>
                <span className="text-lg text-slate-400 line-through">
                  {formatPrice(regularPrice)}
                </span>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  Save {formatPrice(regularPrice - effectivePrice)}
                </span>
              </>
            )}
          </div>

          <p className="text-slate-600 text-sm leading-relaxed">
            {product.shortDescription}
          </p>

          {/* Dynamic Variant Selector Matrix */}
          {product.type === 'variable' && product.attributes && product.attributes.length > 0 && (
            <div className="space-y-5 pt-4 border-t border-slate-100">
              {product.attributes
                .filter(a => a.isVariantGenerator)
                .map(attr => {
                  const currentSelectedVal = selectedAttributes[attr.name];

                  return (
                    <div key={attr.name} className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                        <span>{attr.name}:</span>
                        <span className="text-indigo-600 font-semibold">{currentSelectedVal}</span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {attr.values.map(val => {
                          const isSelected = currentSelectedVal === val;
                          const isColor = attr.name.toLowerCase().includes('color');

                          return (
                            <button
                              key={val}
                              onClick={() => handleSelectAttribute(attr.name, val)}
                              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                                isSelected
                                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-xs'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                              }`}
                            >
                              {val}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

              {activeVariant && (
                <div className="text-xs text-slate-500 bg-slate-50 p-2.5 rounded-lg flex items-center justify-between">
                  <span>Selected Option: <strong>{activeVariant.title}</strong></span>
                  <span className="font-mono text-slate-600">Barcode: {activeVariant.barcode}</span>
                </div>
              )}
            </div>
          )}

          {/* Stock status indicator */}
          <div className="flex items-center gap-2 text-xs">
            {currentStock > 5 ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                In Stock ({currentStock} available, ready to ship)
              </span>
            ) : currentStock > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-amber-700 font-semibold">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                Low Stock (Only {currentStock} units remaining!)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-rose-600 font-semibold">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                Currently Out of Stock
              </span>
            )}
          </div>

          {/* Quantity & Add to Cart action bar */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-4">
              {/* Stepper */}
              <div className="flex items-center border border-slate-200 rounded-xl bg-white p-1">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}
                  className="p-2 text-slate-600 hover:bg-slate-50 rounded-lg disabled:opacity-30"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center font-bold text-sm text-slate-900">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity(Math.min(currentStock, quantity + 1))}
                  disabled={quantity >= currentStock}
                  className="p-2 text-slate-600 hover:bg-slate-50 rounded-lg disabled:opacity-30"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {/* Add to Cart button */}
              <button
                onClick={handleAddToCart}
                disabled={currentStock <= 0}
                className="flex-1 py-3.5 px-6 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20 transition transform active:scale-95"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Add to Cart</span>
              </button>

              {/* Wishlist toggle */}
              <button
                onClick={() => toggleWishlist(product._id)}
                className={`p-3.5 border rounded-xl transition ${
                  inWishlist
                    ? 'border-rose-300 bg-rose-50 text-rose-500'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                }`}
                title="Wishlist"
              >
                <Heart className={`w-5 h-5 ${inWishlist ? 'fill-current' : ''}`} />
              </button>
            </div>

            {/* Buy Now instant checkout */}
            <button
              onClick={handleBuyNow}
              disabled={currentStock <= 0}
              className="w-full py-3 px-6 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition"
            >
              Instant Buy Now
            </button>
          </div>

          {/* Trust markers */}
          <div className="grid grid-cols-3 gap-3 pt-6 border-t border-slate-100 text-center text-[11px] text-slate-600 font-medium">
            <div className="flex flex-col items-center gap-1">
              <Truck className="w-4 h-4 text-indigo-600" />
              <span>Complimentary Shipping Over $75</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <RotateCcw className="w-4 h-4 text-indigo-600" />
              <span>30-Day Hassle-Free Returns</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              <span>Authorized Brand Warranty</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs navigation: Description, Specifications, Reviews, FAQ, Shipping */}
      <div className="mt-12 border-t border-slate-200 pt-8">
        <div className="flex border-b border-slate-200 overflow-x-auto gap-8 text-sm font-bold">
          <button
            onClick={() => setActiveTab('desc')}
            className={`pb-4 transition border-b-2 ${
              activeTab === 'desc'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Product Overview
          </button>
          <button
            onClick={() => setActiveTab('specs')}
            className={`pb-4 transition border-b-2 ${
              activeTab === 'specs'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Technical Specifications
          </button>
          <button
            onClick={() => setActiveTab('reviews')}
            className={`pb-4 transition border-b-2 ${
              activeTab === 'reviews'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Customer Reviews ({reviews.length})
          </button>
          <button
            onClick={() => setActiveTab('faq')}
            className={`pb-4 transition border-b-2 ${
              activeTab === 'faq'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Product FAQs ({product.faqs?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('shipping')}
            className={`pb-4 transition border-b-2 ${
              activeTab === 'shipping'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Shipping &amp; Returns
          </button>
        </div>

        {/* Tab Content */}
        <div className="py-8">
          {/* 1. Overview */}
          {activeTab === 'desc' && (
            <div className="max-w-3xl prose prose-slate text-sm leading-relaxed">
              <div dangerouslySetInnerHTML={{ __html: product.description }} />
            </div>
          )}

          {/* 2. Specifications */}
          {activeTab === 'specs' && (
            <div className="max-w-3xl">
              <table className="w-full text-xs text-left border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200">
                <tbody className="divide-y divide-slate-100">
                  {product.specifications?.map((spec, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-slate-700 bg-slate-50/50 w-1/3">
                        {spec.key}
                      </td>
                      <td className="px-4 py-3 text-slate-900">{spec.value}</td>
                    </tr>
                  ))}
                  <tr className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-slate-700 bg-slate-50/50">Shipping Weight</td>
                    <td className="px-4 py-3 text-slate-900">{product.shipping?.weight} kg</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* 3. Reviews */}
          {activeTab === 'reviews' && (
            <div className="space-y-8 max-w-4xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 bg-slate-50 rounded-2xl border border-slate-200">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="text-4xl font-extrabold text-slate-900">
                      {product.ratings.average.toFixed(1)}
                    </span>
                    <div>
                      <div className="flex text-amber-400">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${
                              i < Math.floor(product.ratings.average) ? 'fill-current' : 'text-slate-300'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-xs text-slate-500 font-medium mt-0.5 block">
                        Based on {reviews.length} customer ratings
                      </span>
                    </div>
                  </div>
                </div>

                {user ? (
                  <button
                    onClick={() => {
                      setReviewError(null);
                      setShowReviewModal(true);
                    }}
                    className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition"
                  >
                    <MessageSquarePlus className="w-4 h-4" />
                    <span>Write a Review</span>
                  </button>
                ) : (
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <button
                      onClick={() => onNavigate(`/login?redirect=${encodeURIComponent(`/product/${product.slug}`)}`)}
                      className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition"
                    >
                      <MessageSquarePlus className="w-4 h-4" />
                      <span>Sign In to Review</span>
                    </button>
                    <button
                      onClick={() => onNavigate(`/login?mode=register&redirect=${encodeURIComponent(`/product/${product.slug}`)}`)}
                      className="px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 rounded-xl text-xs font-bold transition"
                    >
                      Sign Up
                    </button>
                  </div>
                )}
              </div>

              {/* Reviews list */}
              <div className="space-y-4">
                {reviews.map(r => (
                  <div key={r._id} className="p-5 border border-slate-100 rounded-xl bg-white shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        {r.userAvatar ? (
                          <img src={r.userAvatar} alt={r.userName} className="w-8 h-8 rounded-full object-cover" />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold">
                            {r.userName[0]}
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-900">{r.userName}</span>
                            {r.verifiedPurchase && (
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded flex items-center gap-0.5">
                                <Check className="w-2.5 h-2.5" /> Verified
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400">
                            {new Date(r.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>

                      <div className="flex text-amber-400">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${i < r.rating ? 'fill-current' : 'text-slate-200'}`}
                          />
                        ))}
                      </div>
                    </div>

                    <h4 className="text-xs font-bold text-slate-900">{r.title}</h4>
                    <p className="text-xs text-slate-600 leading-relaxed">{r.comment}</p>

                    {r.images && r.images.length > 0 && (
                      <div className="flex gap-2 pt-2">
                        {r.images.map((img, i) => (
                          <img
                            key={i}
                            src={img}
                            alt="Customer photo"
                            className="w-16 h-16 object-cover rounded-lg border border-slate-200"
                          />
                        ))}
                      </div>
                    )}

                    <div className="pt-2 flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-50">
                      <span>Was this review helpful?</span>
                      <button
                        onClick={() => handleHelpfulVote(r._id)}
                        className="flex items-center gap-1 hover:text-slate-700 transition"
                      >
                        <ThumbsUp className="w-3 h-3" />
                        <span>Helpful ({r.helpfulCount || 0})</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. FAQs */}
          {activeTab === 'faq' && (
            <div className="max-w-3xl space-y-3">
              {product.faqs && product.faqs.length > 0 ? (
                product.faqs.map((faq, i) => (
                  <div key={i} className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                    <button
                      onClick={() => setOpenFaqIndex(openFaqIndex === i ? null : i)}
                      className="w-full p-4 text-left flex items-center justify-between gap-4 font-semibold text-xs sm:text-sm text-slate-800"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                          openFaqIndex === i ? 'rotate-180 text-indigo-600' : ''
                        }`}
                      />
                    </button>
                    {openFaqIndex === i && (
                      <div className="p-4 pt-0 text-xs sm:text-sm text-slate-600 border-t border-slate-50">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500">No specific questions recorded yet for this product.</p>
              )}
            </div>
          )}

          {/* 5. Shipping & Returns */}
          {activeTab === 'shipping' && (
            <div className="max-w-3xl space-y-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
              <h4 className="font-bold text-slate-900 text-sm">Domestic &amp; International Delivery</h4>
              <p>
                All orders are dispatched from our automated fulfillment center in New Jersey. Standard shipping delivers in 3–5 business days, with complimentary ground delivery automatically applied to orders exceeding $75.
              </p>
              <h4 className="font-bold text-slate-900 text-sm pt-2">Unconditional 30-Day Guarantee</h4>
              <p>
                We want you to love your hardware and essentials. You have 30 calendar days from the date of arrival to initiate a return. Products must be in original condition with manufacturer packaging intact.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Related Products Showcase */}
      {relatedProducts.length > 0 && (
        <div className="mt-16 pt-12 border-t border-slate-200">
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight mb-6">
            You May Also Like
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map(rel => (
              <ProductCard key={rel._id} product={rel} onNavigate={onNavigate} />
            ))}
          </div>
        </div>
      )}

      {/* Review Modal */}
      <AnimatePresence>
        {showReviewModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl relative"
            >
              <h3 className="text-lg font-bold text-slate-900 mb-1">Review {product.name}</h3>
              <p className="text-xs text-slate-500 mb-4">Share your genuine feedback with our community.</p>

              {reviewSuccess ? (
                <div className="p-4 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-semibold text-center">
                  {reviewSuccess}
                </div>
              ) : !user ? (
                <div className="p-5 bg-slate-50 border border-slate-200 rounded-2xl text-center space-y-3">
                  <p className="text-xs text-slate-700 font-semibold">
                    Please sign in or create an account to submit a product review.
                  </p>
                  <div className="flex gap-2 justify-center">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/login?redirect=${encodeURIComponent(`/product/${product.slug}`)}`)}
                      className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold"
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/login?mode=register&redirect=${encodeURIComponent(`/product/${product.slug}`)}`)}
                      className="px-4 py-2 border border-slate-200 bg-white text-slate-800 rounded-xl text-xs font-bold"
                    >
                      Create Account
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleReviewSubmit} className="space-y-4">
                  {reviewError && (
                    <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold">
                      {reviewError}
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Overall Rating</label>
                    <div className="flex gap-2 text-amber-400">
                      {[1, 2, 3, 4, 5].map(star => (
                        <button
                          type="button"
                          key={star}
                          onClick={() => setReviewRating(star)}
                          className="p-1 hover:scale-110 transition"
                        >
                          <Star
                            className={`w-6 h-6 ${
                              star <= reviewRating ? 'fill-current text-amber-400' : 'text-slate-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Headline</label>
                    <input
                      type="text"
                      required
                      value={reviewTitle}
                      onChange={e => setReviewTitle(e.target.value)}
                      placeholder="e.g. Incomparable acoustic clarity"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Detailed Comment</label>
                    <textarea
                      required
                      rows={4}
                      value={reviewComment}
                      onChange={e => setReviewComment(e.target.value)}
                      placeholder="What did you like or dislike about the build quality, feel, or battery life?"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowReviewModal(false)}
                      className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={reviewSubmitting}
                      className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold disabled:opacity-50"
                    >
                      {reviewSubmitting ? 'Submitting...' : 'Submit Review'}
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
