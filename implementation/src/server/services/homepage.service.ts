import { db } from '../db/connection.js';
import {
  HomepageLayout,
  HomepageSection,
  HomepageVersion,
  Product,
  Category,
} from '../db/types.js';
import { ProductService } from './product.service.js';

export class HomepageService {
  public static async getPublishedLayout() {
    const layoutCol = db.collection<HomepageLayout>('homepageLayouts');
    let layout = layoutCol.findOne({ status: 'published' });

    if (!layout) {
      layout = layoutCol.findOne({});
    }

    if (!layout) return null;

    // Resolve dynamic products and categories for sections
    const resolvedSections = await this.resolveDynamicDataForSections(layout.sections);

    return {
      ...layout,
      sections: resolvedSections,
    };
  }

  public static async getDraftLayout() {
    const layoutCol = db.collection<HomepageLayout>('homepageLayouts');
    let layout = layoutCol.findOne({ status: 'draft' });

    if (!layout) {
      // clone from published or default
      const published = layoutCol.findOne({ status: 'published' });
      if (published) {
        layout = {
          _id: 'layout_draft',
          status: 'draft',
          version: published.version,
          title: published.title + ' (Draft)',
          sections: JSON.parse(JSON.stringify(published.sections)),
          updatedBy: 'system',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        layoutCol.insertOne(layout);
      }
    }

    return layout;
  }

  public static async saveDraft(sections: HomepageSection[], title?: string, updatedBy = 'admin') {
    const layoutCol = db.collection<HomepageLayout>('homepageLayouts');
    const now = new Date().toISOString();

    let draft = layoutCol.findOne({ status: 'draft' });
    if (!draft) {
      draft = {
        _id: 'layout_draft',
        status: 'draft',
        version: 1,
        title: title || 'Homepage Draft',
        sections,
        updatedBy,
        createdAt: now,
        updatedAt: now,
      };
      layoutCol.insertOne(draft);
    } else {
      layoutCol.updateOne(
        { _id: draft._id },
        {
          $set: {
            sections,
            title: title || draft.title,
            updatedBy,
            updatedAt: now,
          },
        }
      );
      draft.sections = sections;
      draft.updatedAt = now;
    }

    return draft;
  }

  public static async publishLayout(sections: HomepageSection[], userId = 'admin') {
    const layoutCol = db.collection<HomepageLayout>('homepageLayouts');
    const versionCol = db.collection<HomepageVersion>('homepageVersions');
    const now = new Date().toISOString();

    let published = layoutCol.findOne({ status: 'published' });
    const nextVersion = published ? (published.version || 1) + 1 : 1;

    if (!published) {
      published = {
        _id: 'layout_published',
        status: 'published',
        version: nextVersion,
        title: 'Production Homepage',
        sections,
        publishedAt: now,
        updatedBy: userId,
        createdAt: now,
        updatedAt: now,
      };
      layoutCol.insertOne(published);
    } else {
      layoutCol.updateOne(
        { _id: published._id },
        {
          $set: {
            sections,
            version: nextVersion,
            publishedAt: now,
            updatedBy: userId,
            updatedAt: now,
          },
        }
      );
      published.sections = sections;
      published.version = nextVersion;
    }

    // Save snapshot to version history
    const versionRecord: HomepageVersion = {
      _id: 'ver_' + Math.random().toString(36).substring(2, 9),
      version: nextVersion,
      name: `Version ${nextVersion} (Published ${new Date().toLocaleDateString()})`,
      sections: JSON.parse(JSON.stringify(sections)),
      createdAt: now,
      createdBy: userId,
    };
    versionCol.insertOne(versionRecord);

    // Keep draft in sync
    await this.saveDraft(sections, `Draft synced with v${nextVersion}`, userId);

    return published;
  }

  public static getDefaultSections(): HomepageSection[] {
    return [
      {
        id: 'sec_hero_1',
        type: 'hero',
        name: 'Main Hero Banner',
        enabled: true,
        settings: {
          title: 'Next-Generation Tech Ecosystem',
          subtitle: 'Engineered for peak performance, timeless aesthetics, and relentless reliability.',
          badge: 'NEW LAUNCH 2026',
          align: 'left',
          containerSize: 'container',
          ctaText: 'Explore Catalog',
          ctaLink: '/products',
          secondaryCtaText: 'Visual Builder',
          secondaryCtaLink: '/admin/homepage',
          height: 'large',
          backgroundColor: '#030712',
          textColor: '#ffffff',
          backgroundImage: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1600&auto=format&fit=crop&q=80',
          overlayOpacity: 50,
          animation: 'fade-up',
        },
      },
      {
        id: 'sec_cats_1',
        type: 'categoryGrid',
        name: 'Popular Categories',
        enabled: true,
        settings: {
          title: 'Shop by Department',
          subtitle: 'Explore curated electronics, premium audio, workstations, and wearables.',
          containerSize: 'container',
          columns: 4,
          align: 'left',
          animation: 'fade',
        },
      },
      {
        id: 'sec_prods_featured',
        type: 'productGrid',
        name: 'Featured Products',
        enabled: true,
        settings: {
          title: 'Trending Hardware',
          subtitle: 'Our top-rated products engineered with uncompromising precision.',
          badge: 'EDITOR\'S PICK',
          containerSize: 'container',
          productSource: 'featured',
          columns: 4,
          limit: 8,
          align: 'left',
          animation: 'fade-up',
        },
      },
      {
        id: 'sec_banner_1',
        type: 'banner',
        name: 'Mid-Season Promo Banner',
        enabled: true,
        settings: {
          title: 'Spring Architecture Refresh: Up to 35% Off Workstations',
          subtitle: 'Equip your studio with Apple Silicon M4, high-refresh OLEDs, and lossless audio gear.',
          ctaText: 'Shop Promotion',
          ctaLink: '/products?onSale=true',
          bannerLayout: 'split',
          buttonStyle: 'primary',
          backgroundColor: '#1e1b4b',
          textColor: '#ffffff',
          backgroundImage: 'https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?w=1600&auto=format&fit=crop&q=80',
          overlayOpacity: 40,
        },
      },
      {
        id: 'sec_prods_carousel',
        type: 'productCarousel',
        name: 'Best Selling Hardware',
        enabled: true,
        settings: {
          title: 'Best Sellers of the Month',
          subtitle: 'Real-time aggregated customer favorites with live inventory status.',
          containerSize: 'container',
          productSource: 'best_selling',
          limit: 6,
          autoplay: true,
          autoplaySpeed: 4000,
          showArrows: true,
          showDots: true,
        },
      },
      {
        id: 'sec_testimonials_1',
        type: 'testimonials',
        name: 'Customer Testimonials',
        enabled: true,
        settings: {
          title: 'Trusted by Developers & Designers Worldwide',
          subtitle: 'What architects and creators say about NovaStore gear.',
          containerSize: 'container',
          align: 'center',
          items: [
            {
              quote: 'The build quality and variant options are unlike anything I have used. Flawless execution.',
              author: 'Elena Rostova',
              role: 'Lead Architect, Synthetix',
              avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
              rating: 5,
            },
            {
              quote: 'Instant delivery, crystal-clear sound, and seamless checkout experience.',
              author: 'Marcus Vance',
              role: 'Hardware Reviewer',
              avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
              rating: 5,
            },
          ],
        },
      },
      {
        id: 'sec_newsletter_1',
        type: 'newsletter',
        name: 'Newsletter Signup',
        enabled: true,
        settings: {
          title: 'Stay Ahead of the Hardware Curve',
          subtitle: 'Subscribe for private flash sales, variant restock notifications, and architectural teardowns.',
          align: 'center',
          backgroundColor: '#0f172a',
          textColor: '#ffffff',
        },
      },
    ];
  }

  public static async getVersionHistory(): Promise<HomepageVersion[]> {
    const versionCol = db.collection<HomepageVersion>('homepageVersions');
    return versionCol.find({}).sort({ version: -1 }).toArray();
  }

  public static async restoreVersion(versionId: string, userId = 'admin') {
    const versionCol = db.collection<HomepageVersion>('homepageVersions');
    let targetSections: HomepageSection[] = [];
    let label = 'Restored Default Layout';

    if (versionId === 'default' || versionId === 'factory') {
      targetSections = this.getDefaultSections();
      label = 'Restored to Factory Default Layout';
    } else {
      const target =
        versionCol.findById(versionId) ||
        versionCol.findOne({
          $or: [{ _id: versionId }, { id: versionId }, { version: Number(versionId) }],
        });

      if (target && target.sections && target.sections.length > 0) {
        targetSections = JSON.parse(JSON.stringify(target.sections));
        label = `Restored from Revision ${target.name || target.version}`;
      } else {
        targetSections = this.getDefaultSections();
        label = 'Restored to Default Layout';
      }
    }

    const draft = await this.saveDraft(
      targetSections,
      label,
      userId
    );
    return draft;
  }

  private static async resolveDynamicDataForSections(sections: HomepageSection[]) {
    const productCol = db.collection<Product>('products');
    const categoryCol = db.collection<Category>('categories');

    const resolved = await Promise.all(
      sections.map(async sec => {
        if (!sec.enabled) return sec;

        const secCopy = JSON.parse(JSON.stringify(sec));

        // If product grid or product carousel
        if (sec.type === 'productGrid' || sec.type === 'productCarousel' || sec.type === 'flashSale') {
          const source = sec.settings.productSource || 'best_selling';
          const limit = sec.settings.limit || 8;

          if (source === 'manual' && sec.settings.manualProductIds?.length) {
            const manualProds = productCol
              .find({ _id: { $in: sec.settings.manualProductIds }, status: 'PUBLISHED' })
              .toArray();
            // Preserve user's drag order
            const orderMap = new Map(sec.settings.manualProductIds.map((id, idx) => [id, idx]));
            manualProds.sort((a, b) => (orderMap.get(a._id) ?? 0) - (orderMap.get(b._id) ?? 0));
            secCopy.resolvedProducts = manualProds;
          } else {
            const resolvedProds = await ProductService.getRecommendations(
              source as any,
              limit,
              sec.settings.categoryFilter
            );
            secCopy.resolvedProducts = resolvedProds;
          }
        }

        // If category grid or category carousel
        if (sec.type === 'categoryGrid' || sec.type === 'categoryCarousel') {
          const cats = categoryCol.find({}).sort({ order: 1 }).toArray();
          secCopy.resolvedCategories = cats;
        }

        return secCopy;
      })
    );

    return resolved;
  }
}
