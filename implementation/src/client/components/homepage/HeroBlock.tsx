import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { HomepageSection } from '../../../server/db/types.js';

interface HeroBlockProps {
  section: HomepageSection;
  onNavigate: (route: string) => void;
}

export const HeroBlock: React.FC<HeroBlockProps> = ({ section, onNavigate }) => {
  const { settings } = section;
  const isCentered = settings.align === 'center';

  const containerHeight =
    settings.height === 'fullscreen'
      ? 'min-h-[85vh]'
      : settings.height === 'medium'
      ? 'min-h-[480px]'
      : 'min-h-[620px]';

  const overlayOpacity = settings.overlayOpacity !== undefined ? settings.overlayOpacity : 0.6;

  // Animation variants
  const getVariants = () => {
    switch (settings.animation) {
      case 'fade':
        return { hidden: { opacity: 0 }, visible: { opacity: 1 } };
      case 'zoom':
        return { hidden: { opacity: 0, scale: 0.95 }, visible: { opacity: 1, scale: 1 } };
      case 'slide':
        return { hidden: { opacity: 0, x: -50 }, visible: { opacity: 1, x: 0 } };
      case 'fade-up':
      default:
        return { hidden: { opacity: 0, y: 35 }, visible: { opacity: 1, y: 0 } };
    }
  };

  return (
    <div
      className={`relative ${containerHeight} flex items-center justify-center overflow-hidden`}
      style={{
        backgroundColor: settings.backgroundColor || '#0B0F19',
      }}
    >
      {/* Background image & gradient overlay */}
      {settings.backgroundImage && (
        <div className="absolute inset-0 z-0">
          <img
            src={settings.backgroundImage}
            alt={settings.title || 'Hero'}
            className="w-full h-full object-cover scale-105 filter brightness-95"
          />
          <div
            className="absolute inset-0 bg-slate-950"
            style={{ opacity: overlayOpacity }}
          />
        </div>
      )}

      {/* Decorative light beam glow */}
      <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-96 h-96 bg-indigo-500/20 blur-3xl rounded-full pointer-events-none" />

      {/* Content */}
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={getVariants()}
          transition={{ duration: settings.animationDuration || 0.65, delay: settings.animationDelay || 0 }}
          className={`space-y-6 ${isCentered ? 'text-center mx-auto' : 'text-left'}`}
        >
          {/* Badge */}
          {settings.badge && (
            <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-white/10 backdrop-blur-md text-indigo-300 border border-white/20 shadow-sm ${isCentered ? 'mx-auto' : ''}`}>
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>{settings.badge}</span>
            </div>
          )}

          {/* Heading */}
          <h1 className="text-4xl sm:text-6xl font-extrabold text-white tracking-tight leading-[1.1] max-w-4xl">
            {settings.title || 'Modern E-Commerce Engine'}
          </h1>

          {/* Subtitle */}
          {settings.subtitle && (
            <p className="text-lg sm:text-xl text-slate-200 max-w-2xl mx-auto font-normal leading-relaxed opacity-90">
              {settings.subtitle}
            </p>
          )}

          {/* CTAs */}
          <div className={`flex flex-wrap items-center gap-4 pt-4 ${isCentered ? 'justify-center' : 'justify-start'}`}>
            {settings.ctaText && (
              <button
                onClick={() => onNavigate(settings.ctaLink || '/products')}
                className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-sm shadow-xl shadow-indigo-600/30 flex items-center gap-2 transform hover:-translate-y-0.5 transition duration-200"
              >
                <span>{settings.ctaText}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {settings.secondaryCtaText && (
              <button
                onClick={() => onNavigate(settings.secondaryCtaLink || '/products')}
                className="px-8 py-4 bg-white/10 hover:bg-white/20 backdrop-blur-md text-white font-bold rounded-xl text-sm border border-white/20 transform hover:-translate-y-0.5 transition duration-200"
              >
                <span>{settings.secondaryCtaText}</span>
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
};
