import "server-only";
import crypto from "node:crypto";
import { MercadoPagoConfig, Payment, Preference } from "mercadopago";

/**
 * Integración con Mercado Pago Checkout Pro.
 *
 * El dinero se cobra completo al cliente y Yasta lo retiene (`payments.status`
 * pasa a `held`). Se libera al confirmarse el trabajo y se transfiere al técnico
 * en la liquidación semanal — ver [[ADR-003-Pagos-payout-manual]].
 */

const ACCESS_TOKEN = process.env.MERCADOPAGO_ACCESS_TOKEN ?? "";

/** Sin credenciales el checkout se salta y el pago se marca a mano en pruebas. */
export const mercadoPagoConfigurado = ACCESS_TOKEN.length > 20;

function cliente() {
  if (!mercadoPagoConfigurado) {
    throw new Error("Falta MERCADOPAGO_ACCESS_TOKEN en el entorno.");
  }
  return new MercadoPagoConfig({
    accessToken: ACCESS_TOKEN,
    options: { timeout: 8000 },
  });
}

export function urlBase(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000")
  );
}

export type Preferencia = { url: string; preferenceId: string };

/** Crea la preferencia de pago de una solicitud ya aceptada por un técnico. */
export async function crearPreferencia(params: {
  requestId: string;
  titulo: string;
  monto: number;
  emailCliente?: string | null;
}): Promise<Preferencia> {
  const host = urlBase();
  const preference = new Preference(cliente());

  const resultado = await preference.create({
    body: {
      items: [
        {
          id: params.requestId,
          title: params.titulo.slice(0, 120),
          quantity: 1,
          unit_price: Number(params.monto),
          currency_id: "PEN",
        },
      ],
      payer: params.emailCliente ? { email: params.emailCliente } : undefined,
      back_urls: {
        success: `${host}/solicitudes/${params.requestId}?pago=exito`,
        failure: `${host}/solicitudes/${params.requestId}?pago=fallo`,
        pending: `${host}/solicitudes/${params.requestId}?pago=pendiente`,
      },
      auto_return: "approved",
      external_reference: params.requestId,
      notification_url: `${host}/api/webhooks/mercadopago`,
      statement_descriptor: "YASTA",
    },
    // Evita duplicar la preferencia si el cliente pulsa dos veces.
    requestOptions: { idempotencyKey: `pref-${params.requestId}` },
  });

  const url = resultado.init_point ?? resultado.sandbox_init_point;
  if (!url || !resultado.id) {
    throw new Error("Mercado Pago no devolvió una URL de pago.");
  }

  return { url, preferenceId: String(resultado.id) };
}

/** Consulta el pago real en la API; nunca se confía en el cuerpo del webhook. */
export async function consultarPago(pagoId: string) {
  const payment = new Payment(cliente());
  return payment.get({ id: pagoId });
}

/**
 * Verifica la firma `x-signature` del webhook (HMAC-SHA256 con la clave secreta
 * del panel de Mercado Pago). Si no hay secreto configurado no se bloquea nada,
 * pero se deja constancia en el log: en producción debe estar puesto.
 */
export function firmaValida(params: {
  cabeceraFirma: string | null;
  cabeceraRequestId: string | null;
  dataId: string | null;
}): boolean {
  const secreto = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  if (!secreto) {
    console.warn("[mercadopago] MERCADOPAGO_WEBHOOK_SECRET sin configurar: firma no verificada.");
    return true;
  }
  if (!params.cabeceraFirma || !params.dataId) return false;

  const partes = Object.fromEntries(
    params.cabeceraFirma.split(",").map((p) => {
      const [clave, valor] = p.split("=");
      return [clave?.trim(), valor?.trim()];
    })
  );

  const ts = partes["ts"];
  const hash = partes["v1"];
  if (!ts || !hash) return false;

  const plantilla = `id:${params.dataId.toLowerCase()};request-id:${params.cabeceraRequestId ?? ""};ts:${ts};`;
  const esperado = crypto.createHmac("sha256", secreto).update(plantilla).digest("hex");

  const a = Buffer.from(esperado);
  const b = Buffer.from(hash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
