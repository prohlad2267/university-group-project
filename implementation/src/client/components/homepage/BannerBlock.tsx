import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { HomepageSection } from '../../../server/db/types.js';

interface BannerBlockProps {
  section: HomepageSection;
  onNavigate: (route: string) => void;
}

export const BannerBlock: React.FC<BannerBlockProps> = ({ section, onNavigate }) => {
  const { settings } = section;

  return (
    <section
      className="py-8"
      style={{
        paddingTop: settings.paddingTop !== undefined ? `${settings.paddingTop}px` : undefined,
        paddingBottom: settings.paddingBottom !== undefined ? `${settings.paddingBottom}px` : undefined,
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          className="relative rounded-3xl overflow-hidden p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl"
          style={{
            backgroundColor: settings.backgroundColor || '#0F172A',
            color: settings.textColor || '#FFFFFF',
          }}
        >
          {/* Background image if present */}
          {settings.backgroundImage && (
            <div className="absolute inset-0 z-0 opacity-20">
              <img src={settings.backgroundImage} alt="Banner" className="w-full h-full object-cover" />
            </div>
          )}

          <div className="relative z-10 max-w-2xl text-center md:text-left">
            {settings.badge && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-indigo-300 bg-indigo-900/60 px-2.5 py-1 rounded-full mb-3">
                <Sparkles className="w-3 h-3 text-indigo-400" />
                {settings.badge}
              </span>
            )}
            <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {settings.title || 'Limited Time Promotion'}
            </h3>
            {settings.subtitle && (
              <p className="mt-2 text-sm text-slate-300 leading-relaxed opacity-90">
                {settings.subtitle}
              </p>
            )}
          </div>

          <div className="relative z-10 shrink-0">
            {settings.ctaText && (
              <button
                onClick={() => onNavigate(settings.ctaLink || '/products')}
                className="px-6 py-3.5 bg-white text-slate-950 hover:bg-slate-100 font-bold rounded-xl text-xs uppercase tracking-wider shadow-lg flex items-center gap-2 transform hover:-translate-y-0.5 transition"
              >
                <span>{settings.ctaText}</span>
                <ArrowRight className="w-4 h-4 text-indigo-600" />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
