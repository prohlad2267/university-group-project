import { db } from '../db/connection.js';
import {
  Product,
  ProductVariant,
  InventoryTransaction,
  ProductActivityLog,
  ProductType,
  ProductStatus,
  ProductVisibility,
  StockStatus,
} from '../db/types.js';
import { realtimeNotifications } from '../realtime/notification.service.js';

export interface ProductFilterQuery {
  category?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  sort?: string;
  page?: number;
  limit?: number;
  featured?: boolean;
  onSale?: boolean;
  status?: string;
  stockStatus?: string;
  type?: string;
  dateStart?: string;
  dateEnd?: string;
  admin?: boolean; // if true, don't default to status=PUBLISHED
}

export class ProductService {
  // Activity Logging helper
  public static async logActivity(
    productId: string,
    productName: string,
    user: string,
    action: string,
    previousValue?: any,
    newValue?: any
  ) {
    const activityCol = db.collection<ProductActivityLog>('productActivityLogs');
    activityCol.insertOne({
      _id: 'act_' + Math.random().toString(36).substring(2, 10),
      productId,
      productName,
      user: user || 'Administrator',
      action,
      previousValue,
      newValue,
      timestamp: new Date().toISOString(),
    });
  }

  public static async getActivityLogs(productId: string): Promise<ProductActivityLog[]> {
    const activityCol = db.collection<ProductActivityLog>('productActivityLogs');
    return activityCol.find({ productId }).sort({ timestamp: -1 }).toArray();
  }

  public static async getProducts(filters: ProductFilterQuery) {
    const productCol = db.collection<Product>('products');
    let all = productCol.find({}).toArray();

    // Calculate status counts for admin tabs before applying single status filter
    const counts = {
      all: all.length,
      published: all.filter(p => p.status === 'PUBLISHED').length,
      draft: all.filter(p => p.status === 'DRAFT').length,
      scheduled: all.filter(p => p.status === 'SCHEDULED').length,
      archived: all.filter(p => p.status === 'ARCHIVED').length,
      lowStock: all.filter(p => (p.inventory?.stock ?? 0) <= (p.inventory?.lowStockThreshold ?? 5) && (p.inventory?.stock ?? 0) > 0).length,
      outOfStock: all.filter(p => (p.inventory?.stock ?? 0) === 0 || p.inventory?.status === 'OUT_OF_STOCK').length,
      featured: all.filter(p => !!p.isFeatured).length,
      onSale: all.filter(p => p.salePrice !== undefined && p.salePrice < p.regularPrice).length,
    };

    // Filter by status: customer view defaults to PUBLISHED unless admin
    if (!filters.admin && (!filters.status || filters.status === 'all')) {
      all = all.filter(p => p.status === 'PUBLISHED');
    } else if (filters.status && filters.status !== 'all') {
      all = all.filter(p => p.status === filters.status);
    }

    // Filter by stock status
    if (filters.stockStatus && filters.stockStatus !== 'all') {
      if (filters.stockStatus === 'LOW_STOCK') {
        all = all.filter(p => (p.inventory?.stock ?? 0) <= (p.inventory?.lowStockThreshold ?? 5) && (p.inventory?.stock ?? 0) > 0);
      } else if (filters.stockStatus === 'OUT_OF_STOCK') {
        all = all.filter(p => (p.inventory?.stock ?? 0) === 0 || p.inventory?.status === 'OUT_OF_STOCK');
      } else if (filters.stockStatus === 'IN_STOCK') {
        all = all.filter(p => (p.inventory?.stock ?? 0) > (p.inventory?.lowStockThreshold ?? 5));
      } else {
        all = all.filter(p => p.inventory?.status === filters.stockStatus);
      }
    }

    // Filter by Product Type
    if (filters.type && filters.type !== 'all') {
      all = all.filter(p => p.type === filters.type);
    }

    // Category
    if (filters.category && filters.category !== 'all') {
      all = all.filter(p => p.category === filters.category || p.categories?.includes(filters.category!));
    }

    // Brand
    if (filters.brand && filters.brand !== 'all') {
      all = all.filter(p => p.brand === filters.brand);
    }

    // Featured
    if (filters.featured !== undefined) {
      all = all.filter(p => p.isFeatured === filters.featured);
    }

    // On Sale
    if (filters.onSale) {
      all = all.filter(p => p.salePrice !== undefined && p.salePrice < p.regularPrice);
    }

    // Search keyword across name, sku, shortDescription, tags, brand, barcode
    if (filters.search) {
      const q = filters.search.toLowerCase().trim();
      all = all.filter(p => {
        return (
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.barcode && p.barcode.toLowerCase().includes(q)) ||
          (p.shortDescription && p.shortDescription.toLowerCase().includes(q)) ||
          (p.brand && p.brand.toLowerCase().includes(q)) ||
          (p.tags && p.tags.some(t => t.toLowerCase().includes(q)))
        );
      });
    }

    // Price range
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      all = all.filter(p => {
        const effectivePrice = p.salePrice ?? p.regularPrice;
        if (filters.minPrice !== undefined && effectivePrice < filters.minPrice) return false;
        if (filters.maxPrice !== undefined && effectivePrice > filters.maxPrice) return false;
        return true;
      });
    }

    // Sort
    const sort = filters.sort || 'newest';
    if (sort === 'price_asc') {
      all.sort((a, b) => (a.salePrice ?? a.regularPrice) - (b.salePrice ?? b.regularPrice));
    } else if (sort === 'price_desc') {
      all.sort((a, b) => (b.salePrice ?? b.regularPrice) - (a.salePrice ?? a.regularPrice));
    } else if (sort === 'rating') {
      all.sort((a, b) => (b.ratings?.average || 0) - (a.ratings?.average || 0));
    } else if (sort === 'popular') {
      all.sort((a, b) => (b.ratings?.count || 0) - (a.ratings?.count || 0));
    } else if (sort === 'name_asc') {
      all.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === 'name_desc') {
      all.sort((a, b) => b.name.localeCompare(a.name));
    } else if (sort === 'stock_asc') {
      all.sort((a, b) => (a.inventory?.stock ?? 0) - (b.inventory?.stock ?? 0));
    } else if (sort === 'stock_desc') {
      all.sort((a, b) => (b.inventory?.stock ?? 0) - (a.inventory?.stock ?? 0));
    } else {
      all.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 12));
    const total = all.length;
    const paginated = all.slice((page - 1) * limit, page * limit);

    return {
      products: paginated,
      counts,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  public static async getProductBySlugOrId(identifier: string) {
    const productCol = db.collection<Product>('products');
    const variantCol = db.collection<ProductVariant>('productVariants');

    let product = productCol.findOne({ slug: identifier });
    if (!product) {
      product = productCol.findById(identifier);
    }

    if (!product) return null;

    const variants = variantCol.find({ productId: product._id }).toArray();
    const activityLogs = await this.getActivityLogs(product._id);

    return {
      ...product,
      variants,
      activityLogs,
    };
  }

  public static async getRecommendations(
    type: 'best_selling' | 'latest' | 'featured' | 'on_sale',
    limit = 8,
    category?: string
  ) {
    const productCol = db.collection<Product>('products');
    const query: any = { status: 'PUBLISHED' };
    if (category) query.category = category;

    let items = productCol.find(query).toArray();

    if (type === 'best_selling') {
      items.sort((a, b) => (b.ratings?.count || 0) - (a.ratings?.count || 0));
    } else if (type === 'on_sale') {
      items = items.filter(p => p.salePrice && p.salePrice < p.regularPrice);
    } else if (type === 'featured') {
      items = items.filter(p => p.isFeatured);
    } else {
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return items.slice(0, limit);
  }

  // Automatic Cartesian Variant Matrix Generator
  public static generateVariantCombinations(
    attributes: { name: string; values: string[] }[],
    baseSku: string,
    basePrice: number,
    baseStock: number
  ) {
    if (!attributes || attributes.length === 0) return [];

    const cartesian = (arrays: string[][]): string[][] => {
      return arrays.reduce<string[][]>(
        (acc, curr) => acc.flatMap(x => curr.map(y => [...x, y])),
        [[]]
      );
    };

    const attributeNames = attributes.map(a => a.name);
    const attributeValuesArrays = attributes.map(a => a.values.filter(Boolean));

    const combinations = cartesian(attributeValuesArrays);

    return combinations.map((combo, index) => {
      const attrMap: Record<string, string> = {};
      const skuParts = [baseSku || 'SKU'];

      combo.forEach((val, i) => {
        attrMap[attributeNames[i]] = val;
        const cleanVal = val.replace(/[^a-zA-Z0-9]/g, '').substring(0, 3).toUpperCase();
        skuParts.push(cleanVal);
      });

      const title = combo.join(' / ');
      const sku = skuParts.join('-');

      return {
        _id: 'var_temp_' + Math.random().toString(36).substring(2, 9),
        title,
        sku,
        attributes: attrMap,
        price: basePrice,
        salePrice: undefined,
        stock: baseStock,
        barcode: `84900${Math.floor(Math.random() * 89999 + 10000)}`,
        isDefault: index === 0,
        enabled: true,
      };
    });
  }

  public static async createProduct(
    data: Partial<Product>,
    variantsData?: Partial<ProductVariant>[],
    user = 'Administrator'
  ) {
    const productCol = db.collection<Product>('products');
    const variantCol = db.collection<ProductVariant>('productVariants');

    // Generate unique slug
    let baseSlug = (data.slug || data.name || 'product')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    let slug = baseSlug;
    let counter = 1;
    while (productCol.findOne({ slug })) {
      slug = `${baseSlug}-${counter++}`;
    }

    // SKU verification & generation
    let sku = (data.sku || '').trim().toUpperCase();
    if (!sku) {
      sku = 'SKU-' + Date.now().toString(36).toUpperCase();
    }

    const existingSku = productCol.findOne({ sku });
    if (existingSku) {
      throw new Error(`Product SKU "${sku}" already exists. Please choose a unique SKU.`);
    }

    const stock = Number(data.inventory?.stock) || 0;
    const lowStockThreshold = Number(data.inventory?.lowStockThreshold) || 5;

    let computedStockStatus: StockStatus = 'IN_STOCK';
    if (stock <= 0) computedStockStatus = 'OUT_OF_STOCK';
    else if (stock <= lowStockThreshold) computedStockStatus = 'LOW_STOCK';

    const newProduct: Product = {
      _id: 'prod_' + Math.random().toString(36).substring(2, 10),
      name: (data.name || 'Untitled Product').trim(),
      slug,
      type: (data.type as ProductType) || 'simple',
      isVirtual: !!data.isVirtual,
      isDownloadable: !!data.isDownloadable,
      sku,
      barcode: data.barcode || '',
      gtin: data.gtin || '',
      upc: data.upc || '',
      ean: data.ean || '',
      mpn: data.mpn || '',
      shortDescription: data.shortDescription || '',
      description: data.description || '',
      brand: data.brand || 'General',
      category: data.category || 'General',
      categories: data.categories || (data.category ? [data.category] : ['General']),
      subCategory: data.subCategory || '',
      tags: data.tags || [],
      regularPrice: Number(data.regularPrice) || 0,
      salePrice: data.salePrice !== undefined && data.salePrice !== null ? Number(data.salePrice) : undefined,
      costPrice: data.costPrice !== undefined && data.costPrice !== null ? Number(data.costPrice) : undefined,
      msrp: data.msrp !== undefined && data.msrp !== null ? Number(data.msrp) : undefined,
      saleStartDate: data.saleStartDate || '',
      saleEndDate: data.saleEndDate || '',
      taxable: data.taxable !== undefined ? !!data.taxable : true,
      taxClass: data.taxClass || 'standard',
      inventory: {
        stock,
        lowStockThreshold,
        status: (data.inventory?.status as StockStatus) || computedStockStatus,
        trackInventory: data.inventory?.trackInventory ?? true,
        reservedQuantity: Number(data.inventory?.reservedQuantity) || 0,
        backorders: data.inventory?.backorders || 'no',
        soldIndividually: !!data.inventory?.soldIndividually,
      },
      images: data.images?.length
        ? data.images
        : ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80'],
      videoUrl: data.videoUrl || '',
      attributes: data.attributes || [],
      specifications: data.specifications || [],
      specificationsGrouped: data.specificationsGrouped || [],
      faqs: data.faqs || [],
      shipping: data.shipping || {
        weight: 0.5,
        dimensions: { length: 10, width: 10, height: 10 },
        shippingClass: 'standard',
        freeShippingEligible: false,
      },
      seo: data.seo || {
        title: data.name || '',
        metaDescription: data.shortDescription || '',
        focusKeyword: '',
        canonicalUrl: '',
      },
      isFeatured: !!data.isFeatured,
      status: (data.status as ProductStatus) || 'PUBLISHED',
      visibility: (data.visibility as ProductVisibility) || 'visible',
      publishedAt: data.status === 'PUBLISHED' ? new Date().toISOString() : undefined,
      scheduledPublishDate: data.scheduledPublishDate || '',
      ratings: { average: 5.0, count: 0 },
      externalProduct: data.externalProduct,
      downloadableProduct: data.downloadableProduct,
      groupedProductIds: data.groupedProductIds || [],
      bundles: data.bundles || [],
      linkedProducts: data.linkedProducts || { upsellIds: [], crossSellIds: [], frequentlyBoughtTogetherIds: [] },
      badges: data.badges || [],
      quantityRules: data.quantityRules || { min: 1, step: 1 },
      preorder: data.preorder || { enabled: false },
      warranty: data.warranty || { hasWarranty: true, duration: '1 Year' },
      customizations: data.customizations || [],
      reviewSettings: data.reviewSettings || { allowReviews: true, allowRatings: true },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    productCol.insertOne(newProduct);

    // Save variations if variable
    if (newProduct.type === 'variable' && variantsData && variantsData.length > 0) {
      const variantsToInsert = variantsData.map((v, idx) => ({
        _id: 'var_' + Math.random().toString(36).substring(2, 10),
        productId: newProduct._id,
        sku: v.sku || `${newProduct.sku}-${idx + 1}`,
        title: v.title || 'Variant',
        attributes: v.attributes || {},
        price: Number(v.price) || newProduct.regularPrice,
        salePrice: v.salePrice !== undefined && v.salePrice !== null ? Number(v.salePrice) : undefined,
        costPrice: v.costPrice !== undefined ? Number(v.costPrice) : undefined,
        stock: Number(v.stock) || 0,
        weight: v.weight,
        dimensions: v.dimensions,
        image: v.image || newProduct.images[0],
        barcode: v.barcode || '',
        isDefault: !!v.isDefault,
        enabled: v.enabled !== undefined ? !!v.enabled : true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }));

      variantCol.insertMany(variantsToInsert);
      const totalStock = variantsToInsert.reduce((sum, v) => sum + (v.enabled ? v.stock : 0), 0);
      productCol.updateOne({ _id: newProduct._id }, { $set: { 'inventory.stock': totalStock } });
      newProduct.inventory.stock = totalStock;
    }

    await this.logActivity(newProduct._id, newProduct.name, user, 'Product Created', null, newProduct);
    return newProduct;
  }

  public static async updateProduct(
    id: string,
    data: Partial<Product>,
    variantsData?: Partial<ProductVariant>[],
    user = 'Administrator'
  ) {
    const productCol = db.collection<Product>('products');
    const variantCol = db.collection<ProductVariant>('productVariants');

    const existing = productCol.findById(id);
    if (!existing) throw new Error('Product not found');

    // SKU uniqueness check if changed
    if (data.sku && data.sku !== existing.sku) {
      const conflict = productCol.findOne({ sku: data.sku, _id: { $ne: id } });
      if (conflict) {
        throw new Error(`Product SKU "${data.sku}" already in use by another product.`);
      }
    }

    const updateFields: any = { ...data };
    delete updateFields._id;
    updateFields.updatedAt = new Date().toISOString();

    if (data.status === 'PUBLISHED' && !existing.publishedAt) {
      updateFields.publishedAt = new Date().toISOString();
    }

    productCol.updateOne({ _id: id }, { $set: updateFields });

    if (variantsData) {
      variantCol.deleteMany({ productId: id });
      const newVariants = variantsData.map(v => ({
        _id: v._id?.startsWith('var_temp')
          ? 'var_' + Math.random().toString(36).substring(2, 10)
          : v._id || 'var_' + Math.random().toString(36).substring(2, 10),
        productId: id,
        sku: v.sku || 'SKU-' + Date.now().toString(36),
        title: v.title || 'Variant',
        attributes: v.attributes || {},
        price: Number(v.price) || 0,
        salePrice: v.salePrice !== undefined && v.salePrice !== null ? Number(v.salePrice) : undefined,
        costPrice: v.costPrice !== undefined ? Number(v.costPrice) : undefined,
        stock: Number(v.stock) || 0,
        weight: v.weight,
        dimensions: v.dimensions,
        image: v.image || '',
        barcode: v.barcode || '',
        isDefault: !!v.isDefault,
        enabled: v.enabled !== undefined ? !!v.enabled : true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }));

      variantCol.insertMany(newVariants);

      if (data.type === 'variable') {
        const totalStock = newVariants.reduce((sum, v) => sum + (v.enabled ? v.stock : 0), 0);
        productCol.updateOne({ _id: id }, { $set: { 'inventory.stock': totalStock } });
      }
    }

    // Check if updated stock is at or below threshold
    const updatedProd = productCol.findById(id);
    if (updatedProd && updatedProd.inventory) {
      const threshold = updatedProd.inventory.lowStockThreshold ?? 5;
      const currentStock = updatedProd.inventory.stock ?? 0;
      if (currentStock <= threshold) {
        realtimeNotifications
          .emitLowStockAlert(updatedProd, currentStock, threshold, undefined, updatedProd.sku)
          .catch(() => {});
      }
    }

    await this.logActivity(id, existing.name, user, 'Product Updated', existing, data);
    return this.getProductBySlugOrId(id);
  }

  public static async deleteProduct(id: string, user = 'Administrator') {
    const productCol = db.collection<Product>('products');
    const variantCol = db.collection<ProductVariant>('productVariants');

    const existing = productCol.findById(id);
    if (!existing) return false;

    productCol.deleteOne({ _id: id });
    variantCol.deleteMany({ productId: id });

    await this.logActivity(id, existing.name, user, 'Product Deleted', existing, null);
    return true;
  }

  // Duplicate product
  public static async duplicateProduct(id: string, user = 'Administrator') {
    const productCol = db.collection<Product>('products');
    const variantCol = db.collection<ProductVariant>('productVariants');

    const source = productCol.findById(id);
    if (!source) throw new Error('Source product not found');

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const newName = `${source.name} (Copy)`;
    const newSlug = `${source.slug}-copy-${randomSuffix}`;
    const newSku = `${source.sku}-COPY-${randomSuffix}`;

    const clonedProduct: Product = {
      ...JSON.parse(JSON.stringify(source)),
      _id: 'prod_' + Math.random().toString(36).substring(2, 10),
      name: newName,
      slug: newSlug,
      sku: newSku,
      status: 'DRAFT',
      ratings: { average: 5.0, count: 0 },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    productCol.insertOne(clonedProduct);

    // Duplicate variants
    const sourceVariants = variantCol.find({ productId: id }).toArray();
    if (sourceVariants.length > 0) {
      const clonedVariants = sourceVariants.map(v => ({
        ...JSON.parse(JSON.stringify(v)),
        _id: 'var_' + Math.random().toString(36).substring(2, 10),
        productId: clonedProduct._id,
        sku: `${v.sku}-COPY-${randomSuffix}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }));
      variantCol.insertMany(clonedVariants);
    }

    await this.logActivity(
      clonedProduct._id,
      clonedProduct.name,
      user,
      'Product Duplicated',
      { sourceId: id, sourceSku: source.sku },
      clonedProduct
    );

    return clonedProduct;
  }

  // Bulk actions
  public static async bulkUpdate(
    ids: string[],
    action: string,
    payload: any = {},
    user = 'Administrator'
  ) {
    const productCol = db.collection<Product>('products');
    const variantCol = db.collection<ProductVariant>('productVariants');
    let affectedCount = 0;

    for (const id of ids) {
      const prod = productCol.findById(id);
      if (!prod) continue;

      if (action === 'publish') {
        productCol.updateOne({ _id: id }, { $set: { status: 'PUBLISHED', publishedAt: new Date().toISOString() } });
        await this.logActivity(id, prod.name, user, 'Bulk Action: Published');
        affectedCount++;
      } else if (action === 'draft') {
        productCol.updateOne({ _id: id }, { $set: { status: 'DRAFT' } });
        await this.logActivity(id, prod.name, user, 'Bulk Action: Moved to Draft');
        affectedCount++;
      } else if (action === 'archive') {
        productCol.updateOne({ _id: id }, { $set: { status: 'ARCHIVED' } });
        await this.logActivity(id, prod.name, user, 'Bulk Action: Archived');
        affectedCount++;
      } else if (action === 'feature') {
        productCol.updateOne({ _id: id }, { $set: { isFeatured: true } });
        await this.logActivity(id, prod.name, user, 'Bulk Action: Marked Featured');
        affectedCount++;
      } else if (action === 'unfeature') {
        productCol.updateOne({ _id: id }, { $set: { isFeatured: false } });
        await this.logActivity(id, prod.name, user, 'Bulk Action: Unfeatured');
        affectedCount++;
      } else if (action === 'delete') {
        productCol.deleteOne({ _id: id });
        variantCol.deleteMany({ productId: id });
        await this.logActivity(id, prod.name, user, 'Bulk Action: Deleted');
        affectedCount++;
      } else if (action === 'setCategory' && payload.category) {
        productCol.updateOne({ _id: id }, { $set: { category: payload.category } });
        await this.logActivity(id, prod.name, user, `Bulk Action: Set Category to ${payload.category}`);
        affectedCount++;
      } else if (action === 'adjustPrice' && payload.percent !== undefined) {
        const factor = 1 + Number(payload.percent) / 100;
        const newPrice = Math.max(1, Number((prod.regularPrice * factor).toFixed(2)));
        productCol.updateOne({ _id: id }, { $set: { regularPrice: newPrice } });
        await this.logActivity(id, prod.name, user, `Bulk Action: Price adjusted by ${payload.percent}%`);
        affectedCount++;
      }
    }

    return { affectedCount };
  }

  // Import products from CSV / JSON dataset
  public static async importProducts(items: any[], user = 'Administrator') {
    let successCount = 0;
    const errors: { row: number; name: string; error: string }[] = [];

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      try {
        if (!item.name || !item.sku) {
          throw new Error('Name and SKU are required');
        }

        const productPayload: Partial<Product> = {
          name: item.name,
          sku: item.sku,
          regularPrice: Number(item.price || item.regularPrice) || 0,
          salePrice: item.salePrice ? Number(item.salePrice) : undefined,
          brand: item.brand || 'General',
          category: item.category || 'General',
          shortDescription: item.shortDescription || '',
          description: item.description || '',
          inventory: {
            stock: Number(item.stock) || 0,
            lowStockThreshold: 5,
            status: Number(item.stock) > 0 ? 'IN_STOCK' : 'OUT_OF_STOCK',
            trackInventory: true,
          },
          images: item.images ? (Array.isArray(item.images) ? item.images : item.images.split(',')) : [],
          status: (item.status as ProductStatus) || 'PUBLISHED',
          type: item.type || 'simple',
        };

        await this.createProduct(productPayload, undefined, user);
        successCount++;
      } catch (err: any) {
        errors.push({
          row: i + 1,
          name: item.name || 'Unknown',
          error: err.message,
        });
      }
    }

    return {
      success: true,
      importedCount: successCount,
      failedCount: errors.length,
      errors,
    };
  }

  // Export products to JSON or CSV rows
  public static async exportProducts(ids?: string[], format: 'json' | 'csv' = 'json') {
    const productCol = db.collection<Product>('products');
    let products = productCol.find({}).toArray();

    if (ids && ids.length > 0) {
      products = products.filter(p => ids.includes(p._id));
    }

    if (format === 'json') {
      return products;
    }

    // Convert to CSV string
    const headers = ['ID', 'Name', 'SKU', 'Type', 'Regular Price', 'Sale Price', 'Stock', 'Status', 'Category', 'Brand'];
    const rows = products.map(p => [
      p._id,
      `"${p.name.replace(/"/g, '""')}"`,
      p.sku,
      p.type,
      p.regularPrice,
      p.salePrice || '',
      p.inventory?.stock ?? 0,
      p.status,
      `"${(p.category || '').replace(/"/g, '""')}"`,
      `"${(p.brand || '').replace(/"/g, '""')}"`,
    ]);

    return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  }

  public static async adjustInventory(
    productId: string,
    variantId: string | undefined,
    delta: number,
    reason: string
  ) {
    const productCol = db.collection<Product>('products');
    const variantCol = db.collection<ProductVariant>('productVariants');
    const txCol = db.collection<InventoryTransaction>('inventoryTransactions');

    const prod = productCol.findById(productId);
    if (!prod) throw new Error('Product not found');

    let previousStock = prod.inventory.stock;
    let newStock = previousStock + delta;
    let sku = prod.sku;

    if (variantId) {
      const variant = variantCol.findById(variantId);
      if (variant) {
        previousStock = variant.stock;
        newStock = Math.max(0, previousStock + delta);
        sku = variant.sku;
        variantCol.updateOne({ _id: variantId }, { $set: { stock: newStock } });

        const allVars = variantCol.find({ productId }).toArray();
        const total = allVars.reduce((sum, v) => sum + (v._id === variantId ? newStock : v.stock), 0);
        productCol.updateOne({ _id: productId }, {
          $set: {
            'inventory.stock': total,
            'inventory.status': total > 0 ? (total <= 5 ? 'LOW_STOCK' : 'IN_STOCK') : 'OUT_OF_STOCK',
          },
        });
      }
    } else {
      newStock = Math.max(0, previousStock + delta);
      productCol.updateOne({ _id: productId }, {
        $set: {
          'inventory.stock': newStock,
          'inventory.status': newStock > 0 ? (newStock <= prod.inventory.lowStockThreshold ? 'LOW_STOCK' : 'IN_STOCK') : 'OUT_OF_STOCK',
        },
      });
    }

    txCol.insertOne({
      _id: 'tx_' + Math.random().toString(36).substring(2, 10),
      productId,
      variantId,
      productName: prod.name,
      sku,
      type: delta > 0 ? 'STOCK_IN' : 'ADJUSTMENT',
      quantityDelta: delta,
      previousStock,
      newStock,
      reason,
      createdAt: new Date().toISOString(),
    });

    const threshold = prod.inventory?.lowStockThreshold ?? 5;
    if (newStock <= threshold) {
      realtimeNotifications.emitLowStockAlert(
        prod,
        newStock,
        threshold,
        variantId ? 'Adjusted Variant' : undefined,
        sku
      ).catch(() => {});
    }

    return { previousStock, newStock };
  }
}
