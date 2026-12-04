import React from 'react';
import { ArrowRight } from 'lucide-react';
import { HomepageSection, Category } from '../../../server/db/types.js';

interface CategoryGridBlockProps {
  section: HomepageSection & { resolvedCategories?: Category[] };
  onNavigate: (route: string) => void;
}

export const CategoryGridBlock: React.FC<CategoryGridBlockProps> = ({ section, onNavigate }) => {
  const { settings, resolvedCategories = [] } = section;

  return (
    <section
      className="py-12"
      style={{
        paddingTop: settings.paddingTop !== undefined ? `${settings.paddingTop}px` : undefined,
        paddingBottom: settings.paddingBottom !== undefined ? `${settings.paddingBottom}px` : undefined,
        backgroundColor: settings.backgroundColor || '#FFFFFF',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {settings.title || 'Curated Departments'}
          </h2>
          {settings.subtitle && (
            <p className="text-slate-500 text-sm mt-1.5">{settings.subtitle}</p>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {resolvedCategories.map(cat => (
            <div
              key={cat._id}
              onClick={() => onNavigate(`/products?category=${encodeURIComponent(cat.name)}`)}
              className="group relative h-64 sm:h-80 rounded-2xl overflow-hidden cursor-pointer shadow-xs hover:shadow-xl transition-all duration-300"
            >
              <img
                src={cat.image || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&auto=format&fit=crop&q=80'}
                alt={cat.name}
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out filter brightness-90 group-hover:brightness-95"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent" />

              <div className="absolute inset-0 p-5 flex flex-col justify-end text-white">
                <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-300">
                  Department
                </span>
                <h3 className="text-lg font-bold tracking-tight text-white group-hover:text-indigo-200 transition">
                  {cat.name}
                </h3>
                {cat.description && (
                  <p className="text-xs text-slate-300 line-clamp-1 mt-0.5 opacity-90">
                    {cat.description}
                  </p>
                )}
                <div className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-white/90 group-hover:text-white">
                  <span>Shop Collection</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
