---
tipo: arquitectura
estado: activo
actualizado: 2026-08-01
tags: [automatizacion, funciones]
---
# Automatizaciones

## Edge Functions (Síncronas)
- `submit-request`: Valida entrada, clasifica con IA opcional (Haiku), inicia matching.
- `accept-offer`: Transacción (primera aceptación gana), crea `job`, genera preferencia MP.
- `job-progress`: Marcar llegadas y finalización.
- `confirm-job`: Confirma finalización exitosa.
- `open-dispute`: Inicia disputa y aplica reglas simples.
- `admin-verify-technician`: Aprobar/rechazar técnicos.

## Cron (pg_cron → Edge Functions)
- **1-2 min**: Expirar ofertas y ampliar radio de búsqueda.
- **Cada hora**: Recordatorios de citas.
- **Diario**: Auto-confirmación de jobs > 24h; evaluación de suspensiones automáticas por rating bajo.
- **Semanal**: Generar reporte de payout batch.
- **Mensual**: Calcular ranking y técnico del mes.

## Webhooks
- `mp-webhook`: Recibe eventos de Mercado Pago. Si aprueba, pasa solicitud de `accepted` a `en_route`. Idempotencia vía `webhook_events`.

## Realtime
- Canal `/technician/{id}`: Ofertas entrantes.
- Canal `/request/{id}`: Actualizaciones en vivo para el cliente.
