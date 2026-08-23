import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Faltan credenciales de Supabase en las variables de entorno.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function main() {
  console.log("Iniciando creación de usuarios...");

  // 1. Cliente
  const { data: clientAuth, error: clientErr } = await supabase.auth.admin.createUser({
    email: 'cliente@test.com',
    password: 'password123',
    email_confirm: true,
    user_metadata: { role: 'client', full_name: 'Juan Cliente' }
  });
  if (clientErr) console.log("Aviso (Cliente):", clientErr.message);

  // 2. Admin
  const { data: adminAuth, error: adminErr } = await supabase.auth.admin.createUser({
    email: 'admin@test.com',
    password: 'password123',
    email_confirm: true,
    user_metadata: { role: 'client', full_name: 'Jefe Admin' }
  });
  if (adminErr) console.log("Aviso (Admin):", adminErr.message);

  // 3. Técnico
  const { data: techAuth, error: techErr } = await supabase.auth.admin.createUser({
    email: 'tecnico@test.com',
    password: 'password123',
    email_confirm: true,
    user_metadata: { role: 'technician', full_name: 'Pedro Técnico' }
  });
  if (techErr) console.log("Aviso (Técnico):", techErr.message);

  console.log("Usuarios creados en Auth. Esperando que se ejecuten los Triggers (2 seg)...");
  await new Promise(r => setTimeout(r, 2000));

  // Ajustar rol de Admin
  if (adminAuth?.user) {
    await supabase.from('profiles').update({ role: 'admin' }).eq('id', adminAuth.user.id);
  }

  // Configurar Técnico
  if (techAuth?.user) {
    const techId = techAuth.user.id;
    // Obtener un rubro cualquiera (ej. Electricista)
    const { data: trades } = await supabase.from('trades').select('id').limit(1);
    
    // Aprobar técnico y ponerle ubicación base en Lima (Cercado) -> LNG LAT
    await supabase.from('technicians').update({
      status: 'approved',
      base_location: 'POINT(-77.0282 -12.0432)'
    }).eq('id', techId);

    if (trades && trades.length > 0) {
      await supabase.from('technician_trades').insert({
        technician_id: techId,
        trade_id: trades[0].id
      });
    }
  }

  console.log("======================================");
  console.log("✅ Cuentas listas para probar:");
  console.log("Cliente: cliente@test.com / password123");
  console.log("Técnico: tecnico@test.com / password123");
  console.log("Admin:   admin@test.com   / password123");
  console.log("======================================");
}

main();
