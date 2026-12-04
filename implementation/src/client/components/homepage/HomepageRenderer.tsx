import React from 'react';
import { HomepageLayout, HomepageSection } from '../../../server/db/types.js';
import { HeroBlock } from './HeroBlock.js';
import { ProductGridBlock } from './ProductGridBlock.js';
import { ProductCarouselBlock } from './ProductCarouselBlock.js';
import { CategoryGridBlock } from './CategoryGridBlock.js';
import { BannerBlock } from './BannerBlock.js';
import { FlashSaleBlock } from './FlashSaleBlock.js';
import { TestimonialsBlock } from './TestimonialsBlock.js';
import { FAQBlock } from './FAQBlock.js';
import { NewsletterBlock } from './NewsletterBlock.js';

interface HomepageRendererProps {
  layout: HomepageLayout | null;
  onNavigate: (route: string) => void;
  // Visual Homepage Builder props (optional)
  isBuilderMode?: boolean;
  activeSectionId?: string | null;
  onSelectSection?: (sectionId: string) => void;
}

export const HomepageRenderer: React.FC<HomepageRendererProps> = ({
  layout,
  onNavigate,
  isBuilderMode = false,
  activeSectionId,
  onSelectSection,
}) => {
  if (!layout || !layout.sections || layout.sections.length === 0) {
    return (
      <div className="py-24 text-center">
        <p className="text-slate-500 text-sm">No sections found in this homepage layout.</p>
      </div>
    );
  }

  const renderSectionBlock = (section: HomepageSection) => {
    switch (section.type) {
      case 'hero':
        return <HeroBlock section={section} onNavigate={onNavigate} />;
      case 'productGrid':
        return <ProductGridBlock section={section} onNavigate={onNavigate} />;
      case 'productCarousel':
        return <ProductCarouselBlock section={section} onNavigate={onNavigate} />;
      case 'categoryGrid':
      case 'categoryCarousel':
        return <CategoryGridBlock section={section} onNavigate={onNavigate} />;
      case 'banner':
        return <BannerBlock section={section} onNavigate={onNavigate} />;
      case 'flashSale':
        return <FlashSaleBlock section={section} onNavigate={onNavigate} />;
      case 'testimonials':
        return <TestimonialsBlock section={section} />;
      case 'faq':
        return <FAQBlock section={section} />;
      case 'newsletter':
        return <NewsletterBlock section={section} />;
      case 'spacer':
        return (
          <div
            style={{
              height: `${section.settings.paddingTop || 40}px`,
              backgroundColor: section.settings.backgroundColor || 'transparent',
            }}
          />
        );
      default:
        return (
          <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 border border-dashed">
            Unknown section type: {section.type}
          </div>
        );
    }
  };

  return (
    <div className="w-full flex flex-col">
      {layout.sections.map(section => {
        if (!section.enabled && !isBuilderMode) return null;

        const isSelected = isBuilderMode && activeSectionId === section.id;
        const responsiveClasses = `${section.settings.hideOnMobile ? 'hidden sm:block' : ''} ${
          section.settings.hideOnDesktop ? 'sm:hidden' : ''
        }`;

        if (isBuilderMode) {
          return (
            <div
              key={section.id}
              onClick={e => {
                e.stopPropagation();
                onSelectSection?.(section.id);
              }}
              className={`relative transition-all duration-150 cursor-pointer ${
                isSelected
                  ? 'ring-2 ring-indigo-600 ring-offset-2 z-20'
                  : 'hover:ring-1 hover:ring-indigo-300'
              } ${!section.enabled ? 'opacity-40 grayscale-50' : ''} ${responsiveClasses}`}
            >
              {/* Builder label overlay */}
              {isSelected && (
                <div className="absolute top-2 left-2 z-30 bg-indigo-600 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow">
                  Active: {section.name} ({section.type})
                </div>
              )}
              {renderSectionBlock(section)}
            </div>
          );
        }

        return (
          <div key={section.id} className={responsiveClasses}>
            {renderSectionBlock(section)}
          </div>
        );
      })}
    </div>
  );
};
