import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Save,
  Send,
  Eye,
  Trash2,
  Plus,
  Sparkles,
  Layers,
  Tag,
  DollarSign,
  Package,
  Truck,
  Link as LinkIcon,
  Sliders,
  HelpCircle,
  ShieldCheck,
  Search,
  Check,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Video,
  AlertCircle,
  Copy,
  ExternalLink,
  Download,
  Calendar,
  Clock,
  Globe,
  SlidersHorizontal,
  FolderPlus,
  Building2,
  FileText,
  Percent,
  Upload,
} from 'lucide-react';
import {
  Product,
  ProductVariant,
  Category,
  Brand,
  AttributeDefinition,
  ShippingClass,
  ProductType,
  ProductStatus,
  ProductVisibility,
  StockStatus,
  ProductSpecificationGroup,
  ProductFAQItem,
  ProductCustomizationOption,
  ProductBadgeItem,
} from '../../../server/db/types.js';
import { api } from '../../api.js';
import { RichTextEditor } from '../../components/RichTextEditor.js';

interface ProductEditorProps {
  productId?: string | null;
  duplicateId?: string | null;
  onNavigate: (route: string) => void;
  onSaved?: () => void;
}

export const ProductEditor: React.FC<ProductEditorProps> = ({
  productId,
  duplicateId,
  onNavigate,
  onSaved,
}) => {
  const isEditing = Boolean(productId && !duplicateId);
  const isDuplicating = Boolean(duplicateId);

  // Reference data
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [globalAttributes, setGlobalAttributes] = useState<AttributeDefinition[]>([]);
  const [availableProducts, setAvailableProducts] = useState<Product[]>([]);
  const [shippingClassesList, setShippingClassesList] = useState<ShippingClass[]>([]);
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [loading, setLoading] = useState(true);

  // Active tabs
  const [dataTab, setDataTab] = useState<
    | 'general'
    | 'inventory'
    | 'shipping'
    | 'linked'
    | 'attributes'
    | 'variations'
    | 'grouped'
    | 'specs'
    | 'faq'
    | 'customizations'
    | 'badges'
    | 'seo'
  >('general');

  // Product Form state
  const [product, setProduct] = useState<Partial<Product>>({
    name: '',
    slug: '',
    type: 'simple',
    isVirtual: false,
    isDownloadable: false,
    sku: 'SKU-' + Date.now().toString(36).toUpperCase(),
    barcode: '',
    gtin: '',
    upc: '',
    shortDescription: '',
    description: '<p>Engineered for high performance, everyday elegance, and long-lasting durability.</p>',
    brand: '',
    category: '',
    categories: [],
    tags: ['New', 'Trending'],
    regularPrice: 99.0,
    salePrice: undefined,
    costPrice: 35.0,
    msrp: 120.0,
    saleStartDate: '',
    saleEndDate: '',
    taxable: true,
    taxClass: 'standard',
    inventory: {
      stock: 25,
      lowStockThreshold: 5,
      status: 'IN_STOCK',
      trackInventory: true,
      backorders: 'no',
      soldIndividually: false,
    },
    images: ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1000&auto=format&fit=crop&q=80'],
    videoUrl: '',
    attributes: [
      { name: 'Color', values: ['Midnight Black', 'Pure White'], isVariantGenerator: true },
      { name: 'Size', values: ['S', 'M', 'L'], isVariantGenerator: true },
    ],
    specifications: [{ key: 'Material', value: 'Aerospace Alloy' }],
    specificationsGrouped: [
      {
        groupName: 'General Hardware',
        specs: [
          { key: 'Material', value: 'Anodized Aluminum' },
          { key: 'Weight', value: '1.2 kg' },
        ],
      },
    ],
    faqs: [
      { question: 'What is included in the package?', answer: 'Device, USB-C braided charging cable, quick start guide, and 1-year warranty certificate.' },
    ],
    shipping: {
      weight: 0.8,
      dimensions: { length: 25, width: 18, height: 6 },
      shippingClass: 'standard',
      freeShippingEligible: true,
    },
    seo: {
      title: '',
      metaDescription: '',
      focusKeyword: '',
      canonicalUrl: '',
    },
    isFeatured: false,
    status: 'PUBLISHED',
    visibility: 'visible',
    externalProduct: { externalUrl: '', buttonText: 'Buy on Partner Site' },
    downloadableProduct: { files: [{ id: 'file_1', name: 'User Manual (PDF)', url: 'https://example.com/manual.pdf' }], downloadLimit: 5, downloadExpiryDays: 365 },
    linkedProducts: { upsellIds: [], crossSellIds: [], frequentlyBoughtTogetherIds: [] },
    badges: [{ text: 'NEW ARRIVAL', type: 'new' }],
    quantityRules: { min: 1, step: 1 },
    preorder: { enabled: false, message: 'Ships immediately upon release' },
    warranty: { hasWarranty: true, duration: '1 Year Full Coverage', returnable: true, returnWindowDays: 30 },
    customizations: [],
  });

  // Variations list for variable products
  const [variants, setVariants] = useState<Partial<ProductVariant>[]>([]);
  const [expandedVariantId, setExpandedVariantId] = useState<string | null>(null);

  // Activity logs
  const [activityLogs, setActivityLogs] = useState<any[]>([]);

  // UI helpers
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [unsavedChanges, setUnsavedChanges] = useState(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState<string>('All changes saved');

  // Inline Category / Brand creation state
  const [newCategoryName, setNewCategoryName] = useState('');
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newBrandName, setNewBrandName] = useState('');
  const [showAddBrand, setShowAddBrand] = useState(false);

  // New Tag input
  const [tagInput, setTagInput] = useState('');

  // Bulk variations editor state
  const [bulkVariationPrice, setBulkVariationPrice] = useState<string>('');
  const [bulkVariationStock, setBulkVariationStock] = useState<string>('');

  // Fetch initial metadata and product if editing or duplicating
  useEffect(() => {
    setLoading(true);
    const targetLoadId = productId || duplicateId;
    Promise.all([
      api.products.categories(),
      api.products.brands(),
      api.products.attributes(),
      api.admin.products.list({ limit: 50 }),
      api.admin.shipping.classes().catch(() => ({ success: true, shippingClasses: [] })),
      targetLoadId ? api.admin.products.get(targetLoadId) : Promise.resolve(null),
    ])
      .then(([catRes, brandRes, attrRes, prodListRes, shipRes, prodRes]) => {
        setCategories(catRes.categories || []);
        setBrands(brandRes.brands || []);
        setGlobalAttributes(attrRes.attributes || []);
        setAvailableProducts(prodListRes.products || []);
        setShippingClassesList(shipRes?.shippingClasses || []);

        if (prodRes && prodRes.product) {
          if (duplicateId) {
            // Setup as duplicated draft
            const source = prodRes.product;
            const randSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
            const newSku = `${source.sku || 'SKU'}-COPY-${randSuffix}`;
            const newSlug = `${source.slug || 'product'}-copy-${randSuffix.toLowerCase()}`;
            setProduct({
              ...source,
              _id: undefined,
              name: `${source.name} (Copy)`,
              slug: newSlug,
              sku: newSku,
              status: 'DRAFT',
              isFeatured: false,
            });
            setVariants(
              (source.variants || []).map((v: any, idx: number) => ({
                ...v,
                _id: 'var_temp_' + Math.random().toString(36).substring(2, 9),
                productId: undefined,
                sku: `${newSku}-${idx + 1}`,
              }))
            );
            setActivityLogs([]);
            setUnsavedChanges(true);
            setAutoSaveStatus('Draft copy ready to save');
          } else {
            setProduct(prodRes.product);
            setVariants(prodRes.product.variants || []);
            setActivityLogs(prodRes.product.activityLogs || []);
          }
        } else {
          // Set defaults for new product
          setProduct(prev => ({
            ...prev,
            category: catRes.categories?.[0]?.name || 'Electronics',
            categories: [catRes.categories?.[0]?.name || 'Electronics'],
            brand: brandRes.brands?.[0]?.name || 'Nova Athletics',
          }));
        }
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, [productId, duplicateId]);

  // Mark changes
  const updateProductField = (field: string, value: any) => {
    setProduct(prev => ({ ...prev, [field]: value }));
    setUnsavedChanges(true);
    setAutoSaveStatus('Unsaved changes');
  };

  const updateInventoryField = (field: string, value: any) => {
    setProduct(prev => ({
      ...prev,
      inventory: { ...prev.inventory!, [field]: value },
    }));
    setUnsavedChanges(true);
    setAutoSaveStatus('Unsaved changes');
  };

  const handleMainImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = evt => {
      const dataUrl = evt.target?.result as string;
      const current = [...(product.images || [])];
      current[0] = dataUrl;
      updateProductField('images', current);
    };
    reader.readAsDataURL(file);
  };

  const handleGalleryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = evt => {
        const dataUrl = evt.target?.result as string;
        setProduct(prev => ({
          ...prev,
          images: [...(prev.images || []), dataUrl],
        }));
        setUnsavedChanges(true);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleAddGalleryByUrl = () => {
    if (!newGalleryUrl.trim()) return;
    const current = [...(product.images || [])];
    current.push(newGalleryUrl.trim());
    updateProductField('images', current);
    setNewGalleryUrl('');
  };

  // Generate Cartesian Product Variations
  const handleGenerateVariations = async () => {
    const generatorAttrs = product.attributes?.filter(a => a.isVariantGenerator) || [];
    if (generatorAttrs.length === 0) {
      alert('Please add at least one attribute marked as "Used for variations" (e.g. Color or Size).');
      return;
    }

    const totalExpected = generatorAttrs.reduce((acc, curr) => acc * Math.max(1, curr.values.length), 1);
    if (totalExpected > 40) {
      if (!confirm(`Warning: This will generate ${totalExpected} combinations. Continue?`)) {
        return;
      }
    }

    try {
      const res = await api.products.generateVariants(
        generatorAttrs,
        product.sku || 'SKU',
        product.regularPrice || 99,
        Math.floor((product.inventory?.stock || 50) / totalExpected) || 10
      );
      setVariants(res.variants);
      setUnsavedChanges(true);
      setAutoSaveStatus('Unsaved changes');
    } catch (err: any) {
      alert(err.message || 'Variation generation failed');
    }
  };

  // Add Variation manually
  const handleAddVariationManually = () => {
    const generatorAttrs = product.attributes?.filter(a => a.isVariantGenerator) || [];
    const defaultAttrsMap: Record<string, string> = {};
    generatorAttrs.forEach(a => {
      defaultAttrsMap[a.name] = a.values[0] || 'Default';
    });

    const newVar: Partial<ProductVariant> = {
      _id: 'var_temp_' + Math.random().toString(36).substring(2, 9),
      sku: `${product.sku}-${variants.length + 1}`,
      title: Object.values(defaultAttrsMap).join(' / ') || 'Custom Variation',
      attributes: defaultAttrsMap,
      price: product.regularPrice || 99,
      stock: 10,
      enabled: true,
      barcode: `84900${Math.floor(Math.random() * 89999 + 10000)}`,
    };

    setVariants(prev => [...prev, newVar]);
    setExpandedVariantId(newVar._id!);
    setUnsavedChanges(true);
  };

  // Bulk update variations
  const handleBulkUpdateVariations = (action: string) => {
    if (action === 'set_price' && bulkVariationPrice) {
      const p = Number(bulkVariationPrice);
      setVariants(prev => prev.map(v => ({ ...v, price: p })));
      setBulkVariationPrice('');
    } else if (action === 'increase_price_10') {
      setVariants(prev => prev.map(v => ({ ...v, price: Number(((v.price || 0) * 1.1).toFixed(2)) })));
    } else if (action === 'decrease_price_10') {
      setVariants(prev => prev.map(v => ({ ...v, price: Number(((v.price || 0) * 0.9).toFixed(2)) })));
    } else if (action === 'set_stock' && bulkVariationStock) {
      const s = Number(bulkVariationStock);
      setVariants(prev => prev.map(v => ({ ...v, stock: s })));
      setBulkVariationStock('');
    } else if (action === 'enable_all') {
      setVariants(prev => prev.map(v => ({ ...v, enabled: true })));
    } else if (action === 'disable_all') {
      setVariants(prev => prev.map(v => ({ ...v, enabled: false })));
    }
    setUnsavedChanges(true);
  };

  // Inline Category Creator
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    try {
      const res = await api.admin.categories.create({
        name: newCategoryName.trim(),
        slug: newCategoryName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      });
      setCategories(prev => [...prev, res.category]);
      updateProductField('category', res.category.name);
      setNewCategoryName('');
      setShowAddCategory(false);
    } catch (err: any) {
      alert(err.message || 'Category creation failed');
    }
  };

  // Inline Brand Creator
  const handleCreateBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBrandName.trim()) return;
    try {
      const res = await api.admin.brands.create({
        name: newBrandName.trim(),
        slug: newBrandName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      });
      setBrands(prev => [...prev, res.brand]);
      updateProductField('brand', res.brand.name);
      setNewBrandName('');
      setShowAddBrand(false);
    } catch (err: any) {
      alert(err.message || 'Brand creation failed');
    }
  };

  // Tag helper
  const handleAddTag = () => {
    if (!tagInput.trim()) return;
    const currentTags = product.tags || [];
    if (!currentTags.includes(tagInput.trim())) {
      updateProductField('tags', [...currentTags, tagInput.trim()]);
    }
    setTagInput('');
  };

  const handleRemoveTag = (t: string) => {
    updateProductField('tags', (product.tags || []).filter(item => item !== t));
  };

  // Save / Publish
  const handleSave = async (targetStatus?: ProductStatus) => {
    if (!product.name?.trim()) {
      alert('Product Name is required.');
      return;
    }
    if (!product.sku?.trim()) {
      alert('Product SKU is required.');
      return;
    }

    setIsSubmitting(true);
    setAutoSaveStatus('Saving to MySQL...');

    try {
      const payload: Partial<Product> = {
        ...product,
        status: targetStatus || product.status || 'PUBLISHED',
      };

      let resultProduct: Product;
      if (isEditing && productId) {
        const res = await api.admin.products.update(productId, payload, variants);
        resultProduct = res.product;
      } else {
        const res = await api.admin.products.create(payload, variants);
        resultProduct = res.product;
      }

      setUnsavedChanges(false);
      setAutoSaveStatus('All changes saved');
      onSaved?.();

      if (!isEditing) {
        onNavigate(`/admin/products/edit/${resultProduct._id}`);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to save product');
      setAutoSaveStatus('Save error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-semibold text-slate-500">Loading Product Editor...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      {/* Top Header & Sticky Action Bar */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate('/admin')}
            className="p-2 border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition"
            title="Back to Product List"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-black text-slate-900 tracking-tight">
                {isDuplicating ? `Duplicate: ${product.name}` : isEditing ? `Edit: ${product.name}` : 'Add New Product'}
              </h1>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                isDuplicating ? 'bg-amber-50 text-amber-700' : product.status === 'PUBLISHED' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'
              }`}>
                {isDuplicating ? 'DRAFT (CLONE)' : product.status}
              </span>
            </div>
            <span className="text-[11px] text-slate-400 font-medium">
              {isDuplicating ? 'Duplicated as new draft - modify details and save to create' : autoSaveStatus}
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {isEditing && (
            <>
              <button
                onClick={() => onNavigate(`/product/${product.slug}`)}
                className="px-3.5 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
                title="Preview on Storefront"
              >
                <Eye className="w-3.5 h-3.5 text-slate-500" />
                <span>Preview</span>
              </button>
              <button
                onClick={() => {
                  if (confirm('Create a duplicate copy of this product as a new draft?')) {
                    onNavigate(`/admin/products/new?duplicate=${productId}`);
                  }
                }}
                className="px-3.5 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
                title="Duplicate Product"
              >
                <Copy className="w-3.5 h-3.5 text-slate-500" />
                <span>Duplicate</span>
              </button>
            </>
          )}

          <button
            onClick={() => handleSave('DRAFT')}
            disabled={isSubmitting}
            className="px-4 py-2 border border-slate-300 text-slate-800 hover:bg-slate-100 rounded-xl text-xs font-bold transition disabled:opacity-50"
          >
            Save Draft
          </button>

          <button
            onClick={() => handleSave('PUBLISHED')}
            disabled={isSubmitting}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-md shadow-indigo-600/30 transition disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSubmitting ? 'Saving...' : product.status === 'PUBLISHED' ? 'Update Product' : 'Publish Product'}</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Core Product Info, Descriptions, and Product Data Box (8 Cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Title & Permalink */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Product Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={product.name || ''}
                onChange={e => {
                  const val = e.target.value;
                  const autoSlug = val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
                  updateProductField('name', val);
                  if (!isEditing) updateProductField('slug', autoSlug);
                }}
                placeholder="e.g. MacBook Air M4 15-inch"
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none transition"
              />
            </div>

            {/* Permalink preview */}
            <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
              <span>Permalink:</span>
              <span className="text-slate-400">/product/</span>
              <input
                type="text"
                value={product.slug || ''}
                onChange={e => updateProductField('slug', e.target.value)}
                className="bg-slate-50 px-2 py-0.5 rounded border border-slate-200 text-indigo-700 font-semibold"
              />
            </div>
          </div>

          {/* 2. Rich Full Description */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Full Product Description
            </label>
            <RichTextEditor
              value={product.description || ''}
              onChange={val => updateProductField('description', val)}
            />
          </div>

          {/* 3. Product Data Box (The WooCommerce Heart) */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            {/* Header: Product Type & Virtual/Downloadable Flags */}
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-700">Product Data:</span>
                <select
                  value={product.type || 'simple'}
                  onChange={e => updateProductField('type', e.target.value as ProductType)}
                  className="bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="simple">Simple Product</option>
                  <option value="variable">Variable Product (Variations Matrix)</option>
                  <option value="grouped">Grouped Product</option>
                  <option value="external">External / Affiliate Product</option>
                  <option value="subscription">Subscription Product</option>
                </select>
              </div>

              <div className="flex items-center gap-4 text-xs font-semibold text-slate-700">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!product.isVirtual}
                    onChange={e => updateProductField('isVirtual', e.target.checked)}
                    className="rounded text-indigo-600"
                  />
                  <span>Virtual (No Shipping)</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!product.isDownloadable}
                    onChange={e => updateProductField('isDownloadable', e.target.checked)}
                    className="rounded text-indigo-600"
                  />
                  <span>Downloadable</span>
                </label>
              </div>
            </div>

            {/* Sub-tabs strip */}
            <div className="flex border-b border-slate-200 bg-slate-100/50 px-4 overflow-x-auto gap-4 text-xs font-bold text-slate-600">
              <button
                type="button"
                onClick={() => setDataTab('general')}
                className={`py-3 border-b-2 transition flex items-center gap-1.5 ${
                  dataTab === 'general' ? 'border-indigo-600 text-indigo-600' : 'border-transparent hover:text-slate-900'
                }`}
              >
                <DollarSign className="w-3.5 h-3.5" />
                <span>General</span>
              </button>
              <button
                type="button"
                onClick={() => setDataTab('inventory')}
                className={`py-3 border-b-2 transition flex items-center gap-1.5 ${
                  dataTab === 'inventory' ? 'border-indigo-600 text-indigo-600' : 'border-transparent hover:text-slate-900'
                }`}
              >
                <Package className="w-3.5 h-3.5" />
                <span>Inventory</span>
              </button>
              {!product.isVirtual && (
                <button
                  type="button"
                  onClick={() => setDataTab('shipping')}
                  className={`py-3 border-b-2 transition flex items-center gap-1.5 ${
                    dataTab === 'shipping' ? 'border-indigo-600 text-indigo-600' : 'border-transparent hover:text-slate-900'
                  }`}
                >
                  <Truck className="w-3.5 h-3.5" />
                  <span>Shipping</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setDataTab('linked')}
                className={`py-3 border-b-2 transition flex items-center gap-1.5 ${
                  dataTab === 'linked' ? 'border-indigo-600 text-indigo-600' : 'border-transparent hover:text-slate-900'
                }`}
              >
                <LinkIcon className="w-3.5 h-3.5" />
                <span>Linked</span>
              </button>
              <button
                type="button"
                onClick={() => setDataTab('attributes')}
                className={`py-3 border-b-2 transition flex items-center gap-1.5 ${
                  dataTab === 'attributes' ? 'border-indigo-600 text-indigo-600' : 'border-transparent hover:text-slate-900'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Attributes</span>
              </button>
              {product.type === 'variable' && (
                <button
                  type="button"
                  onClick={() => setDataTab('variations')}
                  className={`py-3 border-b-2 transition flex items-center gap-1.5 ${
                    dataTab === 'variations' ? 'border-indigo-600 text-indigo-600' : 'border-transparent hover:text-slate-900'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Variations ({variants.length})</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setDataTab('specs')}
                className={`py-3 border-b-2 transition flex items-center gap-1.5 ${
                  dataTab === 'specs' ? 'border-indigo-600 text-indigo-600' : 'border-transparent hover:text-slate-900'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Specifications</span>
              </button>
              <button
                type="button"
                onClick={() => setDataTab('faq')}
                className={`py-3 border-b-2 transition flex items-center gap-1.5 ${
                  dataTab === 'faq' ? 'border-indigo-600 text-indigo-600' : 'border-transparent hover:text-slate-900'
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>FAQs</span>
              </button>
              <button
                type="button"
                onClick={() => setDataTab('customizations')}
                className={`py-3 border-b-2 transition flex items-center gap-1.5 ${
                  dataTab === 'customizations' ? 'border-indigo-600 text-indigo-600' : 'border-transparent hover:text-slate-900'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Customization</span>
              </button>
              <button
                type="button"
                onClick={() => setDataTab('badges')}
                className={`py-3 border-b-2 transition flex items-center gap-1.5 ${
                  dataTab === 'badges' ? 'border-indigo-600 text-indigo-600' : 'border-transparent hover:text-slate-900'
                }`}
              >
                <Tag className="w-3.5 h-3.5" />
                <span>Badges &amp; Rules</span>
              </button>
              <button
                type="button"
                onClick={() => setDataTab('seo')}
                className={`py-3 border-b-2 transition flex items-center gap-1.5 ${
                  dataTab === 'seo' ? 'border-indigo-600 text-indigo-600' : 'border-transparent hover:text-slate-900'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>SEO</span>
              </button>
            </div>

            {/* Tab Contents */}
            <div className="p-6">
              {/* TAB: GENERAL */}
              {dataTab === 'general' && (
                <div className="space-y-4">
                  {/* External Product Fields */}
                  {product.type === 'external' && (
                    <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl space-y-3 mb-4">
                      <h4 className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                        <ExternalLink className="w-4 h-4" /> Affiliate / External Configuration
                      </h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">External Target URL</label>
                          <input
                            type="url"
                            value={product.externalProduct?.externalUrl || ''}
                            onChange={e => updateProductField('externalProduct', { ...product.externalProduct, externalUrl: e.target.value })}
                            placeholder="https://amazon.com/dp/..."
                            className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Button Text</label>
                          <input
                            type="text"
                            value={product.externalProduct?.buttonText || 'Buy on Partner Site'}
                            onChange={e => updateProductField('externalProduct', { ...product.externalProduct, buttonText: e.target.value })}
                            className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Subscription Product Fields */}
                  {product.type === 'subscription' && (
                    <div className="p-4 bg-purple-50/70 border border-purple-200 rounded-2xl space-y-3 mb-4">
                      <h4 className="text-xs font-bold text-purple-900 flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-purple-600" /> Subscription Plan Configuration
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Subscription Price ($)</label>
                          <input
                            type="number"
                            step="0.01"
                            value={product.subscription?.subscriptionPrice ?? product.regularPrice ?? ''}
                            onChange={e =>
                              updateProductField('subscription', {
                                ...product.subscription,
                                subscriptionPrice: Number(e.target.value),
                              })
                            }
                            placeholder="Recurring price"
                            className="w-full bg-white border border-slate-300 rounded-xl p-2.5 font-bold text-purple-900"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Billing Interval</label>
                          <select
                            value={product.subscription?.billingInterval || 'month'}
                            onChange={e =>
                              updateProductField('subscription', {
                                ...product.subscription,
                                billingInterval: e.target.value as any,
                              })
                            }
                            className="w-full bg-white border border-slate-300 rounded-xl p-2.5 font-semibold"
                          >
                            <option value="day">Every Day</option>
                            <option value="week">Every Week</option>
                            <option value="month">Every Month</option>
                            <option value="year">Every Year</option>
                          </select>
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Free Trial (Days)</label>
                          <input
                            type="number"
                            value={product.subscription?.trialPeriodDays ?? 0}
                            onChange={e =>
                              updateProductField('subscription', {
                                ...product.subscription,
                                trialPeriodDays: Number(e.target.value),
                              })
                            }
                            placeholder="e.g. 14"
                            className="w-full bg-white border border-slate-300 rounded-xl p-2.5 font-medium"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Subscription Duration</label>
                          <select
                            value={product.subscription?.duration || 'unlimited'}
                            onChange={e =>
                              updateProductField('subscription', {
                                ...product.subscription,
                                duration: e.target.value,
                              })
                            }
                            className="w-full bg-white border border-slate-300 rounded-xl p-2.5 font-medium"
                          >
                            <option value="unlimited">Never Expire (Continuous)</option>
                            <option value="3_months">3 Months</option>
                            <option value="6_months">6 Months</option>
                            <option value="12_months">12 Months</option>
                            <option value="24_months">24 Months</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Pricing Matrix */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Regular Price ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={product.regularPrice ?? ''}
                        onChange={e => updateProductField('regularPrice', Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Sale Price ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={product.salePrice ?? ''}
                        onChange={e => updateProductField('salePrice', e.target.value ? Number(e.target.value) : undefined)}
                        placeholder="Discounted price"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-rose-600 font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Cost Price ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={product.costPrice ?? ''}
                        onChange={e => updateProductField('costPrice', e.target.value ? Number(e.target.value) : undefined)}
                        placeholder="Cost of goods"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Sale Schedule (Start &amp; End Dates)</label>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="date"
                          value={product.saleStartDate || ''}
                          onChange={e => updateProductField('saleStartDate', e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs"
                        />
                        <input
                          type="date"
                          value={product.saleEndDate || ''}
                          onChange={e => updateProductField('saleEndDate', e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">MSRP / Compare-At Price ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={product.msrp ?? ''}
                        onChange={e => updateProductField('msrp', e.target.value ? Number(e.target.value) : undefined)}
                        placeholder="Manufacturer suggested retail price"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                      />
                    </div>
                  </div>

                  {/* Downloadable Files (if isDownloadable) */}
                  {product.isDownloadable && (
                    <div className="p-4 bg-indigo-50/60 border border-indigo-200 rounded-2xl space-y-3 mt-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                          <Download className="w-4 h-4" /> Downloadable Digital Assets
                        </h4>
                        <button
                          type="button"
                          onClick={() => {
                            const current = product.downloadableProduct?.files || [];
                            updateProductField('downloadableProduct', {
                              ...product.downloadableProduct,
                              files: [...current, { id: 'file_' + Date.now(), name: 'Download Asset', url: '' }],
                            });
                          }}
                          className="px-2.5 py-1 bg-indigo-600 text-white rounded-lg text-xs font-bold"
                        >
                          + Add File
                        </button>
                      </div>

                      {product.downloadableProduct?.files?.map((f, i) => (
                        <div key={f.id} className="grid grid-cols-2 gap-2 bg-white p-2.5 rounded-xl border border-indigo-100">
                          <input
                            type="text"
                            value={f.name}
                            onChange={e => {
                              const files = [...(product.downloadableProduct?.files || [])];
                              files[i].name = e.target.value;
                              updateProductField('downloadableProduct', { ...product.downloadableProduct, files });
                            }}
                            placeholder="File Display Name"
                            className="bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs"
                          />
                          <input
                            type="url"
                            value={f.url}
                            onChange={e => {
                              const files = [...(product.downloadableProduct?.files || [])];
                              files[i].url = e.target.value;
                              updateProductField('downloadableProduct', { ...product.downloadableProduct, files });
                            }}
                            placeholder="File Secure URL"
                            className="bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-mono"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB: INVENTORY */}
              {dataTab === 'inventory' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">SKU (Stock Keeping Unit)</label>
                      <input
                        type="text"
                        value={product.sku || ''}
                        onChange={e => updateProductField('sku', e.target.value.toUpperCase())}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Barcode (GTIN / UPC / EAN)</label>
                      <input
                        type="text"
                        value={product.barcode || ''}
                        onChange={e => updateProductField('barcode', e.target.value)}
                        placeholder="8490012345"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Stock Quantity</label>
                      <input
                        type="number"
                        value={product.inventory?.stock ?? 0}
                        onChange={e => updateInventoryField('stock', Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Low Stock Threshold</label>
                      <input
                        type="number"
                        value={product.inventory?.lowStockThreshold ?? 5}
                        onChange={e => updateInventoryField('lowStockThreshold', Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Backorders Behavior</label>
                      <select
                        value={product.inventory?.backorders || 'no'}
                        onChange={e => updateInventoryField('backorders', e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-medium"
                      >
                        <option value="no">Do not allow</option>
                        <option value="notify">Allow, but notify customer</option>
                        <option value="yes">Allow without notification</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2">
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={product.inventory?.trackInventory ?? true}
                        onChange={e => updateInventoryField('trackInventory', e.target.checked)}
                        className="rounded text-indigo-600"
                      />
                      <span>Track inventory quantity for this product</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={!!product.inventory?.soldIndividually}
                        onChange={e => updateInventoryField('soldIndividually', e.target.checked)}
                        className="rounded text-indigo-600"
                      />
                      <span>Sold individually (Limit purchases to 1 item per order)</span>
                    </label>
                  </div>
                </div>
              )}

              {/* TAB: SHIPPING */}
              {dataTab === 'shipping' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Weight (kg)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={product.shipping?.weight ?? 0.5}
                        onChange={e => updateProductField('shipping', { ...product.shipping, weight: Number(e.target.value) })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Length (cm)</label>
                      <input
                        type="number"
                        value={product.shipping?.dimensions?.length ?? 10}
                        onChange={e => updateProductField('shipping', {
                          ...product.shipping,
                          dimensions: { ...product.shipping!.dimensions, length: Number(e.target.value) }
                        })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Width (cm)</label>
                      <input
                        type="number"
                        value={product.shipping?.dimensions?.width ?? 10}
                        onChange={e => updateProductField('shipping', {
                          ...product.shipping,
                          dimensions: { ...product.shipping!.dimensions, width: Number(e.target.value) }
                        })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Height (cm)</label>
                      <input
                        type="number"
                        value={product.shipping?.dimensions?.height ?? 10}
                        onChange={e => updateProductField('shipping', {
                          ...product.shipping,
                          dimensions: { ...product.shipping!.dimensions, height: Number(e.target.value) }
                        })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <label className="block text-xs font-bold text-slate-700">
                      Applicable Shipping Classes (e.g. Inside Dhaka City, Outside Dhaka City)
                    </label>
                    <p className="text-[11px] text-slate-500">
                      Select all shipping classes supported for this product. Customers will see these regional delivery options at checkout.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                      {shippingClassesList.map(sc => {
                        const selectedClasses = product.shipping?.shippingClasses || (product.shipping?.shippingClass ? [product.shipping.shippingClass] : []);
                        const isChecked = selectedClasses.includes(sc.slug) || selectedClasses.includes(sc._id);
                        return (
                          <label
                            key={sc._id}
                            className={`p-3 rounded-2xl border transition cursor-pointer flex items-start gap-2.5 ${
                              isChecked ? 'bg-indigo-50/70 border-indigo-300 text-indigo-950' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100/60'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={e => {
                                const current = [...selectedClasses];
                                let next: string[];
                                if (e.target.checked) {
                                  next = Array.from(new Set([...current, sc.slug]));
                                } else {
                                  next = current.filter(x => x !== sc.slug && x !== sc._id);
                                }
                                updateProductField('shipping', {
                                  ...product.shipping,
                                  shippingClasses: next,
                                  shippingClass: next[0] || 'standard',
                                });
                              }}
                              className="rounded text-indigo-600 mt-0.5"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-xs truncate">{sc.name}</span>
                                <span className="text-[11px] font-black text-indigo-600 shrink-0">৳{sc.cost}</span>
                              </div>
                              <span className="text-[10px] text-slate-400 block mt-0.5">{sc.estimatedDays}</span>
                            </div>
                          </label>
                        );
                      })}
                    </div>

                    <div className="flex items-center pt-2">
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-800">
                        <input
                          type="checkbox"
                          checked={!!product.shipping?.freeShippingEligible}
                          onChange={e => updateProductField('shipping', { ...product.shipping, freeShippingEligible: e.target.checked })}
                          className="rounded text-indigo-600"
                        />
                        <span>Eligible for Free Domestic Shipping when thresholds are met</span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: LINKED PRODUCTS */}
              {dataTab === 'linked' && (
                <div className="space-y-4">
                  <p className="text-xs text-slate-500">
                    Boost average order value by recommending upsell alternatives, complementary cross-sells, or frequently bought together bundles.
                  </p>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Upsells (Premium Alternatives)</label>
                    <select
                      multiple
                      value={product.linkedProducts?.upsellIds || []}
                      onChange={e => {
                        const vals = Array.from(e.target.selectedOptions, opt => opt.value);
                        updateProductField('linkedProducts', { ...product.linkedProducts, upsellIds: vals });
                      }}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs min-h-[90px]"
                    >
                      {availableProducts.filter(p => p._id !== product._id).map(p => (
                        <option key={p._id} value={p._id}>{p.name} (${p.regularPrice})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Cross-sells (Recommended in Cart)</label>
                    <select
                      multiple
                      value={product.linkedProducts?.crossSellIds || []}
                      onChange={e => {
                        const vals = Array.from(e.target.selectedOptions, opt => opt.value);
                        updateProductField('linkedProducts', { ...product.linkedProducts, crossSellIds: vals });
                      }}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs min-h-[90px]"
                    >
                      {availableProducts.filter(p => p._id !== product._id).map(p => (
                        <option key={p._id} value={p._id}>{p.name} (${p.regularPrice})</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* TAB: ATTRIBUTES */}
              {dataTab === 'attributes' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Configured Attributes</h4>
                      <p className="text-[11px] text-slate-500">Enable "Used for variations" to generate combinations for variable products.</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const current = product.attributes || [];
                        updateProductField('attributes', [
                          ...current,
                          { name: 'Custom Attribute', values: ['Option 1', 'Option 2'], isVariantGenerator: false },
                        ]);
                      }}
                      className="px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-xl text-xs font-bold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Attribute</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {product.attributes?.map((attr, idx) => (
                      <div key={idx} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                        <div className="flex items-center justify-between">
                          <input
                            type="text"
                            value={attr.name}
                            onChange={e => {
                              const updated = [...(product.attributes || [])];
                              updated[idx].name = e.target.value;
                              updateProductField('attributes', updated);
                            }}
                            className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-900"
                          />
                          <div className="flex items-center gap-4">
                            <label className="flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-slate-700">
                              <input
                                type="checkbox"
                                checked={attr.isVariantGenerator}
                                onChange={e => {
                                  const updated = [...(product.attributes || [])];
                                  updated[idx].isVariantGenerator = e.target.checked;
                                  updateProductField('attributes', updated);
                                }}
                                className="rounded text-indigo-600"
                              />
                              <span>Used for variations</span>
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                updateProductField('attributes', (product.attributes || []).filter((_, i) => i !== idx));
                              }}
                              className="text-slate-400 hover:text-rose-500"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                            Values (comma separated)
                          </label>
                          <input
                            type="text"
                            value={attr.values.join(', ')}
                            onChange={e => {
                              const updated = [...(product.attributes || [])];
                              updated[idx].values = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                              updateProductField('attributes', updated);
                            }}
                            className="w-full bg-white border border-slate-200 rounded-xl p-2 text-xs"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {product.type === 'variable' && (
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={handleGenerateVariations}
                        className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-indigo-600/20"
                      >
                        <Sparkles className="w-4 h-4 text-amber-300" />
                        <span>Generate All Combinations Matrix</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* TAB: VARIATIONS */}
              {dataTab === 'variations' && (
                <div className="space-y-4">
                  {/* Toolbar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-200">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleGenerateVariations}
                        className="px-3 py-1.5 bg-slate-900 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 hover:bg-slate-800"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                        <span>Regenerate Matrix</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleAddVariationManually}
                        className="px-3 py-1.5 bg-white border border-slate-300 text-slate-800 text-xs font-bold rounded-xl hover:bg-slate-100"
                      >
                        + Add Manually
                      </button>
                    </div>

                    {/* Bulk Variation Actions */}
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        placeholder="Price $"
                        value={bulkVariationPrice}
                        onChange={e => setBulkVariationPrice(e.target.value)}
                        className="w-20 bg-white border border-slate-300 rounded-lg p-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleBulkUpdateVariations('set_price')}
                        className="px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-bold hover:bg-indigo-100"
                      >
                        Set Price
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBulkUpdateVariations('increase_price_10')}
                        className="px-2.5 py-1 bg-slate-200 text-slate-700 rounded-lg text-xs font-bold hover:bg-slate-300"
                        title="Increase all variation prices by 10%"
                      >
                        +10%
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBulkUpdateVariations('enable_all')}
                        className="px-2.5 py-1 bg-slate-200 text-slate-700 rounded-lg text-xs font-bold hover:bg-slate-300"
                      >
                        Enable All
                      </button>
                    </div>
                  </div>

                  {/* Variation Cards List */}
                  {variants.length === 0 ? (
                    <div className="p-12 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                      <Sparkles className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                      <h4 className="text-xs font-bold text-slate-800">No variations generated yet</h4>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Ensure you have variant-generating attributes configured, then click "Generate All Combinations Matrix".
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {variants.map((v, i) => {
                        const isExpanded = expandedVariantId === v._id;
                        return (
                          <div
                            key={v._id || i}
                            className={`rounded-2xl border transition ${
                              isExpanded ? 'border-indigo-600 bg-white shadow-md' : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            {/* Variation Summary Bar */}
                            <div
                              onClick={() => setExpandedVariantId(isExpanded ? null : v._id!)}
                              className="p-3.5 flex items-center justify-between cursor-pointer select-none gap-4"
                            >
                              <div className="flex items-center gap-3">
                                <img
                                  src={v.image || product.images?.[0]}
                                  alt={v.title}
                                  className="w-10 h-10 object-cover rounded-lg border"
                                />
                                <div>
                                  <span className="font-bold text-xs text-slate-900 block">{v.title}</span>
                                  <span className="text-[10px] text-slate-400 font-mono">SKU: {v.sku}</span>
                                </div>
                              </div>

                              <div className="flex items-center gap-6 text-xs">
                                <span className="font-bold text-slate-900">${v.price?.toFixed(2)}</span>
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  (v.stock ?? 0) > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                                }`}>
                                  {v.stock} in stock
                                </span>
                                {v.enabled ? (
                                  <span className="text-emerald-600 text-[10px] font-bold">ACTIVE</span>
                                ) : (
                                  <span className="text-slate-400 text-[10px]">DISABLED</span>
                                )}
                                {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                              </div>
                            </div>

                            {/* Expanded Details Form */}
                            {isExpanded && (
                              <div className="p-4 border-t border-slate-100 bg-slate-50/50 space-y-4">
                                <div className="grid grid-cols-4 gap-3">
                                  <div>
                                    <label className="block text-[11px] font-bold text-slate-700 mb-1">SKU</label>
                                    <input
                                      type="text"
                                      value={v.sku || ''}
                                      onChange={e => {
                                        const updated = [...variants];
                                        updated[i].sku = e.target.value.toUpperCase();
                                        setVariants(updated);
                                      }}
                                      className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs font-mono font-bold"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Regular Price ($)</label>
                                    <input
                                      type="number"
                                      step="0.01"
                                      value={v.price ?? 0}
                                      onChange={e => {
                                        const updated = [...variants];
                                        updated[i].price = Number(e.target.value);
                                        setVariants(updated);
                                      }}
                                      className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs font-bold"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Sale Price ($)</label>
                                    <input
                                      type="number"
                                      step="0.01"
                                      value={v.salePrice ?? ''}
                                      onChange={e => {
                                        const updated = [...variants];
                                        updated[i].salePrice = e.target.value ? Number(e.target.value) : undefined;
                                        setVariants(updated);
                                      }}
                                      placeholder="Optional"
                                      className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs text-rose-600"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Stock Quantity</label>
                                    <input
                                      type="number"
                                      value={v.stock ?? 0}
                                      onChange={e => {
                                        const updated = [...variants];
                                        updated[i].stock = Number(e.target.value);
                                        setVariants(updated);
                                      }}
                                      className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs font-bold"
                                    />
                                  </div>
                                </div>

                                <div className="grid grid-cols-3 gap-3">
                                  <div>
                                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Barcode</label>
                                    <input
                                      type="text"
                                      value={v.barcode || ''}
                                      onChange={e => {
                                        const updated = [...variants];
                                        updated[i].barcode = e.target.value;
                                        setVariants(updated);
                                      }}
                                      className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs font-mono"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Variant Image URL</label>
                                    <input
                                      type="text"
                                      value={v.image || ''}
                                      onChange={e => {
                                        const updated = [...variants];
                                        updated[i].image = e.target.value;
                                        setVariants(updated);
                                      }}
                                      placeholder="https://images.unsplash.com/..."
                                      className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs font-mono"
                                    />
                                  </div>
                                  <div className="flex items-center justify-between pt-5">
                                    <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-slate-800">
                                      <input
                                        type="checkbox"
                                        checked={v.enabled ?? true}
                                        onChange={e => {
                                          const updated = [...variants];
                                          updated[i].enabled = e.target.checked;
                                          setVariants(updated);
                                        }}
                                        className="rounded text-indigo-600"
                                      />
                                      <span>Enabled</span>
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() => setVariants(variants.filter((_, idx) => idx !== i))}
                                      className="text-xs text-rose-600 hover:underline font-bold"
                                    >
                                      Delete Variation
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB: SPECIFICATIONS */}
              {dataTab === 'specs' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Technical Specifications</h4>
                      <p className="text-[11px] text-slate-500">Organized in structured key-value tables on the storefront.</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const current = product.specifications || [];
                        updateProductField('specifications', [...current, { key: 'Spec Name', value: 'Value' }]);
                      }}
                      className="px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-xl text-xs font-bold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Row</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {product.specifications?.map((spec, i) => (
                      <div key={i} className="flex gap-2 items-center">
                        <input
                          type="text"
                          value={spec.key}
                          onChange={e => {
                            const updated = [...(product.specifications || [])];
                            updated[i].key = e.target.value;
                            updateProductField('specifications', updated);
                          }}
                          placeholder="Feature (e.g. Display)"
                          className="w-1/3 bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-semibold"
                        />
                        <input
                          type="text"
                          value={spec.value}
                          onChange={e => {
                            const updated = [...(product.specifications || [])];
                            updated[i].value = e.target.value;
                            updateProductField('specifications', updated);
                          }}
                          placeholder="Value (e.g. 15.6 inch 4K OLED)"
                          className="flex-1 bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            updateProductField('specifications', (product.specifications || []).filter((_, idx) => idx !== i));
                          }}
                          className="p-2 text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB: PRODUCT FAQS */}
              {dataTab === 'faq' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Product-Specific FAQs</h4>
                      <p className="text-[11px] text-slate-500">Provide direct answers to customer questions about this item.</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const current = product.faqs || [];
                        updateProductField('faqs', [...current, { question: 'Question?', answer: 'Answer here.' }]);
                      }}
                      className="px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-xl text-xs font-bold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add FAQ</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {product.faqs?.map((f, i) => (
                      <div key={i} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                        <div className="flex justify-between items-center">
                          <input
                            type="text"
                            value={f.question}
                            onChange={e => {
                              const updated = [...(product.faqs || [])];
                              updated[i].question = e.target.value;
                              updateProductField('faqs', updated);
                            }}
                            placeholder="e.g. Does it include a wall charger?"
                            className="flex-1 bg-white border border-slate-200 rounded-xl p-2 text-xs font-bold text-slate-900 mr-2"
                          />
                          <button
                            type="button"
                            onClick={() => updateProductField('faqs', (product.faqs || []).filter((_, idx) => idx !== i))}
                            className="p-1.5 text-slate-400 hover:text-rose-500"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={f.answer}
                          onChange={e => {
                            const updated = [...(product.faqs || [])];
                            updated[i].answer = e.target.value;
                            updateProductField('faqs', updated);
                          }}
                          placeholder="Detailed answer..."
                          className="w-full bg-white border border-slate-200 rounded-xl p-2 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB: CUSTOMIZATIONS */}
              {dataTab === 'customizations' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Buyer Customization Options</h4>
                      <p className="text-[11px] text-slate-500">Allow customers to input engraving text or select add-on options.</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const current = product.customizations || [];
                        updateProductField('customizations', [
                          ...current,
                          { id: 'cust_' + Date.now(), label: 'Custom Engraving Text', type: 'text', additionalPrice: 5.0, maxLength: 25 },
                        ]);
                      }}
                      className="px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-xl text-xs font-bold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Custom Field</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {product.customizations?.map((c, i) => (
                      <div key={c.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 grid grid-cols-4 gap-3 items-center">
                        <input
                          type="text"
                          value={c.label}
                          onChange={e => {
                            const updated = [...(product.customizations || [])];
                            updated[i].label = e.target.value;
                            updateProductField('customizations', updated);
                          }}
                          placeholder="Label (e.g. Engraving)"
                          className="bg-white border border-slate-200 rounded-xl p-2 text-xs font-bold"
                        />
                        <select
                          value={c.type}
                          onChange={e => {
                            const updated = [...(product.customizations || [])];
                            updated[i].type = e.target.value as any;
                            updateProductField('customizations', updated);
                          }}
                          className="bg-white border border-slate-200 rounded-xl p-2 text-xs"
                        >
                          <option value="text">Text Input</option>
                          <option value="checkbox">Checkbox (Add-on)</option>
                          <option value="dropdown">Dropdown Options</option>
                        </select>
                        <input
                          type="number"
                          step="0.01"
                          value={c.additionalPrice || 0}
                          onChange={e => {
                            const updated = [...(product.customizations || [])];
                            updated[i].additionalPrice = Number(e.target.value);
                            updateProductField('customizations', updated);
                          }}
                          placeholder="Extra Price ($)"
                          className="bg-white border border-slate-200 rounded-xl p-2 text-xs"
                        />
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => updateProductField('customizations', (product.customizations || []).filter((_, idx) => idx !== i))}
                            className="p-1.5 text-slate-400 hover:text-rose-500"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB: BADGES & RULES */}
              {dataTab === 'badges' && (
                <div className="space-y-6">
                  {/* Badges */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-slate-900">Promotional Product Badges</h4>
                    <div className="flex flex-wrap gap-2">
                      {['New Arrival', 'Sale', 'Bestseller', 'Trending', 'Limited Edition'].map(badgeText => {
                        const hasBadge = product.badges?.some(b => b.text.toLowerCase() === badgeText.toLowerCase());
                        return (
                          <button
                            type="button"
                            key={badgeText}
                            onClick={() => {
                              const current = product.badges || [];
                              if (hasBadge) {
                                updateProductField('badges', current.filter(b => b.text.toLowerCase() !== badgeText.toLowerCase()));
                              } else {
                                updateProductField('badges', [...current, { text: badgeText.toUpperCase(), type: 'custom' }]);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                              hasBadge
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {hasBadge ? '✓ ' : '+ '} {badgeText}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Pre-order */}
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-900">
                      <input
                        type="checkbox"
                        checked={!!product.preorder?.enabled}
                        onChange={e => updateProductField('preorder', { ...product.preorder, enabled: e.target.checked })}
                        className="rounded text-indigo-600"
                      />
                      <span>Enable Pre-Order for this Product</span>
                    </label>

                    {product.preorder?.enabled && (
                      <div className="grid grid-cols-2 gap-3 pt-2">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Expected Release Date</label>
                          <input
                            type="date"
                            value={product.preorder?.releaseDate || ''}
                            onChange={e => updateProductField('preorder', { ...product.preorder, releaseDate: e.target.value })}
                            className="w-full bg-white border border-slate-200 rounded-xl p-2 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Pre-order Notice Message</label>
                          <input
                            type="text"
                            value={product.preorder?.message || ''}
                            onChange={e => updateProductField('preorder', { ...product.preorder, message: e.target.value })}
                            placeholder="e.g. Ships on October 15"
                            className="w-full bg-white border border-slate-200 rounded-xl p-2 text-xs"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Quantity Rules & Warranty */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                      <h4 className="text-xs font-bold text-slate-900">Quantity Purchase Rules</h4>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[10px] text-slate-500 font-semibold mb-1">Min Qty</label>
                          <input
                            type="number"
                            min={1}
                            value={product.quantityRules?.min ?? 1}
                            onChange={e => updateProductField('quantityRules', { ...product.quantityRules, min: Number(e.target.value) })}
                            className="w-full bg-white border border-slate-200 rounded-lg p-1.5 text-xs font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500 font-semibold mb-1">Max Qty</label>
                          <input
                            type="number"
                            value={product.quantityRules?.max ?? ''}
                            onChange={e => updateProductField('quantityRules', { ...product.quantityRules, max: e.target.value ? Number(e.target.value) : undefined })}
                            placeholder="Unlimited"
                            className="w-full bg-white border border-slate-200 rounded-lg p-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500 font-semibold mb-1">Step</label>
                          <input
                            type="number"
                            min={1}
                            value={product.quantityRules?.step ?? 1}
                            onChange={e => updateProductField('quantityRules', { ...product.quantityRules, step: Number(e.target.value) })}
                            className="w-full bg-white border border-slate-200 rounded-lg p-1.5 text-xs font-bold"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                      <h4 className="text-xs font-bold text-slate-900">Warranty &amp; Returns</h4>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={product.warranty?.duration || '1 Year'}
                          onChange={e => updateProductField('warranty', { ...product.warranty, duration: e.target.value })}
                          placeholder="e.g. 2 Years"
                          className="bg-white border border-slate-200 rounded-lg p-1.5 text-xs"
                        />
                        <input
                          type="number"
                          value={product.warranty?.returnWindowDays || 30}
                          onChange={e => updateProductField('warranty', { ...product.warranty, returnWindowDays: Number(e.target.value) })}
                          placeholder="Return window (days)"
                          className="bg-white border border-slate-200 rounded-lg p-1.5 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: SEO */}
              {dataTab === 'seo' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">SEO Title</label>
                    <input
                      type="text"
                      value={product.seo?.title || ''}
                      onChange={e => updateProductField('seo', { ...product.seo, title: e.target.value })}
                      placeholder={product.name || 'Title for search engines'}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Meta Description</label>
                    <textarea
                      rows={2}
                      value={product.seo?.metaDescription || ''}
                      onChange={e => updateProductField('seo', { ...product.seo, metaDescription: e.target.value })}
                      placeholder="Summary for search engines..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                    />
                  </div>

                  {/* Google SERP Preview Card */}
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Google Search Result Snippet Preview
                    </span>
                    <div className="pt-2">
                      <div className="text-[11px] text-slate-500 font-mono">
                        https://novastore.com › product › {product.slug || 'product-slug'}
                      </div>
                      <div className="text-sm font-semibold text-blue-700 hover:underline cursor-pointer">
                        {product.seo?.title || product.name || 'NovaStore Product'}
                      </div>
                      <div className="text-xs text-slate-600 line-clamp-2 mt-0.5">
                        {product.seo?.metaDescription || product.shortDescription || 'Shop premium essentials with priority express shipping.'}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 4. Short Description */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Product Short Description (Catalog Excerpt)
            </label>
            <textarea
              rows={2}
              value={product.shortDescription || ''}
              onChange={e => updateProductField('shortDescription', e.target.value)}
              placeholder="A brief summary displayed on catalog cards and quick views..."
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Right Sidebar: Publish, Images, Categories, Brands, Tags, Activity (4 Cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* 1. Publish Box */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 pb-3 border-b border-slate-100 flex items-center justify-between">
              <span>Publish Status</span>
              <span className="text-[11px] font-bold text-indigo-600 uppercase">{product.status}</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-500 font-semibold mb-1">Status</label>
                <select
                  value={product.status || 'PUBLISHED'}
                  onChange={e => updateProductField('status', e.target.value as ProductStatus)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-900"
                >
                  <option value="PUBLISHED">Published</option>
                  <option value="DRAFT">Draft</option>
                  <option value="SCHEDULED">Scheduled</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </div>

              {product.status === 'SCHEDULED' && (
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Scheduled Publish Date &amp; Time</label>
                  <input
                    type="datetime-local"
                    value={product.scheduledPublishDate || ''}
                    onChange={e => updateProductField('scheduledPublishDate', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs"
                  />
                </div>
              )}

              <div>
                <label className="block text-slate-500 font-semibold mb-1">Catalog Visibility</label>
                <select
                  value={product.visibility || 'visible'}
                  onChange={e => updateProductField('visibility', e.target.value as ProductVisibility)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-medium"
                >
                  <option value="visible">Catalog and Search</option>
                  <option value="catalog">Catalog only</option>
                  <option value="search">Search only</option>
                  <option value="hidden">Hidden</option>
                </select>
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-800">
                  <input
                    type="checkbox"
                    checked={!!product.isFeatured}
                    onChange={e => updateProductField('isFeatured', e.target.checked)}
                    className="rounded text-indigo-600"
                  />
                  <span>Mark as Featured Product</span>
                </label>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              {isEditing ? (
                <button
                  type="button"
                  onClick={async () => {
                    if (!confirm('Are you sure you want to delete this product?')) return;
                    await api.admin.products.delete(productId!);
                    onNavigate('/admin');
                  }}
                  className="text-xs text-rose-600 hover:underline font-bold"
                >
                  Move to Trash
                </button>
              ) : <div />}

              <button
                type="button"
                onClick={() => handleSave()}
                disabled={isSubmitting}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider"
              >
                {product.status === 'PUBLISHED' ? 'Update' : 'Publish'}
              </button>
            </div>
          </div>

          {/* 2. Product Images & Gallery Box */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 pb-3 border-b border-slate-100 flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-indigo-600" />
              <span>Product Images &amp; Video</span>
            </h3>

            {/* Featured Image */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold text-slate-700 block">Main Featured Image</span>
              <div className="aspect-square w-full rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 relative group">
                <img
                  src={product.images?.[0] || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80'}
                  alt="Featured"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex gap-2">
                <input
                  type="file"
                  id="main-image-upload"
                  accept="image/*"
                  onChange={handleMainImageUpload}
                  className="hidden"
                />
                <label
                  htmlFor="main-image-upload"
                  className="flex-1 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5 transition"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload from Device</span>
                </label>
              </div>

              <div>
                <input
                  type="text"
                  value={product.images?.[0] || ''}
                  onChange={e => {
                    const current = [...(product.images || [])];
                    current[0] = e.target.value;
                    updateProductField('images', current);
                  }}
                  placeholder="Or paste image link https://..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs font-mono"
                />
              </div>
            </div>

            {/* Gallery Thumbnails */}
            <div className="space-y-3 pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-700">Gallery Photos ({product.images?.length || 0})</span>
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    id="gallery-images-upload"
                    accept="image/*"
                    multiple
                    onChange={handleGalleryUpload}
                    className="hidden"
                  />
                  <label
                    htmlFor="gallery-images-upload"
                    className="text-xs text-indigo-600 hover:text-indigo-800 font-bold cursor-pointer flex items-center gap-1"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Device Photos</span>
                  </label>
                </div>
              </div>

              {/* Add by URL */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newGalleryUrl}
                  onChange={e => setNewGalleryUrl(e.target.value)}
                  placeholder="Or add photo link https://..."
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-mono"
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddGalleryByUrl();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={handleAddGalleryByUrl}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-1 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Link
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {product.images?.map((img, i) => (
                  <div key={i} className="relative group w-14 h-14 rounded-xl overflow-hidden border border-slate-200">
                    <img src={img} alt={`Gallery ${i}`} className="w-full h-full object-cover" />
                    {i > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          updateProductField('images', (product.images || []).filter((_, idx) => idx !== i));
                        }}
                        className="absolute inset-0 bg-slate-900/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Video URL */}
            <div className="pt-2 border-t border-slate-100">
              <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Video className="w-3.5 h-3.5 text-indigo-600" />
                <span>Product Video URL (YouTube / Vimeo / MP4)</span>
              </label>
              <input
                type="url"
                value={product.videoUrl || ''}
                onChange={e => updateProductField('videoUrl', e.target.value)}
                placeholder="https://youtube.com/watch?v=..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs font-mono"
              />
            </div>
          </div>

          {/* 3. Product Categories */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Categories</h3>
              <button
                type="button"
                onClick={() => setShowAddCategory(!showAddCategory)}
                className="text-xs text-indigo-600 hover:underline font-bold"
              >
                + New
              </button>
            </div>

            {showAddCategory && (
              <form onSubmit={handleCreateCategory} className="flex gap-2">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={e => setNewCategoryName(e.target.value)}
                  placeholder="Category Name"
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-lg p-1.5 text-xs"
                />
                <button type="submit" className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold">
                  Add
                </button>
              </form>
            )}

            <div className="max-h-40 overflow-y-auto space-y-1.5 text-xs">
              {categories.map(cat => {
                const isSelected = product.category === cat.name || product.categories?.includes(cat.name);
                return (
                  <label key={cat._id} className="flex items-center gap-2 cursor-pointer text-slate-700 font-medium">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={e => {
                        const current = product.categories || [];
                        if (e.target.checked) {
                          updateProductField('category', cat.name);
                          updateProductField('categories', [...current, cat.name]);
                        } else {
                          updateProductField('categories', current.filter(c => c !== cat.name));
                        }
                      }}
                      className="rounded text-indigo-600"
                    />
                    <span>{cat.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 4. Product Brand */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Brand</h3>
              <button
                type="button"
                onClick={() => setShowAddBrand(!showAddBrand)}
                className="text-xs text-indigo-600 hover:underline font-bold"
              >
                + New
              </button>
            </div>

            {showAddBrand && (
              <form onSubmit={handleCreateBrand} className="flex gap-2">
                <input
                  type="text"
                  value={newBrandName}
                  onChange={e => setNewBrandName(e.target.value)}
                  placeholder="Brand Name"
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-lg p-1.5 text-xs"
                />
                <button type="submit" className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold">
                  Add
                </button>
              </form>
            )}

            <select
              value={product.brand || ''}
              onChange={e => updateProductField('brand', e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-900"
            >
              <option value="">Select Brand</option>
              {brands.map(b => (
                <option key={b._id} value={b.name}>{b.name}</option>
              ))}
            </select>
          </div>

          {/* 5. Product Tags */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-2">
              Product Tags
            </h3>

            <div className="flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                placeholder="Add a tag..."
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs"
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="px-3 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold"
              >
                Add
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {product.tags?.map(t => (
                <span
                  key={t}
                  className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-medium flex items-center gap-1"
                >
                  <span>{t}</span>
                  <button type="button" onClick={() => handleRemoveTag(t)} className="text-slate-400 hover:text-rose-500">
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* 6. Activity History Log */}
          {isEditing && activityLogs.length > 0 && (
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-2">
                Recent Activity History
              </h3>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {activityLogs.map(log => (
                  <div key={log._id} className="text-xs border-l-2 border-indigo-600 pl-3 py-1">
                    <span className="font-bold text-slate-900 block">{log.action}</span>
                    <span className="text-[10px] text-slate-400">{new Date(log.timestamp).toLocaleString()} by {log.user}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
