-- =====================================================================
-- NovaStore Enterprise E-Commerce Platform - MySQL 8.0 Database Schema
-- Character set: utf8mb4, Collation: utf8mb4_unicode_ci, Engine: InnoDB
-- =====================================================================

CREATE DATABASE IF NOT EXISTS `novastore_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `novastore_db`;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `email` VARCHAR(255) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `role` ENUM('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'STAFF', 'CUSTOMER') NOT NULL DEFAULT 'CUSTOMER',
  `permissions` JSON NULL,
  `avatar` VARCHAR(512) NULL,
  `phone` VARCHAR(64) NULL,
  `addresses` JSON NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_users_role` (`role`),
  INDEX `idx_users_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Categories Table
CREATE TABLE IF NOT EXISTS `categories` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL UNIQUE,
  `description` TEXT NULL,
  `image` VARCHAR(512) NULL,
  `parent_id` VARCHAR(64) NULL,
  `featured` BOOLEAN NOT NULL DEFAULT FALSE,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_categories_slug` (`slug`),
  INDEX `idx_categories_featured` (`featured`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Brands Table
CREATE TABLE IF NOT EXISTS `brands` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL UNIQUE,
  `description` TEXT NULL,
  `logo` VARCHAR(512) NULL,
  `website` VARCHAR(512) NULL,
  `featured` BOOLEAN NOT NULL DEFAULT FALSE,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_brands_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Attributes Table
CREATE TABLE IF NOT EXISTS `attributes` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL UNIQUE,
  `type` VARCHAR(64) NOT NULL DEFAULT 'select',
  `values` JSON NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Products Table
CREATE TABLE IF NOT EXISTS `products` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL UNIQUE,
  `type` ENUM('simple', 'variable', 'grouped', 'external', 'virtual', 'downloadable', 'subscription') NOT NULL DEFAULT 'simple',
  `is_virtual` BOOLEAN NOT NULL DEFAULT FALSE,
  `is_downloadable` BOOLEAN NOT NULL DEFAULT FALSE,
  `sku` VARCHAR(128) NOT NULL UNIQUE,
  `barcode` VARCHAR(128) NULL,
  `gtin` VARCHAR(128) NULL,
  `upc` VARCHAR(128) NULL,
  `short_description` TEXT NULL,
  `description` LONGTEXT NULL,
  `brand` VARCHAR(255) NULL,
  `category` VARCHAR(255) NULL,
  `categories` JSON NULL,
  `tags` JSON NULL,
  `regular_price` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `sale_price` DECIMAL(12, 2) NULL,
  `cost_price` DECIMAL(12, 2) NULL,
  `msrp` DECIMAL(12, 2) NULL,
  `sale_start_date` VARCHAR(64) NULL,
  `sale_end_date` VARCHAR(64) NULL,
  `taxable` BOOLEAN NOT NULL DEFAULT TRUE,
  `tax_class` VARCHAR(64) NOT NULL DEFAULT 'standard',
  `inventory` JSON NOT NULL,
  `images` JSON NOT NULL,
  `video_url` VARCHAR(512) NULL,
  `attributes` JSON NULL,
  `specifications` JSON NULL,
  `specifications_grouped` JSON NULL,
  `faqs` JSON NULL,
  `shipping` JSON NULL,
  `seo` JSON NULL,
  `is_featured` BOOLEAN NOT NULL DEFAULT FALSE,
  `status` ENUM('DRAFT', 'PUBLISHED', 'SCHEDULED', 'ARCHIVED') NOT NULL DEFAULT 'PUBLISHED',
  `visibility` ENUM('visible', 'catalog', 'search', 'hidden') NOT NULL DEFAULT 'visible',
  `scheduled_publish_date` VARCHAR(64) NULL,
  `external_product` JSON NULL,
  `downloadable_product` JSON NULL,
  `linked_products` JSON NULL,
  `badges` JSON NULL,
  `subscription` JSON NULL,
  `quantity_rules` JSON NULL,
  `preorder` JSON NULL,
  `warranty` JSON NULL,
  `customizations` JSON NULL,
  `activity_logs` JSON NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_products_slug` (`slug`),
  INDEX `idx_products_sku` (`sku`),
  INDEX `idx_products_status` (`status`),
  INDEX `idx_products_category` (`category`),
  INDEX `idx_products_brand` (`brand`),
  INDEX `idx_products_featured` (`is_featured`),
  INDEX `idx_products_regular_price` (`regular_price`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Product Variants Table
CREATE TABLE IF NOT EXISTS `product_variants` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `product_id` VARCHAR(64) NOT NULL,
  `sku` VARCHAR(128) NOT NULL UNIQUE,
  `title` VARCHAR(255) NOT NULL,
  `price` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `sale_price` DECIMAL(12, 2) NULL,
  `cost_price` DECIMAL(12, 2) NULL,
  `stock` INT NOT NULL DEFAULT 0,
  `barcode` VARCHAR(128) NULL,
  `weight` DECIMAL(8, 2) NULL,
  `dimensions` JSON NULL,
  `attributes` JSON NOT NULL,
  `image` VARCHAR(512) NULL,
  `enabled` BOOLEAN NOT NULL DEFAULT TRUE,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_variants_product_id` (`product_id`),
  INDEX `idx_variants_sku` (`sku`),
  CONSTRAINT `fk_variants_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Orders Table
CREATE TABLE IF NOT EXISTS `orders` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `order_number` VARCHAR(64) NOT NULL UNIQUE,
  `user_id` VARCHAR(64) NULL,
  `customer` JSON NOT NULL,
  `items` JSON NOT NULL,
  `subtotal` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `discount` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `shipping_cost` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `tax` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `total` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `currency` VARCHAR(8) NOT NULL DEFAULT 'USD',
  `status` ENUM('PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED', 'RETURNED') NOT NULL DEFAULT 'PENDING',
  `payment_status` ENUM('PENDING', 'PAID', 'FAILED', 'REFUNDED') NOT NULL DEFAULT 'PENDING',
  `shipping_status` ENUM('UNFULFILLED', 'PROCESSING', 'SHIPPED', 'DELIVERED') NOT NULL DEFAULT 'UNFULFILLED',
  `payment_method` VARCHAR(64) NOT NULL,
  `shipping_method` VARCHAR(128) NOT NULL,
  `shipping_address` JSON NOT NULL,
  `billing_address` JSON NOT NULL,
  `timeline` JSON NULL,
  `notes` JSON NULL,
  `tracking_number` VARCHAR(128) NULL,
  `coupon_code` VARCHAR(64) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_orders_user_id` (`user_id`),
  INDEX `idx_orders_order_number` (`order_number`),
  INDEX `idx_orders_status` (`status`),
  INDEX `idx_orders_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Reviews Table
CREATE TABLE IF NOT EXISTS `reviews` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `product_id` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(64) NOT NULL,
  `user_name` VARCHAR(255) NOT NULL,
  `user_email` VARCHAR(255) NOT NULL,
  `rating` INT NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `comment` TEXT NOT NULL,
  `verified_purchase` BOOLEAN NOT NULL DEFAULT FALSE,
  `status` ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'approved',
  `helpful_votes` INT NOT NULL DEFAULT 0,
  `images` JSON NULL,
  `admin_reply` JSON NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_reviews_product_id` (`product_id`),
  INDEX `idx_reviews_user_id` (`user_id`),
  INDEX `idx_reviews_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Inventory Transactions Table
CREATE TABLE IF NOT EXISTS `inventory_transactions` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `product_id` VARCHAR(64) NOT NULL,
  `variant_id` VARCHAR(64) NULL,
  `type` ENUM('ORDER_PURCHASE', 'RESTOCK', 'MANUAL_ADJUSTMENT', 'RETURN', 'DAMAGE', 'RESERVATION') NOT NULL,
  `quantity` INT NOT NULL,
  `previous_stock` INT NOT NULL,
  `new_stock` INT NOT NULL,
  `reference_id` VARCHAR(128) NULL,
  `reason` VARCHAR(255) NULL,
  `performed_by` VARCHAR(255) NOT NULL DEFAULT 'System',
  `notes` TEXT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_inventory_product_id` (`product_id`),
  INDEX `idx_inventory_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Coupons Table
CREATE TABLE IF NOT EXISTS `coupons` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `code` VARCHAR(64) NOT NULL UNIQUE,
  `description` VARCHAR(255) NULL,
  `discount_type` ENUM('PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING') NOT NULL,
  `discount_value` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `min_order_amount` DECIMAL(12, 2) NULL,
  `max_discount_amount` DECIMAL(12, 2) NULL,
  `usage_limit` INT NULL,
  `usage_count` INT NOT NULL DEFAULT 0,
  `valid_from` VARCHAR(64) NOT NULL,
  `valid_to` VARCHAR(64) NOT NULL,
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `allowed_categories` JSON NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_coupons_code` (`code`),
  INDEX `idx_coupons_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Customer Groups Table
CREATE TABLE IF NOT EXISTS `customer_groups` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL UNIQUE,
  `discount_percentage` DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
  `description` VARCHAR(255) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Campaigns Table
CREATE TABLE IF NOT EXISTS `campaigns` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `discount_value` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `status` ENUM('draft', 'active', 'paused', 'ended') NOT NULL DEFAULT 'active',
  `banner_text` VARCHAR(512) NULL,
  `start_date` VARCHAR(64) NULL,
  `end_date` VARCHAR(64) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Shipping Zones Table
CREATE TABLE IF NOT EXISTS `shipping_zones` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `countries` JSON NOT NULL,
  `rates` JSON NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. Shipping Methods Table
CREATE TABLE IF NOT EXISTS `shipping_methods` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `carrier` VARCHAR(128) NOT NULL,
  `cost` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `min_order_free` DECIMAL(12, 2) NULL,
  `estimated_days` VARCHAR(64) NOT NULL,
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. Payment Transactions Table
CREATE TABLE IF NOT EXISTS `payment_transactions` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `order_id` VARCHAR(64) NOT NULL,
  `amount` DECIMAL(12, 2) NOT NULL,
  `currency` VARCHAR(8) NOT NULL DEFAULT 'USD',
  `gateway` VARCHAR(64) NOT NULL,
  `status` ENUM('PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED') NOT NULL,
  `reference_id` VARCHAR(128) NULL,
  `metadata` JSON NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_payments_order_id` (`order_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. Tax Rates Table
CREATE TABLE IF NOT EXISTS `tax_rates` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `country` VARCHAR(64) NOT NULL DEFAULT 'United States',
  `state` VARCHAR(64) NULL,
  `rate_percent` DECIMAL(5, 2) NOT NULL,
  `tax_class` VARCHAR(64) NOT NULL DEFAULT 'standard',
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 17. CMS Pages Table
CREATE TABLE IF NOT EXISTS `pages` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL UNIQUE,
  `content` LONGTEXT NULL,
  `status` ENUM('draft', 'published') NOT NULL DEFAULT 'published',
  `seo` JSON NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_pages_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 18. Blog Posts Table
CREATE TABLE IF NOT EXISTS `blog_posts` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL UNIQUE,
  `cover_image` VARCHAR(512) NULL,
  `excerpt` TEXT NULL,
  `content` LONGTEXT NULL,
  `author` VARCHAR(255) NOT NULL DEFAULT 'Editorial Team',
  `category` VARCHAR(128) NOT NULL DEFAULT 'Updates',
  `read_time` VARCHAR(64) NOT NULL DEFAULT '3 min read',
  `status` ENUM('draft', 'published') NOT NULL DEFAULT 'published',
  `tags` JSON NULL,
  `published_at` VARCHAR(64) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 19. Media Items Table
CREATE TABLE IF NOT EXISTS `media_items` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `filename` VARCHAR(255) NOT NULL,
  `url` VARCHAR(512) NOT NULL,
  `mime_type` VARCHAR(64) NOT NULL DEFAULT 'image/jpeg',
  `size_bytes` INT NOT NULL DEFAULT 0,
  `alt_text` VARCHAR(255) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 20. Admin Roles Table
CREATE TABLE IF NOT EXISTS `admin_roles` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `name` VARCHAR(128) NOT NULL,
  `description` VARCHAR(255) NULL,
  `permissions` JSON NOT NULL,
  `is_system` BOOLEAN NOT NULL DEFAULT FALSE,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 21. Audit Logs Table
CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `user_id` VARCHAR(64) NOT NULL,
  `user_name` VARCHAR(255) NOT NULL,
  `user_role` VARCHAR(64) NOT NULL,
  `action` VARCHAR(255) NOT NULL,
  `target_type` VARCHAR(64) NOT NULL,
  `target_id` VARCHAR(64) NULL,
  `details` JSON NULL,
  `ip_address` VARCHAR(64) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_audit_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 22. Webhooks Table
CREATE TABLE IF NOT EXISTS `webhooks` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `url` VARCHAR(512) NOT NULL,
  `events` JSON NOT NULL,
  `secret` VARCHAR(128) NOT NULL,
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `last_triggered_at` VARCHAR(64) NULL,
  `failure_count` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 23. Store Settings Table
CREATE TABLE IF NOT EXISTS `store_settings` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `store_name` VARCHAR(255) NOT NULL DEFAULT 'NovaStore Global',
  `contact_email` VARCHAR(255) NOT NULL DEFAULT 'support@novastore.com',
  `currency` VARCHAR(8) NOT NULL DEFAULT 'USD',
  `timezone` VARCHAR(64) NOT NULL DEFAULT 'America/Los_Angeles',
  `tax_inclusive_pricing` BOOLEAN NOT NULL DEFAULT FALSE,
  `inventory_low_stock_threshold` INT NOT NULL DEFAULT 5,
  `enable_reviews` BOOLEAN NOT NULL DEFAULT TRUE,
  `maintenance_mode` BOOLEAN NOT NULL DEFAULT FALSE,
  `logo_url` VARCHAR(512) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 24. Admin Notifications Table
CREATE TABLE IF NOT EXISTS `admin_notifications` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `message` TEXT NOT NULL,
  `type` ENUM('info', 'success', 'warning', 'error') NOT NULL DEFAULT 'info',
  `read` BOOLEAN NOT NULL DEFAULT FALSE,
  `link` VARCHAR(255) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 25. Wishlists Table
CREATE TABLE IF NOT EXISTS `wishlists` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `user_id` VARCHAR(64) NOT NULL UNIQUE,
  `product_ids` JSON NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_wishlists_user_id` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 26. Homepage Layouts Table
CREATE TABLE IF NOT EXISTS `homepage_layouts` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `sections` JSON NOT NULL,
  `updated_by` VARCHAR(255) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 27. Homepage Versions Table
CREATE TABLE IF NOT EXISTS `homepage_versions` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `layout_id` VARCHAR(64) NOT NULL,
  `version_number` INT NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `description` VARCHAR(255) NULL,
  `sections` JSON NOT NULL,
  `author` VARCHAR(255) NOT NULL DEFAULT 'Admin',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_homepage_layout_id` (`layout_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
