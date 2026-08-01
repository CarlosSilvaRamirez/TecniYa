---
tipo: adr
estado: aceptado
fecha: 2026-08-01
tags: [adr, notificaciones]
---
# ADR 004: Notificaciones Push (MVP)

## Contexto
Los técnicos y clientes necesitan enterarse de eventos importantes (ofertas, confirmaciones). WhatsApp Cloud API es el objetivo ideal, pero tiene un costo por conversación y requiere la verificación de un negocio en Meta.

## Decisión
En la Fase 1, Yasta dependerá de **Notificaciones Web Push** (PWA). Sin embargo, se diseñará la base de datos con una abstracción de canal (`tabla notifications` + `dispatcher`) para que enchufar WhatsApp en el futuro no requiera un refactor masivo de la lógica de negocio. Además, se agregarán botones tipo `wa.me` en la UI para contacto humano directo.

## Consecuencias
- 100% gratuito.
- Menor tasa de apertura/entrega comparado con WhatsApp (los usuarios de iOS suelen tener problemas con Push PWA si no instalan la app).
- Preparado para migrar a WhatsApp en Fase 2.
