-- Supabase Schema for Telegram Auto Order Bot

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE public.users (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    chat_id BIGINT UNIQUE NOT NULL,
    username VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.products (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    price INTEGER NOT NULL,
    category VARCHAR(255),
    description TEXT,
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.orders (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES public.users(id),
    product_id UUID REFERENCES public.products(id),
    invoice_id VARCHAR(255) UNIQUE NOT NULL,
    amount INTEGER NOT NULL,
    status VARCHAR(50) DEFAULT 'PENDING', -- PENDING, PAID, CANCELED
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.accounts (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    product_id UUID REFERENCES public.products(id),
    email VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    status VARCHAR(50) DEFAULT 'AVAILABLE', -- AVAILABLE, USED
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.payments (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    order_id UUID REFERENCES public.orders(id),
    payment_url TEXT,
    payment_status VARCHAR(50) DEFAULT 'UNPAID', -- UNPAID, PAID, EXPIRED
    paid_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RPC for safely retrieving and marking an account as used
-- To avoid race conditions, we use row-level locking (FOR UPDATE)
CREATE OR REPLACE FUNCTION get_and_mark_account_used(p_product_id UUID)
RETURNS TABLE (
    account_id UUID,
    account_email VARCHAR,
    account_password VARCHAR
) 
LANGUAGE plpgsql
AS $$
DECLARE
    selected_account_id UUID;
BEGIN
    -- Find one available account and lock it
    SELECT id INTO selected_account_id
    FROM public.accounts
    WHERE product_id = p_product_id AND status = 'AVAILABLE'
    LIMIT 1
    FOR UPDATE SKIP LOCKED;

    IF selected_account_id IS NOT NULL THEN
        -- Mark as used and return the account details
        RETURN QUERY
        UPDATE public.accounts
        SET status = 'USED'
        WHERE id = selected_account_id
        RETURNING id, email, password;
    END IF;
    
    -- If no account found, return empty
    RETURN;
END;
$$;
