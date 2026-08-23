---
tipo: arquitectura
estado: activo
actualizado: 2026-08-10
tags: [automatizacion, funciones, rpc, cron]
---
# Automatizaciones

> Cambio respecto a la versión del 2026-08-01: la lógica de negocio **no** vive en
> Edge Functions sino en funciones de Postgres (`SECURITY DEFINER`) que la app
> invoca por RPC. Ver [[ADR-006-Logica-en-Postgres]].

## Funciones RPC (migración `00003_motor_operativo.sql`)

Todas validan `auth.uid()` por dentro, así que la app web nunca necesita
`service_role` para operar. Las llama Supabase JS con `supabase.rpc(...)`.

| Función | Quién la llama | Qué hace |
|---|---|---|
| `crear_solicitud(...)` | Cliente | Valida, inserta la solicitud y lanza la primera ronda de matching. |
| `ejecutar_ronda_matching(request_id)` | Interna | Crea las ofertas de una ronda, amplía el radio y expira la solicitud si se agotó. |
| `candidatos_para_solicitud(...)` | Interna | Técnicos aprobados, disponibles, del rubro, dentro del radio y sin oferta previa. |
| `aceptar_oferta(offer_id, precio)` | Técnico | Bloquea la solicitud (`FOR UPDATE`), acepta una sola oferta, crea `job` y `payment` en `pending`. |
| `rechazar_oferta(offer_id)` | Técnico | Marca la oferta como rechazada. |
| `avanzar_trabajo(request_id, estado)` | Técnico | Transiciones `en_route → in_progress → completed`, validando el pago. |
| `confirmar_trabajo(request_id, score, comentario)` | Cliente | Confirma, libera el pago y guarda la calificación. |
| `cancelar_solicitud(request_id, motivo)` | Cliente | Cancela solo si todavía no hay dinero cobrado. |
| `guardar_perfil_tecnico(...)` | Técnico | Onboarding: rubros, zona base, radio, DNI y número de Yape. |
| `cambiar_disponibilidad(bool)` | Técnico | Se saca o se mete al motor de matching. |
| `revisar_tecnico(id, aprobar, motivo)` | Admin | Aprueba o rechaza y notifica. |
| `marcar_liquidacion_pagada(id, ref)` | Admin | Cierra un payout con la referencia de Yape. |
| `marcar_notificaciones_leidas(ids)` | Cualquiera | Centro de notificaciones in-app. |
| `notificar(destinatario, tipo, payload)` | Interna | Inserta en `notifications`. |

### Matching por rondas

1. Ronda 1: radio inicial de 5 km. Máximo 12 técnicos, ordenados por
   `weighted_rating` y luego por distancia. Los técnicos sin calificaciones
   entran con una nota base de 4.0 para no quedar fuera por arranque en frío.
2. Cada ronda siguiente suma 5 km, con tope de 20 km.
3. La oferta vive 5 minutos (`OFFER_TTL_SECONDS`).
4. Sin candidatos nuevos y con el radio agotado, la solicitud pasa a `expired`.

Se respeta también el `coverage_radius_meters` que declaró cada técnico: nunca
se le ofrece un trabajo más lejos de lo que dijo cubrir.

## Tareas programadas

Las expone `GET /api/cron/[tarea]`, protegido con `Authorization: Bearer $CRON_SECRET`.
El calendario está en `apps/web/vercel.json`.

| Ruta | Frecuencia | Función |
|---|---|---|
| `/api/cron/expirar-ofertas` | cada minuto | `expirar_ofertas_vencidas()` — expira y relanza rondas. |
| `/api/cron/auto-confirmar` | cada hora | `auto_confirmar_trabajos()` — confirma a las 24 h con 5 estrellas. |
| `/api/cron/liquidaciones` | lunes 10:00 | `generar_liquidaciones()` — agrupa pagos liberados por técnico. |

> El plan Hobby de Vercel limita los crons a una ejecución diaria. En producción
> hace falta plan Pro, o apuntar un programador externo a las mismas rutas.

## Webhook de Mercado Pago

`POST /api/webhooks/mercadopago`:

1. Verifica la firma `x-signature` (HMAC-SHA256 con `MERCADOPAGO_WEBHOOK_SECRET`).
2. Inserta en `webhook_events`; si choca con la clave única, el evento ya se
   procesó y se responde 200 sin tocar nada más.
3. Consulta el pago en la API de Mercado Pago — el cuerpo recibido no se cree.
4. Si está `approved`, completa la fila de `payments` y la deja en `held`.
   Si está `refunded` o `charged_back`, marca el pago y la solicitud como
   reembolsados.

## Realtime

Suscripciones desde el navegador (`SeguimientoVivo` y `CampanaNotificaciones`).
Ninguna trae datos: disparan `router.refresh()` y el servidor vuelve a renderizar
con RLS aplicado.

| Pantalla | Tabla | Filtro |
|---|---|---|
| Seguimiento del cliente | `service_requests` | `id=eq.<solicitud>` |
| Ofertas del técnico | `request_offers` | `technician_id=eq.<uid>` |
| Trabajos del técnico | `jobs` | `technician_id=eq.<uid>` |
| Campana (todos) | `notifications` | `recipient_id=eq.<uid>` |

## Pendiente de Fase 2

- Notificaciones por WhatsApp Cloud API ([[Roadmap]]).
- Clasificación de la solicitud con IA.
- Suspensión automática por rating bajo y ranking mensual.
