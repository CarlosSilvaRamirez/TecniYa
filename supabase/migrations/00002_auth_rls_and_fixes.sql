-- =============================================================================
-- 00002 — Cimientos: creación automática de perfiles, políticas RLS completas
--         y correcciones al esquema inicial.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Endurecer funciones existentes (search_path fijo en SECURITY DEFINER)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- La búsqueda de técnicos expone ubicaciones: solo la usan las Edge Functions.
REVOKE ALL ON FUNCTION public.find_nearby_technicians(UUID, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.find_nearby_technicians(UUID, INTEGER) FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.find_nearby_technicians(
  p_request_id UUID,
  p_radius_meters INTEGER
)
RETURNS TABLE (
  technician_id UUID,
  distance_meters FLOAT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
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
    ST_Distance(t.base_location, v_request_location) AS distance
  FROM public.technicians t
  JOIN public.technician_trades tt ON t.id = tt.technician_id
  WHERE t.status = 'approved'
    AND tt.trade_id = v_trade_id
    AND ST_DWithin(t.base_location, v_request_location, p_radius_meters)
  ORDER BY distance ASC;
END;
$$;

-- -----------------------------------------------------------------------------
-- 2. Creación automática del perfil al registrarse un usuario
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role user_role;
  v_full_name TEXT;
BEGIN
  -- El rol viene de los metadatos del registro. Nunca se acepta 'admin'
  -- por esta vía: solo se asigna manualmente desde el panel.
  v_role := CASE NEW.raw_user_meta_data->>'role'
              WHEN 'technician' THEN 'technician'::user_role
              ELSE 'client'::user_role
            END;

  v_full_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
    split_part(COALESCE(NEW.email, 'usuario@yasta.pe'), '@', 1)
  );

  INSERT INTO public.profiles (id, role, full_name, phone, whatsapp_phone)
  VALUES (
    NEW.id,
    v_role,
    v_full_name,
    NULLIF(TRIM(NEW.raw_user_meta_data->>'phone'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data->>'phone'), '')
  )
  ON CONFLICT (id) DO NOTHING;

  -- Los técnicos arrancan siempre en 'pending_review' (validación manual).
  IF v_role = 'technician' THEN
    INSERT INTO public.technicians (id)
    VALUES (NEW.id)
    ON CONFLICT (id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 3. Anti-escalada de privilegios
-- -----------------------------------------------------------------------------

-- Un usuario puede editar su propio perfil, pero no cambiarse el rol.
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- service_role / triggers internos operan sin restricción.
  IF current_user IN ('service_role', 'postgres', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'No puedes cambiar tu propio rol.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER prevent_role_escalation
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.prevent_role_escalation();

-- Un técnico no puede auto-aprobarse ni alterar sus métricas de reputación.
CREATE OR REPLACE FUNCTION public.prevent_technician_self_approval()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- service_role y los triggers de reputación (SECURITY DEFINER) pasan directo.
  IF current_user IN ('service_role', 'postgres', 'supabase_admin') OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    RAISE EXCEPTION 'Solo un administrador puede cambiar el estado de verificación.';
  END IF;

  -- Las métricas las mantienen los triggers (SECURITY DEFINER), no el usuario.
  NEW.rating_avg       := OLD.rating_avg;
  NEW.rating_count     := OLD.rating_count;
  NEW.weighted_rating  := OLD.weighted_rating;
  NEW.jobs_completed   := OLD.jobs_completed;
  NEW.is_new           := OLD.is_new;

  RETURN NEW;
END;
$$;

CREATE TRIGGER prevent_technician_self_approval
BEFORE UPDATE ON public.technicians
FOR EACH ROW EXECUTE FUNCTION public.prevent_technician_self_approval();

-- -----------------------------------------------------------------------------
-- 4. Corrección del cálculo de reputación
--    (antes: incrementaba jobs_completed al calificar e ignoraba double_weight)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.update_technician_rating()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.technicians t
  SET rating_count    = agg.cnt,
      rating_avg      = agg.avg_simple,
      weighted_rating = agg.avg_weighted
  FROM (
    SELECT
      COUNT(*) AS cnt,
      ROUND(AVG(r.score)::NUMERIC, 2) AS avg_simple,
      ROUND(
        SUM(r.score * CASE WHEN r.double_weight THEN 2 ELSE 1 END)::NUMERIC
        / NULLIF(SUM(CASE WHEN r.double_weight THEN 2 ELSE 1 END), 0),
        2
      ) AS avg_weighted
    FROM public.ratings r
    WHERE r.technician_id = NEW.technician_id
  ) agg
  WHERE t.id = NEW.technician_id;

  RETURN NEW;
END;
$$;

-- jobs_completed se incrementa al confirmarse el trabajo, no al calificarlo.
CREATE OR REPLACE FUNCTION public.increment_jobs_completed()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.client_confirmed_at IS NULL AND NEW.client_confirmed_at IS NOT NULL THEN
    UPDATE public.technicians
    SET jobs_completed = jobs_completed + 1,
        -- Deja de ser "nuevo" tras el quinto trabajo confirmado.
        is_new = (jobs_completed + 1) < 5
    WHERE id = NEW.technician_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER after_job_confirmed
AFTER UPDATE ON public.jobs
FOR EACH ROW EXECUTE FUNCTION public.increment_jobs_completed();

-- -----------------------------------------------------------------------------
-- 5. Funciones auxiliares para las políticas RLS
--    (SECURITY DEFINER para evitar recursión entre políticas)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.owns_request(p_request_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.service_requests
    WHERE id = p_request_id AND client_id = auth.uid()
  );
$$;

-- ¿El técnico autenticado tiene una oferta viva sobre esta solicitud?
CREATE OR REPLACE FUNCTION public.was_offered_request(p_request_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.request_offers
    WHERE request_id = p_request_id AND technician_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_job_participant(p_job_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.jobs j
    JOIN public.service_requests sr ON sr.id = j.request_id
    WHERE j.id = p_job_id
      AND (sr.client_id = auth.uid() OR j.technician_id = auth.uid())
  );
$$;

-- ¿Comparto un trabajo con este usuario? (para ver el nombre de la contraparte)
CREATE OR REPLACE FUNCTION public.shares_job_with(p_other_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.jobs j
    JOIN public.service_requests sr ON sr.id = j.request_id
    WHERE (sr.client_id = auth.uid()   AND j.technician_id = p_other_id)
       OR (j.technician_id = auth.uid() AND sr.client_id   = p_other_id)
  );
$$;

-- -----------------------------------------------------------------------------
-- 6. Vista pública de técnicos
--    technicians guarda DNI y teléfono de pago, así que la tabla queda cerrada.
--    Esta vista expone únicamente los campos seguros para el marketplace.
-- -----------------------------------------------------------------------------

CREATE VIEW public.technicians_public
WITH (security_invoker = false) AS
SELECT
  t.id,
  p.full_name,
  t.status,
  t.is_new,
  t.rating_avg,
  t.rating_count,
  t.weighted_rating,
  t.jobs_completed,
  t.coverage_radius_meters
FROM public.technicians t
JOIN public.profiles p ON p.id = t.id
WHERE t.status = 'approved';

GRANT SELECT ON public.technicians_public TO anon, authenticated;

-- -----------------------------------------------------------------------------
-- 7. Políticas RLS
-- -----------------------------------------------------------------------------

ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY; -- solo service_role

-- --- profiles ---------------------------------------------------------------
CREATE POLICY "Contrapartes ven el perfil de la otra parte"
  ON public.profiles FOR SELECT
  USING (public.shares_job_with(id));

CREATE POLICY "Admins actualizan cualquier perfil"
  ON public.profiles FOR UPDATE
  USING (public.is_admin());

-- --- technicians ------------------------------------------------------------
CREATE POLICY "Tecnico ve su propia ficha"
  ON public.technicians FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Admins ven todas las fichas"
  ON public.technicians FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Tecnico actualiza su propia ficha"
  ON public.technicians FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins actualizan fichas"
  ON public.technicians FOR UPDATE
  USING (public.is_admin());

-- --- trades (catálogo de rubros: lectura pública) ----------------------------
CREATE POLICY "Rubros visibles para todos"
  ON public.trades FOR SELECT
  USING (true);

CREATE POLICY "Admins gestionan rubros"
  ON public.trades FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- --- technician_trades ------------------------------------------------------
CREATE POLICY "Rubros de tecnicos visibles"
  ON public.technician_trades FOR SELECT
  USING (true);

CREATE POLICY "Tecnico gestiona sus rubros"
  ON public.technician_trades FOR ALL
  USING (auth.uid() = technician_id)
  WITH CHECK (auth.uid() = technician_id);

CREATE POLICY "Admins gestionan rubros de tecnicos"
  ON public.technician_trades FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- --- technician_schedules ---------------------------------------------------
CREATE POLICY "Tecnico gestiona sus horarios"
  ON public.technician_schedules FOR ALL
  USING (auth.uid() = technician_id)
  WITH CHECK (auth.uid() = technician_id);

CREATE POLICY "Admins ven horarios"
  ON public.technician_schedules FOR SELECT
  USING (public.is_admin());

-- --- service_requests -------------------------------------------------------
CREATE POLICY "Cliente crea sus solicitudes"
  ON public.service_requests FOR INSERT
  WITH CHECK (auth.uid() = client_id);

CREATE POLICY "Cliente edita su solicitud antes del match"
  ON public.service_requests FOR UPDATE
  USING (auth.uid() = client_id AND status IN ('draft', 'submitted', 'matching'))
  WITH CHECK (auth.uid() = client_id);

CREATE POLICY "Cliente borra su borrador"
  ON public.service_requests FOR DELETE
  USING (auth.uid() = client_id AND status = 'draft');

CREATE POLICY "Tecnico ve las solicitudes que le ofrecieron"
  ON public.service_requests FOR SELECT
  USING (public.was_offered_request(id));

CREATE POLICY "Admins ven todas las solicitudes"
  ON public.service_requests FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins actualizan solicitudes"
  ON public.service_requests FOR UPDATE
  USING (public.is_admin());

-- --- request_offers ---------------------------------------------------------
-- El INSERT queda sin política: solo el motor de matching (service_role) crea ofertas.
CREATE POLICY "Cliente ve las ofertas de su solicitud"
  ON public.request_offers FOR SELECT
  USING (public.owns_request(request_id));

CREATE POLICY "Admins ven todas las ofertas"
  ON public.request_offers FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Tecnico responde su oferta"
  ON public.request_offers FOR UPDATE
  USING (auth.uid() = technician_id AND status = 'sent')
  WITH CHECK (auth.uid() = technician_id);

CREATE POLICY "Admins actualizan ofertas"
  ON public.request_offers FOR UPDATE
  USING (public.is_admin());

-- --- jobs -------------------------------------------------------------------
-- El INSERT lo hace la Edge Function al aceptarse una oferta (service_role).
CREATE POLICY "Participantes ven el trabajo"
  ON public.jobs FOR SELECT
  USING (public.is_job_participant(id));

CREATE POLICY "Admins ven todos los trabajos"
  ON public.jobs FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Participantes actualizan el trabajo"
  ON public.jobs FOR UPDATE
  USING (public.is_job_participant(id));

CREATE POLICY "Admins actualizan trabajos"
  ON public.jobs FOR UPDATE
  USING (public.is_admin());

-- --- payments (escritura exclusiva del webhook de Mercado Pago) --------------
CREATE POLICY "Participantes ven el pago"
  ON public.payments FOR SELECT
  USING (public.is_job_participant(job_id));

CREATE POLICY "Admins ven todos los pagos"
  ON public.payments FOR SELECT
  USING (public.is_admin());

-- --- payouts ----------------------------------------------------------------
CREATE POLICY "Tecnico ve sus liquidaciones"
  ON public.payouts FOR SELECT
  USING (auth.uid() = technician_id);

CREATE POLICY "Admins gestionan liquidaciones"
  ON public.payouts FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- --- ratings ----------------------------------------------------------------
CREATE POLICY "Calificaciones visibles para todos"
  ON public.ratings FOR SELECT
  USING (true);

CREATE POLICY "Cliente califica su trabajo confirmado"
  ON public.ratings FOR INSERT
  WITH CHECK (auth.uid() = client_id AND public.is_job_participant(job_id));

-- --- disputes ---------------------------------------------------------------
CREATE POLICY "Participantes ven la disputa"
  ON public.disputes FOR SELECT
  USING (public.is_job_participant(job_id));

CREATE POLICY "Participantes abren disputa"
  ON public.disputes FOR INSERT
  WITH CHECK (auth.uid() = initiator_id AND public.is_job_participant(job_id));

CREATE POLICY "Admins gestionan disputas"
  ON public.disputes FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- --- suspensions ------------------------------------------------------------
CREATE POLICY "Tecnico ve sus suspensiones"
  ON public.suspensions FOR SELECT
  USING (auth.uid() = technician_id);

CREATE POLICY "Admins gestionan suspensiones"
  ON public.suspensions FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- --- monthly_rankings (ranking público) -------------------------------------
CREATE POLICY "Ranking visible para todos"
  ON public.monthly_rankings FOR SELECT
  USING (true);

CREATE POLICY "Admins gestionan el ranking"
  ON public.monthly_rankings FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- --- notifications ----------------------------------------------------------
CREATE POLICY "Usuario ve sus notificaciones"
  ON public.notifications FOR SELECT
  USING (auth.uid() = recipient_id);

CREATE POLICY "Admins ven todas las notificaciones"
  ON public.notifications FOR SELECT
  USING (public.is_admin());
