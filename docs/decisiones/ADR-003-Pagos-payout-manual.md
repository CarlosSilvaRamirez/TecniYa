---
tipo: adr
estado: aceptado
fecha: 2026-08-01
tags: [adr, pagos]
---
# ADR 003: Pagos con Mercado Pago y Payout Manual

## Contexto
El modelo de negocio requiere cobrar la comisión por adelantado. Usar cuentas marketplace con split automático de pagos tiene costos fijos más altos, requisitos técnicos más complejos, y a veces restricciones legales fuertes para empresas recién creadas.

## Decisión
En la Fase 1, el cliente pagará el 100% del servicio por adelantado a través de **Mercado Pago Checkout Pro** (que acepta Yape). El dinero entrará a la cuenta del fundador. El sistema generará un reporte semanal (batch) con los montos a transferir a cada técnico, y el fundador realizará los payouts (pagos) manualmente vía Yape/Plin.

## Consecuencias
- Desarrollo e integración de pagos más simple y rápido.
- Sin costos extra de plataformas complejas de marketplace.
- Requiere tiempo semanal del fundador para realizar transferencias.
- Es imperativo mantener un registro exacto en la base de datos (tablas `payments` y `payouts`) para evitar errores humanos.
