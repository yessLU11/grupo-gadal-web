import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { exigirRol } from "@/lib/auth/exigir-rol";
import {
  ESTADOS_COTIZACION,
  POR_PAGINA,
  esEstado,
  filtroBusqueda,
  formatearFecha,
  inicioDelDia,
} from "@/lib/cotizaciones/panel";
import { createClient } from "@/lib/supabase/server";

type Parametros = Record<string, string | string[] | undefined>;

export default async function PaginaCotizacionesPanel({
  searchParams,
}: {
  searchParams: Promise<Parametros>;
}) {
  await exigirRol(["admin", "comercial"]);

  const parametros = await searchParams;
  const leer = (nombre: string) => {
    const valor = parametros[nombre];
    return typeof valor === "string" ? valor.trim() : "";
  };
  const estado = leer("estado");
  const desde = leer("desde");
  const hasta = leer("hasta");
  const busqueda = leer("q").slice(0, 100);
  const pagina = Math.min(10000, Math.max(1, Math.trunc(Number(leer("pagina"))) || 1));

  const enlacePagina = (numero: number) => {
    const consulta = new URLSearchParams(
      Object.entries({ estado, desde, hasta, q: busqueda }).filter(([, v]) => v)
    );
    if (numero > 1) consulta.set("pagina", String(numero));
    return `/admin/cotizaciones?${consulta}`;
  };

  const supabase = await createClient();
  let consulta = supabase
    .from("cotizaciones")
    .select(
      "id, codigo_cotizacion, cliente_nombre, empresa_nombre, estado, total_estimado, created_at",
      { count: "exact" }
    );

  if (esEstado(estado)) consulta = consulta.eq("estado", estado);
  const inicio = inicioDelDia(desde);
  if (inicio) consulta = consulta.gte("created_at", inicio);
  // "hasta" incluye el día completo
  const fin = inicioDelDia(hasta, 1);
  if (fin) consulta = consulta.lt("created_at", fin);
  if (busqueda) consulta = consulta.or(filtroBusqueda(busqueda));

  const desdeFila = (pagina - 1) * POR_PAGINA;
  const { data, count, error } = await consulta
    .order("created_at", { ascending: false })
    .order("id")
    .range(desdeFila, desdeFila + POR_PAGINA - 1);

  // Una página que ya no existe da error (416): se vuelve a la primera. Si el
  // fallo es otro, la primera página también falla y muestra el error.
  if (error && pagina > 1) redirect(enlacePagina(1));
  if (error) throw new Error(`No se pudieron leer las cotizaciones: ${error.code}`);

  const total = count ?? 0;
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  if (pagina > paginas) redirect(enlacePagina(paginas));
  const clase = "h-11 rounded-md border border-zinc-300 bg-white px-3 text-sm";

  return (
    <>
      <h1 className="text-2xl font-black">Cotizaciones</h1>
      <p className="mt-1 text-sm text-zinc-600">{total} en la lista.</p>

      {/* Formulario GET: los filtros quedan en la dirección */}
      <form key={enlacePagina(1)} className="mt-6 flex flex-wrap items-end gap-2">
        <Input
          type="search"
          name="q"
          defaultValue={busqueda}
          maxLength={100}
          aria-label="Buscar por código, empresa o contacto"
          placeholder="Código, empresa o contacto"
          className="w-full sm:w-64"
        />
        <select name="estado" defaultValue={estado} aria-label="Estado" className={clase}>
          <option value="">Estado: todos</option>
          {Object.entries(ESTADOS_COTIZACION).map(([clave, texto]) => (
            <option key={clave} value={clave}>
              {texto}
            </option>
          ))}
        </select>
        <label className="text-xs font-semibold text-zinc-600">
          Desde
          <input type="date" name="desde" defaultValue={desde} className={`${clase} block`} />
        </label>
        <label className="text-xs font-semibold text-zinc-600">
          Hasta
          <input type="date" name="hasta" defaultValue={hasta} className={`${clase} block`} />
        </label>
        <Button type="submit" size="lg">
          Filtrar
        </Button>
        <Link href="/admin/cotizaciones" className="py-3 text-sm font-bold hover:underline">
          Limpiar
        </Link>
      </form>

      {!data?.length ? (
        <p className="mt-6 text-sm text-zinc-600">No hay cotizaciones que coincidan.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {data.map((fila) => (
            <li key={fila.id}>
              <Link
                href={`/admin/cotizaciones/${fila.id}`}
                className="flex flex-col gap-2 rounded-xl border border-zinc-200 bg-white p-4 hover:border-[#FAAE34] sm:flex-row sm:items-center"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-mono font-bold">{fila.codigo_cotizacion}</span>
                  <span className="block truncate text-sm text-zinc-600">
                    {[fila.empresa_nombre, fila.cliente_nombre].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className="text-xs text-zinc-500">{formatearFecha(fila.created_at)}</span>
                <Badge variant={fila.estado === "pendiente" ? "ambar" : "outline"}>
                  {esEstado(fila.estado) ? ESTADOS_COTIZACION[fila.estado] : fila.estado}
                </Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {paginas > 1 && (
        <nav aria-label="Paginación" className="mt-6 flex items-center gap-4 text-sm font-bold">
          {pagina > 1 && <Link href={enlacePagina(pagina - 1)}>← Anterior</Link>}
          <span className="font-semibold text-zinc-600">
            Página {pagina} de {paginas}
          </span>
          {pagina < paginas && <Link href={enlacePagina(pagina + 1)}>Siguiente →</Link>}
        </nav>
      )}
    </>
  );
}
