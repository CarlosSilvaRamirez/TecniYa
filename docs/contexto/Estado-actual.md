---
tipo: contexto
estado: vivo
actualizado: 2026-08-03
tags: [estado]
---
# Estado Actual

**Fase Actual**: Fase 1 (MVP) — cimientos terminados, arrancando Auth real.

## Qué existe
- Repositorio en rama `claude/marketplace-tecnicos-piura-2sl7ws`.
- Monorepo real con npm workspaces (ver [[Estructura-monorepo]]).
- App Next.js 16 + React 19 en `apps/web`, con rutas `(cliente)`, `(tecnico)`, `(admin)` y `auth` ya creadas.
- Proyecto Supabase `xhzckzbcrltjvvkdbwsc` vinculado, con migraciones `00001` y `00002` aplicadas y `seed.sql` sembrado.
- Paquete `@yasta/shared` con tipos generados de la BD y constantes de negocio.
- Clientes Supabase tipados: `client.ts` (navegador), `server.ts` (Server Components) y `admin.ts` (`service_role`).

## Qué funciona verificado
- Registro de usuario crea automáticamente `profiles` y, si el rol es técnico, la ficha en `technicians` en `pending_review`.
- Un intento de registrarse como `admin` queda degradado a `client`.
- Como anónimo se leen los rubros de `trades`; `profiles`, `payouts` y `technicians` no devuelven nada (RLS activo).
- `npm run build` pasa limpio desde la raíz.

## Qué sigue
- **Fase 1.1 — Auth real**: server actions de registro/login, ruta `/auth/callback`, y protección de rutas por rol.
- Luego, onboarding de técnicos + panel admin de verificación (Fase 1.2 del [[Roadmap]]).
- Configurar la cuenta de Mercado Pago y el proyecto en Vercel.
- Deuda técnica abierta en [[Riesgos-y-decisiones]].
