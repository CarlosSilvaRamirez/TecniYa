import { NextResponse, type NextRequest } from "next/server";
import { consultarPago, firmaValida } from "@/lib/mercadopago";
import { createAdminClient } from "@/lib/supabase/admin";
import { splitAmount } from "@yasta/shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Webhook de Mercado Pago.
 *
 * Reglas de la casa:
 *  1. Se verifica la firma antes de tocar nada.
 *  2. El importe y el estado se leen de la API, nunca del cuerpo recibido.
 *  3. `webhook_events` da idempotencia: Mercado Pago reintenta y no queremos
 *     registrar el mismo pago dos veces.
 *
 * Siempre respondemos 200 salvo error real de nuestro lado: un 4xx haría que
 * Mercado Pago reintente eternamente un evento que nunca vamos a procesar.
 */
export async function POST(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const cuerpo = (await request.json().catch(() => ({}))) as {
      type?: string;
      topic?: string;
      data?: { id?: string };
      id?: string | number;
    };

    const tipo = cuerpo.type ?? cuerpo.topic ?? url.searchParams.get("type") ?? url.searchParams.get("topic");
    const dataId =
      cuerpo.data?.id ??
      (cuerpo.id ? String(cuerpo.id) : null) ??
      url.searchParams.get("data.id") ??
      url.searchParams.get("id");

    if (tipo !== "payment" || !dataId) {
      return NextResponse.json({ ignorado: true }, { status: 200 });
    }

    if (
      !firmaValida({
        cabeceraFirma: request.headers.get("x-signature"),
        cabeceraRequestId: request.headers.get("x-request-id"),
        dataId: String(dataId),
      })
    ) {
      console.warn("[mercadopago] firma inválida para el pago", dataId);
      return NextResponse.json({ error: "Firma inválida" }, { status: 401 });
    }

    const admin = createAdminClient();

    // Idempotencia: si ya procesamos este evento, salimos sin tocar la BD.
    const { error: duplicado } = await admin
      .from("webhook_events")
      .insert({ source: "mercadopago", external_id: String(dataId), payload: cuerpo });

    if (duplicado?.code === "23505") {
      return NextResponse.json({ duplicado: true }, { status: 200 });
    }

    const pago = await consultarPago(String(dataId));
    const requestId = pago?.external_reference;
    if (!requestId) {
      return NextResponse.json({ ignorado: "sin external_reference" }, { status: 200 });
    }

    const { data: job } = await admin
      .from("jobs")
      .select("id, agreed_price, technician_id")
      .eq("request_id", requestId)
      .maybeSingle();

    if (!job) {
      console.warn("[mercadopago] pago sin trabajo asociado", requestId);
      return NextResponse.json({ ignorado: "sin job" }, { status: 200 });
    }

    const estado = pago.status; // approved | pending | rejected | refunded…
    const monto = Number(pago.transaction_amount ?? job.agreed_price);
    const { platformFee, technicianAmount } = splitAmount(monto);

    if (estado === "approved") {
      // La fila `pending` la crea `aceptar_oferta`; aquí solo se completa.
      const { data: existente } = await admin
        .from("payments")
        .select("id")
        .eq("job_id", job.id)
        .maybeSingle();

      const datos = {
        job_id: job.id,
        amount_total: monto,
        platform_fee: platformFee,
        technician_amount: technicianAmount,
        mp_payment_id: String(pago.id),
        payment_method: pago.payment_method_id ?? null,
        status: "held" as const,
      };

      if (existente) {
        await admin.from("payments").update(datos).eq("id", existente.id);
      } else {
        await admin.from("payments").insert(datos);
      }

      await admin.from("notifications").insert([
        {
          recipient_id: job.technician_id,
          type: "pago_recibido",
          payload: { request_id: requestId, monto },
          status: "sent" as const,
          sent_at: new Date().toISOString(),
        },
      ]);
    } else if (estado === "refunded" || estado === "charged_back") {
      await admin
        .from("payments")
        .update({ status: "refunded", mp_payment_id: String(pago.id) })
        .eq("job_id", job.id);
      await admin.from("service_requests").update({ status: "refunded" }).eq("id", requestId);
    }

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    console.error("[mercadopago] error procesando el webhook:", error);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}
