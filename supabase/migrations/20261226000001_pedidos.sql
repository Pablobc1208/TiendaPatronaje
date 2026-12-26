-- Migración: 20261226000001_pedidos.sql
-- Pedidos, líneas de pedido (instantánea) y registro idempotente de eventos de Stripe.
-- Las tres tablas tienen RLS activada sin políticas públicas: solo accesibles por service role
-- desde las Edge Functions (en EPIC5 se añadirán políticas para el cliente sobre sus pedidos).

-- 1. Tabla de pedidos
-- usuario_id queda nullable en EPIC3 (compra como invitado) y se vinculará en EPIC5.
-- El índice sobre stripe_session_id se crea implícitamente por la restricción UNIQUE.
CREATE TABLE IF NOT EXISTS pedidos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid,
  email_entrega text NOT NULL,
  nombre_cliente text,
  pais_cliente text,
  estado text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'pagado', 'caducado', 'fallido')),
  moneda text NOT NULL DEFAULT 'EUR' CHECK (moneda = 'EUR'),
  total_centimos integer NOT NULL CHECK (total_centimos >= 0),
  base_imponible_centimos integer NOT NULL CHECK (base_imponible_centimos >= 0),
  iva_centimos integer NOT NULL CHECK (iva_centimos >= 0),
  tipo_iva_porcentaje integer NOT NULL DEFAULT 21 CHECK (tipo_iva_porcentaje >= 0 AND tipo_iva_porcentaje <= 100),
  stripe_session_id text UNIQUE,
  stripe_payment_intent_id text,
  creado_en timestamptz NOT NULL DEFAULT now(),
  pagado_en timestamptz,
  CONSTRAINT chk_pedidos_cuadre_iva CHECK (base_imponible_centimos + iva_centimos = total_centimos)
);

-- 2. Tabla de líneas de pedido (instantánea de nombre, talla y precio en el momento de la compra)
-- variante_id es nullable con ON DELETE SET NULL para conservar el historial aunque se borre una variante.
-- UNIQUE (pedido_id, variante_id) impide duplicar la misma talla en un pedido (máx. 1 unidad por variante).
CREATE TABLE IF NOT EXISTS lineas_pedido (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pedido_id uuid NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  variante_id uuid REFERENCES variantes_producto(id) ON DELETE SET NULL,
  nombre_patron text NOT NULL,
  talla text NOT NULL,
  precio_centimos integer NOT NULL CHECK (precio_centimos >= 0),
  CONSTRAINT uq_lineas_pedido_variante UNIQUE (pedido_id, variante_id)
);

-- 3. Tabla de eventos de Stripe procesados (idempotencia del webhook)
CREATE TABLE IF NOT EXISTS eventos_stripe (
  evento_id text PRIMARY KEY,
  tipo text NOT NULL,
  procesado_en timestamptz NOT NULL DEFAULT now()
);

-- 4. Índices para optimizar consultas habituales
CREATE INDEX IF NOT EXISTS idx_pedidos_usuario_id ON pedidos (usuario_id);
CREATE INDEX IF NOT EXISTS idx_lineas_pedido_pedido_id ON lineas_pedido (pedido_id);

-- 5. Row Level Security (RLS) sin políticas públicas
ALTER TABLE pedidos ENABLE ROW LEVEL SECURITY;
ALTER TABLE lineas_pedido ENABLE ROW LEVEL SECURITY;
ALTER TABLE eventos_stripe ENABLE ROW LEVEL SECURITY;

-- 6. Revocar todo acceso a roles anon y authenticated (solo accesible vía service role)
REVOKE ALL ON pedidos, lineas_pedido, eventos_stripe FROM anon, authenticated;

-- 7. Permisos explícitos para service_role (las Edge Functions la usan y este proyecto no concede
-- permisos por defecto sobre las tablas, como se comprobó en EPIC2)
GRANT SELECT, INSERT, UPDATE ON pedidos, lineas_pedido TO service_role;
GRANT SELECT, INSERT ON eventos_stripe TO service_role;
GRANT SELECT ON categorias, productos, variantes_producto, archivos_variante TO service_role;
