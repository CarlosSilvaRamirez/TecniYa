-- =============================================================================
-- 00004 — Almacenamiento de archivos
--
-- Dos buckets privados. Nada es público: la app genera URLs firmadas desde el
-- servidor cuando toca mostrar una imagen.
--   * verificacion → DNI y selfie del técnico (solo él y los admins).
--   * trabajos     → foto del resultado (solo las dos partes del trabajo).
--
-- Convención de rutas: `{user_id}/{archivo}`, así la primera carpeta identifica
-- al dueño y las políticas pueden compararla con auth.uid().
-- =============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('verificacion', 'verificacion', FALSE, 5242880, ARRAY['image/jpeg','image/png','image/webp']),
  ('trabajos',     'trabajos',     FALSE, 5242880, ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO UPDATE
  SET public             = EXCLUDED.public,
      file_size_limit    = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- --- verificacion ------------------------------------------------------------

DROP POLICY IF EXISTS "Tecnico sube su verificacion" ON storage.objects;
CREATE POLICY "Tecnico sube su verificacion"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'verificacion'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Tecnico reemplaza su verificacion" ON storage.objects;
CREATE POLICY "Tecnico reemplaza su verificacion"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'verificacion'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Verificacion visible para dueno y admin" ON storage.objects;
CREATE POLICY "Verificacion visible para dueno y admin"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'verificacion'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );

-- --- trabajos ----------------------------------------------------------------

DROP POLICY IF EXISTS "Tecnico sube foto de resultado" ON storage.objects;
CREATE POLICY "Tecnico sube foto de resultado"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'trabajos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Foto de trabajo visible para las partes" ON storage.objects;
CREATE POLICY "Foto de trabajo visible para las partes"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'trabajos'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.shares_job_with(((storage.foldername(name))[1])::uuid)
      OR public.is_admin()
    )
  );
