# Visual Homepage Builder Documentation

## 1. Concept & Data Structure
The Homepage Builder is the centerpiece content management feature of NovaStore. It transforms the storefront from a static template into a dynamic, marketing-driven canvas.

### Layout Schema (`homepageLayouts` Collection)
```json
{
  "_id": "layout_published",
  "status": "published",
  "version": 2,
  "title": "Production Summer Layout",
  "sections": [
    {
      "id": "sec_hero_1",
      "type": "hero",
      "name": "Summer Collection Hero",
      "enabled": true,
      "settings": {
        "title": "Precision Design. Modern Living.",
        "subtitle": "State-of-the-art audio and personal hardware.",
        "badge": "NEW SEASON RELEASE",
        "ctaText": "Explore Catalog",
        "ctaLink": "/products",
        "backgroundImage": "https://images.unsplash.com/...",
        "overlayOpacity": 0.65,
        "align": "center",
        "height": "large",
        "animation": "fade-up",
        "animationDuration": 0.65
      }
    },
    {
      "id": "sec_grid_1",
      "type": "productGrid",
      "name": "Best Sellers Grid",
      "enabled": true,
      "settings": {
        "title": "Top Rated Essentials",
        "productSource": "best_selling",
        "limit": 8,
        "columns": 4,
        "paddingTop": 48,
        "paddingBottom": 48
      }
    }
  ],
  "publishedAt": "2026-09-24T21:00:00.000Z",
  "updatedBy": "Eleanor Vance"
}
```

## 2. Block Palette
The builder supports:
1. `hero`: Full-bleed or container hero with typography, CTA buttons, background images, and entrance animations.
2. `productGrid`: Responsive product grids (2, 3, 4, 5, or 6 columns) powered by live query sources (`best_selling`, `latest`, `featured`, `on_sale`, `category`, or `manual`).
3. `productCarousel`: Slideable product carousel with autoplay options and responsive swipe.
4. `categoryGrid`: Curated visual department tiles with direct deep-links.
5. `banner`: Promotional announcement cards for free shipping, seasonal sales, and guarantees.
6. `flashSale`: Real-time countdown timer with hours/minutes/seconds and urgency badges.
7. `testimonials`: Verified customer quotes and rating cards.
8. `faq`: Collapsible accordion for common store inquiries.
9. `newsletter`: Subscriber capture form.
10. `spacer`: Spacing divider.

## 3. Extensibility: Adding New Blocks
To add a new block type (e.g. `instagramFeed` or `tiktokReels`):
1. Add type definition to `SectionType` in `src/server/db/types.ts`.
2. Create component `src/client/components/homepage/InstagramFeedBlock.tsx`.
3. Register the block inside `HomepageRenderer.tsx` switch statement.
4. Add the block tile into `VisualHomepageBuilder.tsx` palette.
No database migration or architecture redesign is required!
