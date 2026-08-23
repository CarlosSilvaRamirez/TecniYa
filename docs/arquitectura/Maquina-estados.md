---
tipo: arquitectura
estado: activo
actualizado: 2026-08-10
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

## Quién dispara cada transición

Todas las transiciones pasan por una función RPC ([[Automatizaciones]]); no hay
`UPDATE` de estado directo desde la app.

| Transición | Función | Guarda |
|---|---|---|
| → `submitted` / `matching` | `crear_solicitud` | Rol cliente; una solicitud viva por rubro. |
| `matching` → `accepted` | `aceptar_oferta` | Bloqueo `FOR UPDATE`: solo gana un técnico. |
| `accepted` → `en_route` | `avanzar_trabajo` | **Exige pago en `paid`/`held`/`released`.** |
| `en_route` → `in_progress` | `avanzar_trabajo` | Registra `jobs.arrived_at`. |
| `in_progress` → `completed` | `avanzar_trabajo` | Registra `finished_at` y `auto_confirm_deadline`. |
| `completed` → `confirmed` | `confirmar_trabajo` / `auto_confirmar_trabajos` | Libera el pago e inserta la calificación. |
| `confirmed` → `paid_out` | `generar_liquidaciones` | Agrupa el pago en un payout. |
| → `cancelled` | `cancelar_solicitud` | Solo si todavía no hay dinero cobrado. |
| → `expired` | `ejecutar_ronda_matching` | Radio agotado y sin ofertas vivas. |

> Nota: el pago ocurre **entre** `accepted` y `en_route`. El precio lo propone
> el técnico al aceptar, no se fija de antemano.

## Flujos Alternos
- **expired**: Ningún técnico aceptó tras múltiples rondas de ampliación de radio.
- **cancelled**: Cancelado antes de ejecución. Requiere reglas de reembolso.
- **disputed**: Problema reportado. → Puede terminar en **refunded** o **resolved**.
