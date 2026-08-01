---
tipo: arquitectura
estado: activo
actualizado: 2026-08-01
tags: [repo, estructura]
---
# Estructura del Monorepo

```text
yasta/
  apps/web/            — Next.js App Router (PWA), rutas (cliente)/(tecnico)/(admin)
  supabase/
    migrations/        — SQL versionado (ej. 00001_initial_schema.sql)
    functions/         — Edge Functions (Deno)
    seed.sql           — Datos iniciales
  packages/shared/     — Tipos TS generados, constantes
  docs/                — Bóveda de Obsidian
  .claude/agents/      — Definiciones de agentes de IA
```

## Convenciones
- Base de datos en snake_case e inglés.
- Documentación en español.
- Tipos de DB generados con `supabase gen types`.
