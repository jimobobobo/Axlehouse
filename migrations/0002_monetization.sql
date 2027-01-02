CREATE TABLE IF NOT EXISTS seller_click_daily (
  day date NOT NULL,
  product_id text NOT NULL,
  offer_id text NOT NULL,
  program_id text NOT NULL DEFAULT '',
  seller_host text NOT NULL,
  placement text NOT NULL,
  is_affiliate boolean NOT NULL,
  clicks integer NOT NULL DEFAULT 0,
  PRIMARY KEY (day, product_id, offer_id, program_id, seller_host, placement, is_affiliate)
);

CREATE TABLE IF NOT EXISTS partner_leads (
  id text PRIMARY KEY,
  shop_name text NOT NULL,
  contact_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL DEFAULT '',
  region text NOT NULL DEFAULT '',
  vehicles text NOT NULL DEFAULT '',
  message text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS billing_accounts (
  user_id text PRIMARY KEY,
  stripe_customer_id text UNIQUE,
  stripe_subscription_id text UNIQUE,
  stripe_price_id text,
  status text NOT NULL DEFAULT 'none',
  current_period_end timestamptz,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  past_due_since timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS stripe_events (
  event_id text PRIMARY KEY,
  event_type text NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now()
);
