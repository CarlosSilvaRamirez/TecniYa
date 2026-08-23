# Yasta

**Yasta** es un marketplace que conecta clientes con técnicos independientes a domicilio en Piura, operando con la mínima intervención humana posible y la mínima inversión inicial.

## Visión General
- **Stack**: Next.js PWA, Supabase, Mercado Pago, Vercel.
- **Monetización**: Comisión por transacción pagada por adelantado.
- **Operación**: Mínimo esfuerzo manual. La IA asiste donde aporta valor sin incrementar los costos de manera significativa.

## Puesta en marcha

```bash
npm install
cp apps/web/.env.example apps/web/.env.local   # y rellena las credenciales
npx supabase db push                            # aplica las migraciones
npm run dev
```

Tras cada migración conviene regenerar los tipos de la base de datos:

```bash
npx supabase gen types typescript --linked > packages/shared/src/database.types.ts
```

### Variables de entorno

Están documentadas una por una en `apps/web/.env.example`. Las
imprescindibles para arrancar en local son las tres de Supabase; sin las de
Mercado Pago la app funciona pero el botón de pago avisa de que el cobro no
está habilitado.

### Tareas programadas

`GET /api/cron/expirar-ofertas`, `/api/cron/auto-confirmar` y
`/api/cron/liquidaciones`, protegidas con `CRON_SECRET`. El calendario vive en
`apps/web/vercel.json`. Para dispararlas a mano:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/expirar-ofertas
```

## Documentación
La documentación del proyecto se maneja como una bóveda de Obsidian en la carpeta `docs/`.
Para leerla:
1. Instala [Obsidian](https://obsidian.md/).
2. Abre la carpeta `docs/` de este repositorio como una nueva bóveda en Obsidian.
3. El punto de entrada es la nota `00-Inicio.md`.

También puedes leer los archivos Markdown directamente en GitHub o tu editor de código.
