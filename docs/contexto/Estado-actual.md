---
tipo: contexto
estado: vivo
actualizado: 2026-08-10
tags: [estado]
---
# Estado Actual

**Fase Actual**: Fase 1 (MVP) — flujo completo implementado de punta a punta.
Falta aplicar las migraciones `00003`/`00004` al proyecto remoto y probar el
circuito real de pagos con credenciales de Mercado Pago.

## Qué existe

- Monorepo npm con `apps/web` (Next.js 16, React 19) y `packages/shared`.
- Base de datos con cuatro migraciones:
  - `00001` esquema inicial + PostGIS.
  - `00002` trigger de perfiles, anti-escalada de privilegios y RLS completo.
  - `00003` **motor operativo**: matching por rondas, aceptación atómica,
    máquina de estados, liquidaciones y notificaciones ([[Automatizaciones]]).
  - `00004` buckets de Storage (`verificacion`, `trabajos`) con sus políticas.
- Sistema de diseño propio en `globals.css`: tokens, tema claro/oscuro,
  navegación inferior en móvil, tostadas, esqueletos y línea de tiempo.

### Pantallas terminadas

| Rol | Rutas |
|---|---|
| Público | `/` (portada), `/auth/login`, `/auth/registro` |
| Cliente | `/solicitar` (asistente de 3 pasos), `/mis-servicios`, `/solicitudes/[id]` (seguimiento en vivo, pago, confirmación, disputa) |
| Técnico | `/onboarding`, `/ofertas` (cuenta atrás + cotización), `/mis-trabajos`, `/ganancias` |
| Admin | `/verificar`, `/panel/solicitudes`, `/panel/liquidaciones` |
| Común | `/cuenta`, `/notificaciones` |

### Backend de la app

- `POST /api/webhooks/mercadopago` con verificación de firma e idempotencia.
- `GET /api/cron/[tarea]` protegido con `CRON_SECRET`, con el calendario en
  `apps/web/vercel.json`.

## Decisiones nuevas

- [[ADR-006-Logica-en-Postgres]]: la lógica de estado vive en funciones RPC,
  no en Edge Functions. `service_role` solo se usa en el webhook y los crons.
- El precio lo propone el **técnico** al aceptar; el cliente paga después.
  Esto corrige la versión anterior, que cobraba antes de tener técnico.
- Sin WhatsApp en Fase 1: las notificaciones son in-app con Realtime.

## Qué sigue

1. `supabase db push` para aplicar `00003` y `00004`.
2. Regenerar los tipos: `supabase gen types typescript --linked > packages/shared/src/database.types.ts`.
3. Cargar credenciales reales de Mercado Pago (`MERCADOPAGO_ACCESS_TOKEN`,
   `MERCADOPAGO_WEBHOOK_SECRET`) y probar un cobro de punta a punta.
4. Definir `CRON_SECRET` y `NEXT_PUBLIC_APP_URL` en Vercel.
5. Subida de fotos (DNI, selfie y resultado del trabajo): los buckets ya están,
   falta la UI.
6. Deuda técnica abierta en [[Riesgos-y-decisiones]].
