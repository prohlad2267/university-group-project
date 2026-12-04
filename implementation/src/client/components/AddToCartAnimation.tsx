import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCart } from '../context/CartContext.js';

export const AddToCartAnimation: React.FC = () => {
  const { flyItems, cartToast } = useCart();

  // Target cart button in top right of viewport
  const targetX = window.innerWidth - 70;
  const targetY = 32;

  return (
    <>
      {/* Flying image particle */}
      <AnimatePresence>
        {flyItems.map(item => (
          <motion.div
            key={item.id}
            initial={{
              position: 'fixed',
              left: item.startX - 24,
              top: item.startY - 24,
              width: 52,
              height: 52,
              opacity: 1,
              scale: 1,
              zIndex: 9999,
              pointerEvents: 'none',
              borderRadius: '12px',
              overflow: 'hidden',
              boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.4)',
            }}
            animate={{
              left: targetX,
              top: targetY,
              width: 24,
              height: 24,
              opacity: 0.75,
              scale: 0.35,
            }}
            exit={{ opacity: 0, scale: 0.1 }}
            transition={{
              duration: 0.65,
              ease: [0.2, 0.8, 0.2, 1],
            }}
            className="border-2 border-indigo-500 bg-white"
          >
            <img src={item.image} alt="Cart item" className="w-full h-full object-cover" />
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Confirmation toast */}
      <AnimatePresence>
        {cartToast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl border border-slate-700 text-sm font-medium"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>{cartToast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
