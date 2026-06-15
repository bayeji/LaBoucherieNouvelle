-- Supabase PostgreSQL Schema for Boucherie Nouvelle Standalone MVP

-- Clean up existing tables (for development reset)
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS whatsapp_messages CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;
DROP TYPE IF EXISTS user_role CASCADE;

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Define custom User Roles
CREATE TYPE user_role AS ENUM ('ADMIN', 'STAFF', 'CLIENT');

-- 1. Profiles / Users Table
CREATE TABLE profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone VARCHAR(20) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE,
    name VARCHAR(255) NOT NULL,
    role user_role NOT NULL DEFAULT 'CLIENT',
    password_hash VARCHAR(255), -- Encrypted password for phone/password login
    
    -- WhatsApp & Smart Profile Analytics
    preferred_products TEXT[] DEFAULT '{}',
    estimated_frequency VARCHAR(50) DEFAULT 'Occasionnel', -- e.g. Hebdomadaire, Mensuel, Occasionnel
    last_contact_date TIMESTAMP WITH TIME ZONE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexing phone number for high-performance lookup
CREATE INDEX idx_profiles_phone ON profiles(phone);

-- 2. Product Categories
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Products Catalog
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price_per_kg INTEGER, -- Price in XOF
    price_per_unit INTEGER, -- Price in XOF
    image_url VARCHAR(500),
    availability VARCHAR(50) NOT NULL DEFAULT 'AVAILABLE', -- AVAILABLE, OUT_OF_STOCK, LIMITED_STOCK
    is_promoted BOOLEAN NOT NULL DEFAULT FALSE,
    original_price INTEGER, -- Original price if on promotion, in XOF
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Orders Table
-- Supports both registered client orders and guest checkout
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    
    -- Guest/Client Information
    customer_name VARCHAR(255) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    
    -- Order details
    status VARCHAR(50) NOT NULL DEFAULT 'RECEIVED', -- DRAFT (WhatsApp parser), RECEIVED, PREPARING, READY, DELIVERED, CANCELLED
    pickup_slot VARCHAR(100) NOT NULL, -- Format: "2026-06-16 10:00-11:00"
    payment_method VARCHAR(50) NOT NULL DEFAULT 'CASH', -- WAVE, ORANGE_MONEY, CASH
    payment_status VARCHAR(50) NOT NULL DEFAULT 'PENDING', -- PENDING, PAID, FAILED
    
    -- Financials (all in XOF)
    total_amount INTEGER NOT NULL DEFAULT 0,
    tva_amount INTEGER NOT NULL DEFAULT 0, -- Hardcoded 18% equivalent calculated in backend
    
    -- Sync details
    imported_from VARCHAR(50) NOT NULL DEFAULT 'app', -- app, whatsapp
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_orders_customer_phone ON orders(customer_phone);
CREATE INDEX idx_orders_status ON orders(status);

-- 5. Order Line Items
CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE NOT NULL,
    product_id UUID REFERENCES products(id) ON DELETE RESTRICT NOT NULL,
    quantity NUMERIC(6,3) NOT NULL, -- e.g. 1.500 kg
    unit VARCHAR(10) NOT NULL DEFAULT 'KG', -- KG, UNIT
    price_at_order INTEGER NOT NULL -- Price per unit or per kg at booking time (in XOF)
);

-- 6. Payments Log
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
    transaction_ref VARCHAR(255) UNIQUE,
    provider VARCHAR(50) NOT NULL, -- WAVE, ORANGE_MONEY
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING', -- PENDING, SUCCESS, FAILED
    amount INTEGER NOT NULL,
    payload JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. WhatsApp Message logs
-- Used for logging raw events from WhatsApp Business API for AI parsing
CREATE TABLE whatsapp_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone VARCHAR(20) NOT NULL,
    message_content TEXT NOT NULL,
    is_incoming BOOLEAN NOT NULL DEFAULT TRUE,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_whatsapp_messages_phone ON whatsapp_messages(phone);

-- 8. Trigger to Automatically Update Smart Client Profiles on Order Change
-- Recalculates preferred products, frequency, and last contact date
CREATE OR REPLACE FUNCTION update_client_stats_on_order() 
RETURNS TRIGGER AS $$
DECLARE
    client_profile_id UUID;
    total_orders INTEGER;
    pref_products TEXT[];
    freq VARCHAR(50);
    last_contact TIMESTAMP WITH TIME ZONE;
BEGIN
    -- Resolve client profile ID
    IF NEW.client_id IS NOT NULL THEN
        client_profile_id := NEW.client_id;
    ELSE
        SELECT id INTO client_profile_id FROM profiles WHERE phone = NEW.customer_phone LIMIT 1;
    END IF;

    -- If profile exists, recalculate stats
    IF client_profile_id IS NOT NULL THEN
        -- Get total orders count
        SELECT COUNT(*) INTO total_orders FROM orders WHERE customer_phone = NEW.customer_phone;
        
        -- Get last contact date (latest order or WhatsApp message)
        SELECT MAX(date_col) INTO last_contact
        FROM (
            SELECT MAX(created_at) as date_col FROM orders WHERE customer_phone = NEW.customer_phone
            UNION
            SELECT MAX(timestamp) as date_col FROM whatsapp_messages WHERE phone = NEW.customer_phone
        ) sub;

        -- Extract top 3 preferred products
        SELECT ARRAY_AGG(name) INTO pref_products
        FROM (
            SELECT p.name, SUM(oi.quantity) as total_qty
            FROM order_items oi
            JOIN products p ON oi.product_id = p.id
            JOIN orders o ON oi.order_id = o.id
            WHERE o.customer_phone = NEW.customer_phone
            GROUP BY p.name
            ORDER BY total_qty DESC
            LIMIT 3
        ) sub_p;

        -- Determine frequency
        IF total_orders > 10 THEN
            freq := 'Hebdomadaire';
        ELSIF total_orders > 3 THEN
            freq := 'Mensuel';
        ELSE
            freq := 'Occasionnel';
        END IF;

        -- Update the profile table
        UPDATE profiles 
        SET preferred_products = COALESCE(pref_products, '{}'::text[]),
            estimated_frequency = freq,
            last_contact_date = last_contact,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = client_profile_id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_update_client_stats
AFTER INSERT OR UPDATE OF status ON orders
FOR EACH ROW
EXECUTE FUNCTION update_client_stats_on_order();

-- 9. Initial Seed Data Helper function
CREATE OR REPLACE FUNCTION seed_initial_catalog() 
RETURNS VOID AS $$
DECLARE
    cat_boeuf_id UUID := uuid_generate_v4();
    cat_agneau_id UUID := uuid_generate_v4();
    cat_volaille_id UUID := uuid_generate_v4();
BEGIN
    -- Insert categories
    INSERT INTO categories (id, name, slug, display_order) VALUES
    (cat_boeuf_id, 'Bœuf', 'boeuf', 1),
    (cat_agneau_id, 'Agneau', 'agneau', 2),
    (cat_volaille_id, 'Volaille', 'volaille', 3);

    -- Insert products
    INSERT INTO products (name, category_id, description, price_per_kg, price_per_unit, availability, is_promoted) VALUES
    ('Filet de bœuf', cat_boeuf_id, 'Filet de bœuf tendre et savoureux, idéal pour grillades.', 8500, NULL, 'AVAILABLE', TRUE),
    ('Côte de bœuf', cat_boeuf_id, 'Côte de bœuf généreuse découpée à la boucherie.', 7500, NULL, 'AVAILABLE', FALSE),
    ('Gigot d''agneau', cat_agneau_id, 'Gigot d''agneau local pour vos plats mijotés ou rôtis.', 9500, NULL, 'AVAILABLE', FALSE),
    ('Côtelettes d''agneau', cat_agneau_id, 'Côtelettes tendres fraîches du jour.', 8800, NULL, 'LIMITED_STOCK', TRUE),
    ('Poulet entier', cat_volaille_id, 'Poulet frais nettoyé prêt à cuire.', NULL, 3500, 'AVAILABLE', FALSE);
END;
$$ LANGUAGE plpgsql;
