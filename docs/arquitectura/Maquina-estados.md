---
tipo: arquitectura
estado: activo
actualizado: 2026-08-01
tags: [estado, logica]
---
# Máquina de Estados (Solicitudes)

Ciclo de vida de `service_requests.status`.

## Flujo Principal
1. **draft**: Cliente está armando la solicitud.
2. **submitted**: Cliente envió la solicitud. *Dispara Edge Function de matching.*
3. **matching**: Sistema buscando técnicos.
4. **accepted**: Un técnico aceptó. Esperando pago del cliente (plazo corto).
5. **en_route**: Pagado. Técnico en camino al domicilio.
6. **in_progress**: Técnico reportó llegada.
7. **completed**: Técnico reportó fin de trabajo.
8. **confirmed**: Cliente confirmó (o cron 24h auto-confirmó). *Marca pago como released para próximo payout.*
9. **paid_out**: Se incluyó en el payout semanal.

## Flujos Alternos
- **expired**: Ningún técnico aceptó tras múltiples rondas de ampliación de radio.
- **cancelled**: Cancelado antes de ejecución. Requiere reglas de reembolso.
- **disputed**: Problema reportado. → Puede terminar en **refunded** o **resolved**.
