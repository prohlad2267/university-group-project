import React from 'react';
import { Star, Quote, CheckCircle2 } from 'lucide-react';
import { HomepageSection } from '../../../server/db/types.js';

interface TestimonialsBlockProps {
  section: HomepageSection;
}

export const TestimonialsBlock: React.FC<TestimonialsBlockProps> = ({ section }) => {
  const { settings } = section;

  const defaultTestimonials = [
    {
      id: 't1',
      name: 'Julian Hayes',
      role: 'Industrial Designer, SF',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      comment: 'The MacBook Air M4 arrived in less than 24 hours. The fit, finish, and battery runtime easily carry me through double studio shifts.',
      rating: 5,
      product: 'MacBook Air M4',
    },
    {
      id: 't2',
      name: 'Maya Lin',
      role: 'Audio Engineer',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      comment: 'The Sony WH-1000XM5 headphones have the most transparent noise cancellation I have tested. Superb frequency balance and zero ear fatigue.',
      rating: 5,
      product: 'Sony WH-1000XM5 ANC',
    },
    {
      id: 't3',
      name: 'Liam Vance',
      role: 'Marathoner & Coach',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
      comment: 'The Air Pulse runners have logged 300+ road miles with zero knee irritation. The responsive nitrogen foam is legit.',
      rating: 5,
      product: 'Air Pulse Runner 3.0',
    },
  ];

  const items = settings.items || defaultTestimonials;

  return (
    <section
      className="py-16 bg-slate-50 border-y border-slate-100"
      style={{
        paddingTop: settings.paddingTop !== undefined ? `${settings.paddingTop}px` : undefined,
        paddingBottom: settings.paddingBottom !== undefined ? `${settings.paddingBottom}px` : undefined,
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {settings.title || 'Verified Community Reviews'}
          </h2>
          {settings.subtitle && (
            <p className="text-slate-500 text-sm mt-1.5">{settings.subtitle}</p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {items.map((item: any) => (
            <div
              key={item.id}
              className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-1 text-amber-400 mb-3">
                  {[...Array(item.rating || 5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-current" />
                  ))}
                </div>
                <p className="text-slate-700 text-xs sm:text-sm leading-relaxed italic">
                  "{item.comment}"
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-3">
                <img
                  src={item.avatar}
                  alt={item.name}
                  className="w-10 h-10 rounded-full object-cover border border-slate-200"
                />
                <div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-bold text-slate-900">{item.name}</span>
                    <span title="Verified Customer">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 block">{item.role}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
