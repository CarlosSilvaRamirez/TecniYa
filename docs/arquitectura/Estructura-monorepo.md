---
tipo: arquitectura
estado: activo
actualizado: 2026-08-03
tags: [repo, estructura, monorepo]
---
# Estructura del Monorepo

Monorepo con **npm workspaces**. Todos los comandos se ejecutan desde la raíz.

```text
yasta/
  package.json         — raíz: workspaces "apps/*" y "packages/*"
  .gitignore
  apps/web/            — Next.js 16 App Router (PWA)
    next.config.ts     — transpilePackages: ["@yasta/shared"]
    src/
      app/
        (cliente)/     — solicitar, mis-servicios
        (tecnico)/     — ofertas, mis-trabajos
        (admin)/       — verificar
        auth/          — login, registro
      lib/supabase/
        client.ts      — navegador (anon key)
        server.ts      — Server Components (anon key + cookies)
        admin.ts       — service_role, marcado `server-only`
      middleware.ts    — refresco de sesión
  supabase/
    config.toml        — project_id del proyecto vinculado
    migrations/        — SQL versionado (00001, 00002)
    functions/         — Edge Functions (Deno) — aún vacío
    seed.sql           — Rubros iniciales
  packages/shared/     — paquete @yasta/shared
    src/
      index.ts
      database.types.ts — generado por `supabase gen types` (UTF-8)
      constants.ts      — constantes de negocio y etiquetas en español
      types.ts          — atajos a filas y enums de la BD
  docs/                — Bóveda de Obsidian
  .claude/agents/      — Definiciones de agentes de IA
```

## Scripts (raíz)

| Script | Qué hace |
|---|---|
| `npm run dev` | Levanta `apps/web` en http://localhost:3000 |
| `npm run build` | Build de producción de `apps/web` |
| `npm run lint` | ESLint sobre `apps/web` |
| `npm run db:push` | Aplica las migraciones pendientes al proyecto vinculado |
| `npm run db:seed` | Aplica migraciones **y** `seed.sql` |
| `npm run db:types` | Regenera `packages/shared/src/database.types.ts` desde la BD |

`db:push`, `db:seed` y `db:types` necesitan la variable `SUPABASE_DB_PASSWORD` o pedirán la contraseña de la base de datos.

> `npm run db:types` debe ejecutarse vía npm (cmd), no redirigiendo la salida desde PowerShell: `>` en PowerShell 5.1 escribe UTF-16 y rompe el archivo.

## Convenciones
- Base de datos en snake_case e inglés.
- Documentación y textos de interfaz en español.
- Las constantes de negocio (comisión, radios de matching, TTL de ofertas) viven **solo** en `@yasta/shared/constants.ts`, para que la app web y las Edge Functions no se desincronicen.
