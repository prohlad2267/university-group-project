import React, { useRef, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { HomepageSection, Product } from '../../../server/db/types.js';
import { ProductCard } from '../ProductCard.js';

interface ProductCarouselBlockProps {
  section: HomepageSection & { resolvedProducts?: Product[] };
  onNavigate: (route: string) => void;
}

export const ProductCarouselBlock: React.FC<ProductCarouselBlockProps> = ({ section, onNavigate }) => {
  const { settings, resolvedProducts = [] } = section;
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanScrollLeft(scrollLeft > 10);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 10);
  };

  useEffect(() => {
    checkScroll();
  }, [resolvedProducts]);

  // Autoplay if enabled
  useEffect(() => {
    if (!settings.autoplay || resolvedProducts.length === 0) return;
    const interval = setInterval(() => {
      if (scrollRef.current) {
        const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
        if (scrollLeft + clientWidth >= scrollWidth - 10) {
          scrollRef.current.scrollTo({ left: 0, behavior: 'smooth' });
        } else {
          scrollRef.current.scrollBy({ left: 320, behavior: 'smooth' });
        }
      }
    }, settings.autoplaySpeed || 4500);

    return () => clearInterval(interval);
  }, [settings.autoplay, settings.autoplaySpeed, resolvedProducts]);

  const scroll = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const amount = direction === 'left' ? -320 : 320;
    scrollRef.current.scrollBy({ left: amount, behavior: 'smooth' });
    setTimeout(checkScroll, 350);
  };

  return (
    <section
      className="py-12 relative overflow-hidden"
      style={{
        paddingTop: settings.paddingTop !== undefined ? `${settings.paddingTop}px` : undefined,
        paddingBottom: settings.paddingBottom !== undefined ? `${settings.paddingBottom}px` : undefined,
        backgroundColor: settings.backgroundColor || '#F8FAFC',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header with scroll arrows */}
        <div className="flex items-end justify-between mb-8">
          <div>
            {settings.badge && (
              <span className="text-xs font-bold text-indigo-600 uppercase tracking-widest block mb-1">
                {settings.badge}
              </span>
            )}
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {settings.title || 'Product Carousel'}
            </h2>
            {settings.subtitle && (
              <p className="text-slate-500 text-sm mt-1 max-w-xl">{settings.subtitle}</p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => scroll('left')}
              disabled={!canScrollLeft}
              className="p-2.5 rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-30 disabled:pointer-events-none shadow-xs transition"
              aria-label="Scroll left"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => scroll('right')}
              disabled={!canScrollRight}
              className="p-2.5 rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-30 disabled:pointer-events-none shadow-xs transition"
              aria-label="Scroll right"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Carousel container */}
        <div
          ref={scrollRef}
          onScroll={checkScroll}
          className="flex gap-6 overflow-x-auto pb-4 scrollbar-none snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {resolvedProducts.map(product => (
            <div
              key={product._id}
              className="w-72 sm:w-80 shrink-0 snap-start"
            >
              <ProductCard product={product} onNavigate={onNavigate} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
