---
tipo: planificacion
estado: activo
actualizado: 2026-08-01
tags: [riesgos, decisiones]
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
- Porcentaje exacto de comisión (entre 15% y 20%).
- Política de cancelación y reembolso detallada.
- Precio fijo por catálogo vs Precio negociado/estimado.
- Cobertura geográfica exacta inicial dentro de Piura.
