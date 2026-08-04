-- =============================================================================
-- Datos iniciales de Yasta — rubros (trades) del mercado de Piura.
-- Rangos de precio referenciales en soles (PEN) para un servicio a domicilio.
-- Idempotente: se puede volver a ejecutar sin duplicar.
-- =============================================================================

INSERT INTO public.trades (name, description, price_range_min, price_range_max) VALUES
  ('Electricista',            'Instalación y reparación eléctrica: tomacorrientes, tableros, cortocircuitos, luminarias.', 50.00,  250.00),
  ('Gasfitero',               'Fugas de agua, desatoros, instalación de grifería, tanques e inodoros.',                    60.00,  300.00),
  ('Técnico en refrigeración','Aire acondicionado, refrigeradoras y congeladoras: mantenimiento y recarga de gas.',        80.00,  400.00),
  ('Técnico en lavadoras',    'Diagnóstico y reparación de lavadoras y secadoras.',                                        70.00,  300.00),
  ('Cerrajero',               'Apertura de puertas, cambio de cerraduras y duplicado de llaves.',                          50.00,  200.00),
  ('Pintor',                  'Pintado de interiores y exteriores, resane de paredes y acabados.',                        100.00, 800.00),
  ('Carpintero',              'Muebles a medida, reparación de puertas, closets y melamina.',                              80.00,  600.00),
  ('Albañil',                 'Obras menores: tarrajeo, enchapes, muros y reparación de pisos.',                          100.00, 900.00),
  ('Técnico en cómputo',      'Reparación de PC y laptops, instalación de software y limpieza de equipos.',                50.00,  250.00),
  ('Técnico en redes',        'Instalación de internet, routers, cableado de red y cámaras de seguridad.',                 70.00,  400.00),
  ('Gasista',                 'Instalación y mantenimiento de cocinas, terma a gas y balones.',                            60.00,  300.00),
  ('Vidriero',                'Instalación y cambio de vidrios, ventanas y mamparas.',                                     80.00,  500.00),
  ('Jardinero',               'Corte de césped, poda de árboles y mantenimiento de jardines.',                             50.00,  250.00),
  ('Fumigador',               'Control de plagas: insectos, roedores y desinfección de ambientes.',                        80.00,  350.00),
  ('Servicio de limpieza',    'Limpieza profunda de viviendas, oficinas y post-obra.',                                     70.00,  300.00),
  ('Mudanzas y fletes',       'Transporte de muebles y enseres dentro de la ciudad.',                                     100.00, 600.00)
ON CONFLICT (name) DO UPDATE
  SET description     = EXCLUDED.description,
      price_range_min = EXCLUDED.price_range_min,
      price_range_max = EXCLUDED.price_range_max;
