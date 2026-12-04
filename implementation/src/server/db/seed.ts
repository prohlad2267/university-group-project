import bcrypt from 'bcryptjs';
import { db } from './connection.js';
import {
  User,
  Category,
  Brand,
  AttributeDefinition,
  Product,
  ProductVariant,
  Coupon,
  ShippingMethod,
  Review,
  HomepageLayout,
  HomepageVersion,
  Order,
  CustomerGroup,
  Campaign,
  ShippingZone,
  PaymentTransaction,
  TaxRate,
  CMSPage,
  BlogPost,
  MediaItem,
  AdminRole,
  AdminNotification,
  AuditLog,
  Webhook,
  StoreSettings,
} from './types.js';

export async function seedDatabaseIfNeeded(): Promise<void> {
  await db.connect();

  const userCol = db.collection<User>('users');
  const count = userCol.countDocuments();
  if (count > 0) {
    // One-time safe migration from legacy seeded admin@novastore.com to superadmin@gmail.com / 12345
    const superAdminExists = userCol.findOne({ email: 'superadmin@gmail.com' });
    if (!superAdminExists) {
      const legacyAdmin = userCol.findOne({ email: 'admin@novastore.com' });
      if (legacyAdmin) {
        const migratedHash = await bcrypt.hash('12345', 10);
        userCol.updateOne(
          { _id: legacyAdmin._id },
          {
            $set: {
              email: 'superadmin@gmail.com',
              passwordHash: migratedHash,
              role: 'SUPER_ADMIN',
              permissions: ['*'],
              updatedAt: new Date().toISOString(),
            },
          }
        );
        console.log('[MySQL Seed] Migrated legacy admin account to superadmin@gmail.com.');
      }
    }
    console.log('[MySQL Seed] Database already seeded with ' + count + ' users in MySQL.');
    return;
  }

  console.log('[MySQL Seed] Seeding MySQL database with initial store, catalog, and homepage layout...');

  // 1. Users
  const adminPasswordHash = await bcrypt.hash('12345', 10);
  const customerPasswordHash = await bcrypt.hash('customer123', 10);

  const users: User[] = [
    {
      _id: 'user_admin_01',
      email: 'superadmin@gmail.com',
      passwordHash: adminPasswordHash,
      name: 'Super Admin',
      role: 'SUPER_ADMIN',
      permissions: ['*'],
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      phone: '+1 (555) 019-2834',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: 'user_customer_01',
      email: 'customer@novastore.com',
      passwordHash: customerPasswordHash,
      name: 'Marcus Chen',
      role: 'CUSTOMER',
      permissions: ['read:profile', 'write:orders'],
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      phone: '+1 (555) 234-5678',
      addresses: [
        {
          _id: 'addr_01',
          firstName: 'Marcus',
          lastName: 'Chen',
          street: '742 Evergreen Terrace',
          apartment: 'Suite 4B',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94107',
          country: 'United States',
          phone: '+1 (555) 234-5678',
          isDefault: true,
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
  userCol.insertMany(users);

  // 2. Categories
  const categoryCol = db.collection<Category>('categories');
  const categories: Category[] = [
    {
      _id: 'cat_electronics',
      name: 'Electronics',
      slug: 'electronics',
      description: 'Cutting-edge personal hardware, acoustics, and computing.',
      image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80',
      featured: true,
      order: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: 'cat_apparel',
      name: 'Apparel & Fashion',
      slug: 'apparel',
      description: 'Sustainably sourced fabrics, tailored silhouettes, and essentials.',
      image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&auto=format&fit=crop&q=80',
      featured: true,
      order: 2,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: 'cat_footwear',
      name: 'Footwear',
      slug: 'footwear',
      description: 'Engineered ergonomic runners and premium lifestyle sneakers.',
      image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80',
      featured: true,
      order: 3,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: 'cat_home',
      name: 'Home & Living',
      slug: 'home-living',
      description: 'Handcrafted ceramics, minimalist workspace gear, and living accents.',
      image: 'https://images.unsplash.com/photo-1517705008128-361805f42e86?w=800&auto=format&fit=crop&q=80',
      featured: true,
      order: 4,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
  categoryCol.insertMany(categories);

  // 3. Brands
  const brandCol = db.collection<Brand>('brands');
  const brands: Brand[] = [
    {
      _id: 'brand_apple',
      name: 'Apple',
      slug: 'apple',
      logo: 'https://upload.wikimedia.org/wikipedia/commons/f/fa/Apple_logo_black.svg',
      description: 'Think Different. Leading consumer electronics and computing.',
      featured: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: 'brand_sony',
      name: 'Sony',
      slug: 'sony',
      description: 'Pioneering studio-grade acoustics and visual tech.',
      featured: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: 'brand_nova',
      name: 'Nova Athletics',
      slug: 'nova-athletics',
      description: 'Performance fabrics engineered for peak daily rhythm.',
      featured: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: 'brand_artisan',
      name: 'Artisan Living',
      slug: 'artisan-living',
      description: 'Mindfully crafted Japanese aesthetic ceramics and woodcraft.',
      featured: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
  brandCol.insertMany(brands);

  // 4. Reusable Attributes
  const attributeCol = db.collection<AttributeDefinition>('attributes');
  const attributes: AttributeDefinition[] = [
    {
      _id: 'attr_color',
      name: 'Color',
      slug: 'color',
      type: 'color',
      isVariantGenerator: true,
      values: [
        { id: 'c_black', name: 'Midnight Black', value: '#111827' },
        { id: 'c_white', name: 'Pure White', value: '#F9FAFB' },
        { id: 'c_navy', name: 'Deep Navy', value: '#1E3A8A' },
        { id: 'c_red', name: 'Crimson Red', value: '#DC2626' },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: 'attr_size',
      name: 'Size',
      slug: 'size',
      type: 'button',
      isVariantGenerator: true,
      values: [
        { id: 's_s', name: 'S', value: 'S' },
        { id: 's_m', name: 'M', value: 'M' },
        { id: 's_l', name: 'L', value: 'L' },
        { id: 's_xl', name: 'XL', value: 'XL' },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: 'attr_shoe_size',
      name: 'Shoe Size (US)',
      slug: 'shoe-size',
      type: 'button',
      isVariantGenerator: true,
      values: [
        { id: 'sz_8', name: 'US 8', value: '8' },
        { id: 'sz_9', name: 'US 9', value: '9' },
        { id: 'sz_10', name: 'US 10', value: '10' },
        { id: 'sz_11', name: 'US 11', value: '11' },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: 'attr_storage',
      name: 'Storage Capacity',
      slug: 'storage',
      type: 'select',
      isVariantGenerator: false,
      values: [
        { id: 'st_256', name: '256GB Unified', value: '256GB' },
        { id: 'st_512', name: '512GB Unified', value: '512GB' },
        { id: 'st_1tb', name: '1TB High-Speed', value: '1TB' },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
  attributeCol.insertMany(attributes);

  // 5. Products & Product Variants
  const productCol = db.collection<Product>('products');
  const variantCol = db.collection<ProductVariant>('productVariants');

  const products: Product[] = [
    {
      _id: 'prod_macbook_m4',
      name: 'MacBook Air M4 15-inch',
      slug: 'macbook-air-m4-15',
      type: 'simple',
      sku: 'MBA-M4-001',
      shortDescription: 'Incredibly thin and fast with the next-generation Apple M4 chip and 18-hour battery life.',
      description: `<h3>Power has a new shape.</h3>
      <p>The MacBook Air M4 effortlessly handles demanding multitasking, creative rendering, and all-day workflows. Featuring a stunning Liquid Retina display with 500 nits of brightness and P3 wide color.</p>
      <ul>
        <li>Apple M4 chip with 10-core CPU and 10-core GPU</li>
        <li>16GB Unified Memory as standard</li>
        <li>Silent, fanless design for zero distractions</li>
        <li>MagSafe 3 charging port with two Thunderbolt / USB 4 ports</li>
      </ul>`,
      brand: 'Apple',
      category: 'Electronics',
      tags: ['laptop', 'apple', 'm4', 'ultrabook', 'creator'],
      regularPrice: 1299.0,
      salePrice: 1199.0,
      costPrice: 950.0,
      taxClass: 'standard',
      inventory: {
        stock: 35,
        lowStockThreshold: 5,
        status: 'IN_STOCK',
        trackInventory: true,
      },
      images: [
        'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=1000&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?w=1000&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1541807084-5c52b6b3adef?w=1000&auto=format&fit=crop&q=80',
      ],
      attributes: [
        {
          name: 'Storage Capacity',
          values: ['512GB Unified'],
          isVariantGenerator: false,
        },
      ],
      specifications: [
        { key: 'Processor', value: 'Apple M4 chip (10-Core CPU, 10-Core GPU)' },
        { key: 'Display', value: '15.3-inch Liquid Retina Display with True Tone' },
        { key: 'Battery', value: 'Up to 18 hours wireless web' },
        { key: 'Weight', value: '3.3 lbs (1.51 kg)' },
      ],
      faqs: [
        { question: 'Does this model include a MagSafe charger?', answer: 'Yes! It includes a dual-port 35W USB-C compact power adapter and a braided MagSafe cable.' },
        { question: 'What is the warranty coverage?', answer: 'Includes 1 year of Apple limited hardware warranty and 90 days of complimentary technical support.' },
      ],
      shipping: { weight: 2.1, dimensions: { length: 34, width: 24, height: 2 } },
      seo: {
        title: 'MacBook Air M4 15-inch - Apple Store | NovaStore',
        metaDescription: 'Shop the newest Apple MacBook Air M4 with 15-inch Liquid Retina display. Free priority express shipping.',
      },
      isFeatured: true,
      status: 'PUBLISHED',
      ratings: { average: 4.9, count: 28 },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: 'prod_sony_wh1000xm5',
      name: 'Sony WH-1000XM5 Wireless ANC Headphones',
      slug: 'sony-wh1000xm5-wireless-anc',
      type: 'simple',
      sku: 'SONY-WH5-BLK',
      shortDescription: 'Industry-leading noise cancelation with two processors and 8 microphones for unrivaled sound.',
      description: `<h3>Silence the noise. Elevate your sound.</h3>
      <p>Specially developed by Sony, our Integrated Processor V1 unlocks the full potential of our HD Noise Canceling Processor QN1. Precision-engineered 30mm driver unit with carbon fiber composite dome elevates high-frequency clarity.</p>`,
      brand: 'Sony',
      category: 'Electronics',
      tags: ['audio', 'headphones', 'anc', 'wireless', 'bluetooth'],
      regularPrice: 399.99,
      salePrice: 348.0,
      costPrice: 220.0,
      taxClass: 'standard',
      inventory: {
        stock: 50,
        lowStockThreshold: 10,
        status: 'IN_STOCK',
        trackInventory: true,
      },
      images: [
        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1000&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=1000&auto=format&fit=crop&q=80',
      ],
      attributes: [],
      specifications: [
        { key: 'Noise Canceling', value: 'Auto NC Optimizer with 8 microphones' },
        { key: 'Battery Life', value: '30 hours with ANC on (40 hours ANC off)' },
        { key: 'Charging', value: '3 min quick charge gives 3 hours playback' },
        { key: 'Codec Support', value: 'LDAC, AAC, SBC' },
      ],
      faqs: [
        { question: 'Can I connect two devices at once?', answer: 'Yes! Multipoint Bluetooth allows pairing with your phone and laptop simultaneously.' },
      ],
      shipping: { weight: 0.8, dimensions: { length: 22, width: 20, height: 7 } },
      seo: {
        title: 'Sony WH-1000XM5 Wireless Headphones | NovaStore',
        metaDescription: 'Best-in-class noise canceling headphones with crystal clear hands-free calling and speak-to-chat.',
      },
      isFeatured: true,
      status: 'PUBLISHED',
      ratings: { average: 4.8, count: 42 },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    // Variable Product 1: Nova Heavyweight Tee
    {
      _id: 'prod_nova_tee',
      name: 'Nova Heavyweight Boxy T-Shirt',
      slug: 'nova-heavyweight-boxy-tshirt',
      type: 'variable',
      sku: 'NOVA-TEE-BASE',
      shortDescription: '280 GSM heavyweight combed organic cotton. Dropped shoulders with structured luxury drape.',
      description: `<h3>The definitive everyday essential.</h3>
      <p>Cut from custom-milled 280 GSM long-staple organic cotton. Pre-shrunk to retain its relaxed, boxy drape wash after wash. Finished with a dense 1.2-inch ribbed collar that never sags.</p>`,
      brand: 'Nova Athletics',
      category: 'Apparel & Fashion',
      tags: ['apparel', 'tshirt', 'organic', 'streetwear', 'basics'],
      regularPrice: 58.0,
      salePrice: 48.0,
      costPrice: 16.0,
      taxClass: 'standard',
      inventory: {
        stock: 240,
        lowStockThreshold: 20,
        status: 'IN_STOCK',
        trackInventory: true,
      },
      images: [
        'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=1000&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=1000&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=1000&auto=format&fit=crop&q=80',
      ],
      attributes: [
        {
          name: 'Color',
          values: ['Midnight Black', 'Pure White', 'Deep Navy'],
          isVariantGenerator: true,
        },
        {
          name: 'Size',
          values: ['S', 'M', 'L', 'XL'],
          isVariantGenerator: true,
        },
      ],
      specifications: [
        { key: 'Material', value: '100% Organic Combed Ring-Spun Cotton' },
        { key: 'Weight', value: '280 GSM Heavyweight Jersey' },
        { key: 'Fit', value: 'Relaxed Boxy Fit (true to size)' },
        { key: 'Care', value: 'Machine wash cold inside out, tumble dry low' },
      ],
      faqs: [
        { question: 'Does the shirt shrink after laundering?', answer: 'Our fabric is pre-washed and heat-set, ensuring less than 1.5% shrinkage when washed cold.' },
        { question: 'What size should I order for an oversized aesthetic?', answer: 'The cut is naturally relaxed, but sizing up one full size will give an authentic streetwear oversized silhouette.' },
      ],
      shipping: { weight: 0.35, dimensions: { length: 30, width: 25, height: 2 } },
      seo: {
        title: 'Nova Heavyweight Boxy T-Shirt | NovaStore',
        metaDescription: 'Shop our luxury 280 GSM organic cotton heavyweight tee. Available in Black, White, and Deep Navy.',
      },
      isFeatured: true,
      status: 'PUBLISHED',
      ratings: { average: 4.7, count: 56 },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    // Variable Product 2: Air Pulse Runner
    {
      _id: 'prod_air_runner',
      name: 'Air Pulse Reactive Runner 3.0',
      slug: 'air-pulse-reactive-runner-3',
      type: 'variable',
      sku: 'NOVA-RUN-30',
      shortDescription: 'Supercritical nitrogen-infused foam midsole with breathable circular-knit engineered mesh upper.',
      description: `<h3>Propulsion in every stride.</h3>
      <p>Engineered for runners who demand energetic rebound and effortless road grip. Features full-length carbon-infused stabilizer plate and adaptive lockdown heel counter.</p>`,
      brand: 'Nova Athletics',
      category: 'Footwear',
      tags: ['shoes', 'sneakers', 'running', 'marathon', 'athletic'],
      regularPrice: 175.0,
      salePrice: 155.0,
      costPrice: 62.0,
      taxClass: 'standard',
      inventory: {
        stock: 120,
        lowStockThreshold: 15,
        status: 'IN_STOCK',
        trackInventory: true,
      },
      images: [
        'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1000&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?w=1000&auto=format&fit=crop&q=80',
      ],
      attributes: [
        {
          name: 'Color',
          values: ['Crimson Red', 'Midnight Black'],
          isVariantGenerator: true,
        },
        {
          name: 'Shoe Size (US)',
          values: ['8', '9', '10', '11'],
          isVariantGenerator: true,
        },
      ],
      specifications: [
        { key: 'Drop', value: '8mm heel-to-toe offset' },
        { key: 'Weight', value: '7.9 oz (Men size 9)' },
        { key: 'Outsole', value: 'Vibram Megagrip high-abrasion rubber pods' },
      ],
      faqs: [
        { question: 'Is this shoe suitable for marathon training?', answer: 'Yes, the nitrogen-infused midsole provides sustained cushioning up to 500+ road miles.' },
      ],
      shipping: { weight: 0.95, dimensions: { length: 33, width: 22, height: 12 } },
      seo: {
        title: 'Air Pulse Reactive Runner 3.0 | NovaStore',
        metaDescription: 'Engineered running shoes featuring nitrogen foam and adaptive heel lockdown.',
      },
      isFeatured: true,
      status: 'PUBLISHED',
      ratings: { average: 4.9, count: 33 },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    // Simple Product 3: Ceramic Dripper
    {
      _id: 'prod_ceramic_dripper',
      name: 'Artisan Hasami Ceramic Coffee Dripper & Pot',
      slug: 'artisan-hasami-ceramic-coffee-dripper',
      type: 'simple',
      sku: 'ART-DRIP-01',
      shortDescription: 'Hand-thrown Japanese matte ceramic brewer set. Precision extraction ribs for balanced pour-overs.',
      description: `<h3>The ritual of slow morning extraction.</h3>
      <p>Handcrafted using 400-year-old traditional Hasami porcelain techniques blending natural clay and crushed stone. Provides optimal thermal retention and smooth conical flow.</p>`,
      brand: 'Artisan Living',
      category: 'Home & Living',
      tags: ['coffee', 'ceramic', 'kitchen', 'artisan', 'minimalist'],
      regularPrice: 64.0,
      salePrice: 54.0,
      costPrice: 22.0,
      taxClass: 'standard',
      inventory: {
        stock: 45,
        lowStockThreshold: 8,
        status: 'IN_STOCK',
        trackInventory: true,
      },
      images: [
        'https://images.unsplash.com/photo-1517705008128-361805f42e86?w=1000&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=1000&auto=format&fit=crop&q=80',
      ],
      attributes: [],
      specifications: [
        { key: 'Capacity', value: '600ml (1–4 cups)' },
        { key: 'Origin', value: 'Hasami, Nagasaki Prefecture, Japan' },
        { key: 'Dishwasher Safe', value: 'Yes, microwave and dishwasher safe' },
      ],
      faqs: [
        { question: 'What coffee filters does it use?', answer: 'Compatible with standard standard V60 02 conical paper or cloth filters.' },
      ],
      shipping: { weight: 0.9, dimensions: { length: 20, width: 18, height: 18 } },
      seo: {
        title: 'Hasami Ceramic Coffee Dripper Set | NovaStore',
        metaDescription: 'Handmade Japanese ceramic pour-over coffee set for mindful mornings.',
      },
      isFeatured: false,
      status: 'PUBLISHED',
      ratings: { average: 5.0, count: 19 },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    // Simple Product 4: Mechanical Keyboard
    {
      _id: 'prod_keyboard_pro',
      name: 'Nova Pro 75% Wireless Mechanical Keyboard',
      slug: 'nova-pro-75-wireless-mechanical-keyboard',
      type: 'simple',
      sku: 'NOVA-KB-75',
      shortDescription: 'Gasket-mounted CNC aluminum chassis, hot-swappable tactile switches, and RGB backlighting.',
      description: `<h3>Acoustic perfection meets tactile bliss.</h3>
      <p>Built with double-shot PBT keycaps, Poron sound-dampening foam, and factory-lubed custom tactile switches. Connect seamlessly across Mac and Windows via 2.4GHz, Bluetooth 5.1, or USB-C.</p>`,
      brand: 'Nova Athletics',
      category: 'Electronics',
      tags: ['keyboard', 'desk', 'workspace', 'mechanical', 'custom'],
      regularPrice: 149.0,
      salePrice: 129.0,
      costPrice: 58.0,
      taxClass: 'standard',
      inventory: {
        stock: 32,
        lowStockThreshold: 6,
        status: 'IN_STOCK',
        trackInventory: true,
      },
      images: [
        'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=1000&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?w=1000&auto=format&fit=crop&q=80',
      ],
      attributes: [],
      specifications: [
        { key: 'Layout', value: '75% Compact (84 keys)' },
        { key: 'Battery', value: '4000mAh (up to 200 hours without backlight)' },
        { key: 'Switches', value: 'Factory-lubed Nova Tactile Ivory switches' },
      ],
      faqs: [
        { question: 'Is it hot-swappable?', answer: 'Yes! Fully compatible with almost all 3-pin and 5-pin MX mechanical switches on the market.' },
      ],
      shipping: { weight: 1.4, dimensions: { length: 35, width: 16, height: 5 } },
      seo: {
        title: 'Nova Pro 75% Wireless Mechanical Keyboard | NovaStore',
        metaDescription: 'Custom acoustic mechanical keyboard with aluminum body and hot-swap PCB.',
      },
      isFeatured: false,
      status: 'PUBLISHED',
      ratings: { average: 4.8, count: 24 },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
  productCol.insertMany(products);

  // Generate variants for Nova Heavyweight Tee: 3 colors x 4 sizes = 12 variants
  const teeColors = ['Midnight Black', 'Pure White', 'Deep Navy'];
  const teeSizes = ['S', 'M', 'L', 'XL'];
  const teeVariants: ProductVariant[] = [];

  for (const c of teeColors) {
    for (const s of teeSizes) {
      const codeC = c.split(' ')[0].toUpperCase();
      const sku = `TEE-${codeC}-${s}`;
      teeVariants.push({
        _id: `var_${sku.toLowerCase()}`,
        productId: 'prod_nova_tee',
        sku,
        title: `${c} / ${s}`,
        attributes: { Color: c, Size: s },
        price: 58.0,
        salePrice: 48.0,
        stock: 20,
        image:
          c === 'Midnight Black'
            ? 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&auto=format&fit=crop&q=80'
            : c === 'Pure White'
            ? 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=800&auto=format&fit=crop&q=80'
            : 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800&auto=format&fit=crop&q=80',
        barcode: `84920${Math.floor(Math.random() * 89999 + 10000)}`,
        isDefault: c === 'Midnight Black' && s === 'M',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
  }

  // Generate variants for Air Pulse Runner: 2 colors x 4 sizes = 8 variants
  const runnerColors = ['Crimson Red', 'Midnight Black'];
  const runnerSizes = ['8', '9', '10', '11'];
  const runnerVariants: ProductVariant[] = [];

  for (const c of runnerColors) {
    for (const s of runnerSizes) {
      const codeC = c.startsWith('Crimson') ? 'RED' : 'BLK';
      const sku = `RUN-${codeC}-US${s}`;
      runnerVariants.push({
        _id: `var_${sku.toLowerCase()}`,
        productId: 'prod_air_runner',
        sku,
        title: `${c} / US ${s}`,
        attributes: { Color: c, 'Shoe Size (US)': s },
        price: 175.0,
        salePrice: 155.0,
        stock: 15,
        image:
          c === 'Crimson Red'
            ? 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80'
            : 'https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?w=800&auto=format&fit=crop&q=80',
        barcode: `84921${Math.floor(Math.random() * 89999 + 10000)}`,
        isDefault: c === 'Crimson Red' && s === '10',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
  }

  variantCol.insertMany([...teeVariants, ...runnerVariants]);

  // 6. Coupons
  const couponCol = db.collection<Coupon>('coupons');
  const coupons: Coupon[] = [
    {
      _id: 'coupon_welcome10',
      code: 'WELCOME10',
      description: '10% discount on orders over $50',
      type: 'percentage',
      value: 10,
      minOrderAmount: 50,
      maxDiscountAmount: 100,
      usageLimit: 500,
      usedCount: 34,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: 'coupon_summer20',
      code: 'SUMMER20',
      description: '$20 flat discount on orders over $120',
      type: 'fixed',
      value: 20,
      minOrderAmount: 120,
      usageLimit: 200,
      usedCount: 18,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: 'coupon_freeship',
      code: 'FREESHIP',
      description: 'Free expedited delivery on any order',
      type: 'free_shipping',
      value: 0,
      minOrderAmount: 0,
      usageLimit: 1000,
      usedCount: 88,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
  couponCol.insertMany(coupons);

  // 7. Shipping Methods
  const shippingCol = db.collection<ShippingMethod>('shippingMethods');
  const shippingMethods: ShippingMethod[] = [
    {
      id: 'ship_standard',
      name: 'Standard Ground Shipping',
      carrier: 'FedEx Ground',
      price: 5.99,
      estimatedDays: '3–5 business days',
    },
    {
      id: 'ship_express',
      name: 'Priority Air Express',
      carrier: 'UPS 2nd Day Air',
      price: 14.99,
      estimatedDays: '1–2 business days',
    },
    {
      id: 'ship_overnight',
      name: 'Next-Day Guaranteed',
      carrier: 'DHL Express',
      price: 24.99,
      estimatedDays: 'Next business morning',
    },
  ];
  shippingCol.insertMany(shippingMethods as any);

  // 8. Reviews
  const reviewCol = db.collection<Review>('reviews');
  const reviews: Review[] = [
    {
      _id: 'rev_01',
      productId: 'prod_macbook_m4',
      userId: 'user_customer_01',
      userName: 'Marcus Chen',
      userAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      rating: 5,
      title: 'Remarkable battery and lightning-fast compile times',
      comment: 'Upgraded from an M1 and the responsiveness in Xcode and Blender is startling. The 15-inch screen is the sweet spot between portability and real screen estate.',
      verifiedPurchase: true,
      images: ['https://images.unsplash.com/photo-1541807084-5c52b6b3adef?w=600&auto=format&fit=crop&q=80'],
      helpfulCount: 16,
      status: 'APPROVED',
      createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: 'rev_02',
      productId: 'prod_nova_tee',
      userId: 'user_customer_02',
      userName: 'Aria Montgomery',
      userAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
      rating: 5,
      title: 'Best quality heavyweight tee on the market',
      comment: 'The collar stays completely flat and structured. Does not fade or shrink in the laundry. I already ordered three more colors!',
      verifiedPurchase: true,
      images: [],
      helpfulCount: 9,
      status: 'APPROVED',
      createdAt: new Date(Date.now() - 7 * 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: 'rev_03',
      productId: 'prod_air_runner',
      userId: 'user_customer_03',
      userName: 'David Miller',
      userAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
      rating: 5,
      title: 'Great energy return on half-marathons',
      comment: 'Lightweight with noticeable rebound. The carbon stabilizer gives crisp toe-off without irritating the arches.',
      verifiedPurchase: true,
      images: [],
      helpfulCount: 12,
      status: 'APPROVED',
      createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
  reviewCol.insertMany(reviews);

  // 9. Initial Dynamic Homepage Layout (Document driven!)
  const layoutCol = db.collection<HomepageLayout>('homepageLayouts');
  const versionsCol = db.collection<HomepageVersion>('homepageVersions');

  const defaultSections = [
    {
      id: 'sec_hero_1',
      type: 'hero' as const,
      name: 'Summer 2026 Collection Hero',
      enabled: true,
      settings: {
        title: 'Precision Design. Modern Living.',
        subtitle: 'Experience state-of-the-art audio, featherweight computing, and sustainably engineered garments.',
        badge: 'NEW SEASON RELEASE',
        ctaText: 'Explore Catalog',
        ctaLink: '/products',
        secondaryCtaText: 'View Best Sellers',
        secondaryCtaLink: '#featured',
        backgroundImage: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1920&auto=format&fit=crop&q=80',
        overlayOpacity: 0.65,
        align: 'center' as const,
        height: 'large' as const,
        animation: 'fade-up' as const,
        animationDuration: 0.6,
      },
    },
    {
      id: 'sec_cat_grid_1',
      type: 'categoryGrid' as const,
      name: 'Featured Categories Grid',
      enabled: true,
      settings: {
        title: 'Curated Departments',
        subtitle: 'Shop tailored selections designed for high performance.',
        containerSize: 'container' as const,
        paddingTop: 48,
        paddingBottom: 48,
        animation: 'fade-up' as const,
      },
    },
    {
      id: 'sec_prod_grid_1',
      type: 'productGrid' as const,
      name: 'Trending & Best Sellers',
      enabled: true,
      settings: {
        title: 'Top Rated & Best Sellers',
        subtitle: 'The season’s most coveted essentials, verified by our community.',
        productSource: 'best_selling' as const,
        limit: 8,
        columns: 4 as const,
        paddingTop: 40,
        paddingBottom: 48,
        animation: 'fade-up' as const,
      },
    },
    {
      id: 'sec_banner_promo_1',
      type: 'banner' as const,
      name: 'Express Delivery Banner',
      enabled: true,
      settings: {
        title: 'Complimentary Express Shipping on Orders Over $75',
        subtitle: 'Order by 2 PM local time for same-day dispatch. 30-day hassle-free returns included.',
        ctaText: 'Use Code FREESHIP',
        ctaLink: '/products',
        backgroundColor: '#0F172A',
        textColor: '#FFFFFF',
        paddingTop: 48,
        paddingBottom: 48,
        animation: 'fade' as const,
      },
    },
    {
      id: 'sec_prod_carousel_1',
      type: 'productCarousel' as const,
      name: 'New Arrivals Carousel',
      enabled: true,
      settings: {
        title: 'Fresh Arrivals',
        subtitle: 'Swipe through this week’s newly arrived hardware and apparel drops.',
        productSource: 'latest' as const,
        limit: 6,
        autoplay: true,
        autoplaySpeed: 4500,
        showArrows: true,
        paddingTop: 40,
        paddingBottom: 48,
      },
    },
    {
      id: 'sec_flash_sale_1',
      type: 'flashSale' as const,
      name: 'Weekend Flash Drop',
      enabled: true,
      settings: {
        title: 'Limited Time Weekend Flash Sale',
        subtitle: 'Up to 25% off selected tech & apparel. While stocks last.',
        saleDiscountLabel: 'SAVE UP TO 25%',
        saleEndTime: new Date(Date.now() + 3 * 86400000).toISOString(),
        productSource: 'on_sale' as const,
        limit: 4,
        columns: 4 as const,
        backgroundColor: '#1E293B',
        textColor: '#FFFFFF',
        paddingTop: 48,
        paddingBottom: 48,
        animation: 'fade-up' as const,
      },
    },
    {
      id: 'sec_testimonials_1',
      type: 'testimonials' as const,
      name: 'Customer Testimonials Block',
      enabled: true,
      settings: {
        title: 'Loved by Creators Worldwide',
        subtitle: 'Hear from sound engineers, runners, and architects who rely on NovaStore.',
        paddingTop: 48,
        paddingBottom: 48,
      },
    },
    {
      id: 'sec_faq_1',
      type: 'faq' as const,
      name: 'Homepage Store FAQ',
      enabled: true,
      settings: {
        title: 'Common Questions & Answers',
        subtitle: 'Everything you need to know about purchasing, warranty, and returns.',
        paddingTop: 40,
        paddingBottom: 48,
      },
    },
    {
      id: 'sec_newsletter_1',
      type: 'newsletter' as const,
      name: 'Newsletter Signup Block',
      enabled: true,
      settings: {
        title: 'Join the Nova Inner Circle',
        subtitle: 'Receive exclusive launch access, member-only drops, and $15 off your first order.',
        backgroundColor: '#111827',
        textColor: '#FFFFFF',
        paddingTop: 56,
        paddingBottom: 56,
        animation: 'fade-up' as const,
      },
    },
  ];

  const publishedLayout: HomepageLayout = {
    _id: 'layout_published',
    status: 'published',
    version: 1,
    title: 'Default Production Homepage',
    sections: defaultSections,
    publishedAt: new Date().toISOString(),
    updatedBy: 'user_admin_01',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const draftLayout: HomepageLayout = {
    _id: 'layout_draft',
    status: 'draft',
    version: 1,
    title: 'Working Draft Layout',
    sections: JSON.parse(JSON.stringify(defaultSections)),
    updatedBy: 'user_admin_01',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  layoutCol.insertOne(publishedLayout);
  layoutCol.insertOne(draftLayout);

  const v1: HomepageVersion = {
    _id: 'ver_001',
    version: 1,
    name: 'Initial Store Launch v1.0',
    sections: defaultSections,
    createdAt: new Date().toISOString(),
    createdBy: 'Eleanor Vance (Admin)',
  };
  versionsCol.insertOne(v1);

  // 10. Orders
  const orderCol = db.collection<Order>('orders');
  const now = Date.now();
  const sampleOrders: Order[] = [
    {
      _id: 'ord_1001',
      orderNumber: 'NS-82910',
      userId: 'user_customer_01',
      customer: {
        firstName: 'Marcus',
        lastName: 'Chen',
        email: 'marcus.chen@example.com',
        phone: '+1 (555) 234-5678',
      },
      items: [
        {
          productId: 'prod_macbook_m4',
          name: 'Apple MacBook Air M4 (15-inch, 24GB Unified, 1TB SSD)',
          sku: 'MBA-M4-15-24-1TB',
          price: 1899.0,
          quantity: 1,
          image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&auto=format&fit=crop&q=80',
          total: 1899.0,
        },
      ],
      shippingAddress: {
        firstName: 'Marcus',
        lastName: 'Chen',
        street: '742 Evergreen Terrace',
        city: 'San Francisco',
        state: 'CA',
        postalCode: '94107',
        country: 'United States',
        phone: '+1 (555) 234-5678',
      },
      billingAddress: {
        firstName: 'Marcus',
        lastName: 'Chen',
        street: '742 Evergreen Terrace',
        city: 'San Francisco',
        state: 'CA',
        postalCode: '94107',
        country: 'United States',
        phone: '+1 (555) 234-5678',
      },
      shippingMethod: {
        id: 'ship_express',
        name: 'Priority Air Express',
        carrier: 'UPS 2nd Day Air',
        price: 14.99,
        estimatedDays: '1–2 business days',
      },
      subtotal: 1899.0,
      discount: 0,
      shipping: 14.99,
      tax: 156.67,
      total: 2070.66,
      status: 'PROCESSING',
      paymentStatus: 'PAID',
      paymentMethod: 'Credit Card (Stripe)',
      paymentDetails: {
        transactionId: 'ch_3M4o9281XoPz',
        cardLast4: '4242',
        brand: 'Visa',
      },
      carrier: 'UPS',
      trackingNumber: '1Z9999999999999999',
      notes: 'Please leave package at the front porch.',
      timeline: [
        { status: 'PENDING', timestamp: new Date(now - 86400000).toISOString(), note: 'Order placed by customer.' },
        { status: 'PROCESSING', timestamp: new Date(now - 72000000).toISOString(), note: 'Payment verified via Stripe.' },
      ],
      createdAt: new Date(now - 86400000).toISOString(),
      updatedAt: new Date(now - 72000000).toISOString(),
    },
    {
      _id: 'ord_1002',
      orderNumber: 'NS-82911',
      userId: 'user_customer_01',
      customer: {
        firstName: 'Sophia',
        lastName: 'Rodriguez',
        email: 'sophia.r@example.com',
        phone: '+1 (555) 876-5432',
      },
      items: [
        {
          productId: 'prod_air_runner',
          variantId: 'var_run-red-us10',
          name: 'Nova Air Pulse Carbon Runner',
          variantTitle: 'Crimson Red / US 10',
          sku: 'RUN-RED-US10',
          price: 155.0,
          quantity: 2,
          image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80',
          total: 310.0,
        },
      ],
      shippingAddress: {
        firstName: 'Sophia',
        lastName: 'Rodriguez',
        street: '120 Broadway Ave',
        city: 'New York',
        state: 'NY',
        postalCode: '10005',
        country: 'United States',
        phone: '+1 (555) 876-5432',
      },
      billingAddress: {
        firstName: 'Sophia',
        lastName: 'Rodriguez',
        street: '120 Broadway Ave',
        city: 'New York',
        state: 'NY',
        postalCode: '10005',
        country: 'United States',
        phone: '+1 (555) 876-5432',
      },
      shippingMethod: {
        id: 'ship_standard',
        name: 'Standard Ground Shipping',
        carrier: 'FedEx Ground',
        price: 5.99,
        estimatedDays: '3–5 business days',
      },
      subtotal: 310.0,
      discount: 20.0,
      couponCode: 'SUMMER20',
      shipping: 5.99,
      tax: 25.58,
      total: 321.57,
      status: 'SHIPPED',
      paymentStatus: 'PAID',
      paymentMethod: 'PayPal Express',
      paymentDetails: {
        transactionId: 'PAYID-MN76210',
        cardLast4: '8831',
        brand: 'Mastercard',
      },
      carrier: 'FedEx',
      trackingNumber: '794612345678',
      timeline: [
        { status: 'PENDING', timestamp: new Date(now - 3 * 86400000).toISOString() },
        { status: 'PROCESSING', timestamp: new Date(now - 2.5 * 86400000).toISOString() },
        { status: 'SHIPPED', timestamp: new Date(now - 1.5 * 86400000).toISOString(), note: 'Dispatched via FedEx Ground.' },
      ],
      createdAt: new Date(now - 3 * 86400000).toISOString(),
      updatedAt: new Date(now - 1.5 * 86400000).toISOString(),
    },
    {
      _id: 'ord_1003',
      orderNumber: 'NS-82912',
      customer: {
        firstName: 'Alexander',
        lastName: 'Wright',
        email: 'alex.wright@example.com',
        phone: '+1 (555) 345-6789',
      },
      items: [
        {
          productId: 'prod_keyboard_75',
          name: 'Nova Pro 75% Wireless Mechanical Keyboard',
          sku: 'KEY-PRO-75',
          price: 189.0,
          quantity: 1,
          image: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800&auto=format&fit=crop&q=80',
          total: 189.0,
        },
        {
          productId: 'prod_nova_tee',
          variantId: 'var_tee-mid-l',
          name: 'Nova Heavyweight Boxy Tee',
          variantTitle: 'Midnight Black / L',
          sku: 'TEE-MID-L',
          price: 48.0,
          quantity: 1,
          image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&auto=format&fit=crop&q=80',
          total: 48.0,
        },
      ],
      shippingAddress: {
        firstName: 'Alexander',
        lastName: 'Wright',
        street: '450 North Michigan Ave',
        city: 'Chicago',
        state: 'IL',
        postalCode: '60611',
        country: 'United States',
        phone: '+1 (555) 345-6789',
      },
      billingAddress: {
        firstName: 'Alexander',
        lastName: 'Wright',
        street: '450 North Michigan Ave',
        city: 'Chicago',
        state: 'IL',
        postalCode: '60611',
        country: 'United States',
        phone: '+1 (555) 345-6789',
      },
      shippingMethod: {
        id: 'ship_standard',
        name: 'Standard Ground Shipping',
        carrier: 'FedEx Ground',
        price: 5.99,
        estimatedDays: '3–5 business days',
      },
      subtotal: 237.0,
      discount: 0,
      shipping: 5.99,
      tax: 19.55,
      total: 262.54,
      status: 'DELIVERED',
      paymentStatus: 'PAID',
      paymentMethod: 'Apple Pay',
      carrier: 'FedEx',
      trackingNumber: '794699887766',
      timeline: [
        { status: 'PENDING', timestamp: new Date(now - 7 * 86400000).toISOString() },
        { status: 'PROCESSING', timestamp: new Date(now - 6 * 86400000).toISOString() },
        { status: 'SHIPPED', timestamp: new Date(now - 5 * 86400000).toISOString() },
        { status: 'DELIVERED', timestamp: new Date(now - 2 * 86400000).toISOString(), note: 'Package handed directly to resident.' },
      ],
      createdAt: new Date(now - 7 * 86400000).toISOString(),
      updatedAt: new Date(now - 2 * 86400000).toISOString(),
    },
    {
      _id: 'ord_1004',
      orderNumber: 'NS-82913',
      customer: {
        firstName: 'Emma',
        lastName: 'Watson',
        email: 'emma.w@example.com',
        phone: '+1 (555) 432-1098',
      },
      items: [
        {
          productId: 'prod_sound_anc',
          name: 'Nova Sound ANC Pro Wireless Headphones',
          sku: 'NOVA-ANC-PRO-BLK',
          price: 299.0,
          quantity: 1,
          image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80',
          total: 299.0,
        },
      ],
      shippingAddress: {
        firstName: 'Emma',
        lastName: 'Watson',
        street: '88 Market Street',
        city: 'Austin',
        state: 'TX',
        postalCode: '78701',
        country: 'United States',
        phone: '+1 (555) 432-1098',
      },
      billingAddress: {
        firstName: 'Emma',
        lastName: 'Watson',
        street: '88 Market Street',
        city: 'Austin',
        state: 'TX',
        postalCode: '78701',
        country: 'United States',
        phone: '+1 (555) 432-1098',
      },
      shippingMethod: {
        id: 'ship_standard',
        name: 'Standard Ground Shipping',
        carrier: 'FedEx Ground',
        price: 5.99,
        estimatedDays: '3–5 business days',
      },
      subtotal: 299.0,
      discount: 0,
      shipping: 5.99,
      tax: 24.67,
      total: 329.66,
      status: 'PENDING',
      paymentStatus: 'PENDING',
      paymentMethod: 'Bank Transfer (ACH)',
      timeline: [
        { status: 'PENDING', timestamp: new Date(now - 3600000).toISOString(), note: 'Awaiting wire transfer confirmation from customer bank.' },
      ],
      createdAt: new Date(now - 3600000).toISOString(),
      updatedAt: new Date(now - 3600000).toISOString(),
    },
    {
      _id: 'ord_1005',
      orderNumber: 'NS-82914',
      customer: {
        firstName: 'Liam',
        lastName: 'O’Connor',
        email: 'liam.oc@example.com',
        phone: '+1 (555) 765-4321',
      },
      items: [
        {
          productId: 'prod_nova_tee',
          variantId: 'var_tee-wht-m',
          name: 'Nova Heavyweight Boxy Tee',
          variantTitle: 'Pure White / M',
          sku: 'TEE-WHT-M',
          price: 48.0,
          quantity: 2,
          image: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=800&auto=format&fit=crop&q=80',
          total: 96.0,
        },
      ],
      shippingAddress: {
        firstName: 'Liam',
        lastName: 'O’Connor',
        street: '15 Beacon St',
        city: 'Boston',
        state: 'MA',
        postalCode: '02108',
        country: 'United States',
        phone: '+1 (555) 765-4321',
      },
      billingAddress: {
        firstName: 'Liam',
        lastName: 'O’Connor',
        street: '15 Beacon St',
        city: 'Boston',
        state: 'MA',
        postalCode: '02108',
        country: 'United States',
        phone: '+1 (555) 765-4321',
      },
      shippingMethod: {
        id: 'ship_standard',
        name: 'Standard Ground Shipping',
        carrier: 'FedEx Ground',
        price: 5.99,
        estimatedDays: '3–5 business days',
      },
      subtotal: 96.0,
      discount: 0,
      shipping: 5.99,
      tax: 7.92,
      total: 109.91,
      status: 'REFUNDED',
      paymentStatus: 'REFUNDED',
      paymentMethod: 'Credit Card (Stripe)',
      timeline: [
        { status: 'PENDING', timestamp: new Date(now - 12 * 86400000).toISOString() },
        { status: 'DELIVERED', timestamp: new Date(now - 8 * 86400000).toISOString() },
        { status: 'REFUNDED', timestamp: new Date(now - 5 * 86400000).toISOString(), note: 'Customer returned unworn items. Restocked to inventory.' },
      ],
      createdAt: new Date(now - 12 * 86400000).toISOString(),
      updatedAt: new Date(now - 5 * 86400000).toISOString(),
    },
  ];
  orderCol.insertMany(sampleOrders);

  // 11. Customer Groups
  const groupCol = db.collection<CustomerGroup>('customerGroups');
  const customerGroups: CustomerGroup[] = [
    {
      _id: 'grp_vip',
      name: 'VIP Club',
      slug: 'vip-club',
      description: 'High-value repeat clients with lifetime spend > $1,000.',
      discountPercentage: 15,
      color: '#4F46E5',
      memberCount: 42,
      createdAt: new Date().toISOString(),
    },
    {
      _id: 'grp_wholesale',
      name: 'Wholesale B2B',
      slug: 'wholesale-b2b',
      description: 'Commercial retail partners buying in bulk minimums.',
      discountPercentage: 25,
      color: '#059669',
      memberCount: 18,
      createdAt: new Date().toISOString(),
    },
    {
      _id: 'grp_retail',
      name: 'Retail Standard',
      slug: 'retail-standard',
      description: 'Standard retail consumer tier with standard loyalty perks.',
      discountPercentage: 0,
      color: '#64748B',
      memberCount: 1240,
      createdAt: new Date().toISOString(),
    },
  ];
  groupCol.insertMany(customerGroups);

  // 12. Marketing Campaigns & Flash Sales
  const campaignCol = db.collection<Campaign>('campaigns');
  const campaigns: Campaign[] = [
    {
      _id: 'camp_01',
      title: 'Spring Tech & Apparel Refresh',
      type: 'discount',
      status: 'active',
      discountValue: 15,
      discountType: 'percentage',
      bannerText: 'Save 15% across Spring arrivals using code SPRING15',
      startDate: new Date(now - 2 * 86400000).toISOString(),
      endDate: new Date(now + 14 * 86400000).toISOString(),
      targetCategory: 'Electronics',
      createdAt: new Date().toISOString(),
    },
    {
      _id: 'camp_02',
      title: 'Weekend Flash Drop Extravaganza',
      type: 'flash_sale',
      status: 'active',
      discountValue: 25,
      discountType: 'percentage',
      bannerText: 'Flash Sale: Up to 25% off selected audio hardware',
      startDate: new Date(now - 12 * 3600000).toISOString(),
      endDate: new Date(now + 36 * 3600000).toISOString(),
      createdAt: new Date().toISOString(),
    },
    {
      _id: 'camp_03',
      title: 'VIP Loyalty Launch Rewards',
      type: 'loyalty',
      status: 'active',
      discountValue: 20,
      discountType: 'fixed',
      bannerText: 'VIP Members get $20 instant gift balance on next purchase',
      startDate: new Date(now - 10 * 86400000).toISOString(),
      endDate: new Date(now + 20 * 86400000).toISOString(),
      createdAt: new Date().toISOString(),
    },
  ];
  campaignCol.insertMany(campaigns);

  // 13. Shipping Zones
  const zoneCol = db.collection<ShippingZone>('shippingZones');
  const shippingZones: ShippingZone[] = [
    {
      _id: 'zone_domestic',
      name: 'North America (US & Canada)',
      countries: ['United States', 'Canada'],
      enabled: true,
      rates: [
        { id: 'rate_us_ground', name: 'Standard Ground', rateType: 'flat', cost: 5.99, carrier: 'FedEx Ground', estimatedDays: '3–5 days' },
        { id: 'rate_us_exp', name: 'Priority Air Express', rateType: 'flat', cost: 14.99, carrier: 'UPS 2nd Day Air', estimatedDays: '1–2 days' },
        { id: 'rate_us_free', name: 'Free Express Threshold', rateType: 'free_threshold', cost: 0, threshold: 75, carrier: 'FedEx Ground', estimatedDays: '3–5 days' },
      ],
    },
    {
      _id: 'zone_eu',
      name: 'European Union',
      countries: ['United Kingdom', 'Germany', 'France', 'Netherlands', 'Sweden'],
      enabled: true,
      rates: [
        { id: 'rate_eu_std', name: 'International Standard', rateType: 'flat', cost: 19.99, carrier: 'DHL Global Mail', estimatedDays: '6–10 days' },
        { id: 'rate_eu_exp', name: 'DHL Express Worldwide', rateType: 'flat', cost: 34.99, carrier: 'DHL Express', estimatedDays: '2–3 days' },
      ],
    },
  ];
  zoneCol.insertMany(shippingZones);

  // 14. Payment Transactions Log
  const txCol = db.collection<PaymentTransaction>('paymentTransactions');
  const paymentTxs: PaymentTransaction[] = [
    {
      _id: 'ptx_01',
      orderId: 'ord_1001',
      orderNumber: 'NS-82910',
      customerName: 'Marcus Chen',
      customerEmail: 'marcus.chen@example.com',
      gateway: 'stripe',
      amount: 2070.66,
      currency: 'USD',
      status: 'SUCCEEDED',
      referenceId: 'ch_3M4o9281XoPz',
      createdAt: new Date(now - 86400000).toISOString(),
    },
    {
      _id: 'ptx_02',
      orderId: 'ord_1002',
      orderNumber: 'NS-82911',
      customerName: 'Sophia Rodriguez',
      customerEmail: 'sophia.r@example.com',
      gateway: 'paypal',
      amount: 321.57,
      currency: 'USD',
      status: 'SUCCEEDED',
      referenceId: 'PAYID-MN76210',
      createdAt: new Date(now - 3 * 86400000).toISOString(),
    },
    {
      _id: 'ptx_03',
      orderId: 'ord_1003',
      orderNumber: 'NS-82912',
      customerName: 'Alexander Wright',
      customerEmail: 'alex.wright@example.com',
      gateway: 'stripe',
      amount: 262.54,
      currency: 'USD',
      status: 'SUCCEEDED',
      referenceId: 'ch_8A29bL084xQq',
      createdAt: new Date(now - 7 * 86400000).toISOString(),
    },
    {
      _id: 'ptx_04',
      orderId: 'ord_1005',
      orderNumber: 'NS-82914',
      customerName: 'Liam O’Connor',
      customerEmail: 'liam.oc@example.com',
      gateway: 'stripe',
      amount: 109.91,
      currency: 'USD',
      status: 'REFUNDED',
      referenceId: 're_1Nx88481KxP',
      createdAt: new Date(now - 5 * 86400000).toISOString(),
    },
  ];
  txCol.insertMany(paymentTxs);

  // 15. Tax Rates
  const taxCol = db.collection<TaxRate>('taxRates');
  const taxRates: TaxRate[] = [
    { _id: 'tax_us_std', name: 'US Standard State Sales Tax', country: 'United States', ratePercent: 8.25, taxClass: 'standard', isCompound: false, priority: 1 },
    { _id: 'tax_eu_vat', name: 'EU Standard VAT', country: 'European Union', ratePercent: 20.0, taxClass: 'standard', isCompound: false, priority: 1 },
    { _id: 'tax_zero', name: 'Zero-Rated / Exempt', country: 'Worldwide', ratePercent: 0.0, taxClass: 'zero', isCompound: false, priority: 2 },
  ];
  taxCol.insertMany(taxRates);

  // 16. CMS Pages
  const pageCol = db.collection<CMSPage>('pages');
  const cmsPages: CMSPage[] = [
    {
      _id: 'page_about',
      title: 'About NovaStore',
      slug: 'about-us',
      content: 'Founded in 2026, NovaStore creates acoustic and computational essentials for creators, engineers, and athletes.',
      metaTitle: 'About Us | NovaStore Premium Essentials',
      metaDescription: 'Discover our mission, design philosophy, and commitment to sustainable precision craftsmanship.',
      status: 'published',
      updatedAt: new Date().toISOString(),
    },
    {
      _id: 'page_privacy',
      title: 'Privacy Policy',
      slug: 'privacy-policy',
      content: 'We adhere to the highest standards of user confidentiality, data protection, and GDPR compliance.',
      metaTitle: 'Privacy Policy | NovaStore',
      metaDescription: 'Read about how NovaStore protects your confidential data and handles transactions.',
      status: 'published',
      updatedAt: new Date().toISOString(),
    },
    {
      _id: 'page_returns',
      title: 'Shipping & Returns Policy',
      slug: 'shipping-returns',
      content: 'We offer 30-day hassle-free returns on all unworn items and a 1-year limited hardware warranty.',
      metaTitle: 'Shipping & Returns Policy | NovaStore',
      metaDescription: 'Easy 30-day domestic returns and complimentary return shipping labels.',
      status: 'published',
      updatedAt: new Date().toISOString(),
    },
  ];
  pageCol.insertMany(cmsPages);

  // 17. Blog Posts
  const blogCol = db.collection<BlogPost>('blogPosts');
  const blogPosts: BlogPost[] = [
    {
      _id: 'post_01',
      title: 'Inside the M4 Architecture: Thermal Efficiency and Audio Processing',
      slug: 'inside-m4-architecture',
      excerpt: 'How the latest Apple Silicon enables 24-hour battery endurance without thermal throttling.',
      content: 'The architectural breakthrough of Apple M4 is rooted in improved branch prediction and dedicated neural engines...',
      coverImage: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&auto=format&fit=crop&q=80',
      author: 'Eleanor Vance',
      category: 'Engineering & Tech',
      tags: ['Hardware', 'Apple Silicon', 'Reviews'],
      status: 'published',
      readTime: '6 min read',
      publishedAt: new Date(now - 4 * 86400000).toISOString(),
    },
    {
      _id: 'post_02',
      title: 'Carbon-Plated Running Shoes: The Science Behind Propulsion',
      slug: 'carbon-plated-running-science',
      excerpt: 'Exploring how curved carbon fiber plates reduce metatarsophalangeal energy dissipation.',
      content: 'Biomechanic studies confirm that curved carbon plates act like energy levers during the stance phase...',
      coverImage: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80',
      author: 'Marcus Chen',
      category: 'Athletics & Gear',
      tags: ['Footwear', 'Running', 'Performance'],
      status: 'published',
      readTime: '4 min read',
      publishedAt: new Date(now - 9 * 86400000).toISOString(),
    },
  ];
  blogCol.insertMany(blogPosts);

  // 18. Media Library
  const mediaCol = db.collection<MediaItem>('mediaItems');
  const mediaItems: MediaItem[] = [
    {
      _id: 'media_01',
      filename: 'macbook_air_m4_hero.jpg',
      url: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=1200&auto=format&fit=crop&q=80',
      mimeType: 'image/jpeg',
      sizeBytes: 420800,
      folder: 'products',
      altText: 'MacBook Air M4 on oak studio desk',
      createdAt: new Date().toISOString(),
    },
    {
      _id: 'media_02',
      filename: 'sound_anc_studio.jpg',
      url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1200&auto=format&fit=crop&q=80',
      mimeType: 'image/jpeg',
      sizeBytes: 318000,
      folder: 'products',
      altText: 'Nova ANC Pro headphones on minimalist display',
      createdAt: new Date().toISOString(),
    },
    {
      _id: 'media_03',
      filename: 'air_pulse_runner_crimson.jpg',
      url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1200&auto=format&fit=crop&q=80',
      mimeType: 'image/jpeg',
      sizeBytes: 284500,
      folder: 'products',
      altText: 'Crimson Red running sneaker lateral view',
      createdAt: new Date().toISOString(),
    },
    {
      _id: 'media_04',
      filename: 'summer_collection_banner.jpg',
      url: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1920&auto=format&fit=crop&q=80',
      mimeType: 'image/jpeg',
      sizeBytes: 890400,
      folder: 'banners',
      altText: 'Boutique lifestyle storefront interior',
      createdAt: new Date().toISOString(),
    },
  ];
  mediaCol.insertMany(mediaItems);

  // 19. Roles & Permissions (RBAC)
  const roleCol = db.collection<AdminRole>('adminRoles');
  const adminRoles: AdminRole[] = [
    {
      _id: 'role_super_admin',
      name: 'Super Admin',
      description: 'Full unconstrained system authority over all catalog, finance, and system operations.',
      permissions: ['*'],
      userCount: 1,
    },
    {
      _id: 'role_product_manager',
      name: 'Product Manager',
      description: 'Manage products, categories, brands, inventory audits, and variation matrix.',
      permissions: ['products.*', 'categories.*', 'brands.*', 'inventory.*', 'reviews.*'],
      userCount: 2,
    },
    {
      _id: 'role_order_manager',
      name: 'Order Fulfillment Manager',
      description: 'Process shipments, update tracking numbers, packing slips, and order notes.',
      permissions: ['orders.*', 'shipping.*', 'customers.view'],
      userCount: 3,
    },
    {
      _id: 'role_support',
      name: 'Customer Support Lead',
      description: 'Inspect order status, customer histories, and process verified customer refunds.',
      permissions: ['orders.view', 'orders.refund', 'customers.*', 'reviews.*'],
      userCount: 4,
    },
  ];
  roleCol.insertMany(adminRoles);

  // 20. Audit Activity Logs
  const auditCol = db.collection<AuditLog>('auditLogs');
  const auditLogs: AuditLog[] = [
    {
      _id: 'log_01',
      user: 'Eleanor Vance (Admin)',
      userRole: 'SUPER_ADMIN',
      action: 'Publish Product',
      resource: 'Product: MacBook Air M4',
      details: 'Product published to live customer storefront with 50 units allocated.',
      ipAddress: '192.168.1.101',
      timestamp: new Date(now - 3600000).toISOString(),
    },
    {
      _id: 'log_02',
      user: 'Eleanor Vance (Admin)',
      userRole: 'SUPER_ADMIN',
      action: 'Status Change',
      resource: 'Order: NS-82910',
      details: 'Changed order status from PENDING to PROCESSING. Payment captured via Stripe.',
      ipAddress: '192.168.1.101',
      timestamp: new Date(now - 7200000).toISOString(),
    },
    {
      _id: 'log_03',
      user: 'Marcus Chen',
      userRole: 'CUSTOMER',
      action: 'Order Placement',
      resource: 'Order: NS-82910',
      details: 'Customer finalized atomic checkout. Total: $2,070.66.',
      ipAddress: '73.189.44.12',
      timestamp: new Date(now - 86400000).toISOString(),
    },
    {
      _id: 'log_04',
      user: 'Eleanor Vance (Admin)',
      userRole: 'SUPER_ADMIN',
      action: 'Refund Processed',
      resource: 'Order: NS-82914',
      details: 'Refund of $109.91 processed. 2 units of TEE-WHT-M returned to stock.',
      ipAddress: '192.168.1.101',
      timestamp: new Date(now - 5 * 86400000).toISOString(),
    },
  ];
  auditCol.insertMany(auditLogs);

  // 21. Webhooks
  const hookCol = db.collection<Webhook>('webhooks');
  const webhooks: Webhook[] = [
    {
      _id: 'hook_01',
      name: 'Slack Order Dispatch Channel',
      targetUrl: 'https://hooks.slack.com/services/T00/B00/X0019284',
      events: ['order.created', 'order.paid'],
      secretKey: 'whsec_920194827491029482',
      isActive: true,
      deliveryCount: 142,
      lastDeliveredAt: new Date(now - 3600000).toISOString(),
      lastStatus: '200 OK',
    },
    {
      _id: 'hook_02',
      name: 'Klaviyo Customer Sync & Abandonment',
      targetUrl: 'https://a.klaviyo.com/api/webhooks/novastore-events',
      events: ['customer.created', 'order.created', 'order.refunded'],
      secretKey: 'whsec_884920194829102834',
      isActive: true,
      deliveryCount: 388,
      lastDeliveredAt: new Date(now - 7200000).toISOString(),
      lastStatus: '200 OK',
    },
  ];
  hookCol.insertMany(webhooks);

  // 22. Store Settings
  const settingCol = db.collection<StoreSettings>('storeSettings');
  const settings: StoreSettings = {
    _id: 'setting_main',
    storeName: 'NovaStore Global Inc.',
    storeEmail: 'contact@novastore.com',
    supportPhone: '+1 (800) 555-NOVA',
    currencyCode: 'USD',
    currencySymbol: '$',
    timezone: 'America/Los_Angeles (PST)',
    orderNumberPrefix: 'NS-',
    enableGuestCheckout: true,
    taxIncludedInPrices: false,
    freeShippingThreshold: 75.0,
    maintenanceMode: false,
    socialLinks: {
      twitter: 'https://twitter.com/novastore',
      instagram: 'https://instagram.com/novastore',
      facebook: 'https://facebook.com/novastore',
      github: 'https://github.com/novastore',
    },
  };
  settingCol.insertOne(settings);

  // 23. Admin Notifications
  const notifCol = db.collection<AdminNotification>('adminNotifications');
  const notifications: AdminNotification[] = [
    {
      _id: 'notif_01',
      title: 'New High-Value Order Received',
      message: 'Marcus Chen placed order #NS-82910 for $2,070.66 (Apple MacBook Air M4).',
      type: 'order',
      read: false,
      actionUrl: '/admin?tab=orders',
      createdAt: new Date(now - 30 * 60000).toISOString(),
    },
    {
      _id: 'notif_02',
      title: 'Low Stock Threshold Warning',
      message: 'Nova Sound ANC Pro (NOVA-ANC-PRO-BLK) is at 15 units remaining.',
      type: 'stock',
      read: false,
      actionUrl: '/admin?tab=inventory',
      createdAt: new Date(now - 2 * 3600000).toISOString(),
    },
    {
      _id: 'notif_03',
      title: 'New Customer Review Pending',
      message: 'Marcus Chen submitted a 5-star review for MacBook Air M4.',
      type: 'review',
      read: true,
      actionUrl: '/admin?tab=products_reviews',
      createdAt: new Date(now - 4 * 3600000).toISOString(),
    },
    {
      _id: 'notif_04',
      title: 'Refund Successfully Settled',
      message: 'Order #NS-82914 ($109.91) refunded via Stripe. Stock restocked.',
      type: 'order',
      read: true,
      actionUrl: '/admin?tab=orders',
      createdAt: new Date(now - 8 * 3600000).toISOString(),
    },
    {
      _id: 'notif_05',
      title: 'Automated Database Backup Complete',
      message: 'Nightly MySQL 8.0 dump snapshot saved successfully with zero corruptions.',
      type: 'system',
      read: true,
      actionUrl: '/admin?tab=system_backups',
      createdAt: new Date(now - 24 * 3600000).toISOString(),
    },
  ];
  notifCol.insertMany(notifications);

  console.log('[Seed] Database initialization complete!');
}

