---
tipo: adr
estado: aceptado
actualizado: 2026-08-10
tags: [adr, arquitectura, postgres, rls]
---
# ADR-006 — La lógica de negocio vive en Postgres, no en Edge Functions

## Contexto

El plan original ([[Automatizaciones]], versión del 2026-08-01) ponía las
operaciones críticas — matching, aceptación de oferta, avance del trabajo — en
Edge Functions de Supabase con `service_role`.

Al implementarlo aparecieron tres problemas:

1. **Carreras entre técnicos.** Dos técnicos aceptando la misma solicitud desde
   una función sin transacción producían dos `jobs`. El índice único parcial
   `idx_unique_accepted_offer` protege la tabla de ofertas, pero no impide el
   `job` duplicado ni el estado inconsistente.
2. **`service_role` en el servidor web.** La primera versión de la app usaba el
   cliente admin para leer las ofertas de un técnico, saltándose RLS. Un fallo
   en el filtro `.eq("technician_id", ...)` habría expuesto solicitudes ajenas.
3. **Doble despliegue.** Cada cambio de reglas obligaba a desplegar app y
   funciones por separado, con riesgo de quedar desincronizados.

## Decisión

La lógica de estado se implementa como funciones `SECURITY DEFINER` en Postgres
(migración `00003_motor_operativo.sql`), con:

- `SET search_path` fijo, para que no se pueda secuestrar la resolución de nombres.
- Validación de `auth.uid()` **dentro** de cada función.
- `SELECT ... FOR UPDATE` sobre `service_requests` en las operaciones que
  compiten (aceptar oferta, avanzar trabajo, confirmar).
- `GRANT EXECUTE` solo a `authenticated`; las funciones internas quedan
  revocadas de `anon` y `authenticated`.

La app web las llama por RPC con el cliente normal, sujeto a RLS. El cliente
`service_role` queda reservado para dos casos donde no hay usuario: el webhook
de Mercado Pago y las tareas programadas.

## Consecuencias

**A favor**
- La atomicidad la garantiza la base de datos, no el código de aplicación.
- Una sola fuente de reglas: da igual si mañana se llama desde una app nativa.
- Menos superficie de ataque: `service_role` casi no se usa.

**En contra**
- Las reglas viven en SQL, menos cómodo de testear que TypeScript.
- Cada cambio de regla es una migración, no un deploy.
- Los tipos generados (`packages/shared/src/database.types.ts`) hay que
  regenerarlos tras cada migración con `supabase gen types`.

## Relación con otras decisiones

- [[ADR-002-Validacion-manual]]: `revisar_tecnico()` es la implementación.
- [[ADR-003-Pagos-payout-manual]]: `generar_liquidaciones()` y
  `marcar_liquidacion_pagada()` son la implementación.
- [[ADR-004-Notificaciones-push]]: en Fase 1 las notificaciones son in-app
  (tabla `notifications` + Realtime). WhatsApp queda para Fase 2.
