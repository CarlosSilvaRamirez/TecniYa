-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS postgis SCHEMA extensions;

-- Set timezone to UTC for standard operations
SET timezone = 'UTC';

-- Common function for updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. Profiles (1:1 with auth.users)
CREATE TYPE user_role AS ENUM ('client', 'technician', 'admin');

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role NOT NULL DEFAULT 'client',
  full_name TEXT NOT NULL,
  phone TEXT,
  whatsapp_phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- 2. Technicians (extension of profiles)
CREATE TYPE tech_status AS ENUM ('pending_review', 'approved', 'rejected', 'suspended');

CREATE TABLE public.technicians (
  id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  dni_encrypted TEXT,
  dni_photo_url TEXT,
  selfie_url TEXT,
  status tech_status NOT NULL DEFAULT 'pending_review',
  is_new BOOLEAN NOT NULL DEFAULT TRUE,
  base_location extensions.geography(Point, 4326),
  coverage_radius_meters INTEGER NOT NULL DEFAULT 5000,
  rating_avg NUMERIC(3,2) NOT NULL DEFAULT 0.0,
  rating_count INTEGER NOT NULL DEFAULT 0,
  weighted_rating NUMERIC(3,2) NOT NULL DEFAULT 0.0,
  jobs_completed INTEGER NOT NULL DEFAULT 0,
  payout_phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.technicians FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- Partial index for active technicians
CREATE INDEX idx_technicians_active_location ON public.technicians USING GIST (base_location) WHERE status = 'approved';

-- 3. Trades (Rubros)
CREATE TABLE public.trades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  price_range_min NUMERIC(10,2),
  price_range_max NUMERIC(10,2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.trades FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- 4. Technician Trades (N:M)
CREATE TABLE public.technician_trades (
  technician_id UUID REFERENCES public.technicians(id) ON DELETE CASCADE,
  trade_id UUID REFERENCES public.trades(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (technician_id, trade_id)
);

-- 5. Technician Schedules
CREATE TABLE public.technician_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  technician_id UUID REFERENCES public.technicians(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.technician_schedules FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- 6. Service Requests
CREATE TYPE request_status AS ENUM ('draft', 'submitted', 'matching', 'accepted', 'en_route', 'in_progress', 'completed', 'confirmed', 'paid_out', 'expired', 'cancelled', 'disputed', 'refunded', 'resolved');

CREATE TABLE public.service_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  trade_id UUID NOT NULL REFERENCES public.trades(id),
  description TEXT NOT NULL,
  photos TEXT[],
  location extensions.geography(Point, 4326) NOT NULL,
  address TEXT NOT NULL,
  urgency TEXT,
  estimated_price_min NUMERIC(10,2),
  estimated_price_max NUMERIC(10,2),
  ai_classified BOOLEAN NOT NULL DEFAULT FALSE,
  status request_status NOT NULL DEFAULT 'draft',
  current_search_radius_meters INTEGER NOT NULL DEFAULT 5000,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.service_requests FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

CREATE INDEX idx_service_requests_status ON public.service_requests(status);
CREATE INDEX idx_service_requests_location ON public.service_requests USING GIST (location);

-- 7. Request Offers
CREATE TYPE offer_status AS ENUM ('sent', 'accepted', 'rejected', 'expired');

CREATE TABLE public.request_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES public.service_requests(id) ON DELETE CASCADE,
  technician_id UUID NOT NULL REFERENCES public.technicians(id) ON DELETE CASCADE,
  round_number INTEGER NOT NULL DEFAULT 1,
  status offer_status NOT NULL DEFAULT 'sent',
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.request_offers FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- Partial unique constraint: only one accepted offer per request
CREATE UNIQUE INDEX idx_unique_accepted_offer ON public.request_offers (request_id) WHERE status = 'accepted';
CREATE INDEX idx_request_offers_expires ON public.request_offers(status, expires_at);

-- 8. Jobs
CREATE TABLE public.jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL UNIQUE REFERENCES public.service_requests(id) ON DELETE CASCADE,
  technician_id UUID NOT NULL REFERENCES public.technicians(id),
  agreed_price NUMERIC(10,2) NOT NULL,
  arrived_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ,
  result_photo_url TEXT,
  client_confirmed_at TIMESTAMPTZ,
  auto_confirm_deadline TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.jobs FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- 9. Payments
CREATE TYPE payment_status AS ENUM ('pending', 'paid', 'held', 'released', 'refunded');

CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  amount_total NUMERIC(10,2) NOT NULL,
  platform_fee NUMERIC(10,2) NOT NULL,
  technician_amount NUMERIC(10,2) NOT NULL,
  mp_preference_id TEXT,
  mp_payment_id TEXT,
  status payment_status NOT NULL DEFAULT 'pending',
  payment_method TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- 10. Payouts
CREATE TYPE payout_status AS ENUM ('pending', 'paid');

CREATE TABLE public.payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  technician_id UUID NOT NULL REFERENCES public.technicians(id),
  amount NUMERIC(10,2) NOT NULL,
  status payout_status NOT NULL DEFAULT 'pending',
  yape_reference TEXT,
  admin_marked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.payouts FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- 11. Ratings
CREATE TABLE public.ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL UNIQUE REFERENCES public.jobs(id) ON DELETE CASCADE,
  technician_id UUID NOT NULL REFERENCES public.technicians(id),
  client_id UUID NOT NULL REFERENCES public.profiles(id),
  score INTEGER NOT NULL CHECK (score BETWEEN 1 AND 5),
  comment TEXT,
  double_weight BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Function and trigger to update technician rating upon new rating
CREATE OR REPLACE FUNCTION public.update_technician_rating()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.technicians
  SET 
    rating_count = rating_count + 1,
    rating_avg = ((rating_avg * rating_count) + NEW.score) / (rating_count + 1),
    jobs_completed = jobs_completed + 1
  WHERE id = NEW.technician_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER after_rating_insert
AFTER INSERT ON public.ratings
FOR EACH ROW EXECUTE FUNCTION public.update_technician_rating();

-- 12. Disputes
CREATE TYPE dispute_status AS ENUM ('open', 'auto_resolved', 'escalated', 'resolved');

CREATE TABLE public.disputes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES public.jobs(id),
  initiator_id UUID NOT NULL REFERENCES public.profiles(id),
  dispute_type TEXT NOT NULL,
  description TEXT NOT NULL,
  status dispute_status NOT NULL DEFAULT 'open',
  auto_rule_applied TEXT,
  resolution TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.disputes FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- 13. Suspensions
CREATE TABLE public.suspensions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  technician_id UUID NOT NULL REFERENCES public.technicians(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  is_automatic BOOLEAN NOT NULL DEFAULT FALSE,
  valid_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.suspensions FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- 14. Monthly Rankings
CREATE TABLE public.monthly_rankings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  technician_id UUID NOT NULL REFERENCES public.technicians(id),
  month DATE NOT NULL,
  zone TEXT NOT NULL,
  score NUMERIC(10,2) NOT NULL,
  rank_position INTEGER NOT NULL,
  technician_of_month BOOLEAN NOT NULL DEFAULT FALSE,
  commission_discount NUMERIC(5,2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Notifications
CREATE TYPE channel_type AS ENUM ('push', 'whatsapp', 'email');
CREATE TYPE notification_status AS ENUM ('pending', 'sent', 'failed');

CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id UUID NOT NULL REFERENCES public.profiles(id),
  type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  channel channel_type NOT NULL DEFAULT 'push',
  status notification_status NOT NULL DEFAULT 'pending',
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sent_at TIMESTAMPTZ
);

-- 16. Webhook Events
CREATE TABLE public.webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source TEXT NOT NULL,
  external_id TEXT NOT NULL,
  payload JSONB NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(source, external_id)
);

-- Helper function: matching search
CREATE OR REPLACE FUNCTION public.find_nearby_technicians(
  p_request_id UUID,
  p_radius_meters INTEGER
)
RETURNS TABLE (
  technician_id UUID,
  distance_meters FLOAT
) AS $$
DECLARE
  v_request_location extensions.geography(Point, 4326);
  v_trade_id UUID;
BEGIN
  SELECT location, trade_id INTO v_request_location, v_trade_id 
  FROM public.service_requests 
  WHERE id = p_request_id;

  RETURN QUERY
  SELECT 
    t.id,
    ST_Distance(t.base_location, v_request_location) as distance
  FROM public.technicians t
  JOIN public.technician_trades tt ON t.id = tt.technician_id
  WHERE t.status = 'approved'
    AND tt.trade_id = v_trade_id
    AND ST_DWithin(t.base_location, v_request_location, p_radius_meters)
  ORDER BY distance ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RLS Policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.technicians ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.technician_trades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.technician_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.request_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suspensions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monthly_rankings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Helper to check if user is admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Basic Policies (Clients view own data)
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (public.is_admin());
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Clients can view own requests" ON public.service_requests FOR SELECT USING (auth.uid() = client_id);
CREATE POLICY "Technicians view own offers" ON public.request_offers FOR SELECT USING (auth.uid() = technician_id);
