---
tipo: adr
estado: aceptado
fecha: 2026-08-01
tags: [adr, seguridad]
---
# ADR 002: Validación de Identidad Manual (MVP)

## Contexto
Es vital asegurar la confianza en el marketplace verificando a los técnicos, pero los servicios de validación biométrica/documental automáticos tienen costos por llamada que no encajan en el presupuesto inicial (<$60/mes).

## Decisión
En la Fase 1, la validación será completamente **manual**. El técnico subirá fotos de su DNI y una selfie al registrarse. El fundador aprobará o rechazará cada perfil desde un panel de administración simple viendo estos documentos.

## Consecuencias
- Costo cero en validaciones.
- Mayor carga operativa para el fundador (asumible en etapas tempranas).
- Se pospone la validación automática con IA/APIs de terceros para la Fase 2.
