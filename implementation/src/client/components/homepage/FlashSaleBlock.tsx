import React, { useState, useEffect } from 'react';
import { Timer, ArrowRight, Zap } from 'lucide-react';
import { HomepageSection, Product } from '../../../server/db/types.js';
import { ProductCard } from '../ProductCard.js';

interface FlashSaleBlockProps {
  section: HomepageSection & { resolvedProducts?: Product[] };
  onNavigate: (route: string) => void;
}

export const FlashSaleBlock: React.FC<FlashSaleBlockProps> = ({ section, onNavigate }) => {
  const { settings, resolvedProducts = [] } = section;

  // Real countdown timer calculation
  const [timeLeft, setTimeLeft] = useState<{ hours: number; minutes: number; seconds: number }>({
    hours: 24,
    minutes: 0,
    seconds: 0,
  });

  useEffect(() => {
    const target = settings.saleEndTime ? new Date(settings.saleEndTime).getTime() : Date.now() + 86400000;

    const updateTimer = () => {
      const now = Date.now();
      const diff = Math.max(0, target - now);

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeLeft({ hours, minutes, seconds });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [settings.saleEndTime]);

  return (
    <section
      className="py-12 bg-slate-900 text-white relative overflow-hidden"
      style={{
        paddingTop: settings.paddingTop !== undefined ? `${settings.paddingTop}px` : undefined,
        paddingBottom: settings.paddingBottom !== undefined ? `${settings.paddingBottom}px` : undefined,
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Flash sale header with countdown */}
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-8 border-b border-slate-800 gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-rose-500/20 text-rose-400 border border-rose-500/30 mb-2">
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>{settings.saleDiscountLabel || 'FLASH DROP SALE'}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {settings.title || 'Limited Time Weekend Flash Sale'}
            </h2>
            {settings.subtitle && (
              <p className="text-slate-400 text-sm mt-1">{settings.subtitle}</p>
            )}
          </div>

          {/* Countdown timer dials */}
          <div className="flex items-center gap-3">
            <span className="text-xs uppercase font-semibold text-slate-400 mr-1 flex items-center gap-1">
              <Timer className="w-4 h-4 text-rose-400" /> Ends In:
            </span>
            <div className="flex items-center gap-1.5 font-mono text-center">
              <div className="bg-slate-800 border border-slate-700 px-3 py-2 rounded-xl">
                <span className="text-xl font-bold text-white block">
                  {String(timeLeft.hours).padStart(2, '0')}
                </span>
                <span className="text-[9px] uppercase tracking-wider text-slate-400">HRS</span>
              </div>
              <span className="text-lg font-bold text-slate-500">:</span>
              <div className="bg-slate-800 border border-slate-700 px-3 py-2 rounded-xl">
                <span className="text-xl font-bold text-white block">
                  {String(timeLeft.minutes).padStart(2, '0')}
                </span>
                <span className="text-[9px] uppercase tracking-wider text-slate-400">MIN</span>
              </div>
              <span className="text-lg font-bold text-slate-500">:</span>
              <div className="bg-slate-800 border border-slate-700 px-3 py-2 rounded-xl">
                <span className="text-xl font-bold text-rose-400 block">
                  {String(timeLeft.seconds).padStart(2, '0')}
                </span>
                <span className="text-[9px] uppercase tracking-wider text-slate-400">SEC</span>
              </div>
            </div>
          </div>
        </div>

        {/* Product items */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {resolvedProducts.map(product => (
            <ProductCard key={product._id} product={product} onNavigate={onNavigate} />
          ))}
        </div>
      </div>
    </section>
  );
};
