import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  Copy,
  Eye,
  Search,
  Filter,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Upload,
  Check,
  X,
  AlertTriangle,
  Star,
  RefreshCw,
  FileText,
  Sliders,
  Sparkles,
  ExternalLink,
  Layers,
  Tag,
  Package,
  CheckSquare,
  Square,
  Clock,
  Archive,
  Calendar,
  DollarSign,
  AlertCircle,
} from 'lucide-react';
import { Product, Category, Brand, ProductType, ProductStatus, StockStatus } from '../../../server/db/types.js';
import { api } from '../../api.js';

interface AdminProductsProps {
  onNavigate: (route: string) => void;
}

export const AdminProducts: React.FC<AdminProductsProps> = ({ onNavigate }) => {
  // Products and reference catalog data
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'featured' | 'on_sale' | 'out_of_stock' | 'low_stock' | 'draft' | 'scheduled'>('all');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Advanced Filters
  const [filterType, setFilterType] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterBrand, setFilterBrand] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterStockStatus, setFilterStockStatus] = useState<string>('all');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [dateRange, setDateRange] = useState<string>('all');

  // Sorting
  const [sortBy, setSortBy] = useState<'name' | 'regularPrice' | 'stock' | 'createdAt' | 'sku'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);

  // Selection & Bulk
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkAction, setBulkAction] = useState<string>('');
  const [showBulkEditModal, setShowBulkEditModal] = useState(false);
  const [bulkEditData, setBulkEditData] = useState<{
    status?: string;
    category?: string;
    priceAction?: 'none' | 'increase_pct' | 'decrease_pct' | 'fixed';
    priceValue?: string;
    stockAction?: 'none' | 'set' | 'in_stock' | 'out_of_stock';
    stockValue?: string;
    isFeatured?: 'none' | 'true' | 'false';
  }>({
    status: '',
    category: '',
    priceAction: 'none',
    priceValue: '',
    stockAction: 'none',
    stockValue: '',
    isFeatured: 'none',
  });

  // Quick Edit Modal
  const [quickEditProduct, setQuickEditProduct] = useState<Product | null>(null);

  // Single Delete Confirmation Dialog
  const [deleteConfirmation, setDeleteConfirmation] = useState<{ id: string; name: string } | null>(null);

  // Bulk Delete Confirmation Dialog
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);

  // Import Modal
  const [showImportModal, setShowImportModal] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importPreview, setImportPreview] = useState<any[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [isImporting, setIsImporting] = useState(false);

  // Export dropdown
  const [showExportMenu, setShowExportMenu] = useState(false);

  // Action status message banner
  const [actionNotice, setActionNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showNotice = (type: 'success' | 'error', message: string) => {
    setActionNotice({ type, message });
    setTimeout(() => setActionNotice(null), 4500);
  };

  // Fetch products and reference collections
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, catRes, brandRes] = await Promise.all([
        api.admin.products.list({ limit: 100 }),
        api.products.categories(),
        api.products.brands(),
      ]);
      setProducts(prodRes.products || []);
      setCategories(catRes.categories || []);
      setBrands(brandRes.brands || []);
    } catch (err: any) {
      showNotice('error', err.message || 'Failed to load catalog');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Compute live tab counts
  const tabCounts = useMemo(() => {
    return {
      all: products.length,
      featured: products.filter(p => p.isFeatured).length,
      on_sale: products.filter(p => p.salePrice && p.salePrice < p.regularPrice).length,
      out_of_stock: products.filter(p => (p.inventory?.stock ?? 0) <= 0).length,
      low_stock: products.filter(p => (p.inventory?.stock ?? 0) > 0 && (p.inventory?.stock ?? 0) <= (p.inventory?.lowStockThreshold || 5)).length,
      draft: products.filter(p => p.status === 'DRAFT').length,
      scheduled: products.filter(p => p.status === 'SCHEDULED' || p.scheduledPublishDate).length,
    };
  }, [products]);

  // Filter and Search Pipeline
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      // 1. Tab Quick Filters
      if (activeTab === 'featured' && !p.isFeatured) return false;
      if (activeTab === 'on_sale' && (!p.salePrice || p.salePrice >= p.regularPrice)) return false;
      if (activeTab === 'out_of_stock' && (p.inventory?.stock ?? 0) > 0) return false;
      if (activeTab === 'low_stock' && ((p.inventory?.stock ?? 0) <= 0 || (p.inventory?.stock ?? 0) > (p.inventory?.lowStockThreshold || 5))) return false;
      if (activeTab === 'draft' && p.status !== 'DRAFT') return false;
      if (activeTab === 'scheduled' && p.status !== 'SCHEDULED' && !p.scheduledPublishDate) return false;

      // 2. Search query (Title, SKU, Barcode, Brand, Category, Tags)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = p.name.toLowerCase().includes(q);
        const matchesSku = p.sku.toLowerCase().includes(q);
        const matchesBarcode = p.barcode?.toLowerCase().includes(q);
        const matchesBrand = p.brand?.toLowerCase().includes(q);
        const matchesCategory = p.category?.toLowerCase().includes(q);
        const matchesTags = p.tags?.some(t => t.toLowerCase().includes(q));
        if (!matchesName && !matchesSku && !matchesBarcode && !matchesBrand && !matchesCategory && !matchesTags) {
          return false;
        }
      }

      // 3. Product Type filter
      if (filterType !== 'all' && p.type !== filterType) return false;

      // 4. Category filter
      if (filterCategory !== 'all' && p.category !== filterCategory) return false;

      // 5. Brand filter
      if (filterBrand !== 'all' && p.brand !== filterBrand) return false;

      // 6. Status filter
      if (filterStatus !== 'all' && p.status !== filterStatus) return false;

      // 7. Stock status filter
      if (filterStockStatus !== 'all') {
        const stock = p.inventory?.stock ?? 0;
        const lowThresh = p.inventory?.lowStockThreshold ?? 5;
        if (filterStockStatus === 'IN_STOCK' && stock <= 0) return false;
        if (filterStockStatus === 'LOW_STOCK' && (stock <= 0 || stock > lowThresh)) return false;
        if (filterStockStatus === 'OUT_OF_STOCK' && stock > 0) return false;
        if (filterStockStatus === 'PREORDER' && !p.preorder?.enabled) return false;
      }

      // 8. Price Range
      const effectivePrice = p.salePrice ?? p.regularPrice;
      if (minPrice && effectivePrice < Number(minPrice)) return false;
      if (maxPrice && effectivePrice > Number(maxPrice)) return false;

      // 9. Date Range
      if (dateRange !== 'all') {
        const created = new Date(p.createdAt).getTime();
        const now = Date.now();
        const oneDay = 24 * 60 * 60 * 1000;
        if (dateRange === 'today' && now - created > oneDay) return false;
        if (dateRange === 'week' && now - created > 7 * oneDay) return false;
        if (dateRange === 'month' && now - created > 30 * oneDay) return false;
      }

      return true;
    });
  }, [
    products,
    activeTab,
    searchQuery,
    filterType,
    filterCategory,
    filterBrand,
    filterStatus,
    filterStockStatus,
    minPrice,
    maxPrice,
    dateRange,
  ]);

  // Sort Pipeline
  const sortedProducts = useMemo(() => {
    return [...filteredProducts].sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'name') {
        comparison = a.name.localeCompare(b.name);
      } else if (sortBy === 'regularPrice') {
        const priceA = a.salePrice ?? a.regularPrice;
        const priceB = b.salePrice ?? b.regularPrice;
        comparison = priceA - priceB;
      } else if (sortBy === 'stock') {
        comparison = (a.inventory?.stock ?? 0) - (b.inventory?.stock ?? 0);
      } else if (sortBy === 'sku') {
        comparison = (a.sku || '').localeCompare(b.sku || '');
      } else {
        // createdAt
        comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });
  }, [filteredProducts, sortBy, sortOrder]);

  // Pagination Pipeline
  const totalPages = Math.ceil(sortedProducts.length / itemsPerPage) || 1;
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedProducts.slice(start, start + itemsPerPage);
  }, [sortedProducts, currentPage, itemsPerPage]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, activeTab, filterType, filterCategory, filterBrand, filterStatus, filterStockStatus, minPrice, maxPrice, dateRange, itemsPerPage]);

  // Selection Handlers
  const handleSelectAllOnPage = () => {
    const pageIds = paginatedProducts.map(p => p._id);
    const allSelected = pageIds.every(id => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds(prev => prev.filter(id => !pageIds.includes(id)));
    } else {
      setSelectedIds(prev => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleSelectAllMatching = () => {
    setSelectedIds(sortedProducts.map(p => p._id));
  };

  const handleToggleSelectRow = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const isAllPageSelected = paginatedProducts.length > 0 && paginatedProducts.every(p => selectedIds.includes(p._id));
  const isSomePageSelected = paginatedProducts.some(p => selectedIds.includes(p._id)) && !isAllPageSelected;

  // Single Actions
  const handleToggleFeatured = async (p: Product) => {
    try {
      const newFeatured = !p.isFeatured;
      await api.admin.products.update(p._id, { isFeatured: newFeatured });
      setProducts(prev => prev.map(item => (item._id === p._id ? { ...item, isFeatured: newFeatured } : item)));
      showNotice('success', `"${p.name}" ${newFeatured ? 'marked as featured' : 'removed from featured'}.`);
    } catch (err: any) {
      showNotice('error', err.message || 'Failed to update featured status');
    }
  };

  const handleDuplicateProduct = async (p: Product) => {
    try {
      const res = await api.admin.products.duplicate(p._id);
      showNotice('success', `Product duplicated! Saved as draft "${res.product.name}".`);
      loadData();
      onNavigate(`/admin/products/edit/${res.product._id}`);
    } catch (err: any) {
      showNotice('error', err.message || 'Failed to duplicate product');
    }
  };

  const handleDeleteConfirmed = async () => {
    if (!deleteConfirmation) return;
    try {
      await api.admin.products.delete(deleteConfirmation.id);
      showNotice('success', `Product "${deleteConfirmation.name}" deleted.`);
      setSelectedIds(prev => prev.filter(id => id !== deleteConfirmation.id));
      setDeleteConfirmation(null);
      loadData();
    } catch (err: any) {
      showNotice('error', err.message || 'Failed to delete product');
    }
  };

  // Bulk Actions
  const handleApplyBulkAction = async () => {
    if (selectedIds.length === 0) {
      alert('Please select at least one product first.');
      return;
    }

    if (!bulkAction) {
      alert('Please choose an action from the bulk actions dropdown.');
      return;
    }

    if (bulkAction === 'delete') {
      setShowBulkDeleteConfirm(true);
      return;
    }

    if (bulkAction === 'bulk_edit') {
      setShowBulkEditModal(true);
      return;
    }

    try {
      let actionKey = bulkAction;
      let payload = {};

      if (bulkAction === 'publish') actionKey = 'publish';
      if (bulkAction === 'draft') actionKey = 'draft';
      if (bulkAction === 'feature') actionKey = 'feature';
      if (bulkAction === 'unfeature') actionKey = 'unfeature';

      const res = await api.admin.products.bulk(selectedIds, actionKey, payload);
      showNotice('success', res.message || `Bulk ${actionKey} applied successfully.`);
      setSelectedIds([]);
      setBulkAction('');
      loadData();
    } catch (err: any) {
      showNotice('error', err.message || 'Bulk action failed');
    }
  };

  const handleConfirmBulkDelete = async () => {
    try {
      const res = await api.admin.products.bulk(selectedIds, 'delete');
      showNotice('success', `Successfully deleted ${res.affectedCount} products.`);
      setSelectedIds([]);
      setShowBulkDeleteConfirm(false);
      setBulkAction('');
      loadData();
    } catch (err: any) {
      showNotice('error', err.message || 'Failed to delete selected products');
    }
  };

  const handleSaveBulkEdit = async () => {
    try {
      // 1. Status update if provided
      if (bulkEditData.status) {
        await api.admin.products.bulk(selectedIds, bulkEditData.status === 'PUBLISHED' ? 'publish' : 'draft');
      }

      // 2. Category update if provided
      if (bulkEditData.category) {
        await api.admin.products.bulk(selectedIds, 'setCategory', { category: bulkEditData.category });
      }

      // 3. Price update if provided
      if (bulkEditData.priceAction === 'increase_pct' && bulkEditData.priceValue) {
        await api.admin.products.bulk(selectedIds, 'adjustPrice', { percent: Number(bulkEditData.priceValue) });
      } else if (bulkEditData.priceAction === 'decrease_pct' && bulkEditData.priceValue) {
        await api.admin.products.bulk(selectedIds, 'adjustPrice', { percent: -Number(bulkEditData.priceValue) });
      }

      // 4. Featured status if provided
      if (bulkEditData.isFeatured === 'true') {
        await api.admin.products.bulk(selectedIds, 'feature');
      } else if (bulkEditData.isFeatured === 'false') {
        await api.admin.products.bulk(selectedIds, 'unfeature');
      }

      showNotice('success', `Bulk edit applied to ${selectedIds.length} products.`);
      setShowBulkEditModal(false);
      setSelectedIds([]);
      setBulkAction('');
      loadData();
    } catch (err: any) {
      showNotice('error', err.message || 'Bulk edit failed');
    }
  };

  // Quick Edit Save
  const handleSaveQuickEdit = async () => {
    if (!quickEditProduct) return;
    try {
      await api.admin.products.update(quickEditProduct._id, {
        name: quickEditProduct.name,
        slug: quickEditProduct.slug,
        sku: quickEditProduct.sku,
        regularPrice: quickEditProduct.regularPrice,
        salePrice: quickEditProduct.salePrice || undefined,
        status: quickEditProduct.status,
        category: quickEditProduct.category,
        brand: quickEditProduct.brand,
        inventory: quickEditProduct.inventory,
      });
      showNotice('success', `Product "${quickEditProduct.name}" updated successfully.`);
      setQuickEditProduct(null);
      loadData();
    } catch (err: any) {
      showNotice('error', err.message || 'Quick edit failed');
    }
  };

  // Export handlers
  const handleExport = async (format: 'csv' | 'json', target: 'all' | 'filtered' | 'selected') => {
    setShowExportMenu(false);
    try {
      let exportIds: string[] | undefined = undefined;
      if (target === 'selected') {
        if (selectedIds.length === 0) {
          alert('Please select products to export first.');
          return;
        }
        exportIds = selectedIds;
      } else if (target === 'filtered') {
        exportIds = sortedProducts.map(p => p._id);
      }

      const res = await api.admin.products.export(exportIds, format);

      let blob: Blob;
      let filename = `products_export_${Date.now()}.${format}`;
      if (format === 'csv') {
        blob = new Blob([res as string], { type: 'text/csv;charset=utf-8;' });
      } else {
        const jsonStr = JSON.stringify((res as any).products, null, 2);
        blob = new Blob([jsonStr], { type: 'application/json' });
      }

      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      showNotice('success', `Exported products to ${filename}`);
    } catch (err: any) {
      showNotice('error', err.message || 'Export failed');
    }
  };

  // Import file change & CSV/JSON parse
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFile(file);
    setImportErrors([]);

    const reader = new FileReader();
    reader.onload = evt => {
      try {
        const content = evt.target?.result as string;
        if (file.name.endsWith('.json')) {
          const parsed = JSON.parse(content);
          if (Array.isArray(parsed)) {
            setImportPreview(parsed.slice(0, 10));
          } else {
            setImportErrors(['JSON file must contain an array of product objects.']);
          }
        } else {
          // Parse CSV
          const lines = content.split('\n').filter(l => l.trim().length > 0);
          if (lines.length < 2) {
            setImportErrors(['CSV file must have a header row and at least one data row.']);
            return;
          }
          const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
          const rows = lines.slice(1).map(l => {
            const values = l.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
            const obj: any = {};
            headers.forEach((h, idx) => {
              obj[h] = values[idx];
            });
            return obj;
          });
          setImportPreview(rows.slice(0, 10));
        }
      } catch (err: any) {
        setImportErrors([`Failed to parse file: ${err.message}`]);
      }
    };
    reader.readAsText(file);
  };

  const handleDownloadSampleCSV = () => {
    const sample = `name,sku,regularPrice,salePrice,stock,brand,category,shortDescription,status,type
"Wireless Studio Pro Headphones","SKU-HD-100",299.99,249.99,45,"Nova Sound","Electronics","High-resolution noise cancelling studio headphones","PUBLISHED","simple"
"Minimalist Organic Cotton Tee","SKU-TSHIRT-01",39.00,,120,"Nova Apparel","Fashion","Eco-friendly breathable daily essential","PUBLISHED","simple"
"Ultra Lightweight Smart Watch","SKU-WATCH-09",199.00,179.00,30,"Nova Tech","Wearables","Track workouts, sleep, and heart health 24/7","PUBLISHED","simple"`;

    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', 'sample_product_import.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExecuteImport = async () => {
    if (!importFile || importPreview.length === 0) {
      alert('Please select a valid CSV or JSON product file first.');
      return;
    }
    setIsImporting(true);
    try {
      const reader = new FileReader();
      reader.onload = async evt => {
        try {
          const content = evt.target?.result as string;
          let items: any[] = [];
          if (importFile.name.endsWith('.json')) {
            items = JSON.parse(content);
          } else {
            const lines = content.split('\n').filter(l => l.trim().length > 0);
            const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
            items = lines.slice(1).map(l => {
              const values = l.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
              const obj: any = {};
              headers.forEach((h, idx) => {
                obj[h] = values[idx];
              });
              return obj;
            });
          }

          const res = await api.admin.products.import(items);
          showNotice('success', `Import complete: ${res.importedCount} products added, ${res.failedCount} failed.`);
          setShowImportModal(false);
          setImportFile(null);
          setImportPreview([]);
          loadData();
        } catch (err: any) {
          showNotice('error', err.message || 'Import failed');
        } finally {
          setIsImporting(false);
        }
      };
      reader.readAsText(importFile);
    } catch (err: any) {
      showNotice('error', err.message || 'Import error');
      setIsImporting(false);
    }
  };

  const resetAllFilters = () => {
    setSearchQuery('');
    setFilterType('all');
    setFilterCategory('all');
    setFilterBrand('all');
    setFilterStatus('all');
    setFilterStockStatus('all');
    setMinPrice('');
    setMaxPrice('');
    setDateRange('all');
    setActiveTab('all');
  };

  const hasActiveFilters =
    Boolean(searchQuery) ||
    filterType !== 'all' ||
    filterCategory !== 'all' ||
    filterBrand !== 'all' ||
    filterStatus !== 'all' ||
    filterStockStatus !== 'all' ||
    Boolean(minPrice) ||
    Boolean(maxPrice) ||
    dateRange !== 'all' ||
    activeTab !== 'all';

  return (
    <div className="space-y-6">
      {/* Top Notification Toast */}
      {actionNotice && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between text-xs font-bold transition shadow-lg ${
            actionNotice.type === 'success'
              ? 'bg-emerald-600 text-white'
              : 'bg-rose-600 text-white'
          }`}
        >
          <div className="flex items-center gap-2">
            {actionNotice.type === 'success' ? <Check className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            <span>{actionNotice.message}</span>
          </div>
          <button onClick={() => setActionNotice(null)} className="p-1 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Products</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
              {products.length} total
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Manage your product catalog, prices, Cartesian variations, stock statuses, and bulk updates.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center flex-wrap gap-2">
          {/* Refresh Button */}
          <button
            onClick={() => loadData()}
            className="p-2.5 border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-xl text-xs font-bold transition"
            title="Refresh Catalog"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {/* Export Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowExportMenu(!showExportMenu)}
              className="px-3 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>Export</span>
            </button>

            {showExportMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-30 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 py-1 block">
                  Export Options
                </span>
                <button
                  onClick={() => handleExport('csv', 'all')}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 flex items-center justify-between"
                >
                  <span>Export All (CSV)</span>
                  <span className="text-[10px] font-mono text-slate-400">{products.length}</span>
                </button>
                <button
                  onClick={() => handleExport('json', 'all')}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 flex items-center justify-between"
                >
                  <span>Export All (JSON)</span>
                  <span className="text-[10px] font-mono text-slate-400">{products.length}</span>
                </button>
                <button
                  onClick={() => handleExport('csv', 'filtered')}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 flex items-center justify-between"
                >
                  <span>Export Filtered (CSV)</span>
                  <span className="text-[10px] font-mono text-slate-400">{sortedProducts.length}</span>
                </button>
                {selectedIds.length > 0 && (
                  <button
                    onClick={() => handleExport('csv', 'selected')}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100 flex items-center justify-between"
                  >
                    <span>Export Selected ({selectedIds.length})</span>
                    <span className="text-[10px] font-bold">CSV</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Import Button */}
          <button
            onClick={() => setShowImportModal(true)}
            className="px-3 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
          >
            <Upload className="w-3.5 h-3.5 text-slate-500" />
            <span>Import</span>
          </button>

          {/* Add Product Button */}
          <button
            onClick={() => onNavigate('/admin/products/new')}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/20 transition shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* Quick Filter Tabs with Live Counts */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200 text-xs font-bold text-slate-600 scrollbar-none">
        {[
          { id: 'all', label: 'All Products', count: tabCounts.all },
          { id: 'featured', label: 'Featured', count: tabCounts.featured, icon: Star },
          { id: 'on_sale', label: 'On Sale', count: tabCounts.on_sale, icon: Tag },
          { id: 'low_stock', label: 'Low Stock', count: tabCounts.low_stock, color: 'text-amber-600' },
          { id: 'out_of_stock', label: 'Out of Stock', count: tabCounts.out_of_stock, color: 'text-rose-600' },
          { id: 'draft', label: 'Drafts', count: tabCounts.draft },
          { id: 'scheduled', label: 'Scheduled', count: tabCounts.scheduled, icon: Clock },
        ].map(tab => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3 py-2 rounded-xl transition flex items-center gap-1.5 shrink-0 ${
                isActive
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
              }`}
            >
              {Icon && <Icon className="w-3.5 h-3.5" />}
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : tab.color || 'bg-slate-100 text-slate-600'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by product title, SKU, barcode, brand, category, or tags..."
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-10 pr-4 py-2.5 text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Quick Category Dropdown */}
          <select
            value={filterCategory}
            onChange={e => setFilterCategory(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2.5 text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none"
          >
            <option value="all">All Categories</option>
            {categories.map(c => (
              <option key={c._id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>

          {/* Quick Product Type Dropdown */}
          <select
            value={filterType}
            onChange={e => setFilterType(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2.5 text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none"
          >
            <option value="all">All Types</option>
            <option value="simple">Simple Product</option>
            <option value="variable">Variable Product</option>
            <option value="grouped">Grouped Product</option>
            <option value="external">External / Affiliate</option>
            <option value="virtual">Virtual</option>
            <option value="downloadable">Downloadable</option>
          </select>

          {/* Toggle Advanced Filters Button */}
          <button
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            className={`px-3 py-2.5 rounded-2xl border text-xs font-bold flex items-center gap-1.5 transition ${
              showAdvancedFilters || hasActiveFilters
                ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Filters</span>
            {hasActiveFilters && (
              <span className="w-2 h-2 rounded-full bg-indigo-600" />
            )}
          </button>
        </div>

        {/* Expandable Advanced Filters Drawer */}
        {showAdvancedFilters && (
          <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {/* Brand */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Brand
              </label>
              <select
                value={filterBrand}
                onChange={e => setFilterBrand(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none"
              >
                <option value="all">All Brands</option>
                {brands.map(b => (
                  <option key={b._id} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Status */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Publish Status
              </label>
              <select
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="PUBLISHED">Published</option>
                <option value="DRAFT">Draft</option>
                <option value="SCHEDULED">Scheduled</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </div>

            {/* Stock Status */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Stock Status
              </label>
              <select
                value={filterStockStatus}
                onChange={e => setFilterStockStatus(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none"
              >
                <option value="all">All Stock Statuses</option>
                <option value="IN_STOCK">In Stock</option>
                <option value="LOW_STOCK">Low Stock (&le; 5)</option>
                <option value="OUT_OF_STOCK">Out of Stock (0)</option>
                <option value="PREORDER">Pre-order Enabled</option>
              </select>
            </div>

            {/* Price Range */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Price Range ($)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  placeholder="Min"
                  value={minPrice}
                  onChange={e => setMinPrice(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-medium focus:bg-white focus:outline-none"
                />
                <span className="text-slate-400 text-xs">-</span>
                <input
                  type="number"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={e => setMaxPrice(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-medium focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Date Range */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Date Added
              </label>
              <select
                value={dateRange}
                onChange={e => setDateRange(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none"
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="week">Past 7 Days</option>
                <option value="month">Past 30 Days</option>
              </select>
            </div>
          </div>
        )}

        {/* Active Filters Reset Pill */}
        {hasActiveFilters && (
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
            <span className="text-slate-500">
              Showing <strong className="text-slate-900">{sortedProducts.length}</strong> of{' '}
              {products.length} products matching criteria
            </span>
            <button
              onClick={resetAllFilters}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition"
            >
              Reset all filters
            </button>
          </div>
        )}
      </div>

      {/* Bulk Action & Table Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
        {/* Bulk Action Controls */}
        <div className="flex items-center gap-2">
          <select
            value={bulkAction}
            onChange={e => setBulkAction(e.target.value)}
            disabled={selectedIds.length === 0}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none disabled:opacity-50"
          >
            <option value="">Bulk Actions</option>
            <option value="bulk_edit">Bulk Edit Selected</option>
            <option value="publish">Publish</option>
            <option value="draft">Move to Draft</option>
            <option value="feature">Mark as Featured</option>
            <option value="unfeature">Remove Featured</option>
            <option value="delete">Delete Selected</option>
          </select>

          <button
            onClick={handleApplyBulkAction}
            disabled={selectedIds.length === 0 || !bulkAction}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition disabled:opacity-50"
          >
            Apply
          </button>

          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <span className="text-xs font-bold text-indigo-600">
                {selectedIds.length} selected
              </span>
              <button
                onClick={() => setSelectedIds([])}
                className="text-[11px] text-slate-400 hover:text-slate-600 underline"
              >
                Deselect
              </button>
              {selectedIds.length < sortedProducts.length && (
                <button
                  onClick={handleSelectAllMatching}
                  className="text-[11px] text-indigo-600 hover:text-indigo-800 underline font-semibold"
                >
                  Select all {sortedProducts.length} matching
                </button>
              )}
            </div>
          )}
        </div>

        {/* Per-Page & Sort Controls */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <span>Sort by:</span>
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as any)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none"
            >
              <option value="createdAt">Date Created</option>
              <option value="name">Product Name</option>
              <option value="regularPrice">Price</option>
              <option value="stock">Stock Quantity</option>
              <option value="sku">SKU</option>
            </select>
            <button
              onClick={() => setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'))}
              className="p-1.5 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600"
              title={sortOrder === 'asc' ? 'Ascending' : 'Descending'}
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1 text-xs text-slate-500">
            <span>Per page:</span>
            <select
              value={itemsPerPage}
              onChange={e => setItemsPerPage(Number(e.target.value))}
              className="bg-slate-50 border border-slate-200 rounded-xl px-2 py-1.5 text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none"
            >
              <option value={10}>10</option>
              <option value={15}>15</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        </div>
      </div>

      {/* Products Table Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-16 text-center space-y-3">
            <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <span className="text-xs font-semibold text-slate-500">Loading catalog from MySQL...</span>
          </div>
        ) : paginatedProducts.length === 0 ? (
          <div className="p-16 text-center space-y-4">
            <Package className="w-12 h-12 text-slate-300 mx-auto" />
            <div>
              <h3 className="text-base font-bold text-slate-800">No products match your criteria</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Try adjusting your search query, clearing filters, or adding a new product to your inventory.
              </p>
            </div>
            {hasActiveFilters && (
              <button
                onClick={resetAllFilters}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
              >
                Clear All Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="p-4 w-10">
                    <button
                      onClick={handleSelectAllOnPage}
                      className="p-1 text-slate-400 hover:text-slate-600 transition"
                      title={isAllPageSelected ? 'Deselect all on page' : 'Select all on page'}
                    >
                      {isAllPageSelected ? (
                        <CheckSquare className="w-4 h-4 text-indigo-600" />
                      ) : isSomePageSelected ? (
                        <div className="w-4 h-4 rounded bg-indigo-600 flex items-center justify-center text-white text-[10px] font-bold">
                          -
                        </div>
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  <th className="p-4 w-12 text-center">Featured</th>
                  <th className="p-4 min-w-[280px]">Product</th>
                  <th className="p-4">SKU / Type</th>
                  <th className="p-4">Price</th>
                  <th className="p-4">Stock</th>
                  <th className="p-4">Categories</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right min-w-[160px]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {paginatedProducts.map(p => {
                  const isSelected = selectedIds.includes(p._id);
                  const isSale = p.salePrice && p.salePrice < p.regularPrice;
                  const stock = p.inventory?.stock ?? 0;
                  const lowThresh = p.inventory?.lowStockThreshold ?? 5;
                  const isOutOfStock = stock <= 0;
                  const isLowStock = stock > 0 && stock <= lowThresh;

                  return (
                    <tr
                      key={p._id}
                      className={`hover:bg-slate-50/80 transition group ${
                        isSelected ? 'bg-indigo-50/40' : ''
                      }`}
                    >
                      {/* Selection Checkbox */}
                      <td className="p-4">
                        <button
                          onClick={() => handleToggleSelectRow(p._id)}
                          className="p-1 text-slate-400 hover:text-slate-600 transition"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-indigo-600" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>

                      {/* Featured Star Toggle */}
                      <td className="p-4 text-center">
                        <button
                          onClick={() => handleToggleFeatured(p)}
                          className="p-1 text-slate-300 hover:text-amber-400 transition"
                          title={p.isFeatured ? 'Featured (Click to unfeature)' : 'Not featured (Click to feature)'}
                        >
                          <Star
                            className={`w-4 h-4 ${
                              p.isFeatured ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                            }`}
                          />
                        </button>
                      </td>

                      {/* Product Thumbnail & Title */}
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.images[0] || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=100&auto=format&fit=crop&q=80'}
                            alt={p.name}
                            className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-100"
                          />
                          <div className="space-y-0.5">
                            <button
                              onClick={() => onNavigate(`/admin/products/edit/${p._id}`)}
                              className="font-bold text-slate-900 hover:text-indigo-600 text-left line-clamp-1 transition"
                            >
                              {p.name}
                            </button>
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                              <span>{p.brand || 'Nova'}</span>
                              <span>•</span>
                              <span className="font-mono text-[10px]">ID: {p._id.slice(0, 8)}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* SKU & Product Type */}
                      <td className="p-4">
                        <div className="space-y-1">
                          <span className="font-mono font-bold text-slate-700 text-[11px] block">
                            {p.sku || 'N/A'}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider inline-block ${
                              p.type === 'variable'
                                ? 'bg-purple-50 text-purple-700'
                                : p.type === 'grouped'
                                ? 'bg-blue-50 text-blue-700'
                                : p.type === 'external'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {p.type}
                          </span>
                        </div>
                      </td>

                      {/* Pricing */}
                      <td className="p-4">
                        <div className="space-y-0.5">
                          {isSale ? (
                            <div className="flex items-center gap-1.5">
                              <span className="font-black text-rose-600">
                                ${p.salePrice?.toFixed(2)}
                              </span>
                              <span className="text-[10px] text-slate-400 line-through">
                                ${p.regularPrice.toFixed(2)}
                              </span>
                            </div>
                          ) : (
                            <span className="font-bold text-slate-900">
                              ${p.regularPrice.toFixed(2)}
                            </span>
                          )}
                          {isSale && (
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-black bg-rose-50 text-rose-700 inline-block">
                              Sale
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Stock Status */}
                      <td className="p-4">
                        <div className="space-y-0.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-block ${
                              isOutOfStock
                                ? 'bg-rose-50 text-rose-700'
                                : isLowStock
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {isOutOfStock
                              ? 'Out of Stock'
                              : isLowStock
                              ? `Low Stock (${stock})`
                              : `${stock} in stock`}
                          </span>
                          {p.inventory?.backorders !== 'no' && (
                            <span className="text-[9px] text-slate-400 block">
                              Backorders allowed
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Categories */}
                      <td className="p-4">
                        <span className="text-slate-600 line-clamp-1">
                          {p.category || 'Uncategorized'}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="p-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-block ${
                            p.status === 'PUBLISHED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : p.status === 'DRAFT'
                              ? 'bg-slate-100 text-slate-700'
                              : p.status === 'SCHEDULED'
                              ? 'bg-sky-50 text-sky-700'
                              : 'bg-zinc-100 text-zinc-600'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>

                      {/* Row Actions */}
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {/* Storefront Link */}
                          <button
                            onClick={() => onNavigate(`/product/${p.slug}`)}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                            title="View on Storefront"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>

                          {/* Quick Edit */}
                          <button
                            onClick={() => setQuickEditProduct(p)}
                            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
                            title="Quick Edit inline"
                          >
                            <Sliders className="w-3.5 h-3.5" />
                          </button>

                          {/* Duplicate */}
                          <button
                            onClick={() => handleDuplicateProduct(p)}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                            title="Duplicate Product"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>

                          {/* Full Edit */}
                          <button
                            onClick={() => onNavigate(`/admin/products/edit/${p._id}`)}
                            className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                            title="Full Product Editor"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => setDeleteConfirmation({ id: p._id, name: p.name })}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition"
                            title="Delete Product"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Table Footer with Pagination */}
        <div className="p-4 border-t border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-semibold text-slate-600">
          <div>
            Showing{' '}
            <strong className="text-slate-900">
              {paginatedProducts.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}
            </strong>{' '}
            to{' '}
            <strong className="text-slate-900">
              {Math.min(currentPage * itemsPerPage, sortedProducts.length)}
            </strong>{' '}
            of <strong className="text-slate-900">{sortedProducts.length}</strong> products
          </div>

          {/* Pagination Navigation */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="p-1.5 border border-slate-200 rounded-xl hover:bg-white disabled:opacity-40 transition"
              title="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {Array.from({ length: totalPages }, (_, idx) => idx + 1)
              .filter(pNum => {
                if (totalPages <= 7) return true;
                if (pNum === 1 || pNum === totalPages) return true;
                if (Math.abs(pNum - currentPage) <= 1) return true;
                return false;
              })
              .map((pNum, idx, arr) => {
                const prev = arr[idx - 1];
                const showEllipsis = prev && pNum - prev > 1;

                return (
                  <React.Fragment key={pNum}>
                    {showEllipsis && <span className="px-1 text-slate-400">...</span>}
                    <button
                      onClick={() => setCurrentPage(pNum)}
                      className={`w-8 h-8 rounded-xl font-bold transition ${
                        currentPage === pNum
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'hover:bg-white text-slate-700'
                      }`}
                    >
                      {pNum}
                    </button>
                  </React.Fragment>
                );
              })}

            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 border border-slate-200 rounded-xl hover:bg-white disabled:opacity-40 transition"
              title="Next Page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 1. Bulk Edit Modal */}
      {showBulkEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Bulk Edit Products</h3>
                <span className="text-xs text-slate-500">
                  Editing {selectedIds.length} selected products simultaneously
                </span>
              </div>
              <button
                onClick={() => setShowBulkEditModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs font-semibold">
              {/* Change Status */}
              <div>
                <label className="block text-slate-700 mb-1">Status</label>
                <select
                  value={bulkEditData.status || ''}
                  onChange={e => setBulkEditData({ ...bulkEditData, status: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                >
                  <option value="">- No change -</option>
                  <option value="PUBLISHED">Published</option>
                  <option value="DRAFT">Draft</option>
                </select>
              </div>

              {/* Change Category */}
              <div>
                <label className="block text-slate-700 mb-1">Category</label>
                <select
                  value={bulkEditData.category || ''}
                  onChange={e => setBulkEditData({ ...bulkEditData, category: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                >
                  <option value="">- No change -</option>
                  {categories.map(c => (
                    <option key={c._id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Price Adjustments */}
              <div>
                <label className="block text-slate-700 mb-1">Price Adjustment</label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={bulkEditData.priceAction || 'none'}
                    onChange={e => setBulkEditData({ ...bulkEditData, priceAction: e.target.value as any })}
                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                  >
                    <option value="none">- No change -</option>
                    <option value="increase_pct">Increase by %</option>
                    <option value="decrease_pct">Decrease by %</option>
                  </select>
                  {bulkEditData.priceAction !== 'none' && (
                    <input
                      type="number"
                      placeholder="Percentage (e.g. 10)"
                      value={bulkEditData.priceValue || ''}
                      onChange={e => setBulkEditData({ ...bulkEditData, priceValue: e.target.value })}
                      className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                    />
                  )}
                </div>
              </div>

              {/* Featured toggle */}
              <div>
                <label className="block text-slate-700 mb-1">Featured</label>
                <select
                  value={bulkEditData.isFeatured || 'none'}
                  onChange={e => setBulkEditData({ ...bulkEditData, isFeatured: e.target.value as any })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                >
                  <option value="none">- No change -</option>
                  <option value="true">Yes, mark as featured</option>
                  <option value="false">No, remove featured</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setShowBulkEditModal(false)}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveBulkEdit}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-600/30"
              >
                Update Selected
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Quick Edit Modal */}
      {quickEditProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Quick Edit</h3>
                <span className="text-xs text-slate-500">Update vital details quickly</span>
              </div>
              <button
                onClick={() => setQuickEditProduct(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Product Title</label>
                <input
                  type="text"
                  value={quickEditProduct.name}
                  onChange={e => setQuickEditProduct({ ...quickEditProduct, name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">SKU</label>
                  <input
                    type="text"
                    value={quickEditProduct.sku}
                    onChange={e => setQuickEditProduct({ ...quickEditProduct, sku: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Stock Quantity</label>
                  <input
                    type="number"
                    value={quickEditProduct.inventory?.stock ?? 0}
                    onChange={e =>
                      setQuickEditProduct({
                        ...quickEditProduct,
                        inventory: {
                          ...quickEditProduct.inventory!,
                          stock: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Regular Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={quickEditProduct.regularPrice}
                    onChange={e =>
                      setQuickEditProduct({ ...quickEditProduct, regularPrice: Number(e.target.value) })
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Sale Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={quickEditProduct.salePrice || ''}
                    onChange={e =>
                      setQuickEditProduct({
                        ...quickEditProduct,
                        salePrice: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                    placeholder="No sale"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Status</label>
                  <select
                    value={quickEditProduct.status}
                    onChange={e =>
                      setQuickEditProduct({ ...quickEditProduct, status: e.target.value as any })
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium"
                  >
                    <option value="PUBLISHED">Published</option>
                    <option value="DRAFT">Draft</option>
                    <option value="SCHEDULED">Scheduled</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={quickEditProduct.category}
                    onChange={e => setQuickEditProduct({ ...quickEditProduct, category: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium"
                  >
                    {categories.map(c => (
                      <option key={c._id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setQuickEditProduct(null)}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveQuickEdit}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-600/30"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Confirmation Dialog for Single Delete */}
      {deleteConfirmation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Delete Product</h3>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to permanently delete{' '}
                <strong className="text-slate-800">"{deleteConfirmation.name}"</strong>? All
                associated variations and inventory history for this product will be removed.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setDeleteConfirmation(null)}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirmed}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-rose-600/30"
              >
                Permanently Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Confirmation Dialog for Bulk Delete */}
      {showBulkDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Delete {selectedIds.length} Products</h3>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to permanently delete all{' '}
                <strong className="text-slate-800">{selectedIds.length}</strong> selected products?
                This action is irreversible.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowBulkDeleteConfirm(false)}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmBulkDelete}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-rose-600/30"
              >
                Delete Selected Products
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Import Products</h3>
                <span className="text-xs text-slate-500">Upload CSV or JSON file to batch add products</span>
              </div>
              <button
                onClick={() => setShowImportModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Template Download Prompt */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-800">Need a sample file format?</h4>
                <p className="text-[11px] text-slate-500">
                  Download our formatted sample CSV with columns for name, sku, price, stock, and descriptions.
                </p>
              </div>
              <button
                onClick={handleDownloadSampleCSV}
                className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 rounded-xl text-xs font-bold transition shrink-0"
              >
                Download Sample
              </button>
            </div>

            {/* File Dropzone */}
            <div className="border-2 border-dashed border-slate-200 hover:border-indigo-400 rounded-2xl p-6 text-center transition bg-slate-50/50">
              <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-700 mb-1">
                {importFile ? importFile.name : 'Select or drag CSV / JSON file'}
              </p>
              <span className="text-[10px] text-slate-400 block mb-3">
                Supports .csv or .json formatted datasets
              </span>
              <input
                type="file"
                accept=".csv,.json"
                onChange={handleFileSelect}
                className="text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
              />
            </div>

            {/* Error Display */}
            {importErrors.length > 0 && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-semibold space-y-1">
                {importErrors.map((err, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{err}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Data Preview */}
            {importPreview.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-700 block">
                  Preview ({importPreview.length} rows previewed):
                </span>
                <div className="max-h-40 overflow-auto border border-slate-200 rounded-xl text-[11px]">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 font-bold text-slate-500 border-b border-slate-200 sticky top-0">
                      <tr>
                        <th className="p-2">Name</th>
                        <th className="p-2">SKU</th>
                        <th className="p-2">Price</th>
                        <th className="p-2">Stock</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {importPreview.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="p-2">{row.name || 'N/A'}</td>
                          <td className="p-2 font-mono">{row.sku || 'N/A'}</td>
                          <td className="p-2">${row.price || row.regularPrice || 0}</td>
                          <td className="p-2">{row.stock || 0}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setShowImportModal(false)}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteImport}
                disabled={!importFile || isImporting || importErrors.length > 0}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-600/30 disabled:opacity-50 transition"
              >
                {isImporting ? 'Importing Products...' : 'Start Import'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
