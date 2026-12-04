import React, { useState, useEffect } from 'react';
import { LayoutTemplate, Sparkles, AlertCircle } from 'lucide-react';
import { HomepageLayout } from '../../server/db/types.js';
import { api } from '../api.js';
import { HomepageRenderer } from '../components/homepage/HomepageRenderer.js';
import { useAuth } from '../context/AuthContext.js';

interface HomePageProps {
  onNavigate: (route: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const { isAdmin } = useAuth();
  const [layout, setLayout] = useState<HomepageLayout | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api.homepage
      .getPublished()
      .then(res => {
        setLayout(res.layout);
      })
      .catch(err => {
        console.error('Failed to load published homepage layout:', err);
        setError(err.message || 'Failed to load homepage');
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-4">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">
          Loading Dynamic Homepage...
        </p>
      </div>
    );
  }

  if (error || !layout) {
    return (
      <div className="max-w-md mx-auto py-24 px-4 text-center">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-900">Failed to load storefront</h2>
        <p className="text-xs text-slate-500 mt-1">{error || 'Layout not available'}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Floating admin quick edit banner */}
      {isAdmin && (
        <div className="bg-amber-500/10 border-b border-amber-500/20 py-2 px-4 flex items-center justify-between text-xs text-amber-900">
          <div className="flex items-center gap-2 font-medium">
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>
              Storefront is dynamically rendering <strong>Published Layout v{layout.version}</strong> ({layout.sections.length} active sections).
            </span>
          </div>
          <button
            onClick={() => onNavigate('/admin/homepage')}
            className="flex items-center gap-1.5 px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg shadow-xs transition"
          >
            <LayoutTemplate className="w-3.5 h-3.5" />
            <span>Open Visual Homepage Builder</span>
          </button>
        </div>
      )}

      {/* Dynamic Homepage Sections */}
      <HomepageRenderer layout={layout} onNavigate={onNavigate} />
    </div>
  );
};
