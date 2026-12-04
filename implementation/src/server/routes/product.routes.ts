import { Router, Request, Response } from 'express';
import { ProductService } from '../services/product.service.js';
import { db } from '../db/connection.js';
import { Category, Brand, AttributeDefinition } from '../db/types.js';

export const productRouter = Router();

// GET /api/products
productRouter.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { category, brand, minPrice, maxPrice, search, sort, page, limit, featured } = req.query;

    const result = await ProductService.getProducts({
      category: category as string,
      brand: brand as string,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      search: search as string,
      sort: sort as any,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 12,
      featured: featured !== undefined ? featured === 'true' : undefined,
    });

    res.json({ success: true, ...result });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/products/recommendations
productRouter.get('/recommendations', async (req: Request, res: Response): Promise<void> => {
  try {
    const { type, limit, category } = req.query;
    const items = await ProductService.getRecommendations(
      (type as any) || 'best_selling',
      limit ? Number(limit) : 8,
      category as string
    );
    res.json({ success: true, products: items });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/products/generate-variants
productRouter.post('/generate-variants', async (req: Request, res: Response): Promise<void> => {
  try {
    const { attributes, baseSku, basePrice, baseStock } = req.body;
    const variants = ProductService.generateVariantCombinations(
      attributes,
      baseSku,
      Number(basePrice) || 0,
      Number(baseStock) || 0
    );
    res.json({ success: true, variants });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// GET /api/products/categories
productRouter.get('/categories', async (_req: Request, res: Response): Promise<void> => {
  const categoryCol = db.collection<Category>('categories');
  const categories = categoryCol.find({}).sort({ order: 1 }).toArray();
  res.json({ success: true, categories });
});

// GET /api/products/brands
productRouter.get('/brands', async (_req: Request, res: Response): Promise<void> => {
  const brandCol = db.collection<Brand>('brands');
  const brands = brandCol.find({}).toArray();
  res.json({ success: true, brands });
});

// GET /api/products/attributes
productRouter.get('/attributes', async (_req: Request, res: Response): Promise<void> => {
  const attributeCol = db.collection<AttributeDefinition>('attributes');
  const attributes = attributeCol.find({}).toArray();
  res.json({ success: true, attributes });
});

// GET /api/products/:identifier (slug or id)
productRouter.get('/:identifier', async (req: Request, res: Response): Promise<void> => {
  try {
    const product = await ProductService.getProductBySlugOrId(req.params.identifier);
    if (!product) {
      res.status(404).json({ success: false, message: 'Product not found.' });
      return;
    }
    res.json({ success: true, product });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});
