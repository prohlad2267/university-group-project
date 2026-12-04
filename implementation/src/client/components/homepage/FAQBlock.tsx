import React, { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { HomepageSection } from '../../../server/db/types.js';

interface FAQBlockProps {
  section: HomepageSection;
}

export const FAQBlock: React.FC<FAQBlockProps> = ({ section }) => {
  const { settings } = section;
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const defaultFaqs = [
    {
      q: 'How fast is standard and express shipping dispatched?',
      a: 'Orders placed before 2:00 PM EST Monday through Friday are processed and handed to FedEx/UPS the same day. Standard ground delivery takes 3–5 business days, and Priority Air delivers in 1–2 business days.',
    },
    {
      q: 'What is your warranty and 30-day return policy?',
      a: 'We offer an unconditional 30-day risk-free guarantee. If you are not completely satisfied with fit or acoustic performance, initiate a return via your account dashboard for an instant prepaid return label.',
    },
    {
      q: 'Are all products authentic and factory warranted?',
      a: 'Yes. NovaStore is an authorized retail partner for Apple, Sony, and specialized artisan brands. Every item includes the full manufacturer limited warranty plus complimentary technical support.',
    },
    {
      q: 'How does the variant selector handle real-time stock?',
      a: 'Our inventory engine tracks each exact size/color combination atomically in MySQL. Out-of-stock variations are clearly flagged to prevent overselling.',
    },
  ];

  const faqs = settings.items || defaultFaqs;

  return (
    <section
      className="py-14"
      style={{
        paddingTop: settings.paddingTop !== undefined ? `${settings.paddingTop}px` : undefined,
        paddingBottom: settings.paddingBottom !== undefined ? `${settings.paddingBottom}px` : undefined,
      }}
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 uppercase tracking-widest mb-1">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Got Questions?</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {settings.title || 'Frequently Asked Questions'}
          </h2>
          {settings.subtitle && (
            <p className="text-slate-500 text-sm mt-1">{settings.subtitle}</p>
          )}
        </div>

        <div className="space-y-3">
          {faqs.map((faq: any, idx: number) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className="border border-slate-200 rounded-xl overflow-hidden bg-white transition hover:border-slate-300"
              >
                <button
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 font-semibold text-slate-800 text-sm sm:text-base"
                >
                  <span>{faq.q || faq.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-indigo-600' : ''
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="p-4 sm:p-5 pt-0 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-50">
                        {faq.a || faq.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
