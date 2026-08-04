---
tipo: planificacion
estado: activo
actualizado: 2026-08-03
tags: [riesgos, decisiones, deuda-tecnica]
---
# Riesgos y Decisiones Pendientes

## Riesgos Identificados
- **Cuenta MP personal vs empresa (RUC) y límites de retención**: El dinero retenido es un pasivo; es necesaria la formalización tributaria (RUS/RER).
- **Desintermediación**: El cliente y técnico se arreglan por fuera. Se requieren mitigaciones.
- **Verificación WhatsApp Business**: Requerido para la fase 2.
- **Límites free tier de Supabase**: Pausa por inactividad tras una semana y límite de 500MB en BD.
- **Límites pg_cron**: Mínimo 1 minuto. Analizar qué pasa si un cron falla (resiliencia de estados).
- **Seguridad de fotos DNI**: Políticas sobre bucket privado y tiempo de retención.
- **Disponibilidad real de técnicos**: Matching contra técnicos que no responden degrada la experiencia.
- **Fraude en confirmación de trabajos**: Falsos reportes de culminación.

## Decisiones por tomar (Pendientes antes de codificar)
- ~~Porcentaje exacto de comisión (entre 15% y 20%)~~ → **15%**, fijado en `@yasta/shared/constants.ts` (`PLATFORM_FEE_RATE`) el 2026-08-03.
- Política de cancelación y reembolso detallada.
- Precio fijo por catálogo vs Precio negociado/estimado.
- Cobertura geográfica exacta inicial dentro de Piura.

## Deuda Técnica Abierta
Registrada el 2026-08-03 al cerrar los cimientos (ver [[2026-08-03]]).

- **Pantallas sin lógica**: las rutas de `(cliente)`, `(tecnico)` y `(admin)`, junto con los formularios de `/auth/login` y `/auth/registro`, son placeholders estáticos. Ningún componente llama todavía a Supabase. *Crítico — se resuelve en Fase 1.1.*
- **Middleware no protege rutas**: solo refresca la sesión. No bloquea el acceso anónimo ni redirige según el rol del usuario. *Crítico — se resuelve en Fase 1.1.*
- **`middleware.ts` deprecado**: Next 16 pide migrar a la convención `proxy.ts`. Hoy solo emite un warning en build. *Media.*
- **Sin Edge Functions**: `supabase/functions/` está vacío. Faltan el motor de matching (rondas, expansión de radio, expiración de ofertas) y el webhook de Mercado Pago, que son los únicos autorizados a escribir en `request_offers`, `jobs` y `payments`. *Crítico a partir de Fase 1.3.*
- **Confirmación de correo desactivada**: se apagó el 2026-08-03 para acelerar el MVP (ver [[Usuarios-de-prueba]]). Cualquiera puede registrarse con un correo que no le pertenece. Antes de producción hay que reactivarla o sustituirla por validación de teléfono. *Alta antes del lanzamiento.*
- **Usuarios de prueba en la base de desarrollo**: `admin@yasta.pe`, `cliente@yasta.pe` y `tecnico@yasta.pe` con contraseña conocida. Eliminarlos antes de abrir a usuarios reales. *Alta antes del lanzamiento.*
- **Agente documentador poco fiable**: en la sesión del 2026-08-03 reportó haber actualizado la bóveda sin escribir ningún archivo, y su borrador contenía columnas y funciones inexistentes. Revisar `.claude/agents/documentador.md` antes de volver a delegarle.
