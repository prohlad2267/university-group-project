import React, { useState, useEffect, useRef } from 'react';
import { X, ChevronLeft, ChevronRight, Clock, Sparkles, Tag, ArrowRight } from 'lucide-react';
import { Campaign } from '../../server/db/types.js';
import { api } from '../api.js';

interface CampaignPopupProps {
  onNavigate?: (route: string) => void;
}

export const CampaignPopup: React.FC<CampaignPopupProps> = ({ onNavigate }) => {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [secondsRemainingInView, setSecondsRemainingInView] = useState<number>(0);
  const [timeRemainingMap, setTimeRemainingMap] = useState<{ [id: string]: { days: number; hours: number; minutes: number; seconds: number } }>({});

  const autoDismissTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Only load if not explicitly dismissed in session
    const hasDismissed = sessionStorage.getItem('novastore_campaign_dismissed');
    if (hasDismissed === 'true') return;

    api.homepage.getActiveCampaigns()
      .then(res => {
        if (res?.campaigns && res.campaigns.length > 0) {
          setCampaigns(res.campaigns);
          setIsOpen(true);
        }
      })
      .catch(err => {
        console.warn('Could not fetch active campaigns for modal popup:', err);
      });
  }, []);

  const activeCamp = campaigns[currentIndex];

  // Auto-dismiss countdown based on active campaign's displayDurationSeconds
  useEffect(() => {
    if (!isOpen || !activeCamp) return;

    const duration = activeCamp.displayDurationSeconds && activeCamp.displayDurationSeconds > 0
      ? activeCamp.displayDurationSeconds
      : 20;

    setSecondsRemainingInView(duration);

    if (autoDismissTimerRef.current) {
      clearInterval(autoDismissTimerRef.current);
    }

    autoDismissTimerRef.current = setInterval(() => {
      setSecondsRemainingInView(prev => {
        if (prev <= 1) {
          if (autoDismissTimerRef.current) clearInterval(autoDismissTimerRef.current);
          handleClose();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (autoDismissTimerRef.current) {
        clearInterval(autoDismissTimerRef.current);
      }
    };
  }, [isOpen, currentIndex, activeCamp]);

  // Real-time Campaign Active Countdown Timer (shown on top of campaign image)
  useEffect(() => {
    if (!campaigns.length) return;

    const updateCountdowns = () => {
      const now = Date.now();
      const updated: { [id: string]: { days: number; hours: number; minutes: number; seconds: number } } = {};

      campaigns.forEach(c => {
        const targetTime = c.countdownEnd ? new Date(c.countdownEnd).getTime() : new Date(c.endDate || Date.now() + 7 * 86400000).getTime();
        const diff = Math.max(0, targetTime - now);

        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);

        updated[c._id] = { days, hours, minutes, seconds };
      });

      setTimeRemainingMap(updated);
    };

    updateCountdowns();
    const interval = setInterval(updateCountdowns, 1000);
    return () => clearInterval(interval);
  }, [campaigns]);

  const handleClose = () => {
    setIsOpen(false);
    sessionStorage.setItem('novastore_campaign_dismissed', 'true');
    if (autoDismissTimerRef.current) {
      clearInterval(autoDismissTimerRef.current);
    }
  };

  const handlePrev = () => {
    setCurrentIndex(prev => (prev === 0 ? campaigns.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex(prev => (prev === campaigns.length - 1 ? 0 : prev + 1));
  };

  const handleAction = () => {
    handleClose();
    if (onNavigate) {
      onNavigate(activeCamp.actionUrl || '/products');
    }
  };

  if (!isOpen || !activeCamp) return null;

  const currentCountdown = timeRemainingMap[activeCamp._id] || { days: 0, hours: 0, minutes: 0, seconds: 0 };
  const totalDisplaySecs = activeCamp.displayDurationSeconds || 20;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-in fade-in duration-300">
      <div className="relative w-full max-w-lg bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-100 flex flex-col group">
        
        {/* Top progress bar for auto-dismiss timer */}
        <div className="h-1.5 w-full bg-slate-100 overflow-hidden">
          <div
            className="h-full bg-indigo-600 transition-all duration-1000 ease-linear"
            style={{ width: `${(secondsRemainingInView / totalDisplaySecs) * 100}%` }}
          />
        </div>

        {/* Close button (cross button) */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 z-30 p-2 rounded-full bg-slate-900/60 hover:bg-slate-900 text-white backdrop-blur-md transition-all shadow-md hover:scale-105"
          title="Close campaign popup"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Auto dismiss countdown badge */}
        <div className="absolute top-4 left-4 z-30 px-2.5 py-1 rounded-full bg-slate-900/60 text-white/90 backdrop-blur-md text-[10px] font-bold flex items-center gap-1">
          <Clock className="w-3 h-3 text-indigo-300" />
          <span>Auto-closing in {secondsRemainingInView}s</span>
        </div>

        {/* Campaign Hero Image & Countdown Container */}
        <div className="relative aspect-16/10 w-full bg-slate-900 overflow-hidden">
          {activeCamp.thumbnailImage ? (
            <img
              src={activeCamp.thumbnailImage}
              alt={activeCamp.title}
              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-indigo-900 via-slate-900 to-purple-950 flex flex-col items-center justify-center p-6 text-center text-white">
              <Sparkles className="w-12 h-12 text-indigo-400 mb-2 animate-bounce" />
              <h2 className="text-2xl font-black">{activeCamp.title}</h2>
              <p className="text-xs text-indigo-200 mt-1 max-w-xs">{activeCamp.bannerText}</p>
            </div>
          )}

          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent pointer-events-none" />

          {/* COUNTDOWN TIMER: Displayed on TOP of the campaign image */}
          <div className="absolute top-14 inset-x-4 z-20 flex flex-col items-center justify-center">
            <div className="bg-slate-950/85 backdrop-blur-md border border-white/20 text-white rounded-2xl px-4 py-2 shadow-2xl flex items-center gap-3">
              <div className="flex items-center gap-1 text-amber-400 font-bold text-[11px] uppercase tracking-wider">
                <Clock className="w-3.5 h-3.5 animate-pulse" />
                <span>Ends In:</span>
              </div>
              <div className="flex items-center gap-1 font-mono font-black text-sm">
                <div className="bg-white/10 px-2 py-0.5 rounded-lg text-center min-w-[32px]">
                  <span>{String(currentCountdown.days).padStart(2, '0')}</span>
                  <span className="block text-[8px] font-sans font-semibold text-slate-400 -mt-0.5">DAYS</span>
                </div>
                <span className="text-white/60">:</span>
                <div className="bg-white/10 px-2 py-0.5 rounded-lg text-center min-w-[32px]">
                  <span>{String(currentCountdown.hours).padStart(2, '0')}</span>
                  <span className="block text-[8px] font-sans font-semibold text-slate-400 -mt-0.5">HRS</span>
                </div>
                <span className="text-white/60">:</span>
                <div className="bg-white/10 px-2 py-0.5 rounded-lg text-center min-w-[32px]">
                  <span>{String(currentCountdown.minutes).padStart(2, '0')}</span>
                  <span className="block text-[8px] font-sans font-semibold text-slate-400 -mt-0.5">MIN</span>
                </div>
                <span className="text-white/60">:</span>
                <div className="bg-white/10 px-2 py-0.5 rounded-lg text-center min-w-[32px] text-amber-400">
                  <span>{String(currentCountdown.seconds).padStart(2, '0')}</span>
                  <span className="block text-[8px] font-sans font-semibold text-amber-300/80 -mt-0.5">SEC</span>
                </div>
              </div>
            </div>
          </div>

          {/* Discount Badge */}
          {activeCamp.discountValue > 0 && (
            <div className="absolute bottom-4 left-4 z-20">
              <span className="px-3 py-1 rounded-xl bg-rose-500 text-white font-black text-xs uppercase tracking-wider flex items-center gap-1 shadow-lg">
                <Tag className="w-3.5 h-3.5" />
                <span>{activeCamp.discountValue}% OFF SPECIAL</span>
              </span>
            </div>
          )}

          {/* Carousel Arrows (if multiple campaigns) */}
          {campaigns.length > 1 && (
            <>
              <button
                onClick={handlePrev}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-slate-900/60 hover:bg-slate-900 text-white backdrop-blur-md transition-all shadow-md hover:scale-110"
                title="Previous campaign"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={handleNext}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-slate-900/60 hover:bg-slate-900 text-white backdrop-blur-md transition-all shadow-md hover:scale-110"
                title="Next campaign"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}
        </div>

        {/* Content Details */}
        <div className="p-6 space-y-4">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-md">
                {activeCamp.type === 'flash_sale' ? 'Flash Promotion' : 'Featured Campaign'}
              </span>
              {campaigns.length > 1 && (
                <span className="text-xs font-bold text-slate-400">
                  {currentIndex + 1} of {campaigns.length}
                </span>
              )}
            </div>
            <h3 className="text-xl font-black text-slate-900 mt-2 tracking-tight">
              {activeCamp.title}
            </h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              {activeCamp.bannerText || 'Limited time promotional event across curated catalog essentials.'}
            </p>
          </div>

          {/* Carousel Indicator Dots */}
          {campaigns.length > 1 && (
            <div className="flex items-center justify-center gap-1.5 pt-1">
              {campaigns.map((c, idx) => (
                <button
                  key={c._id}
                  onClick={() => setCurrentIndex(idx)}
                  className={`h-2 rounded-full transition-all ${
                    idx === currentIndex ? 'w-6 bg-indigo-600' : 'w-2 bg-slate-200 hover:bg-slate-300'
                  }`}
                  title={`Go to campaign ${idx + 1}`}
                />
              ))}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={handleClose}
              className="flex-1 py-3 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-2xl text-xs font-bold transition"
            >
              Maybe Later
            </button>
            <button
              onClick={handleAction}
              className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-xs font-black shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition hover:scale-[1.02]"
            >
              <span>{activeCamp.buttonText || 'Claim Offer'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
