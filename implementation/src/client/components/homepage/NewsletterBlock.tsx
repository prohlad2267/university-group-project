import React, { useState } from 'react';
import { Mail, CheckCircle2, ArrowRight } from 'lucide-react';
import { HomepageSection } from '../../../server/db/types.js';

interface NewsletterBlockProps {
  section: HomepageSection;
}

export const NewsletterBlock: React.FC<NewsletterBlockProps> = ({ section }) => {
  const { settings } = section;
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
    }
  };

  return (
    <section
      className="py-16 relative overflow-hidden"
      style={{
        paddingTop: settings.paddingTop !== undefined ? `${settings.paddingTop}px` : undefined,
        paddingBottom: settings.paddingBottom !== undefined ? `${settings.paddingBottom}px` : undefined,
        backgroundColor: settings.backgroundColor || '#111827',
        color: settings.textColor || '#FFFFFF',
      }}
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
        <div className="w-12 h-12 rounded-2xl bg-indigo-600/30 text-indigo-400 border border-indigo-500/30 flex items-center justify-center mx-auto mb-4">
          <Mail className="w-6 h-6" />
        </div>

        <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
          {settings.title || 'Join the Nova Inner Circle'}
        </h2>

        <p className="mt-2 text-sm sm:text-base text-slate-300 max-w-xl mx-auto">
          {settings.subtitle || 'Receive exclusive early access to hardware drops, seasonal lookbooks, and $15 off your first order.'}
        </p>

        {subscribed ? (
          <div className="mt-6 inline-flex items-center gap-2 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-5 py-3 rounded-xl text-sm font-semibold">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            <span>Thank you for subscribing! Check your inbox for your $15 discount code.</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 max-w-md mx-auto flex flex-col sm:flex-row gap-2">
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Enter your email address"
              required
              className="flex-1 bg-slate-800 border border-slate-700 text-white placeholder-slate-400 text-xs sm:text-sm rounded-xl px-4 py-3.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              className="px-6 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition"
            >
              <span>Subscribe</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>
    </section>
  );
};
