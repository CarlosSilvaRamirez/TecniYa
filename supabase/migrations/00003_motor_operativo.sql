-- =============================================================================
-- 00003 — Motor operativo de Yasta
--
-- Cierra la Fase 1 del roadmap sin depender de Edge Functions externas:
--   * Matching por rondas con ampliación de radio.
--   * Aceptación de oferta atómica (sin carreras entre técnicos).
--   * Máquina de estados validada en la base de datos.
--   * Pagos con retención (escrow) y liquidaciones semanales.
--   * Notificaciones in-app (sin WhatsApp; ver [[Roadmap]] Fase 2).
--
-- Todas las funciones son SECURITY DEFINER con search_path fijo y validan
-- `auth.uid()` por dentro, así que la app nunca necesita `service_role`.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Ajustes de esquema
-- -----------------------------------------------------------------------------

-- `digest()` para el hash del DNI. En Supabase suele venir instalada.
CREATE EXTENSION IF NOT EXISTS pgcrypto SCHEMA extensions;

-- Datos de presentación y disponibilidad del técnico.
-- `dni` queda en claro porque la verificación es manual y el revisor tiene que
-- contrastarlo contra la foto del documento; la tabla solo la leen el propio
-- técnico y los administradores (RLS de 00002). `dni_hash` sirve para detectar
-- que un mismo documento no se registre dos veces.
ALTER TABLE public.technicians
  ADD COLUMN IF NOT EXISTS bio               TEXT,
  ADD COLUMN IF NOT EXISTS dni               TEXT,
  ADD COLUMN IF NOT EXISTS dni_hash          TEXT,
  ADD COLUMN IF NOT EXISTS years_experience  INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_available      BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS onboarding_done   BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS rejection_reason  TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_technicians_dni_hash
  ON public.technicians (dni_hash) WHERE dni_hash IS NOT NULL;

-- El técnico propone su precio al aceptar; el cliente paga exactamente eso.
ALTER TABLE public.request_offers
  ADD COLUMN IF NOT EXISTS proposed_price NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS responded_at   TIMESTAMPTZ;

ALTER TABLE public.service_requests
  ADD COLUMN IF NOT EXISTS cancel_reason  TEXT,
  ADD COLUMN IF NOT EXISTS matching_round INTEGER NOT NULL DEFAULT 0;

-- Un pago se agrupa en una liquidación semanal.
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS payout_id UUID REFERENCES public.payouts(id) ON DELETE SET NULL;

ALTER TABLE public.payouts
  ADD COLUMN IF NOT EXISTS period_start DATE,
  ADD COLUMN IF NOT EXISTS period_end   DATE,
  ADD COLUMN IF NOT EXISTS jobs_count   INTEGER NOT NULL DEFAULT 0;

-- Centro de notificaciones in-app: hace falta saber qué ya se leyó.
ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_notifications_recipient
  ON public.notifications (recipient_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_offers_technician_status
  ON public.request_offers (technician_id, status);

CREATE INDEX IF NOT EXISTS idx_payments_payout
  ON public.payments (status, payout_id);

-- -----------------------------------------------------------------------------
-- 2. Parámetros de negocio (espejo de packages/shared/src/constants.ts)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.yasta_param(p_clave TEXT)
RETURNS NUMERIC
LANGUAGE sql IMMUTABLE
AS $$
  SELECT CASE p_clave
    WHEN 'platform_fee_rate'    THEN 0.15
    WHEN 'radio_inicial'        THEN 5000
    WHEN 'radio_incremento'     THEN 5000
    WHEN 'radio_maximo'         THEN 20000
    WHEN 'oferta_ttl_segundos'  THEN 300
    WHEN 'auto_confirm_horas'   THEN 24
    WHEN 'max_tecnicos_ronda'   THEN 12
    WHEN 'precio_maximo'        THEN 5000
  END;
$$;

-- -----------------------------------------------------------------------------
-- 3. Notificaciones internas
-- -----------------------------------------------------------------------------

-- El canal se queda en 'push' porque el enum channel_type no incluye 'in_app'
-- y añadir un valor obligaría a partir la migración en dos. La app las lee
-- directamente de la tabla, así que el canal es meramente informativo.
CREATE OR REPLACE FUNCTION public.notificar(
  p_recipient_id UUID,
  p_type         TEXT,
  p_payload      JSONB DEFAULT '{}'::jsonb
)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF p_recipient_id IS NULL THEN RETURN; END IF;

  INSERT INTO public.notifications (recipient_id, type, payload, channel, status, sent_at)
  VALUES (p_recipient_id, p_type, COALESCE(p_payload, '{}'::jsonb), 'push', 'sent', NOW());
END;
$$;

CREATE OR REPLACE FUNCTION public.marcar_notificaciones_leidas(p_ids UUID[] DEFAULT NULL)
RETURNS INTEGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_total INTEGER;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sin sesión.'; END IF;

  UPDATE public.notifications
  SET read_at = NOW()
  WHERE recipient_id = auth.uid()
    AND read_at IS NULL
    AND (p_ids IS NULL OR id = ANY(p_ids));

  GET DIAGNOSTICS v_total = ROW_COUNT;
  RETURN v_total;
END;
$$;

-- -----------------------------------------------------------------------------
-- 4. Matching por rondas
-- -----------------------------------------------------------------------------

-- Candidatos de una ronda: rubro correcto, aprobados, disponibles, sin suspensión
-- vigente, dentro del radio y que todavía no hayan recibido oferta.
CREATE OR REPLACE FUNCTION public.candidatos_para_solicitud(
  p_request_id     UUID,
  p_radius_meters  INTEGER
)
RETURNS TABLE (technician_id UUID, distance_meters FLOAT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions
AS $$
DECLARE
  v_location extensions.geography(Point, 4326);
  v_trade_id UUID;
BEGIN
  SELECT location, trade_id INTO v_location, v_trade_id
  FROM public.service_requests WHERE id = p_request_id;

  RETURN QUERY
  SELECT t.id, ST_Distance(t.base_location, v_location) AS distancia
  FROM public.technicians t
  JOIN public.technician_trades tt ON tt.technician_id = t.id
  WHERE t.status = 'approved'
    AND t.is_available
    AND t.base_location IS NOT NULL
    AND tt.trade_id = v_trade_id
    AND ST_DWithin(t.base_location, v_location, p_radius_meters)
    -- Respeta también el radio de cobertura declarado por el técnico.
    AND ST_DWithin(t.base_location, v_location, t.coverage_radius_meters)
    AND NOT EXISTS (
      SELECT 1 FROM public.request_offers o
      WHERE o.request_id = p_request_id AND o.technician_id = t.id
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.suspensions s
      WHERE s.technician_id = t.id
        AND (s.valid_until IS NULL OR s.valid_until > NOW())
    )
  -- Primero la reputación, luego la cercanía. Los técnicos nuevos entran con
  -- una nota base de 4.0 para que el arranque en frío no los deje fuera.
  ORDER BY (CASE WHEN t.rating_count = 0 THEN 4.0 ELSE t.weighted_rating END) DESC,
           distancia ASC
  LIMIT public.yasta_param('max_tecnicos_ronda')::INTEGER;
END;
$$;

-- Lanza una ronda de ofertas. Devuelve cuántas se crearon.
-- Si ya se agotó el radio máximo sin ofertas vivas, expira la solicitud.
CREATE OR REPLACE FUNCTION public.ejecutar_ronda_matching(p_request_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions
AS $$
DECLARE
  v_req      public.service_requests%ROWTYPE;
  v_radio    INTEGER;
  v_ronda    INTEGER;
  v_creadas  INTEGER := 0;
  v_expira   TIMESTAMPTZ;
  v_trade    TEXT;
  v_cand     RECORD;
BEGIN
  SELECT * INTO v_req FROM public.service_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND OR v_req.status NOT IN ('submitted', 'matching') THEN
    RETURN 0;
  END IF;

  v_ronda := v_req.matching_round + 1;
  v_radio := CASE
    WHEN v_ronda = 1 THEN public.yasta_param('radio_inicial')::INTEGER
    ELSE LEAST(
      v_req.current_search_radius_meters + public.yasta_param('radio_incremento')::INTEGER,
      public.yasta_param('radio_maximo')::INTEGER
    )
  END;

  v_expira := NOW() + (public.yasta_param('oferta_ttl_segundos') || ' seconds')::INTERVAL;
  SELECT name INTO v_trade FROM public.trades WHERE id = v_req.trade_id;

  FOR v_cand IN SELECT * FROM public.candidatos_para_solicitud(p_request_id, v_radio) LOOP
    INSERT INTO public.request_offers (request_id, technician_id, round_number, status, expires_at)
    VALUES (p_request_id, v_cand.technician_id, v_ronda, 'sent', v_expira);

    PERFORM public.notificar(v_cand.technician_id, 'oferta_recibida', jsonb_build_object(
      'request_id', p_request_id,
      'trade',      v_trade,
      'address',    v_req.address,
      'distancia',  ROUND(v_cand.distance_meters)
    ));
    v_creadas := v_creadas + 1;
  END LOOP;

  UPDATE public.service_requests
  SET status                        = 'matching',
      matching_round                = v_ronda,
      current_search_radius_meters  = v_radio
  WHERE id = p_request_id;

  -- Sin candidatos nuevos, sin ofertas vivas y con el radio agotado: se acabó.
  IF v_creadas = 0
     AND v_radio >= public.yasta_param('radio_maximo')::INTEGER
     AND NOT EXISTS (
       SELECT 1 FROM public.request_offers
       WHERE request_id = p_request_id AND status = 'sent' AND expires_at > NOW()
     )
  THEN
    UPDATE public.service_requests SET status = 'expired' WHERE id = p_request_id;
    PERFORM public.notificar(v_req.client_id, 'solicitud_expirada', jsonb_build_object(
      'request_id', p_request_id, 'trade', v_trade
    ));
  END IF;

  RETURN v_creadas;
END;
$$;

-- -----------------------------------------------------------------------------
-- 5. Alta de solicitud (cliente)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.crear_solicitud(
  p_trade_id    UUID,
  p_description TEXT,
  p_address     TEXT,
  p_lat         DOUBLE PRECISION,
  p_lng         DOUBLE PRECISION,
  p_urgency     TEXT DEFAULT 'normal'
)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions
AS $$
DECLARE
  v_id    UUID;
  v_trade public.trades%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sin sesión.'; END IF;

  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'client') THEN
    RAISE EXCEPTION 'Solo un cliente puede crear solicitudes.';
  END IF;

  IF LENGTH(TRIM(COALESCE(p_description, ''))) < 10 THEN
    RAISE EXCEPTION 'Describe el problema con al menos 10 caracteres.';
  END IF;
  IF LENGTH(TRIM(COALESCE(p_address, ''))) < 5 THEN
    RAISE EXCEPTION 'Indica una dirección de referencia válida.';
  END IF;
  IF p_lat IS NULL OR p_lng IS NULL OR ABS(p_lat) > 90 OR ABS(p_lng) > 180 THEN
    RAISE EXCEPTION 'La ubicación no es válida.';
  END IF;

  SELECT * INTO v_trade FROM public.trades WHERE id = p_trade_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'El rubro seleccionado no existe.'; END IF;

  -- Una solicitud viva a la vez evita duplicados accidentales por doble envío.
  IF EXISTS (
    SELECT 1 FROM public.service_requests
    WHERE client_id = auth.uid()
      AND status IN ('submitted', 'matching', 'accepted', 'en_route', 'in_progress')
      AND trade_id = p_trade_id
      AND created_at > NOW() - INTERVAL '10 minutes'
  ) THEN
    RAISE EXCEPTION 'Ya tienes una solicitud activa de este rubro.';
  END IF;

  INSERT INTO public.service_requests (
    client_id, trade_id, description, address, location, urgency,
    estimated_price_min, estimated_price_max, status, current_search_radius_meters
  ) VALUES (
    auth.uid(), p_trade_id, TRIM(p_description), TRIM(p_address),
    ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::extensions.geography,
    COALESCE(NULLIF(TRIM(p_urgency), ''), 'normal'),
    v_trade.price_range_min, v_trade.price_range_max,
    'submitted', public.yasta_param('radio_inicial')::INTEGER
  )
  RETURNING id INTO v_id;

  PERFORM public.ejecutar_ronda_matching(v_id);
  RETURN v_id;
END;
$$;

-- -----------------------------------------------------------------------------
-- 6. Aceptación de oferta (técnico) — atómica
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.aceptar_oferta(
  p_offer_id UUID,
  p_price    NUMERIC
)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_offer  public.request_offers%ROWTYPE;
  v_req    public.service_requests%ROWTYPE;
  v_job_id UUID;
  v_fee    NUMERIC(10,2);
  v_tec    TEXT;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sin sesión.'; END IF;

  SELECT * INTO v_offer FROM public.request_offers WHERE id = p_offer_id FOR UPDATE;
  IF NOT FOUND OR v_offer.technician_id <> auth.uid() THEN
    RAISE EXCEPTION 'Esta oferta no es tuya.';
  END IF;
  IF v_offer.status <> 'sent' THEN
    RAISE EXCEPTION 'La oferta ya no está disponible.';
  END IF;
  IF v_offer.expires_at <= NOW() THEN
    UPDATE public.request_offers SET status = 'expired' WHERE id = p_offer_id;
    RAISE EXCEPTION 'La oferta expiró.';
  END IF;

  IF p_price IS NULL OR p_price <= 0 OR p_price > public.yasta_param('precio_maximo') THEN
    RAISE EXCEPTION 'El precio propuesto no es válido.';
  END IF;

  -- El bloqueo sobre la solicitud es lo que impide que dos técnicos ganen.
  SELECT * INTO v_req FROM public.service_requests WHERE id = v_offer.request_id FOR UPDATE;
  IF v_req.status NOT IN ('submitted', 'matching') THEN
    RAISE EXCEPTION 'Otro técnico tomó esta solicitud.';
  END IF;

  UPDATE public.request_offers
  SET status = 'accepted', proposed_price = p_price, responded_at = NOW()
  WHERE id = p_offer_id;

  UPDATE public.request_offers
  SET status = 'rejected', responded_at = NOW()
  WHERE request_id = v_offer.request_id AND id <> p_offer_id AND status = 'sent';

  INSERT INTO public.jobs (request_id, technician_id, agreed_price)
  VALUES (v_offer.request_id, auth.uid(), p_price)
  RETURNING id INTO v_job_id;

  v_fee := ROUND(p_price * public.yasta_param('platform_fee_rate'), 2);

  INSERT INTO public.payments (job_id, amount_total, platform_fee, technician_amount, status)
  VALUES (v_job_id, p_price, v_fee, p_price - v_fee, 'pending');

  UPDATE public.service_requests SET status = 'accepted' WHERE id = v_offer.request_id;

  SELECT full_name INTO v_tec FROM public.profiles WHERE id = auth.uid();
  PERFORM public.notificar(v_req.client_id, 'oferta_aceptada', jsonb_build_object(
    'request_id', v_req.id, 'tecnico', v_tec, 'precio', p_price
  ));

  RETURN v_job_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.rechazar_oferta(p_offer_id UUID)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  UPDATE public.request_offers
  SET status = 'rejected', responded_at = NOW()
  WHERE id = p_offer_id AND technician_id = auth.uid() AND status = 'sent';
END;
$$;

-- -----------------------------------------------------------------------------
-- 7. Ejecución del servicio (técnico)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.avanzar_trabajo(
  p_request_id  UUID,
  p_nuevo       TEXT,
  p_foto_url    TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_job    public.jobs%ROWTYPE;
  v_req    public.service_requests%ROWTYPE;
  v_pagado BOOLEAN;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sin sesión.'; END IF;

  SELECT * INTO v_job FROM public.jobs WHERE request_id = p_request_id FOR UPDATE;
  IF NOT FOUND OR v_job.technician_id <> auth.uid() THEN
    RAISE EXCEPTION 'Este trabajo no es tuyo.';
  END IF;

  SELECT * INTO v_req FROM public.service_requests WHERE id = p_request_id FOR UPDATE;

  IF p_nuevo = 'en_route' THEN
    IF v_req.status <> 'accepted' THEN RAISE EXCEPTION 'Transición no permitida.'; END IF;

    SELECT EXISTS (
      SELECT 1 FROM public.payments
      WHERE job_id = v_job.id AND status IN ('paid', 'held', 'released')
    ) INTO v_pagado;
    IF NOT v_pagado THEN
      RAISE EXCEPTION 'El cliente todavía no completó el pago.';
    END IF;

    UPDATE public.service_requests SET status = 'en_route' WHERE id = p_request_id;
    PERFORM public.notificar(v_req.client_id, 'tecnico_en_camino',
      jsonb_build_object('request_id', p_request_id));

  ELSIF p_nuevo = 'in_progress' THEN
    IF v_req.status <> 'en_route' THEN RAISE EXCEPTION 'Transición no permitida.'; END IF;
    UPDATE public.jobs SET arrived_at = NOW() WHERE id = v_job.id;
    UPDATE public.service_requests SET status = 'in_progress' WHERE id = p_request_id;
    PERFORM public.notificar(v_req.client_id, 'tecnico_llego',
      jsonb_build_object('request_id', p_request_id));

  ELSIF p_nuevo = 'completed' THEN
    IF v_req.status <> 'in_progress' THEN RAISE EXCEPTION 'Transición no permitida.'; END IF;
    UPDATE public.jobs
    SET finished_at           = NOW(),
        result_photo_url      = COALESCE(p_foto_url, result_photo_url),
        auto_confirm_deadline = NOW() + (public.yasta_param('auto_confirm_horas') || ' hours')::INTERVAL
    WHERE id = v_job.id;
    UPDATE public.service_requests SET status = 'completed' WHERE id = p_request_id;
    PERFORM public.notificar(v_req.client_id, 'trabajo_terminado',
      jsonb_build_object('request_id', p_request_id, 'precio', v_job.agreed_price));

  ELSE
    RAISE EXCEPTION 'Estado destino desconocido.';
  END IF;
END;
$$;

-- -----------------------------------------------------------------------------
-- 8. Confirmación y calificación (cliente)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.confirmar_trabajo(
  p_request_id UUID,
  p_score      INTEGER,
  p_comment    TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_job public.jobs%ROWTYPE;
  v_req public.service_requests%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sin sesión.'; END IF;

  SELECT * INTO v_req FROM public.service_requests
  WHERE id = p_request_id AND client_id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Solicitud no encontrada.'; END IF;
  IF v_req.status <> 'completed' THEN
    RAISE EXCEPTION 'El trabajo todavía no está terminado.';
  END IF;
  IF p_score IS NULL OR p_score NOT BETWEEN 1 AND 5 THEN
    RAISE EXCEPTION 'La calificación debe ir de 1 a 5.';
  END IF;

  SELECT * INTO v_job FROM public.jobs WHERE request_id = p_request_id FOR UPDATE;

  UPDATE public.jobs SET client_confirmed_at = NOW() WHERE id = v_job.id;
  UPDATE public.service_requests SET status = 'confirmed' WHERE id = p_request_id;

  -- El dinero retenido queda liberado para la próxima liquidación.
  UPDATE public.payments SET status = 'released'
  WHERE job_id = v_job.id AND status IN ('paid', 'held');

  INSERT INTO public.ratings (job_id, technician_id, client_id, score, comment)
  VALUES (v_job.id, v_job.technician_id, auth.uid(), p_score, NULLIF(TRIM(p_comment), ''))
  ON CONFLICT (job_id) DO NOTHING;

  PERFORM public.notificar(v_job.technician_id, 'trabajo_confirmado', jsonb_build_object(
    'request_id', p_request_id, 'score', p_score, 'monto', v_job.agreed_price
  ));
END;
$$;

CREATE OR REPLACE FUNCTION public.cancelar_solicitud(
  p_request_id UUID,
  p_motivo     TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_req public.service_requests%ROWTYPE;
  v_tec UUID;
BEGIN
  SELECT * INTO v_req FROM public.service_requests
  WHERE id = p_request_id AND client_id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Solicitud no encontrada.'; END IF;

  -- Una vez pagado y en marcha ya no se cancela: se abre una disputa.
  IF v_req.status NOT IN ('draft', 'submitted', 'matching', 'accepted') THEN
    RAISE EXCEPTION 'Esta solicitud ya no se puede cancelar.';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.payments p
    JOIN public.jobs j ON j.id = p.job_id
    WHERE j.request_id = p_request_id AND p.status IN ('paid', 'held', 'released')
  ) THEN
    RAISE EXCEPTION 'La solicitud ya está pagada. Abre una disputa para gestionarla.';
  END IF;

  UPDATE public.request_offers SET status = 'expired'
  WHERE request_id = p_request_id AND status = 'sent';

  SELECT technician_id INTO v_tec FROM public.jobs WHERE request_id = p_request_id;
  IF v_tec IS NOT NULL THEN
    PERFORM public.notificar(v_tec, 'solicitud_cancelada',
      jsonb_build_object('request_id', p_request_id));
  END IF;

  UPDATE public.service_requests
  SET status = 'cancelled', cancel_reason = NULLIF(TRIM(p_motivo), '')
  WHERE id = p_request_id;
END;
$$;

-- -----------------------------------------------------------------------------
-- 9. Tareas programadas (las dispara /api/cron/* con CRON_SECRET)
-- -----------------------------------------------------------------------------

-- Expira ofertas vencidas y relanza la ronda de las solicitudes que quedaron
-- sin nadie mirándolas.
CREATE OR REPLACE FUNCTION public.expirar_ofertas_vencidas()
RETURNS INTEGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_expiradas INTEGER;
  v_req       RECORD;
BEGIN
  UPDATE public.request_offers
  SET status = 'expired'
  WHERE status = 'sent' AND expires_at <= NOW();
  GET DIAGNOSTICS v_expiradas = ROW_COUNT;

  FOR v_req IN
    SELECT sr.id
    FROM public.service_requests sr
    WHERE sr.status IN ('submitted', 'matching')
      AND NOT EXISTS (
        SELECT 1 FROM public.request_offers o
        WHERE o.request_id = sr.id AND o.status = 'sent' AND o.expires_at > NOW()
      )
  LOOP
    PERFORM public.ejecutar_ronda_matching(v_req.id);
  END LOOP;

  RETURN v_expiradas;
END;
$$;

-- Auto-confirma a las 24 h de terminado, con 5 estrellas por silencio positivo.
CREATE OR REPLACE FUNCTION public.auto_confirmar_trabajos()
RETURNS INTEGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_job   RECORD;
  v_total INTEGER := 0;
BEGIN
  FOR v_job IN
    SELECT j.id, j.request_id, j.technician_id, j.agreed_price, sr.client_id
    FROM public.jobs j
    JOIN public.service_requests sr ON sr.id = j.request_id
    WHERE sr.status = 'completed'
      AND j.client_confirmed_at IS NULL
      AND j.auto_confirm_deadline IS NOT NULL
      AND j.auto_confirm_deadline <= NOW()
  LOOP
    UPDATE public.jobs SET client_confirmed_at = NOW() WHERE id = v_job.id;
    UPDATE public.service_requests SET status = 'confirmed' WHERE id = v_job.request_id;
    UPDATE public.payments SET status = 'released'
    WHERE job_id = v_job.id AND status IN ('paid', 'held');

    INSERT INTO public.ratings (job_id, technician_id, client_id, score, comment)
    VALUES (v_job.id, v_job.technician_id, v_job.client_id, 5, 'Confirmado automáticamente.')
    ON CONFLICT (job_id) DO NOTHING;

    PERFORM public.notificar(v_job.client_id, 'auto_confirmado',
      jsonb_build_object('request_id', v_job.request_id));
    PERFORM public.notificar(v_job.technician_id, 'trabajo_confirmado',
      jsonb_build_object('request_id', v_job.request_id, 'score', 5, 'monto', v_job.agreed_price));

    v_total := v_total + 1;
  END LOOP;

  RETURN v_total;
END;
$$;

-- Agrupa los pagos liberados de cada técnico en una liquidación pendiente.
CREATE OR REPLACE FUNCTION public.generar_liquidaciones()
RETURNS INTEGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_fila   RECORD;
  v_payout UUID;
  v_total  INTEGER := 0;
BEGIN
  FOR v_fila IN
    SELECT j.technician_id,
           SUM(p.technician_amount)      AS monto,
           COUNT(*)                      AS trabajos,
           MIN(p.updated_at)::DATE       AS desde,
           MAX(p.updated_at)::DATE       AS hasta,
           ARRAY_AGG(p.id)               AS pagos,
           ARRAY_AGG(j.request_id)       AS solicitudes
    FROM public.payments p
    JOIN public.jobs j ON j.id = p.job_id
    WHERE p.status = 'released' AND p.payout_id IS NULL
    GROUP BY j.technician_id
  LOOP
    INSERT INTO public.payouts (technician_id, amount, status, period_start, period_end, jobs_count)
    VALUES (v_fila.technician_id, v_fila.monto, 'pending', v_fila.desde, v_fila.hasta, v_fila.trabajos)
    RETURNING id INTO v_payout;

    UPDATE public.payments SET payout_id = v_payout WHERE id = ANY(v_fila.pagos);
    UPDATE public.service_requests SET status = 'paid_out'
    WHERE id = ANY(v_fila.solicitudes) AND status = 'confirmed';

    PERFORM public.notificar(v_fila.technician_id, 'liquidacion_generada',
      jsonb_build_object('payout_id', v_payout, 'monto', v_fila.monto, 'trabajos', v_fila.trabajos));

    v_total := v_total + 1;
  END LOOP;

  RETURN v_total;
END;
$$;

-- -----------------------------------------------------------------------------
-- 10. Panel de administración
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.revisar_tecnico(
  p_technician_id UUID,
  p_aprobar       BOOLEAN,
  p_motivo        TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Solo un administrador.'; END IF;

  UPDATE public.technicians
  SET status           = CASE WHEN p_aprobar THEN 'approved' ELSE 'rejected' END::tech_status,
      rejection_reason = CASE WHEN p_aprobar THEN NULL ELSE NULLIF(TRIM(p_motivo), '') END
  WHERE id = p_technician_id;

  PERFORM public.notificar(
    p_technician_id,
    CASE WHEN p_aprobar THEN 'tecnico_aprobado' ELSE 'tecnico_rechazado' END,
    jsonb_build_object('motivo', p_motivo)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.marcar_liquidacion_pagada(
  p_payout_id UUID,
  p_referencia TEXT
)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_tec UUID; v_monto NUMERIC;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Solo un administrador.'; END IF;

  UPDATE public.payouts
  SET status = 'paid', yape_reference = NULLIF(TRIM(p_referencia), ''), admin_marked_at = NOW()
  WHERE id = p_payout_id AND status = 'pending'
  RETURNING technician_id, amount INTO v_tec, v_monto;

  IF v_tec IS NOT NULL THEN
    PERFORM public.notificar(v_tec, 'liquidacion_pagada',
      jsonb_build_object('payout_id', p_payout_id, 'monto', v_monto));
  END IF;
END;
$$;

-- -----------------------------------------------------------------------------
-- 11. Onboarding del técnico
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.guardar_perfil_tecnico(
  p_bio          TEXT,
  p_experiencia  INTEGER,
  p_dni          TEXT,
  p_payout_phone TEXT,
  p_lat          DOUBLE PRECISION,
  p_lng          DOUBLE PRECISION,
  p_radio        INTEGER,
  p_trade_ids    UUID[]
)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions
AS $$
DECLARE v_estado tech_status;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sin sesión.'; END IF;

  SELECT status INTO v_estado FROM public.technicians WHERE id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'No tienes ficha de técnico.'; END IF;

  IF p_trade_ids IS NULL OR array_length(p_trade_ids, 1) IS NULL THEN
    RAISE EXCEPTION 'Selecciona al menos un rubro.';
  END IF;
  IF array_length(p_trade_ids, 1) > 5 THEN
    RAISE EXCEPTION 'Máximo 5 rubros por técnico.';
  END IF;
  IF p_lat IS NULL OR p_lng IS NULL THEN
    RAISE EXCEPTION 'Necesitamos tu zona base para asignarte trabajos.';
  END IF;
  IF COALESCE(p_dni, '') !~ '^\d{8}$' THEN
    RAISE EXCEPTION 'El DNI debe tener 8 dígitos.';
  END IF;
  IF COALESCE(p_payout_phone, '') !~ '^9\d{8}$' THEN
    RAISE EXCEPTION 'El número de Yape/Plin debe tener 9 dígitos y empezar con 9.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.technicians
    WHERE dni_hash = encode(extensions.digest(p_dni, 'sha256'), 'hex')
      AND id <> auth.uid()
  ) THEN
    RAISE EXCEPTION 'Ese DNI ya está registrado por otro técnico.';
  END IF;

  UPDATE public.technicians
  SET bio                    = NULLIF(TRIM(p_bio), ''),
      years_experience       = GREATEST(0, LEAST(60, COALESCE(p_experiencia, 0))),
      dni                    = p_dni,
      dni_hash               = encode(extensions.digest(p_dni, 'sha256'), 'hex'),
      payout_phone           = p_payout_phone,
      base_location          = ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::extensions.geography,
      coverage_radius_meters = GREATEST(1000, LEAST(30000, COALESCE(p_radio, 5000))),
      onboarding_done        = TRUE
  WHERE id = auth.uid();

  DELETE FROM public.technician_trades WHERE technician_id = auth.uid();
  INSERT INTO public.technician_trades (technician_id, trade_id)
  SELECT auth.uid(), UNNEST(p_trade_ids)
  ON CONFLICT DO NOTHING;
END;
$$;

CREATE OR REPLACE FUNCTION public.cambiar_disponibilidad(p_disponible BOOLEAN)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  UPDATE public.technicians SET is_available = COALESCE(p_disponible, TRUE)
  WHERE id = auth.uid();
END;
$$;

-- -----------------------------------------------------------------------------
-- 12. Permisos
-- -----------------------------------------------------------------------------

-- Funciones internas: nadie las llama desde fuera.
REVOKE ALL ON FUNCTION public.candidatos_para_solicitud(UUID, INTEGER)  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ejecutar_ronda_matching(UUID)             FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.notificar(UUID, TEXT, JSONB)              FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.expirar_ofertas_vencidas()                FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.auto_confirmar_trabajos()                 FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.generar_liquidaciones()                   FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.crear_solicitud(UUID, TEXT, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.aceptar_oferta(UUID, NUMERIC)                     TO authenticated;
GRANT EXECUTE ON FUNCTION public.rechazar_oferta(UUID)                             TO authenticated;
GRANT EXECUTE ON FUNCTION public.avanzar_trabajo(UUID, TEXT, TEXT)                 TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirmar_trabajo(UUID, INTEGER, TEXT)            TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancelar_solicitud(UUID, TEXT)                    TO authenticated;
GRANT EXECUTE ON FUNCTION public.marcar_notificaciones_leidas(UUID[])              TO authenticated;
GRANT EXECUTE ON FUNCTION public.revisar_tecnico(UUID, BOOLEAN, TEXT)              TO authenticated;
GRANT EXECUTE ON FUNCTION public.marcar_liquidacion_pagada(UUID, TEXT)             TO authenticated;
GRANT EXECUTE ON FUNCTION public.cambiar_disponibilidad(BOOLEAN)                   TO authenticated;
GRANT EXECUTE ON FUNCTION public.guardar_perfil_tecnico(
  TEXT, INTEGER, TEXT, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, INTEGER, UUID[]
) TO authenticated;

-- -----------------------------------------------------------------------------
-- 13. Realtime — el cliente ve el avance sin recargar
-- -----------------------------------------------------------------------------

DO $$
BEGIN
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.service_requests; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.request_offers;   EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.jobs;             EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;    EXCEPTION WHEN duplicate_object THEN NULL; END;
EXCEPTION WHEN undefined_object THEN
  RAISE NOTICE 'Publicación supabase_realtime no encontrada; omitida.';
END $$;

-- -----------------------------------------------------------------------------
-- 14. RLS que faltaba
-- -----------------------------------------------------------------------------

-- El técnico necesita leer el perfil del cliente en cuanto recibe la oferta,
-- no solo cuando ya existe un job compartido.
CREATE OR REPLACE FUNCTION public.puede_ver_perfil(p_other_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT public.shares_job_with(p_other_id)
      OR EXISTS (
        SELECT 1 FROM public.request_offers o
        JOIN public.service_requests sr ON sr.id = o.request_id
        WHERE o.technician_id = auth.uid() AND sr.client_id = p_other_id
      );
$$;

DROP POLICY IF EXISTS "Contrapartes ven el perfil de la otra parte" ON public.profiles;
CREATE POLICY "Contrapartes ven el perfil de la otra parte"
  ON public.profiles FOR SELECT
  USING (public.puede_ver_perfil(id));

-- El técnico ve la ficha pública de otros solo vía technicians_public; aquí
-- basta con que el cliente pueda leer los datos del técnico que le asignaron.
DROP POLICY IF EXISTS "Cliente ve la ficha del tecnico asignado" ON public.technicians;
CREATE POLICY "Cliente ve la ficha del tecnico asignado"
  ON public.technicians FOR SELECT
  USING (public.shares_job_with(id));

COMMENT ON FUNCTION public.ejecutar_ronda_matching(UUID) IS
  'Motor de matching por rondas. Documentado en docs/arquitectura/Automatizaciones.md';
