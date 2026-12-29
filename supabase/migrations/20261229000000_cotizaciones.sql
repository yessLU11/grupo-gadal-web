-- Cotizaciones reales desde /carrito y /contacto, y cierre de precio_dia para anon.
-- Requiere 20261222000000_catalogo_admin_y_seguridad.sql.
--
-- ORDEN: aplicar esta migración ANTES de desplegar el código que la usa.
-- El código que ya está en producción sigue funcionando con ella.
--
-- PASO PREVIO (solo lectura), ejecutarlo aparte y anotar el resultado:
--     SELECT count(*) AS cotizaciones_existentes FROM public.cotizaciones;
-- Las restricciones nuevas solo se aplican a filas con "origen", así que las
-- filas anteriores no bloquean la migración ni su cambio de estado.

BEGIN;

-- 1. COLUMNAS NUEVAS ----------------------------------------------------------
ALTER TABLE public.cotizaciones
    ADD COLUMN tipo_documento TEXT,
    ADD COLUMN numero_documento TEXT,
    ADD COLUMN pais TEXT,
    ADD COLUMN departamento TEXT,
    ADD COLUMN codigo_pais TEXT,
    ADD COLUMN tipo_maquinaria TEXT,
    ADD COLUMN equipo_adicional TEXT,
    ADD COLUMN mensaje TEXT,
    ADD COLUMN origen TEXT,
    ADD COLUMN acepta_privacidad BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN version_privacidad TEXT,
    ADD COLUMN acepta_privacidad_at TIMESTAMPTZ,
    ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

COMMENT ON COLUMN public.cotizaciones.origen IS 'Formulario de procedencia: carrito o contacto. NULL en filas anteriores';
COMMENT ON COLUMN public.cotizaciones.acepta_privacidad_at IS 'La pone la base al insertar; el visitante no puede enviarla';
COMMENT ON COLUMN public.cotizaciones.total_estimado IS 'Total en soles que registra el personal en el panel';

-- 2. LÍMITES DE FORMATO Y TAMAÑO ----------------------------------------------
-- Cualquiera puede insertar con la clave pública: la base no confía en la web.
ALTER TABLE public.cotizaciones
    ADD CONSTRAINT cotizaciones_origen_valido
        CHECK (origen IN ('carrito', 'contacto')),
    ADD CONSTRAINT cotizaciones_obligatorios CHECK (
        origen IS NULL OR (
            tipo_documento IS NOT NULL AND numero_documento IS NOT NULL
            AND pais IS NOT NULL AND departamento IS NOT NULL
            AND codigo_pais IS NOT NULL
        )
    ),
    ADD CONSTRAINT cotizaciones_codigo_formato CHECK (
        origen IS NULL OR codigo_cotizacion ~ '^COT-[0-9]{4}-[0-9A-Z]{6}$'
    ),
    ADD CONSTRAINT cotizaciones_documento_formato CHECK (
        origen IS NULL
        OR (tipo_documento = 'RUC' AND numero_documento ~ '^[0-9]{11}$')
        OR (tipo_documento = 'DNI' AND numero_documento ~ '^[0-9]{8}$')
    ),
    ADD CONSTRAINT cotizaciones_contacto_formato CHECK (
        origen IS NULL OR (
            char_length(cliente_nombre) BETWEEN 3 AND 120
            AND char_length(cliente_email) <= 254
            AND cliente_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
            AND cliente_telefono ~ '^[0-9]{9,15}$'
            AND codigo_pais ~ '^\+[0-9]{1,4}$'
        )
    ),
    ADD CONSTRAINT cotizaciones_textos_longitud CHECK (
        origen IS NULL OR (
            char_length(coalesce(empresa_nombre, '')) <= 150
            AND char_length(pais) BETWEEN 1 AND 60
            AND char_length(departamento) BETWEEN 1 AND 60
            AND char_length(coalesce(tipo_maquinaria, '')) <= 300
            AND char_length(coalesce(equipo_adicional, '')) <= 300
            AND char_length(coalesce(mensaje, '')) <= 2000
            AND char_length(coalesce(version_privacidad, '')) <= 40
        )
    ),
    -- CASE: jsonb_array_length falla si el valor no es un arreglo
    ADD CONSTRAINT cotizaciones_items_limite CHECK (
        origen IS NULL OR CASE
            WHEN jsonb_typeof(items_json) = 'array'
                THEN jsonb_array_length(items_json) <= 30
                     AND octet_length(items_json::text) <= 20000
            ELSE false
        END
    ),
    ADD CONSTRAINT cotizaciones_total_positivo
        CHECK (total_estimado >= 0);

-- 3. FECHAS PUESTAS POR LA BASE -----------------------------------------------
CREATE OR REPLACE FUNCTION public.preparar_cotizacion()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
    NEW.created_at = now();
    NEW.updated_at = now();
    NEW.acepta_privacidad_at = CASE WHEN NEW.acepta_privacidad THEN now() END;
    RETURN NEW;
END;
$$;
CREATE TRIGGER cotizaciones_alta BEFORE INSERT ON public.cotizaciones
    FOR EACH ROW EXECUTE FUNCTION public.preparar_cotizacion();
CREATE TRIGGER cotizaciones_actualizacion BEFORE UPDATE ON public.cotizaciones
    FOR EACH ROW EXECUTE FUNCTION public.marcar_actualizacion();

-- 4. REINTENTOS ---------------------------------------------------------------
-- El público no puede leer cotizaciones. Con el UUID de su propia solicitud
-- (imposible de adivinar) puede recuperar solo el código, sin ningún otro dato.
CREATE OR REPLACE FUNCTION public.codigo_de_cotizacion(p_id UUID)
RETURNS TEXT
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
    SELECT codigo_cotizacion FROM public.cotizaciones
    WHERE id = p_id AND origen IS NOT NULL;
$$;
REVOKE ALL ON FUNCTION public.codigo_de_cotizacion(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.codigo_de_cotizacion(UUID) TO anon, authenticated;

-- 5. POLÍTICA DE INSERCIÓN ----------------------------------------------------
DROP POLICY "Publico envia cotizaciones pendientes" ON public.cotizaciones;
CREATE POLICY "Publico envia cotizaciones pendientes" ON public.cotizaciones
    FOR INSERT TO anon, authenticated
    WITH CHECK (
        estado = 'pendiente'
        AND total_estimado IS NULL
        AND origen IS NOT NULL
        AND acepta_privacidad IS TRUE
        AND version_privacidad IS NOT NULL
    );

-- 6. PERMISOS POR COLUMNA -----------------------------------------------------
-- Al insertar no se puede elegir estado, total ni fechas.
REVOKE INSERT ON public.cotizaciones FROM anon, authenticated;
GRANT INSERT (
    id, codigo_cotizacion, cliente_nombre, cliente_email, cliente_telefono,
    empresa_nombre, items_json, tipo_documento, numero_documento, pais,
    departamento, codigo_pais, tipo_maquinaria, equipo_adicional, mensaje,
    origen, acepta_privacidad, version_privacidad
) ON public.cotizaciones TO anon, authenticated;

-- El personal solo cambia el estado y el total
REVOKE UPDATE ON public.cotizaciones FROM authenticated;
GRANT UPDATE (estado, total_estimado) ON public.cotizaciones TO authenticated;

-- El público deja de leer precio_dia: solo las columnas que usa el catálogo
REVOKE SELECT ON public.maquinarias FROM anon;
GRANT SELECT (
    id, codigo, slug, nombre, categoria, marca, modelo, anio, sector, capacidad,
    potencia_hp, peso_operativo_kg, imagen_url, galeria, descripcion_corta,
    descripcion, estado, destacado, especificaciones_json, aplicaciones,
    activo, orden
) ON public.maquinarias TO anon;

COMMIT;

-- 7. COMPROBACIÓN (solo lectura) ----------------------------------------------
-- Todas las filas deben mostrar ok = true.
SELECT comprobacion, ok
FROM (VALUES
    ('13 columnas nuevas en cotizaciones', (
        SELECT count(*) = 13 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'cotizaciones'
          AND column_name IN (
            'tipo_documento', 'numero_documento', 'pais', 'departamento',
            'codigo_pais', 'tipo_maquinaria', 'equipo_adicional', 'mensaje',
            'origen', 'acepta_privacidad', 'version_privacidad',
            'acepta_privacidad_at', 'updated_at'))),
    ('8 restricciones nuevas', (
        SELECT count(*) = 8 FROM pg_constraint
        WHERE conrelid = 'public.cotizaciones'::regclass AND conname IN (
            'cotizaciones_origen_valido', 'cotizaciones_obligatorios',
            'cotizaciones_codigo_formato', 'cotizaciones_documento_formato',
            'cotizaciones_contacto_formato', 'cotizaciones_textos_longitud',
            'cotizaciones_items_limite', 'cotizaciones_total_positivo'))),
    ('2 triggers en cotizaciones', (
        SELECT count(*) = 2 FROM pg_trigger
        WHERE tgrelid = 'public.cotizaciones'::regclass AND NOT tgisinternal)),
    ('RLS activa en cotizaciones y maquinarias', (
        SELECT bool_and(relrowsecurity) FROM pg_class
        WHERE oid IN ('public.cotizaciones'::regclass, 'public.maquinarias'::regclass))),
    ('cotizaciones tiene exactamente 3 políticas', (
        SELECT count(*) = 3 FROM pg_policies
        WHERE schemaname = 'public' AND tablename = 'cotizaciones')),
    ('la política de inserción exige privacidad y origen', (
        SELECT bool_and(with_check LIKE '%acepta_privacidad%' AND with_check LIKE '%origen%')
        FROM pg_policies
        WHERE schemaname = 'public' AND tablename = 'cotizaciones' AND cmd = 'INSERT')),
    ('anon inserta cotizaciones',
        has_column_privilege('anon', 'public.cotizaciones', 'origen', 'INSERT')),
    ('anon NO fija estado, total ni fechas al insertar', NOT (
        has_column_privilege('anon', 'public.cotizaciones', 'estado', 'INSERT')
        OR has_column_privilege('anon', 'public.cotizaciones', 'total_estimado', 'INSERT')
        OR has_column_privilege('anon', 'public.cotizaciones', 'created_at', 'INSERT')
        OR has_column_privilege('anon', 'public.cotizaciones', 'acepta_privacidad_at', 'INSERT'))),
    ('anon NO lee, edita ni borra cotizaciones', NOT (
        has_any_column_privilege('anon', 'public.cotizaciones', 'SELECT')
        OR has_any_column_privilege('anon', 'public.cotizaciones', 'UPDATE')
        OR has_table_privilege('anon', 'public.cotizaciones', 'DELETE'))),
    ('el personal edita estado y total',
        has_column_privilege('authenticated', 'public.cotizaciones', 'estado', 'UPDATE')
        AND has_column_privilege('authenticated', 'public.cotizaciones', 'total_estimado', 'UPDATE')),
    ('el personal NO edita datos del cliente',
        NOT has_column_privilege('authenticated', 'public.cotizaciones', 'cliente_nombre', 'UPDATE')),
    ('anon NO lee precio_dia',
        NOT has_column_privilege('anon', 'public.maquinarias', 'precio_dia', 'SELECT')),
    ('anon lee las 22 columnas del catálogo', (
        SELECT count(*) = 22 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'maquinarias'
          AND has_column_privilege('anon', 'public.maquinarias', column_name::text, 'SELECT'))),
    ('anon ejecuta codigo_de_cotizacion',
        has_function_privilege('anon', 'public.codigo_de_cotizacion(uuid)', 'EXECUTE'))
) AS t (comprobacion, ok);
