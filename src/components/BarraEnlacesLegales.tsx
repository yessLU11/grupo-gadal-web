// Páginas aún no publicadas: se muestran sin enlace para no llevar a un 404
const secciones = [
  { nombre: "Libro de Reclamaciones" },
  { nombre: "Bolsa de Trabajo" },
  { nombre: "Canal de Ética y Denuncias" },
  { nombre: "Portal de Proveedores / Logística" },
];

export function BarraEnlacesLegales() {
  return (
    <section className="relative py-6 sm:py-4 bg-[#ffffff]/75 text-black overflow-hidden">

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap justify-center gap-3">
            {secciones.map((seccion) => (
            <span
                key={seccion.nombre}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-zinc-200 text-zinc-600 font-bold text-sm text-center cursor-not-allowed"
            >
                {seccion.nombre}
                <span className="px-2 py-0.5 rounded-full bg-white text-zinc-600 text-[10px] uppercase tracking-wider">
                    Próximamente
                </span>
            </span>
            ))}
        </div>
        
    </section>
  );
}