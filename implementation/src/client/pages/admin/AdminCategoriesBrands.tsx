import React, { useState, useEffect } from 'react';
import {
  FolderPlus,
  Building2,
  Sliders,
  Star,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Upload,
  AlertCircle,
  Tag,
  Layers,
  ThumbsUp,
  Image as ImageIcon,
} from 'lucide-react';
import { Category, Brand, AttributeDefinition, Review } from '../../../server/db/types.js';
import { api } from '../../api.js';

interface AdminCategoriesBrandsProps {
  initialSubTab?: 'categories' | 'brands' | 'attributes' | 'reviews';
  onNavigate: (route: string) => void;
}

export const AdminCategoriesBrands: React.FC<AdminCategoriesBrandsProps> = ({
  initialSubTab = 'categories',
  onNavigate,
}) => {
  const [subTab, setSubTab] = useState<'categories' | 'brands' | 'attributes' | 'reviews'>(initialSubTab);

  // Data states
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [attributes, setAttributes] = useState<AttributeDefinition[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  // Category Form (Create / Edit)
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catImage, setCatImage] = useState('');
  const [catFeatured, setCatFeatured] = useState(false);

  // Brand Form (Create / Edit)
  const [showBrandModal, setShowBrandModal] = useState(false);
  const [editingBrandId, setEditingBrandId] = useState<string | null>(null);
  const [brandName, setBrandName] = useState('');
  const [brandDesc, setBrandDesc] = useState('');
  const [brandLogo, setBrandLogo] = useState('');
  const [brandFeatured, setBrandFeatured] = useState(false);

  // Attribute Form (Create / Edit)
  const [showAttrModal, setShowAttrModal] = useState(false);
  const [editingAttrId, setEditingAttrId] = useState<string | null>(null);
  const [attrName, setAttrName] = useState('');
  const [attrType, setAttrType] = useState<'button' | 'color' | 'select'>('button');
  const [attrValuesText, setAttrValuesText] = useState('Small, Medium, Large, Extra Large');
  const [attrIsVariant, setAttrIsVariant] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [catRes, brandRes, attrRes, revRes] = await Promise.all([
        api.products.categories(),
        api.products.brands(),
        api.products.attributes(),
        api.admin.reviews.list(),
      ]);
      setCategories(catRes.categories || []);
      setBrands(brandRes.brands || []);
      setAttributes(attrRes.attributes || []);
      setReviews(revRes.reviews || []);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Category Handlers
  const handleOpenCategoryCreate = () => {
    setEditingCategoryId(null);
    setCatName('');
    setCatDesc('');
    setCatImage('');
    setCatFeatured(false);
    setShowCategoryModal(true);
  };

  const handleOpenCategoryEdit = (cat: Category) => {
    setEditingCategoryId(cat._id);
    setCatName(cat.name);
    setCatDesc(cat.description || '');
    setCatImage(cat.image || '');
    setCatFeatured(!!cat.featured);
    setShowCategoryModal(true);
  };

  const handleCatImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = evt => {
      setCatImage(evt.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    try {
      if (editingCategoryId) {
        await api.admin.categories.update(editingCategoryId, {
          name: catName.trim(),
          description: catDesc.trim(),
          image: catImage.trim() || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80',
          featured: catFeatured,
        });
      } else {
        await api.admin.categories.create({
          name: catName.trim(),
          description: catDesc.trim(),
          image: catImage.trim() || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80',
          featured: catFeatured,
        });
      }
      setShowCategoryModal(false);
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to save category');
    }
  };

  const handleDeleteCategory = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete category "${name}"?`)) return;
    try {
      await api.admin.categories.delete(id);
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete category');
    }
  };

  // Brand Handlers
  const handleOpenBrandCreate = () => {
    setEditingBrandId(null);
    setBrandName('');
    setBrandDesc('');
    setBrandLogo('');
    setBrandFeatured(false);
    setShowBrandModal(true);
  };

  const handleOpenBrandEdit = (b: Brand) => {
    setEditingBrandId(b._id);
    setBrandName(b.name);
    setBrandDesc(b.description || '');
    setBrandLogo(b.logo || '');
    setBrandFeatured(!!b.featured);
    setShowBrandModal(true);
  };

  const handleBrandLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = evt => {
      setBrandLogo(evt.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandName.trim()) return;
    try {
      if (editingBrandId) {
        await api.admin.brands.update(editingBrandId, {
          name: brandName.trim(),
          description: brandDesc.trim(),
          logo: brandLogo.trim() || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop&q=80',
          featured: brandFeatured,
        });
      } else {
        await api.admin.brands.create({
          name: brandName.trim(),
          description: brandDesc.trim(),
          logo: brandLogo.trim() || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop&q=80',
          featured: brandFeatured,
        });
      }
      setShowBrandModal(false);
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to save brand');
    }
  };

  const handleDeleteBrand = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete brand "${name}"?`)) return;
    try {
      await api.admin.brands.delete(id);
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete brand');
    }
  };

  // Attribute Handlers
  const handleOpenAttrCreate = () => {
    setEditingAttrId(null);
    setAttrName('');
    setAttrType('button');
    setAttrValuesText('Small, Medium, Large, Extra Large');
    setAttrIsVariant(true);
    setShowAttrModal(true);
  };

  const handleOpenAttrEdit = (a: AttributeDefinition) => {
    setEditingAttrId(a._id);
    setAttrName(a.name);
    setAttrType(a.type);
    setAttrValuesText(a.values.map(v => v.name).join(', '));
    setAttrIsVariant(!!a.isVariantGenerator);
    setShowAttrModal(true);
  };

  const handleSaveAttribute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!attrName.trim()) return;
    const valuesArray = attrValuesText
      .split(',')
      .map(v => v.trim())
      .filter(Boolean)
      .map((val, i) => ({ id: `val_${i}`, name: val, value: val }));

    try {
      if (editingAttrId) {
        await api.admin.attributes.update(editingAttrId, {
          name: attrName.trim(),
          type: attrType,
          values: valuesArray,
          isVariantGenerator: attrIsVariant,
        });
      } else {
        await api.admin.attributes.create({
          name: attrName.trim(),
          type: attrType,
          values: valuesArray,
          isVariantGenerator: attrIsVariant,
        });
      }
      setShowAttrModal(false);
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to save attribute');
    }
  };

  const handleDeleteAttribute = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete attribute "${name}"?`)) return;
    try {
      await api.admin.attributes.delete(id);
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete attribute');
    }
  };

  const handleReviewStatus = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      await api.admin.reviews.updateStatus(id, status);
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to update review status');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Catalog Taxonomy &amp; Moderation</h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage product categories, brand houses, global variant attributes, and customer reviews.
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl text-xs font-bold text-slate-600">
          <button
            onClick={() => setSubTab('categories')}
            className={`px-3 py-1.5 rounded-xl transition ${subTab === 'categories' ? 'bg-white text-indigo-600 shadow-xs' : 'hover:text-slate-900'}`}
          >
            Categories ({categories.length})
          </button>
          <button
            onClick={() => setSubTab('brands')}
            className={`px-3 py-1.5 rounded-xl transition ${subTab === 'brands' ? 'bg-white text-indigo-600 shadow-xs' : 'hover:text-slate-900'}`}
          >
            Brands ({brands.length})
          </button>
          <button
            onClick={() => setSubTab('attributes')}
            className={`px-3 py-1.5 rounded-xl transition ${subTab === 'attributes' ? 'bg-white text-indigo-600 shadow-xs' : 'hover:text-slate-900'}`}
          >
            Attributes ({attributes.length})
          </button>
          <button
            onClick={() => setSubTab('reviews')}
            className={`px-3 py-1.5 rounded-xl transition ${subTab === 'reviews' ? 'bg-white text-indigo-600 shadow-xs' : 'hover:text-slate-900'}`}
          >
            Reviews ({reviews.length})
          </button>
        </div>
      </div>

      {/* 1. CATEGORIES TAB */}
      {subTab === 'categories' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Store Categories</span>
            <button
              onClick={handleOpenCategoryCreate}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/20"
            >
              <Plus className="w-4 h-4" />
              <span>Add Category</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map(cat => (
              <div key={cat._id} className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex items-center gap-4 relative group">
                <img
                  src={cat.image || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&auto=format&fit=crop&q=80'}
                  alt={cat.name}
                  className="w-16 h-16 rounded-2xl object-cover border border-slate-100 shrink-0 bg-slate-50"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-900 text-sm truncate">{cat.name}</h3>
                    {cat.featured && (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-indigo-50 text-indigo-700">
                        FEATURED
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{cat.description || 'No description provided.'}</p>
                  <span className="text-[10px] font-mono text-slate-400 mt-2 block">Slug: /{cat.slug}</span>
                </div>

                {/* Edit & Delete Action Buttons */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenCategoryEdit(cat)}
                    className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition"
                    title="Edit Category"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteCategory(cat._id, cat.name)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition"
                    title="Delete Category"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Category Modal (Create & Edit) */}
          {showCategoryModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
              <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
                <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                  <h3 className="text-base font-bold text-slate-900">
                    {editingCategoryId ? 'Update Category' : 'Add New Category'}
                  </h3>
                  <button onClick={() => setShowCategoryModal(false)} className="p-1 text-slate-400 hover:text-slate-600">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <form onSubmit={handleSaveCategory} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Category Name *</label>
                    <input
                      type="text"
                      required
                      value={catName}
                      onChange={e => setCatName(e.target.value)}
                      placeholder="e.g. Mechanical Keyboards"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Description</label>
                    <textarea
                      rows={2}
                      value={catDesc}
                      onChange={e => setCatDesc(e.target.value)}
                      placeholder="Brief category intro..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5"
                    />
                  </div>

                  {/* Image Options: Upload from Device OR Link */}
                  <div className="space-y-2">
                    <label className="block font-bold text-slate-700">Category Image</label>
                    
                    {catImage && (
                      <div className="w-16 h-16 rounded-xl overflow-hidden border border-slate-200 mb-2">
                        <img src={catImage} alt="Preview" className="w-full h-full object-cover" />
                      </div>
                    )}

                    <div className="flex gap-2">
                      <input
                        type="file"
                        id="cat-device-image"
                        accept="image/*"
                        onChange={handleCatImageUpload}
                        className="hidden"
                      />
                      <label
                        htmlFor="cat-device-image"
                        className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl font-bold cursor-pointer flex items-center gap-1.5 transition"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload from Device</span>
                      </label>
                    </div>

                    <input
                      type="url"
                      value={catImage}
                      onChange={e => setCatImage(e.target.value)}
                      placeholder="Or enter image link https://..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono"
                    />
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 pt-1">
                    <input
                      type="checkbox"
                      checked={catFeatured}
                      onChange={e => setCatFeatured(e.target.checked)}
                      className="rounded text-indigo-600"
                    />
                    <span>Feature on Storefront Homepage</span>
                  </label>
                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" onClick={() => setShowCategoryModal(false)} className="px-4 py-2 border rounded-xl font-bold">
                      Cancel
                    </button>
                    <button type="submit" className="px-5 py-2 bg-indigo-600 text-white rounded-xl font-bold shadow-md shadow-indigo-600/30">
                      {editingCategoryId ? 'Update Category' : 'Create Category'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. BRANDS TAB */}
      {subTab === 'brands' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Manufacturer Brands</span>
            <button
              onClick={handleOpenBrandCreate}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/20"
            >
              <Plus className="w-4 h-4" />
              <span>Add Brand</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {brands.map(b => (
              <div key={b._id} className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs text-center space-y-3 relative group">
                <div className="w-16 h-16 rounded-2xl bg-slate-100 border border-slate-200 mx-auto overflow-hidden flex items-center justify-center">
                  {b.logo ? (
                    <img src={b.logo} alt={b.name} className="w-full h-full object-cover" />
                  ) : (
                    <Building2 className="w-8 h-8 text-slate-400" />
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">{b.name}</h3>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-1">{b.description || 'Premium Partner'}</p>
                </div>
                <div className="flex items-center justify-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-slate-100 text-slate-600 inline-block font-mono">
                    /{b.slug}
                  </span>
                </div>

                {/* Edit & Delete Action Buttons */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-center gap-2">
                  <button
                    onClick={() => handleOpenBrandEdit(b)}
                    className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                    title="Edit Brand"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteBrand(b._id, b.name)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                    title="Delete Brand"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Brand Modal (Create & Edit) */}
          {showBrandModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
              <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
                <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                  <h3 className="text-base font-bold text-slate-900">
                    {editingBrandId ? 'Update Brand' : 'Add New Brand'}
                  </h3>
                  <button onClick={() => setShowBrandModal(false)} className="p-1 text-slate-400 hover:text-slate-600">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <form onSubmit={handleSaveBrand} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Brand Name *</label>
                    <input
                      type="text"
                      required
                      value={brandName}
                      onChange={e => setBrandName(e.target.value)}
                      placeholder="e.g. Sony Audio"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Description</label>
                    <textarea
                      rows={2}
                      value={brandDesc}
                      onChange={e => setBrandDesc(e.target.value)}
                      placeholder="Brand biography..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5"
                    />
                  </div>

                  {/* Brand Logo Upload from Device OR Link */}
                  <div className="space-y-2">
                    <label className="block font-bold text-slate-700">Brand Logo / Image</label>
                    {brandLogo && (
                      <div className="w-14 h-14 rounded-xl overflow-hidden border border-slate-200 mb-1">
                        <img src={brandLogo} alt="Logo" className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="flex gap-2">
                      <input
                        type="file"
                        id="brand-device-logo"
                        accept="image/*"
                        onChange={handleBrandLogoUpload}
                        className="hidden"
                      />
                      <label
                        htmlFor="brand-device-logo"
                        className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl font-bold cursor-pointer flex items-center gap-1.5 transition"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Logo from Device</span>
                      </label>
                    </div>

                    <input
                      type="url"
                      value={brandLogo}
                      onChange={e => setBrandLogo(e.target.value)}
                      placeholder="Or enter logo link https://..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono"
                    />
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 pt-1">
                    <input
                      type="checkbox"
                      checked={brandFeatured}
                      onChange={e => setBrandFeatured(e.target.checked)}
                      className="rounded text-indigo-600"
                    />
                    <span>Featured Brand Partner</span>
                  </label>

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" onClick={() => setShowBrandModal(false)} className="px-4 py-2 border rounded-xl font-bold">
                      Cancel
                    </button>
                    <button type="submit" className="px-5 py-2 bg-indigo-600 text-white rounded-xl font-bold shadow-md shadow-indigo-600/30">
                      {editingBrandId ? 'Update Brand' : 'Create Brand'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. ATTRIBUTES TAB */}
      {subTab === 'attributes' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Global Variant Attributes</span>
            <button
              onClick={handleOpenAttrCreate}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/20"
            >
              <Plus className="w-4 h-4" />
              <span>Add Global Attribute</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {attributes.map(a => (
              <div key={a._id} className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-3 relative group">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-indigo-600" />
                    <h3 className="font-bold text-slate-900 text-sm">{a.name}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenAttrEdit(a)}
                      className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                      title="Edit Attribute"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteAttribute(a._id, a.name)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                      title="Delete Attribute"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-purple-50 text-purple-700 uppercase">
                    {a.type}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">/{a.slug}</span>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {a.values.map(val => (
                    <span key={val.id || val.name} className="px-2 py-1 bg-slate-100 rounded-lg text-xs font-bold text-slate-700">
                      {val.name}
                    </span>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Variant Generator: {a.isVariantGenerator ? 'Enabled' : 'Disabled'}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Attribute Modal (Create & Edit) */}
          {showAttrModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
              <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
                <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                  <h3 className="text-base font-bold text-slate-900">
                    {editingAttrId ? 'Update Global Attribute' : 'Add Global Attribute'}
                  </h3>
                  <button onClick={() => setShowAttrModal(false)} className="p-1 text-slate-400 hover:text-slate-600">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <form onSubmit={handleSaveAttribute} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Attribute Name *</label>
                    <input
                      type="text"
                      required
                      value={attrName}
                      onChange={e => setAttrName(e.target.value)}
                      placeholder="e.g. RAM Capacity or Storage"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-medium"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Display Control Type</label>
                    <select
                      value={attrType}
                      onChange={e => setAttrType(e.target.value as any)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-semibold"
                    >
                      <option value="button">Button Chips</option>
                      <option value="color">Color Swatches</option>
                      <option value="select">Dropdown Select</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Comma-Separated Values *</label>
                    <textarea
                      rows={2}
                      required
                      value={attrValuesText}
                      onChange={e => setAttrValuesText(e.target.value)}
                      placeholder="e.g. 16GB, 32GB, 64GB"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-medium"
                    />
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 pt-1">
                    <input
                      type="checkbox"
                      checked={attrIsVariant}
                      onChange={e => setAttrIsVariant(e.target.checked)}
                      className="rounded text-indigo-600"
                    />
                    <span>Used as Variant Generator in Products</span>
                  </label>
                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" onClick={() => setShowAttrModal(false)} className="px-4 py-2 border rounded-xl font-bold">
                      Cancel
                    </button>
                    <button type="submit" className="px-5 py-2 bg-indigo-600 text-white rounded-xl font-bold shadow-md shadow-indigo-600/30">
                      {editingAttrId ? 'Update Attribute' : 'Save Attribute'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. REVIEWS TAB */}
      {subTab === 'reviews' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Product Reviews &amp; Moderation</span>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Rating &amp; Title</th>
                    <th className="p-4">Comment</th>
                    <th className="p-4">Date</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Moderation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {reviews.map(r => (
                    <tr key={r._id} className="hover:bg-slate-50">
                      <td className="p-4">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={r.userAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'}
                            alt={r.userName}
                            className="w-8 h-8 rounded-full object-cover"
                          />
                          <div>
                            <span className="font-bold text-slate-900 block">{r.userName}</span>
                            {r.verifiedPurchase && (
                              <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-0.5">
                                Verified Purchase
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1 text-amber-500 font-bold mb-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star key={i} className={`w-3 h-3 ${i < r.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`} />
                          ))}
                        </div>
                        <span className="font-bold text-slate-800 line-clamp-1">{r.title}</span>
                      </td>
                      <td className="p-4 max-w-xs">
                        <p className="text-slate-600 line-clamp-2">{r.comment}</p>
                      </td>
                      <td className="p-4 text-slate-400 font-mono text-[11px]">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            r.status === 'APPROVED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : r.status === 'REJECTED'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="p-4 text-right space-x-1">
                        {r.status !== 'APPROVED' && (
                          <button
                            onClick={() => handleReviewStatus(r._id, 'APPROVED')}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold"
                          >
                            Approve
                          </button>
                        )}
                        {r.status !== 'REJECTED' && (
                          <button
                            onClick={() => handleReviewStatus(r._id, 'REJECTED')}
                            className="px-2.5 py-1 bg-slate-200 hover:bg-rose-100 hover:text-rose-700 text-slate-700 rounded-lg text-[11px] font-bold"
                          >
                            Reject
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
