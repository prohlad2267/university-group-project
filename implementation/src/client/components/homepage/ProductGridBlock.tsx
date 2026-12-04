import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { HomepageSection, Product } from '../../../server/db/types.js';
import { ProductCard } from '../ProductCard.js';

interface ProductGridBlockProps {
  section: HomepageSection & { resolvedProducts?: Product[] };
  onNavigate: (route: string) => void;
}

export const ProductGridBlock: React.FC<ProductGridBlockProps> = ({ section, onNavigate }) => {
  const { settings, resolvedProducts = [] } = section;

  const cols = settings.columns || 4;
  const colClass =
    cols === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : cols === 3
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      : cols === 5
      ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
      : cols === 6
      ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';

  return (
    <section
      className="py-12"
      style={{
        paddingTop: settings.paddingTop !== undefined ? `${settings.paddingTop}px` : undefined,
        paddingBottom: settings.paddingBottom !== undefined ? `${settings.paddingBottom}px` : undefined,
        backgroundColor: settings.backgroundColor || 'transparent',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            {settings.badge && (
              <span className="text-xs font-bold text-indigo-600 uppercase tracking-widest block mb-1">
                {settings.badge}
              </span>
            )}
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {settings.title || 'Featured Products'}
            </h2>
            {settings.subtitle && (
              <p className="text-slate-500 text-sm mt-1 max-w-2xl">{settings.subtitle}</p>
            )}
          </div>

          <button
            onClick={() => onNavigate('/products')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700 transition group"
          >
            <span>View All Catalog</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        {/* Product Grid */}
        {resolvedProducts.length === 0 ? (
          <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            <p className="text-sm text-slate-500">No products available in this selection.</p>
          </div>
        ) : (
          <div className={`grid ${colClass} gap-6`}>
            {resolvedProducts.map((product, idx) => (
              <motion.div
                key={product._id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: idx * 0.05 }}
              >
                <ProductCard product={product} onNavigate={onNavigate} />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
