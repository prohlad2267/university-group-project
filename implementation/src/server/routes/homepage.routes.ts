import { Router, Request, Response } from 'express';
import { HomepageService } from '../services/homepage.service.js';
import { authenticate, requireRoles, AuthenticatedRequest } from '../auth/middleware.js';

export const homepageRouter = Router();

// Customer storefront: GET /api/homepage (returns published layout with dynamic resolved data)
homepageRouter.get('/', async (_req: Request, res: Response): Promise<void> => {
  try {
    const layout = await HomepageService.getPublishedLayout();
    if (!layout) {
      res.status(404).json({ success: false, message: 'No published homepage layout found.' });
      return;
    }
    res.json({ success: true, layout });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Customer storefront: GET /api/homepage/settings (returns store settings and active currency)
homepageRouter.get('/settings', async (_req: Request, res: Response): Promise<void> => {
  try {
    const { db } = await import('../db/connection.js');
    const settingCol = db.collection<any>('storeSettings');
    const settings = settingCol.findOne({}) || {
      storeName: 'NovaStore Global',
      currencyCode: 'USD',
      currencySymbol: '$',
      currencies: [
        { code: 'USD', symbol: '$', name: 'US Dollar', position: 'before', isDefault: true },
        { code: 'BDT', symbol: '৳', name: 'Bangladeshi Taka', position: 'before', isDefault: false },
        { code: 'EUR', symbol: '€', name: 'Euro', position: 'before', isDefault: false },
        { code: 'GBP', symbol: '£', name: 'British Pound', position: 'before', isDefault: false },
      ],
      taxIncludedInPrices: false,
      freeShippingThreshold: 75.0,
    };
    res.json({ success: true, settings });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Customer storefront: GET /api/homepage/campaigns (returns active marketing campaigns for modal popup)
homepageRouter.get('/campaigns', async (_req: Request, res: Response): Promise<void> => {
  try {
    const { db } = await import('../db/connection.js');
    const campCol = db.collection<any>('campaigns');
    const campaigns = campCol.find({ status: 'active' }).toArray();
    res.json({ success: true, campaigns });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Customer storefront: GET /api/homepage/shipping-classes
homepageRouter.get('/shipping-classes', async (_req: Request, res: Response): Promise<void> => {
  try {
    const { db } = await import('../db/connection.js');
    const scCol = db.collection<any>('shippingClasses');
    const shippingClasses = scCol.find({}).toArray();
    res.json({ success: true, shippingClasses });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Admin: GET /api/admin/homepage (returns working draft)
homepageRouter.get(
  '/admin',
  authenticate,
  requireRoles(['SUPER_ADMIN', 'ADMIN', 'MANAGER']),
  async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const draft = await HomepageService.getDraftLayout();
      res.json({ success: true, layout: draft });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
);

// Admin: PUT /api/admin/homepage (save draft)
homepageRouter.put(
  '/admin',
  authenticate,
  requireRoles(['SUPER_ADMIN', 'ADMIN', 'MANAGER']),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { sections, title } = req.body;
      if (!Array.isArray(sections)) {
        res.status(400).json({ success: false, message: 'Sections must be an array.' });
        return;
      }
      const draft = await HomepageService.saveDraft(sections, title, req.user?.name || req.user?.email);
      res.json({ success: true, layout: draft, message: 'Draft saved successfully.' });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
);

// Admin: POST /api/admin/homepage/publish (publish draft to production)
homepageRouter.post(
  '/admin/publish',
  authenticate,
  requireRoles(['SUPER_ADMIN', 'ADMIN']),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { sections } = req.body;
      if (!Array.isArray(sections)) {
        res.status(400).json({ success: false, message: 'Sections array is required.' });
        return;
      }
      const published = await HomepageService.publishLayout(sections, req.user?.name || req.user?.email);
      res.json({
        success: true,
        layout: published,
        message: `Homepage published successfully as Version ${published.version}!`,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
);

// Admin: GET /api/admin/homepage/versions (version history)
homepageRouter.get(
  '/admin/versions',
  authenticate,
  requireRoles(['SUPER_ADMIN', 'ADMIN', 'MANAGER']),
  async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const versions = await HomepageService.getVersionHistory();
      res.json({ success: true, versions });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
);

// Admin: POST /api/admin/homepage/restore (restore version to draft)
homepageRouter.post(
  '/admin/restore',
  authenticate,
  requireRoles(['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'STAFF']),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { versionId } = req.body;
      if (!versionId) {
        res.status(400).json({ success: false, message: 'versionId is required.' });
        return;
      }
      const draft = await HomepageService.restoreVersion(versionId, req.user?.name || req.user?.email);
      res.json({ success: true, layout: draft, message: 'Previous homepage revision restored to draft.' });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
);
