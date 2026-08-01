---
tipo: arquitectura
estado: activo
actualizado: 2026-08-01
tags: [db, esquema]
---
# Esquema de Base de Datos

Yasta usa Postgres con PostGIS en Supabase.
Ver archivo: `supabase/migrations/00001_initial_schema.sql`

## Decisiones Principales
- **PostGIS**: Necesario para el matching geográfico de técnicos (`geography(Point,4326)` y `ST_DWithin`).
- **RLS (Row Level Security)**: Habilitado en todas las tablas. Las mutaciones de estado complejo se hacen vía Edge Functions (`service_role`), no desde el cliente.
- **pg_cron**: Usado para expiraciones y acciones asíncronas.

## Tablas Core
- `profiles`: Datos básicos ligados a `auth.users`.
- `technicians`: Extensión de profile con datos operativos y ubicación base.
- `trades`: Rubros de servicio.
- `service_requests`: Solicitud del cliente.
- `request_offers`: Ofertas enviadas a técnicos en cada ronda de matching.
- `jobs`: Trabajos confirmados (match exitoso).
- `payments` y `payouts`: Flujo de dinero.
