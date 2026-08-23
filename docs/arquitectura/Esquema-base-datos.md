---
tipo: arquitectura
estado: activo
actualizado: 2026-08-10
tags: [db, esquema, rls]
---
# Esquema de Base de Datos

Yasta usa Postgres con PostGIS en Supabase.

Migraciones:
- `00001_initial_schema.sql` — tablas, tipos y PostGIS.
- `00002_auth_rls_and_fixes.sql` — perfiles automáticos, anti-escalada y RLS.
- `00003_motor_operativo.sql` — funciones de negocio, columnas nuevas y Realtime
  (detalle en [[Automatizaciones]] y [[ADR-006-Logica-en-Postgres]]).
- `00004_storage.sql` — buckets privados `verificacion` y `trabajos`.

Datos iniciales: `supabase/seed.sql`.

## Columnas añadidas en 00003

| Tabla | Columnas |
|---|---|
| `technicians` | `bio`, `dni`, `dni_hash` (único), `years_experience`, `is_available`, `onboarding_done`, `rejection_reason` |
| `request_offers` | `proposed_price`, `responded_at` |
| `service_requests` | `cancel_reason`, `matching_round` |
| `payments` | `payout_id` → `payouts(id)` |
| `payouts` | `period_start`, `period_end`, `jobs_count` |
| `notifications` | `read_at` |

`dni` se guarda en claro porque la verificación es manual y el revisor tiene que
contrastarlo con la foto del documento; la tabla solo la leen el propio técnico
y los administradores. `dni_hash` (SHA-256) impide registrar dos veces el mismo
documento.

## Decisiones Principales
- **PostGIS**: Necesario para el matching geográfico de técnicos (`geography(Point,4326)` y `ST_DWithin`). En Supabase la extensión vive en el esquema `extensions`, por eso los tipos se declaran como `extensions.geography(Point,4326)`.
- **RLS (Row Level Security)**: Habilitado en todas las tablas. Las mutaciones de estado complejo se hacen vía Edge Functions (`service_role`), no desde el cliente.
- **pg_cron**: Usado para expiraciones y acciones asíncronas.

## Tablas Core
- `profiles`: Datos básicos ligados a `auth.users`.
- `technicians`: Extensión de profile con datos operativos y ubicación base.
- `trades`: Rubros de servicio. Sembrados con 16 rubros de Piura.
- `service_requests`: Solicitud del cliente.
- `request_offers`: Ofertas enviadas a técnicos en cada ronda de matching.
- `jobs`: Trabajos confirmados (match exitoso).
- `payments` y `payouts`: Flujo de dinero.

## Alta de usuarios
`handle_new_user()` es un trigger `AFTER INSERT` sobre `auth.users`:
1. Inserta la fila en `profiles`. El `full_name` y el `phone` salen de `raw_user_meta_data`; si no hay nombre, usa la parte local del correo.
2. El rol también sale de los metadatos, pero **solo se aceptan `client` y `technician`**. Cualquier otro valor (incluido `admin`) cae a `client`; el rol de administrador se asigna manualmente.
3. Si el rol es `technician`, crea además la fila en `technicians` con `status = 'pending_review'`, coherente con [[ADR-002-Validacion-manual]].

## Protecciones contra escalada de privilegios
Dos triggers `BEFORE UPDATE` que dejan pasar a `service_role`, `postgres` y `supabase_admin`:
- `prevent_role_escalation` sobre `profiles`: nadie puede cambiarse el rol a sí mismo.
- `prevent_technician_self_approval` sobre `technicians`: un técnico no puede cambiar su propio `status` (auto-aprobarse) y no puede alterar `rating_avg`, `rating_count`, `weighted_rating`, `jobs_completed` ni `is_new` — esos campos los mantienen los triggers.

## Reputación
- `update_technician_rating()` (`AFTER INSERT` en `ratings`) recalcula desde cero `rating_count`, `rating_avg` (media simple) y `weighted_rating` (media donde las calificaciones con `double_weight` valen 2).
- `increment_jobs_completed()` (`AFTER UPDATE` en `jobs`) incrementa `jobs_completed` cuando `client_confirmed_at` pasa de `NULL` a un valor, y pone `is_new = false` a partir del quinto trabajo confirmado.

> Corrección respecto a 00001: antes `jobs_completed` se incrementaba al calificar (no al confirmar el trabajo) y `double_weight` se ignoraba.

## Vista `technicians_public`
La tabla `technicians` guarda `dni_encrypted` y `payout_phone`, así que queda cerrada a lectura de terceros. La vista `technicians_public` (con `security_invoker = false`) expone solo lo que el marketplace necesita de los técnicos aprobados: `id`, `full_name`, `status`, `is_new`, `rating_avg`, `rating_count`, `weighted_rating`, `jobs_completed` y `coverage_radius_meters`. Tiene `GRANT SELECT` para `anon` y `authenticated`.

## Funciones auxiliares de RLS
Son `SECURITY DEFINER` con `search_path` fijo, para evitar recursión entre políticas:
- `is_admin()` — el usuario actual tiene rol `admin`.
- `owns_request(request_id)` — es el cliente dueño de la solicitud.
- `was_offered_request(request_id)` — el técnico actual recibió oferta de esa solicitud.
- `is_job_participant(job_id)` — es el cliente o el técnico de ese trabajo.
- `shares_job_with(otro_id)` — comparte un trabajo con ese usuario.

`find_nearby_technicians()` fue revocada de `anon` y `authenticated` porque exponía las ubicaciones de los técnicos: solo la usan las Edge Functions con `service_role`.

## Políticas RLS por tabla

| Tabla | Lectura | Escritura |
|---|---|---|
| `profiles` | Propio perfil, contraparte de un trabajo compartido, admin | Propio perfil (sin cambiar rol), admin |
| `technicians` | Propia ficha, admin. El resto lee `technicians_public` | Propia ficha (sin `status` ni métricas), admin |
| `trades` | Pública | Admin |
| `technician_trades` | Pública | El propio técnico, admin |
| `technician_schedules` | El propio técnico, admin | El propio técnico |
| `service_requests` | El cliente dueño, el técnico con oferta, admin | INSERT del cliente; UPDATE del cliente solo en `draft`/`submitted`/`matching`; admin |
| `request_offers` | El técnico ofertado, el cliente dueño, admin | UPDATE del técnico solo si la oferta sigue en `sent`. **Sin INSERT**: solo el motor de matching |
| `jobs` | Participantes, admin | UPDATE de participantes y admin. **Sin INSERT**: solo Edge Function |
| `payments` | Participantes, admin | Ninguna. **Solo el webhook de Mercado Pago** |
| `payouts` | El propio técnico | Admin |
| `ratings` | Pública | INSERT del cliente participante del trabajo |
| `disputes` | Participantes | INSERT del participante iniciador; admin gestiona |
| `suspensions` | El propio técnico | Admin |
| `monthly_rankings` | Pública | Admin |
| `notifications` | El destinatario, admin | Ninguna (`service_role`) |
| `webhook_events` | Ninguna | Ninguna — RLS habilitado sin políticas, solo `service_role` |
