import React, { useState, useEffect } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  GripVertical,
  Plus,
  Trash2,
  Copy,
  Eye,
  EyeOff,
  ChevronUp,
  ChevronDown,
  Monitor,
  Tablet,
  Smartphone,
  CheckCircle2,
  Save,
  Send,
  History,
  RotateCcw,
  Sparkles,
  ArrowLeft,
  Layout,
  Layers,
  Settings2,
  Sliders,
  Type,
  Image as ImageIcon,
  Grid,
  Zap,
  HelpCircle,
  Mail,
  Palette,
  PlayCircle,
} from 'lucide-react';
import {
  HomepageLayout,
  HomepageSection,
  HomepageVersion,
  SectionType,
  Product,
} from '../../../server/db/types.js';
import { api } from '../../api.js';
import { useAuth } from '../../context/AuthContext.js';
import { HomepageRenderer } from '../../components/homepage/HomepageRenderer.js';

interface VisualHomepageBuilderProps {
  onNavigate: (route: string) => void;
}

// Draggable Section Item on the live canvas
const SortableSectionCard: React.FC<{
  section: HomepageSection;
  isActive: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onToggleEnabled: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
  children: React.ReactNode;
}> = ({
  section,
  isActive,
  onSelect,
  onDelete,
  onDuplicate,
  onToggleEnabled,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
  children,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      className={`group relative transition-all rounded-xl my-4 ${
        isActive
          ? 'ring-2 ring-indigo-600 shadow-xl'
          : 'hover:ring-1 hover:ring-indigo-300'
      } ${!section.enabled ? 'opacity-40 grayscale-75' : ''}`}
    >
      {/* Floating control toolbar */}
      <div className="absolute top-3 right-3 z-30 flex items-center gap-1 bg-slate-900/90 backdrop-blur-md text-white px-2 py-1 rounded-xl shadow-lg border border-slate-700 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300 px-1 border-r border-slate-700">
          {section.name}
        </span>

        {/* Drag handle */}
        <button
          {...attributes}
          {...listeners}
          className="p-1 hover:text-indigo-400 cursor-grab active:cursor-grabbing"
          title="Drag to Reorder"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </button>

        {/* Up / Down */}
        <button
          onClick={e => {
            e.stopPropagation();
            onMoveUp();
          }}
          disabled={!canMoveUp}
          className="p-1 hover:text-indigo-400 disabled:opacity-30"
          title="Move Up"
        >
          <ChevronUp className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={e => {
            e.stopPropagation();
            onMoveDown();
          }}
          disabled={!canMoveDown}
          className="p-1 hover:text-indigo-400 disabled:opacity-30"
          title="Move Down"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>

        {/* Duplicate */}
        <button
          onClick={e => {
            e.stopPropagation();
            onDuplicate();
          }}
          className="p-1 hover:text-indigo-400"
          title="Duplicate Section"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>

        {/* Visibility */}
        <button
          onClick={e => {
            e.stopPropagation();
            onToggleEnabled();
          }}
          className="p-1 hover:text-indigo-400"
          title={section.enabled ? 'Hide Section' : 'Show Section'}
        >
          {section.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-rose-400" />}
        </button>

        {/* Delete */}
        <button
          onClick={e => {
            e.stopPropagation();
            onDelete();
          }}
          className="p-1 hover:text-rose-400"
          title="Delete Section"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {children}
    </div>
  );
};

export const VisualHomepageBuilder: React.FC<VisualHomepageBuilderProps> = ({ onNavigate }) => {
  const { user, loading: authLoading, isAdmin } = useAuth();
  const [draftLayout, setDraftLayout] = useState<HomepageLayout | null>(null);
  const [sections, setSections] = useState<HomepageSection[]>([]);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [versionHistory, setVersionHistory] = useState<HomepageVersion[]>([]);
  const [showVersions, setShowVersions] = useState(false);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Load draft layout and all products
  useEffect(() => {
    if (authLoading) return;
    if (!user || !isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    Promise.all([api.homepage.getDraft(), api.products.list({ limit: 50 })])
      .then(([layoutRes, prodRes]) => {
        setDraftLayout(layoutRes.layout);
        setSections(layoutRes.layout.sections || []);
        if (layoutRes.layout.sections?.length > 0) {
          setActiveSectionId(layoutRes.layout.sections[0].id);
        }
        setAllProducts(prodRes.products || []);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, [authLoading, user, isAdmin]);

  const activeSection = sections.find(s => s.id === activeSectionId) || null;

  // Handle Drag & Drop reorder
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setSections(items => {
        const oldIndex = items.findIndex(i => i.id === active.id);
        const newIndex = items.findIndex(i => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
      setSaveStatus('Unsaved Changes');
    }
  };

  // Add new block to page
  const handleAddSection = (type: SectionType) => {
    const id = 'sec_' + Math.random().toString(36).substring(2, 9);
    const names: Record<SectionType, string> = {
      hero: 'Hero Showcase',
      productGrid: 'Product Grid',
      productCarousel: 'Product Carousel',
      categoryGrid: 'Category Grid',
      categoryCarousel: 'Category Carousel',
      banner: 'Promotional Banner',
      flashSale: 'Flash Sale & Countdown',
      brandGrid: 'Brand Showcase',
      testimonials: 'Testimonials',
      faq: 'FAQ Accordion',
      newsletter: 'Newsletter Form',
      richText: 'Rich Text Block',
      spacer: 'Spacer Divider',
    };

    const newSection: HomepageSection = {
      id,
      type,
      name: names[type] || 'New Section',
      enabled: true,
      settings: {
        title: names[type],
        subtitle: 'Explore our latest collection curated for quality.',
        productSource: 'best_selling',
        limit: 8,
        columns: 4,
        paddingTop: 48,
        paddingBottom: 48,
        animation: 'fade-up',
      },
    };

    setSections(prev => [...prev, newSection]);
    setActiveSectionId(id);
    setSaveStatus('Unsaved Changes');
  };

  const handleDuplicateSection = (secId: string) => {
    const target = sections.find(s => s.id === secId);
    if (!target) return;
    const duplicated: HomepageSection = {
      ...JSON.parse(JSON.stringify(target)),
      id: 'sec_' + Math.random().toString(36).substring(2, 9),
      name: `${target.name} (Copy)`,
    };
    const index = sections.findIndex(s => s.id === secId);
    const updated = [...sections];
    updated.splice(index + 1, 0, duplicated);
    setSections(updated);
    setActiveSectionId(duplicated.id);
    setSaveStatus('Unsaved Changes');
  };

  const handleDeleteSection = (secId: string) => {
    if (sections.length <= 1) {
      alert('The homepage layout must have at least one section.');
      return;
    }
    const updated = sections.filter(s => s.id !== secId);
    setSections(updated);
    if (activeSectionId === secId) {
      setActiveSectionId(updated[0]?.id || null);
    }
    setSaveStatus('Unsaved Changes');
  };

  const handleMove = (secId: string, direction: 'up' | 'down') => {
    const index = sections.findIndex(s => s.id === secId);
    if (index === -1) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sections.length) return;
    const updated = arrayMove(sections, index, targetIndex);
    setSections(updated);
    setSaveStatus('Unsaved Changes');
  };

  const handleToggleEnabled = (secId: string) => {
    setSections(prev =>
      prev.map(s => (s.id === secId ? { ...s, enabled: !s.enabled } : s))
    );
    setSaveStatus('Unsaved Changes');
  };

  const handleUpdateActiveSettings = (field: string, val: any) => {
    if (!activeSectionId) return;
    setSections(prev =>
      prev.map(s => {
        if (s.id === activeSectionId) {
          return {
            ...s,
            settings: {
              ...s.settings,
              [field]: val,
            },
          };
        }
        return s;
      })
    );
    setSaveStatus('Unsaved Changes');
  };

  // Save Draft
  const handleSaveDraft = async () => {
    try {
      setSaveStatus('Saving Draft...');
      await api.homepage.saveDraft(sections);
      setSaveStatus('Draft Saved');
      setTimeout(() => setSaveStatus(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Save draft failed');
      setSaveStatus('Save Failed');
    }
  };

  // Publish to Storefront
  const handlePublish = async () => {
    try {
      setSaveStatus('Publishing...');
      const res = await api.homepage.publish(sections);
      setSaveStatus(`Published v${res.layout.version}!`);
      setTimeout(() => setSaveStatus(null), 4000);
    } catch (err: any) {
      alert(err.message || 'Publish failed');
      setSaveStatus('Publish Failed');
    }
  };

  // Version history
  const handleOpenVersions = async () => {
    try {
      const res = await api.homepage.getVersions();
      setVersionHistory(res.versions || []);
      setShowVersions(true);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleRestoreVersion = async (verId: string) => {
    const isDefault = verId === 'default' || verId === 'factory';
    const confirmMsg = isDefault
      ? 'Reset homepage to clean factory defaults? Your current working draft will be replaced with standard sections.'
      : 'Restore this revision? Your current working draft will be replaced.';
    if (!confirm(confirmMsg)) return;

    try {
      setSaveStatus('Restoring layout...');
      const res = await api.homepage.restoreVersion(verId);
      if (res?.layout?.sections) {
        setSections(res.layout.sections);
        setDraftLayout(res.layout);
        if (res.layout.sections.length > 0) {
          setActiveSectionId(res.layout.sections[0].id);
        }
      }
      setShowVersions(false);
      setSaveStatus(isDefault ? 'Restored Factory Layout' : 'Restored Revision');
      setTimeout(() => setSaveStatus(null), 3500);
    } catch (err: any) {
      alert(err.message || 'Failed to restore homepage layout');
      setSaveStatus('Restore Failed');
    }
  };

  if (loading || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs uppercase tracking-widest text-slate-400">Loading Visual Homepage Editor...</span>
        </div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 text-center shadow-2xl space-y-4">
          <h2 className="text-xl font-black text-slate-900">Administrator Access Required</h2>
          <p className="text-xs text-slate-500">
            Please sign in with an admin account to use the Visual Homepage Builder.
          </p>
          <div className="flex gap-2 pt-2">
            <button
              onClick={() => onNavigate('/login?redirect=/admin/homepage')}
              className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold"
            >
              Sign In as Admin
            </button>
            <button
              onClick={() => onNavigate('/')}
              className="flex-1 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold"
            >
              Back to Store
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Prepared canvas layout object
  const canvasLayout: HomepageLayout = {
    _id: 'canvas_preview',
    status: 'draft',
    version: draftLayout?.version || 1,
    title: 'Canvas Layout',
    sections: sections.map(s => {
      // populate mock/real products for immediate visual feedback on canvas
      const sCopy: any = { ...s };
      if (s.type === 'productGrid' || s.type === 'productCarousel' || s.type === 'flashSale') {
        if (s.settings.productSource === 'manual' && s.settings.manualProductIds?.length) {
          sCopy.resolvedProducts = allProducts.filter(p => s.settings.manualProductIds?.includes(p._id));
        } else {
          sCopy.resolvedProducts = allProducts.slice(0, s.settings.limit || 8);
        }
      }
      return sCopy;
    }),
    updatedBy: 'admin',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* 1. TOP HEADER TOOLBAR */}
      <header className="h-14 border-b border-slate-800 bg-slate-900/90 backdrop-blur-md px-4 flex items-center justify-between z-30 shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate('/admin')}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
            title="Return to Admin Suite"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-xs font-bold text-white flex items-center gap-1.5">
              <Layout className="w-4 h-4 text-indigo-400" />
              <span>Visual Homepage Builder</span>
            </h1>
            <span className="text-[10px] text-slate-400 block -mt-0.5">
              Draft v{draftLayout?.version || 1} • {sections.length} Sections
            </span>
          </div>
        </div>

        {/* Viewport device switcher */}
        <div className="hidden sm:flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setViewport('desktop')}
            className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${
              viewport === 'desktop' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
            title="Desktop Mode (100%)"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span className="hidden md:inline text-[11px]">Desktop</span>
          </button>
          <button
            onClick={() => setViewport('tablet')}
            className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${
              viewport === 'tablet' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
            title="Tablet View (768px)"
          >
            <Tablet className="w-3.5 h-3.5" />
            <span className="hidden md:inline text-[11px]">Tablet</span>
          </button>
          <button
            onClick={() => setViewport('mobile')}
            className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${
              viewport === 'mobile' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
            title="Mobile View (375px)"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span className="hidden md:inline text-[11px]">Mobile</span>
          </button>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2">
          {saveStatus && (
            <span className="text-[11px] font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-1 rounded-lg">
              {saveStatus}
            </span>
          )}

          <button
            onClick={handleOpenVersions}
            className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl border border-slate-700 text-xs font-semibold flex items-center gap-1.5"
            title="Version Snapshots"
          >
            <History className="w-3.5 h-3.5" />
            <span className="hidden md:inline">History</span>
          </button>

          <button
            onClick={() => setIsPreviewMode(!isPreviewMode)}
            className={`p-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
              isPreviewMode
                ? 'bg-emerald-600 border-emerald-500 text-white'
                : 'border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{isPreviewMode ? 'Editing' : 'Preview'}</span>
          </button>

          <button
            onClick={handleSaveDraft}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
          >
            <Save className="w-3.5 h-3.5 text-indigo-400" />
            <span>Save Draft</span>
          </button>

          <button
            onClick={handlePublish}
            className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-md shadow-indigo-600/30 transition"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Publish Live</span>
          </button>
        </div>
      </header>

      {/* 2. THREE-PANE STUDIO LAYOUT */}
      <div className="flex-1 flex overflow-hidden">
        {/* LEFT SIDEBAR: BLOCK PALETTE */}
        {!isPreviewMode && (
          <aside className="w-64 border-r border-slate-800 bg-slate-900/60 overflow-y-auto p-4 space-y-5 shrink-0">
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest block mb-2">
                Block Library
              </span>
              <p className="text-[11px] text-slate-500 leading-tight">
                Click any section below to append it to your live homepage canvas.
              </p>
            </div>

            {/* Block buttons */}
            <div className="space-y-1.5">
              {[
                { type: 'hero', name: 'Hero Showcase', icon: Sparkles, desc: 'Headline, CTA & background' },
                { type: 'productGrid', name: 'Product Grid', icon: Grid, desc: 'Configurable columns & queries' },
                { type: 'productCarousel', name: 'Product Carousel', icon: PlayCircle, desc: 'Slideable product showcase' },
                { type: 'categoryGrid', name: 'Category Grid', icon: Layout, desc: 'Visual department cards' },
                { type: 'banner', name: 'Promo Banner', icon: ImageIcon, desc: 'Callouts, discounts & guarantees' },
                { type: 'flashSale', name: 'Flash Sale & Countdown', icon: Zap, desc: 'Real-time countdown timer' },
                { type: 'testimonials', name: 'Community Reviews', icon: HelpCircle, desc: 'Customer ratings & feedback' },
                { type: 'faq', name: 'FAQ Accordion', icon: HelpCircle, desc: 'Collapsible Q&A list' },
                { type: 'newsletter', name: 'Newsletter Signup', icon: Mail, desc: 'Subscriber email capture' },
                { type: 'spacer', name: 'Spacer Divider', icon: Sliders, desc: 'Whitespace padding' },
              ].map(block => {
                const IconComponent = block.icon;
                return (
                  <button
                    key={block.type}
                    onClick={() => handleAddSection(block.type as SectionType)}
                    className="w-full text-left p-2.5 rounded-xl border border-slate-800 hover:border-indigo-500/50 bg-slate-950/60 hover:bg-slate-800/80 transition group flex items-start gap-2.5"
                  >
                    <div className="p-1.5 rounded-lg bg-slate-800 group-hover:bg-indigo-600 text-slate-300 group-hover:text-white transition">
                      <IconComponent className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-slate-200 group-hover:text-white">
                        {block.name}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">{block.desc}</div>
                    </div>
                    <Plus className="w-3.5 h-3.5 text-slate-600 group-hover:text-indigo-400 mt-1" />
                  </button>
                );
              })}
            </div>

            {/* Quick Section Outline list */}
            <div className="pt-4 border-t border-slate-800">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest block mb-2">
                Canvas Outline ({sections.length})
              </span>
              <div className="space-y-1">
                {sections.map((s, idx) => (
                  <div
                    key={s.id}
                    onClick={() => setActiveSectionId(s.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between cursor-pointer transition ${
                      activeSectionId === s.id
                        ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 font-bold'
                        : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
                    }`}
                  >
                    <span className="truncate max-w-[150px]">
                      {idx + 1}. {s.name}
                    </span>
                    {!s.enabled && <span className="text-[9px] text-rose-400 font-bold">OFF</span>}
                  </div>
                ))}
              </div>
            </div>
          </aside>
        )}

        {/* CENTER LIVE CANVAS */}
        <main className="flex-1 overflow-y-auto bg-slate-950/90 flex justify-center p-4 sm:p-6">
          <div
            className={`transition-all duration-300 bg-white text-slate-900 rounded-3xl overflow-hidden shadow-2xl relative ${
              viewport === 'mobile'
                ? 'w-[375px] my-4 ring-8 ring-slate-800'
                : viewport === 'tablet'
                ? 'w-[768px] my-4 ring-8 ring-slate-800'
                : 'w-full max-w-6xl'
            }`}
          >
            {isPreviewMode ? (
              <HomepageRenderer layout={canvasLayout} onNavigate={onNavigate} />
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={sections.map(s => s.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="divide-y divide-slate-100">
                    {sections.map((sec, idx) => (
                      <SortableSectionCard
                        key={sec.id}
                        section={sec}
                        isActive={activeSectionId === sec.id}
                        onSelect={() => setActiveSectionId(sec.id)}
                        onDelete={() => handleDeleteSection(sec.id)}
                        onDuplicate={() => handleDuplicateSection(sec.id)}
                        onToggleEnabled={() => handleToggleEnabled(sec.id)}
                        onMoveUp={() => handleMove(sec.id, 'up')}
                        onMoveDown={() => handleMove(sec.id, 'down')}
                        canMoveUp={idx > 0}
                        canMoveDown={idx < sections.length - 1}
                      >
                        <HomepageRenderer
                          layout={{
                            ...canvasLayout,
                            sections: [canvasLayout.sections.find(s => s.id === sec.id) || sec],
                          }}
                          onNavigate={() => {}}
                        />
                      </SortableSectionCard>
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            )}
          </div>
        </main>

        {/* RIGHT SIDEBAR: SELECTED BLOCK SETTINGS INSPECTOR */}
        {!isPreviewMode && activeSection && (
          <aside className="w-80 border-l border-slate-800 bg-slate-900/90 overflow-y-auto p-4 space-y-6 shrink-0 text-xs">
            <div className="pb-3 border-b border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                  Settings Inspector
                </span>
                <h3 className="text-sm font-bold text-white">{activeSection.name}</h3>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                {activeSection.type}
              </span>
            </div>

            {/* 1. General Content Fields */}
            <div className="space-y-3">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5" />
                <span>Text &amp; Content</span>
              </h4>

              <div>
                <label className="text-slate-400 block mb-1">Section Label</label>
                <input
                  type="text"
                  value={activeSection.name}
                  onChange={e => {
                    setSections(prev =>
                      prev.map(s => (s.id === activeSection.id ? { ...s, name: e.target.value } : s))
                    );
                    setSaveStatus('Unsaved Changes');
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white text-xs"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Headline Title</label>
                <input
                  type="text"
                  value={activeSection.settings.title || ''}
                  onChange={e => handleUpdateActiveSettings('title', e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white text-xs"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Subtitle / Paragraph</label>
                <textarea
                  rows={2}
                  value={activeSection.settings.subtitle || ''}
                  onChange={e => handleUpdateActiveSettings('subtitle', e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white text-xs"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Badge Text</label>
                <input
                  type="text"
                  value={activeSection.settings.badge || ''}
                  onChange={e => handleUpdateActiveSettings('badge', e.target.value)}
                  placeholder="e.g. NEW SEASON"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white text-xs"
                />
              </div>

              {/* CTAs for hero / banner */}
              {(activeSection.type === 'hero' || activeSection.type === 'banner') && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-slate-400 block mb-1">Button Text</label>
                      <input
                        type="text"
                        value={activeSection.settings.ctaText || ''}
                        onChange={e => handleUpdateActiveSettings('ctaText', e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">Button Link</label>
                      <input
                        type="text"
                        value={activeSection.settings.ctaLink || ''}
                        onChange={e => handleUpdateActiveSettings('ctaLink', e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Background Image URL</label>
                    <input
                      type="text"
                      value={activeSection.settings.backgroundImage || ''}
                      onChange={e => handleUpdateActiveSettings('backgroundImage', e.target.value)}
                      placeholder="https://images.unsplash.com/..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white text-xs font-mono"
                    />
                  </div>
                </>
              )}
            </div>

            {/* 2. Product Query Data Source (If productGrid, productCarousel, flashSale) */}
            {(activeSection.type === 'productGrid' ||
              activeSection.type === 'productCarousel' ||
              activeSection.type === 'flashSale') && (
              <div className="space-y-3 pt-4 border-t border-slate-800">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Grid className="w-3.5 h-3.5" />
                  <span>Data Source Query</span>
                </h4>

                <div>
                  <label className="text-slate-400 block mb-1">Product Source</label>
                  <select
                    value={activeSection.settings.productSource || 'best_selling'}
                    onChange={e => handleUpdateActiveSettings('productSource', e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white text-xs font-medium"
                  >
                    <option value="best_selling">Top Rated &amp; Best Sellers</option>
                    <option value="latest">Newest Arrivals</option>
                    <option value="featured">Featured Handpicked</option>
                    <option value="on_sale">Discounted / On Sale</option>
                    <option value="manual">Manual Product Selection</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-slate-400 block mb-1">Items Limit</label>
                    <input
                      type="number"
                      min={2}
                      max={20}
                      value={activeSection.settings.limit || 8}
                      onChange={e => handleUpdateActiveSettings('limit', Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Columns</label>
                    <select
                      value={activeSection.settings.columns || 4}
                      onChange={e => handleUpdateActiveSettings('columns', Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white text-xs"
                    >
                      <option value={2}>2 Columns</option>
                      <option value={3}>3 Columns</option>
                      <option value={4}>4 Columns</option>
                      <option value={5}>5 Columns</option>
                    </select>
                  </div>
                </div>

                {/* Manual Product Selector */}
                {activeSection.settings.productSource === 'manual' && (
                  <div>
                    <label className="text-slate-400 block mb-1">Select Products for Grid</label>
                    <div className="max-h-40 overflow-y-auto space-y-1 bg-slate-950 p-2 rounded-lg border border-slate-800">
                      {allProducts.map(p => {
                        const isChecked = activeSection.settings.manualProductIds?.includes(p._id);
                        return (
                          <label
                            key={p._id}
                            className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer p-1 hover:bg-slate-900 rounded"
                          >
                            <input
                              type="checkbox"
                              checked={!!isChecked}
                              onChange={e => {
                                const curr = activeSection.settings.manualProductIds || [];
                                const next = e.target.checked
                                  ? [...curr, p._id]
                                  : curr.filter(id => id !== p._id);
                                handleUpdateActiveSettings('manualProductIds', next);
                              }}
                              className="rounded border-slate-700 bg-slate-800 text-indigo-600"
                            />
                            <span className="truncate">{p.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 3. Style & Layout Spacing */}
            <div className="space-y-3 pt-4 border-t border-slate-800">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5" />
                <span>Style &amp; Appearance</span>
              </h4>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Padding Top (px)</label>
                  <input
                    type="number"
                    step={4}
                    value={activeSection.settings.paddingTop ?? 48}
                    onChange={e => handleUpdateActiveSettings('paddingTop', Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white text-xs"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Padding Bottom (px)</label>
                  <input
                    type="number"
                    step={4}
                    value={activeSection.settings.paddingBottom ?? 48}
                    onChange={e => handleUpdateActiveSettings('paddingBottom', Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Background Color</label>
                <div className="flex gap-2 items-center">
                  <input
                    type="color"
                    value={activeSection.settings.backgroundColor || '#ffffff'}
                    onChange={e => handleUpdateActiveSettings('backgroundColor', e.target.value)}
                    className="w-8 h-8 rounded border border-slate-700 bg-transparent cursor-pointer"
                  />
                  <input
                    type="text"
                    value={activeSection.settings.backgroundColor || ''}
                    onChange={e => handleUpdateActiveSettings('backgroundColor', e.target.value)}
                    placeholder="#ffffff or transparent"
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-lg p-2 text-white text-xs font-mono"
                  />
                </div>
              </div>
            </div>

            {/* 4. Framer Motion Animations */}
            <div className="space-y-3 pt-4 border-t border-slate-800">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                <span>Framer Motion Animation</span>
              </h4>

              <div>
                <label className="text-slate-400 block mb-1">Entrance Effect</label>
                <select
                  value={activeSection.settings.animation || 'fade-up'}
                  onChange={e => handleUpdateActiveSettings('animation', e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white text-xs"
                >
                  <option value="none">None (Static)</option>
                  <option value="fade">Fade In</option>
                  <option value="fade-up">Fade Up (Smooth)</option>
                  <option value="fade-down">Fade Down</option>
                  <option value="zoom">Scale Zoom</option>
                  <option value="slide">Slide Left</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Duration (s)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.2"
                    max="2"
                    value={activeSection.settings.animationDuration ?? 0.6}
                    onChange={e => handleUpdateActiveSettings('animationDuration', Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white text-xs"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Delay (s)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="1"
                    value={activeSection.settings.animationDelay ?? 0}
                    onChange={e => handleUpdateActiveSettings('animationDelay', Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white text-xs"
                  />
                </div>
              </div>
            </div>

            {/* 5. Responsive Visibility */}
            <div className="space-y-3 pt-4 border-t border-slate-800">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5" />
                <span>Device Visibility</span>
              </h4>

              <div className="space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!activeSection.settings.hideOnMobile}
                    onChange={e => handleUpdateActiveSettings('hideOnMobile', e.target.checked)}
                    className="rounded border-slate-700 bg-slate-800 text-indigo-600"
                  />
                  <span className="text-slate-300">Hide on Mobile devices</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!activeSection.settings.hideOnDesktop}
                    onChange={e => handleUpdateActiveSettings('hideOnDesktop', e.target.checked)}
                    className="rounded border-slate-700 bg-slate-800 text-indigo-600"
                  />
                  <span className="text-slate-300">Hide on Desktop screens</span>
                </label>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* 3. VERSION HISTORY MODAL */}
      {showVersions && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <History className="w-4 h-4 text-indigo-400" />
                <span>Homepage Revision History</span>
              </h3>
              <button
                onClick={() => setShowVersions(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {/* Restore Factory Clean Layout Banner */}
            <div className="p-3 bg-indigo-950/40 border border-indigo-500/30 rounded-xl flex items-center justify-between gap-3 text-xs">
              <div>
                <span className="font-bold text-indigo-200 block">Clean Factory Default Layout</span>
                <span className="text-[10px] text-indigo-300/70">Reset homepage to standard Hero, Grid & Newsletter</span>
              </div>
              <button
                onClick={() => handleRestoreVersion('default')}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold text-[11px] shrink-0"
              >
                Reset Default
              </button>
            </div>

            <div className="max-h-72 overflow-y-auto space-y-2">
              {versionHistory.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-500">
                  No published revisions found yet. You can restore the clean factory template above.
                </div>
              ) : (
                versionHistory.map(v => (
                  <div
                    key={v._id}
                    className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <span className="font-bold text-white block">{v.name}</span>
                      <span className="text-[10px] text-slate-500">
                        {new Date(v.createdAt).toLocaleString()} by {v.createdBy}
                      </span>
                    </div>
                    <button
                      onClick={() => handleRestoreVersion(v._id)}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold text-[11px] shrink-0"
                    >
                      Restore
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
