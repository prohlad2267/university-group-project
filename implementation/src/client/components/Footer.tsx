import React from 'react';
import { ShieldCheck, Truck, RotateCcw, Headphones, Lock } from 'lucide-react';

interface FooterProps {
  onNavigate: (route: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="bg-slate-950 text-slate-400 text-xs border-t border-slate-900 mt-20">
      {/* Value propositions banner */}
      <div className="border-b border-slate-900 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center md:text-left">
          <div className="flex items-center gap-3 justify-center md:justify-start">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-indigo-400 flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-semibold text-white text-sm">Free Express Dispatch</h4>
              <p className="text-slate-400 text-[11px] mt-0.5">Complimentary for orders over $75</p>
            </div>
          </div>

          <div className="flex items-center gap-3 justify-center md:justify-start">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-indigo-400 flex items-center justify-center shrink-0">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-semibold text-white text-sm">30-Day Hassle Free</h4>
              <p className="text-slate-400 text-[11px] mt-0.5">Seamless returns & exchanges</p>
            </div>
          </div>

          <div className="flex items-center gap-3 justify-center md:justify-start">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-indigo-400 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-semibold text-white text-sm">Encrypted Payments</h4>
              <p className="text-slate-400 text-[11px] mt-0.5">Level 1 PCI DSS security standards</p>
            </div>
          </div>

          <div className="flex items-center gap-3 justify-center md:justify-start">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-indigo-400 flex items-center justify-center shrink-0">
              <Headphones className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-semibold text-white text-sm">24/7 Dedicated Care</h4>
              <p className="text-slate-400 text-[11px] mt-0.5">Live expert consultation & support</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main footer directory */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-2 md:grid-cols-5 gap-8">
        <div className="col-span-2 space-y-4">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => onNavigate('/')}>
            <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-black">
              N
            </div>
            <span className="text-lg font-bold text-white tracking-tight">NovaStore</span>
          </div>
          <p className="text-slate-400 max-w-sm text-xs leading-relaxed">
            The next-generation enterprise commerce ecosystem engineered with MySQL 8.0, high-fidelity variant generation, and an interactive visual homepage builder.
          </p>
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>SOC2 Type II Certified &amp; GDPR Compliant</span>
          </div>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-3">Catalog</h4>
          <ul className="space-y-2">
            <li><button onClick={() => onNavigate('/products')} className="hover:text-white transition">All Products</button></li>
            <li><button onClick={() => onNavigate('/products?category=Electronics')} className="hover:text-white transition">Electronics</button></li>
            <li><button onClick={() => onNavigate('/products?category=Apparel & Fashion')} className="hover:text-white transition">Apparel</button></li>
            <li><button onClick={() => onNavigate('/products?category=Footwear')} className="hover:text-white transition">Footwear</button></li>
            <li><button onClick={() => onNavigate('/products?category=Home & Living')} className="hover:text-white transition">Home &amp; Living</button></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-3">Customer Support</h4>
          <ul className="space-y-2">
            <li><button onClick={() => onNavigate('/account?tab=orders')} className="hover:text-white transition">Order Tracking</button></li>
            <li><button onClick={() => onNavigate('/account?tab=wishlist')} className="hover:text-white transition">Wishlist</button></li>
            <li><button onClick={() => onNavigate('/account')} className="hover:text-white transition">Account Security</button></li>
            <li><span className="text-slate-500">Shipping Policy</span></li>
            <li><span className="text-slate-500">Returns &amp; Warranty</span></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-3">Admin &amp; Tools</h4>
          <ul className="space-y-2">
            <li><button onClick={() => onNavigate('/admin')} className="text-indigo-400 hover:text-indigo-300 transition font-medium">Admin Dashboard</button></li>
            <li><button onClick={() => onNavigate('/admin/homepage')} className="text-amber-400 hover:text-amber-300 transition font-medium">Visual Homepage Builder</button></li>
            <li><button onClick={() => onNavigate('/admin/products')} className="hover:text-white transition">Variant Matrix Generator</button></li>
            <li><button onClick={() => onNavigate('/admin/orders')} className="hover:text-white transition">Order Fulfillment</button></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-900 py-6 text-center text-slate-500 text-[11px]">
        © 2026 NovaStore Inc. All rights reserved. Architected for scale with MySQL relational database model.
      </div>
    </footer>
  );
};
