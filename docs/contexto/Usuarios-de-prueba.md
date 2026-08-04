---
tipo: contexto
estado: vivo
actualizado: 2026-08-03
tags: [pruebas, auth, entorno]
---
# Usuarios de Prueba

Creados el 2026-08-03 en el proyecto Supabase de desarrollo (`xhzckzbcrltjvvkdbwsc`).
**Solo para desarrollo.** Eliminarlos antes de abrir el proyecto a usuarios reales.

Contraseña común: `YastaPrueba123!`

| Correo | Rol | Notas |
|---|---|---|
| `admin@yasta.pe` | `admin` | Administrador Yasta. Para el panel de verificación. |
| `cliente@yasta.pe` | `client` | Rosa Cliente Prueba. |
| `tecnico@yasta.pe` | `technician` | Luis Técnico Prueba. Ya **aprobado**, base en el centro de Piura (`-80.632, -5.194`), radio de 8 km, rubros Electricista y Gasfitero. |

## Detalles

El rol `admin` **no se puede obtener registrándose**: `handle_new_user` degrada cualquier
valor distinto de `client`/`technician` a `client` (ver [[Esquema-base-datos]]). Se asignó
con `service_role`, que es la única vía. Lo mismo aplica al `status = 'approved'` del técnico.

Para probar el panel de verificación con un técnico pendiente, basta con volver a poner
su `status` en `pending_review` desde el dashboard de Supabase, o registrar un técnico
nuevo por el flujo normal (entra en `pending_review` automáticamente).

## Configuración de Auth

Se ejecutó `supabase config push`, que dejó el proyecto remoto así:
- **Confirmación por correo desactivada** (`enable_confirmations = false`): el registro
  devuelve sesión al instante. Es lo más rápido para el MVP y evita el límite de envíos
  del free tier. Habrá que reactivarla, o validar por teléfono, antes de producción.
- `site_url = http://localhost:3000` y `additional_redirect_urls` apuntando a `/auth/callback`.
- Efecto colateral: el push también desactivó la inscripción de MFA TOTP, que el proyecto
  tenía activa por defecto. No está en el [[Roadmap]], pero queda anotado.
