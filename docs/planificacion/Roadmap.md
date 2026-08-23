---
tipo: planificacion
estado: activo
actualizado: 2026-08-10
tags: [roadmap, plan]
---
# Roadmap

## Fase 0 (Setup) — hecha
- Cuentas Vercel / Supabase / Mercado Pago.
- Definición de base de datos y seeders.

## Fase 1 (MVP) — implementada, pendiente de despliegue
1. ✅ Auth + Perfiles.
2. ✅ Onboarding técnico + Panel admin de verificación (manual).
3. ✅ Solicitud de cliente + Matching por rondas + Realtime.
4. ✅ Pagos con MP Checkout Pro + Webhook firmado e idempotente.
5. ✅ Flujo de ejecución del servicio (en camino, llegada, fin).
6. ✅ Auto-confirmación a las 24 h y calificaciones.
7. ✅ Liquidaciones semanales (generación y marcado manual del pago).
8. ✅ Crons y notificaciones **in-app** (Realtime). Push nativo queda para Fase 2.

Falta para darla por cerrada: aplicar `00003`/`00004` al proyecto remoto,
credenciales reales de Mercado Pago y la UI de subida de fotos.
Ver [[Estado-actual]].

## Fase 2
- Notificaciones vía WhatsApp Cloud API (**explícitamente fuera de Fase 1**).
- Notificaciones push nativas (Web Push).
- Clasificación avanzada con IA (texto/foto/audio).
- Validación de identidad automática.
- Suscripciones para negocios.
- Ranking mensual con incentivos.

## Fase 3
- Expansión a otras ciudades (el esquema ya soporta multi-zona).
- Split automático MP (Marketplace mode).
- App nativa si hace falta.
