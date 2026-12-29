-- Alinea "maquinarias" con src/types/maquinaria.ts, crea los roles del panel
-- y deja la seguridad lista. Requiere 20261018000000_esquema_inicial.sql.

BEGIN;

-- 1. PERFILES Y ROLES ---------------------------------------------------------
CREATE TABLE public.perfiles (
    id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
    nombre TEXT,
    rol TEXT NOT NULL CHECK (rol IN ('admin', 'comercial')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.perfiles ENABLE ROW LEVEL SECURITY;

-- Cada usuario solo puede leer su perfil. Nadie cambia roles desde la web:
-- se asignan en el SQL Editor.
CREATE POLICY "Leer el propio perfil" ON public.perfiles
    FOR SELECT TO authenticated USING (id = (SELECT auth.uid()));

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated;

CREATE OR REPLACE FUNCTION private.tiene_rol(roles TEXT[])
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.perfiles
        WHERE id = (SELECT auth.uid()) AND rol = ANY (roles)
    );
$$;
REVOKE ALL ON FUNCTION private.tiene_rol(TEXT[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.tiene_rol(TEXT[]) TO authenticated;

-- 2. COLUMNAS QUE FALTAN EN MAQUINARIAS ---------------------------------------
ALTER TABLE public.maquinarias
    ADD COLUMN codigo TEXT UNIQUE,
    ADD COLUMN marca TEXT NOT NULL DEFAULT '',
    ADD COLUMN modelo TEXT NOT NULL DEFAULT '',
    ADD COLUMN anio SMALLINT CHECK (anio BETWEEN 1950 AND 2100),
    ADD COLUMN sector TEXT NOT NULL DEFAULT '',
    ADD COLUMN capacidad TEXT NOT NULL DEFAULT '',
    ADD COLUMN potencia_hp NUMERIC(8, 1) CHECK (potencia_hp >= 0),
    ADD COLUMN peso_operativo_kg INTEGER CHECK (peso_operativo_kg >= 0),
    ADD COLUMN galeria TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN descripcion_corta TEXT NOT NULL DEFAULT '',
    ADD COLUMN aplicaciones TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN orden INTEGER NOT NULL DEFAULT 100,
    -- false = borrador u oculto: no sale en la web, pero no se pierde
    ADD COLUMN activo BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

CREATE OR REPLACE FUNCTION public.marcar_actualizacion()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;
CREATE TRIGGER maquinarias_actualizacion BEFORE UPDATE ON public.maquinarias
    FOR EACH ROW EXECUTE FUNCTION public.marcar_actualizacion();

-- 3. POLÍTICAS DE MAQUINARIAS -------------------------------------------------
DROP POLICY "Permitir lectura publica de maquinarias" ON public.maquinarias;

CREATE POLICY "Publico ve equipos activos" ON public.maquinarias
    FOR SELECT TO anon, authenticated USING (activo);
CREATE POLICY "Personal ve todos los equipos" ON public.maquinarias
    FOR SELECT TO authenticated
    USING ((SELECT private.tiene_rol(ARRAY['admin', 'comercial'])));
CREATE POLICY "Admin crea equipos" ON public.maquinarias
    FOR INSERT TO authenticated
    WITH CHECK ((SELECT private.tiene_rol(ARRAY['admin'])));
CREATE POLICY "Admin edita equipos" ON public.maquinarias
    FOR UPDATE TO authenticated
    USING ((SELECT private.tiene_rol(ARRAY['admin'])))
    WITH CHECK ((SELECT private.tiene_rol(ARRAY['admin'])));
CREATE POLICY "Admin elimina equipos" ON public.maquinarias
    FOR DELETE TO authenticated
    USING ((SELECT private.tiene_rol(ARRAY['admin'])));

-- 4. POLÍTICAS DE COTIZACIONES ------------------------------------------------
-- Antes, cualquier usuario con sesión podía leer los datos de los clientes.
DROP POLICY "Permitir insercion publica de cotizaciones" ON public.cotizaciones;
DROP POLICY "Permitir lectura de cotizaciones solo para usuarios autenticados" ON public.cotizaciones;

CREATE POLICY "Publico envia cotizaciones pendientes" ON public.cotizaciones
    FOR INSERT TO anon, authenticated
    WITH CHECK (estado = 'pendiente' AND total_estimado IS NULL);
CREATE POLICY "Personal lee cotizaciones" ON public.cotizaciones
    FOR SELECT TO authenticated
    USING ((SELECT private.tiene_rol(ARRAY['admin', 'comercial'])));
CREATE POLICY "Personal actualiza cotizaciones" ON public.cotizaciones
    FOR UPDATE TO authenticated
    USING ((SELECT private.tiene_rol(ARRAY['admin', 'comercial'])))
    WITH CHECK ((SELECT private.tiene_rol(ARRAY['admin', 'comercial'])));

-- 5. PERMISOS PARA LA API -----------------------------------------------------
-- Supabase ya no los otorga solo: sin esto la web recibe "permission denied".
REVOKE ALL ON public.maquinarias, public.cotizaciones, public.perfiles FROM anon, authenticated;
GRANT SELECT ON public.maquinarias TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.maquinarias TO authenticated;
GRANT INSERT ON public.cotizaciones TO anon;
GRANT SELECT, INSERT, UPDATE ON public.cotizaciones TO authenticated;
GRANT SELECT ON public.perfiles TO authenticated;
GRANT ALL ON public.maquinarias, public.cotizaciones, public.perfiles TO service_role;

-- 6. FOTOS Y FICHAS -----------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('flota', 'flota', true, 5242880,
        ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Admin lista archivos de flota" ON storage.objects
    FOR SELECT TO authenticated
    USING (bucket_id = 'flota' AND (SELECT private.tiene_rol(ARRAY['admin'])));
CREATE POLICY "Admin sube archivos de flota" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'flota' AND (SELECT private.tiene_rol(ARRAY['admin'])));
CREATE POLICY "Admin reemplaza archivos de flota" ON storage.objects
    FOR UPDATE TO authenticated
    USING (bucket_id = 'flota' AND (SELECT private.tiene_rol(ARRAY['admin'])))
    WITH CHECK (bucket_id = 'flota' AND (SELECT private.tiene_rol(ARRAY['admin'])));
CREATE POLICY "Admin elimina archivos de flota" ON storage.objects
    FOR DELETE TO authenticated
    USING (bucket_id = 'flota' AND (SELECT private.tiene_rol(ARRAY['admin'])));

COMMIT;
