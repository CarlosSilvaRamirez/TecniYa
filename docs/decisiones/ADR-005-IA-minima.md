---
tipo: adr
estado: aceptado
fecha: 2026-08-01
tags: [adr, ia]
---
# ADR 005: IA Mínima en MVP

## Contexto
Aunque IAs como Claude pueden clasificar solicitudes a partir de audios y fotos (ej. determinar rubro, urgencia y precio), su uso extensivo en cada solicitud incrementaría el costo operativo.

## Decisión
En la Fase 1, el cliente elegirá su rubro de una lista manual e ingresará descripción y fotos. Claude (usando un modelo rápido y económico como Haiku) **solo** se utilizará de forma opcional para sugerir la urgencia y el rango de precio a partir del texto ingresado, manteniendo el costo bajo (~$1–3/mes).

## Consecuencias
- Mantiene la inversión en APIs de IA al mínimo.
- La experiencia del usuario es más manual (debe elegir el rubro y tipear).
- Funcionalidades avanzadas como procesamiento de audios se relegan a la Fase 2.
