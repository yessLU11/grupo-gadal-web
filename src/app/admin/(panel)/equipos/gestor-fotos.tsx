"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { unstable_rethrow } from "next/navigation";
import { ImagePlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { guardarFotos } from "@/lib/equipos/acciones";
import { prepararFoto } from "@/lib/equipos/preparar-foto";
import { BUCKET, MAXIMO_FOTOS } from "@/lib/equipos/rutas-fotos";
import { createClient } from "@/lib/supabase/client";

interface Fotos {
  galeria: string[];
  principal: string | null;
}

export function GestorFotos({
  id,
  galeria,
  principal,
  soloLectura,
}: {
  id: string;
  galeria: string[];
  principal: string | null;
  soloLectura: boolean;
}) {
  const [fotos, setFotos] = useState<Fotos>(() => {
    const lista = principal && !galeria.includes(principal) ? [principal, ...galeria] : galeria;
    return { galeria: lista, principal: principal ?? lista[0] ?? null };
  });
  const [ocupado, setOcupado] = useState("");
  const [progreso, setProgreso] = useState<{ hechas: number; total: number } | null>(null);
  const selector = useRef<HTMLInputElement>(null);
  const [avisos, setAvisos] = useState<string[]>([]);

  const avisar = (texto: string) => setAvisos((previos) => [...previos, texto]);

  // Devuelve true si la base quedó guardada
  async function guardar(nuevas: Fotos) {
    try {
      const resultado = await guardarFotos(id, nuevas);
      if (!resultado.ok) {
        avisar(resultado.mensaje);
        return false;
      }
      if (resultado.aviso) avisar(resultado.aviso);
      setFotos(nuevas);
      return true;
    } catch (error) {
      unstable_rethrow(error);
      avisar("No pudimos conectar. Inténtalo de nuevo.");
      return false;
    }
  }

  async function cambiar(nuevas: Fotos) {
    setAvisos([]);
    setOcupado("Guardando...");
    await guardar(nuevas);
    setOcupado("");
  }

  // La foto se subió pero no se confirmó el guardado: se borra, salvo que la
  // base sí la haya registrado (por ejemplo, si solo se perdió la respuesta)
  async function descartar(supabase: ReturnType<typeof createClient>, ruta: string, url: string) {
    const { data, error } = await supabase
      .from("maquinarias")
      .select("galeria")
      .eq("id", id)
      .maybeSingle();
    if (data?.galeria.includes(url)) return url;

    const borrado = error ? null : await supabase.storage.from(BUCKET).remove([ruta]);
    if (!borrado?.data?.length) avisar(`Quedó un archivo sin usar en Storage: ${BUCKET}/${ruta}`);
    return null;
  }

  async function subir(archivos: File[]) {
    setAvisos([]);
    const libres = MAXIMO_FOTOS - fotos.galeria.length;
    if (archivos.length > libres) {
      avisar(`Solo caben ${libres} foto(s) más; las demás no se subieron.`);
    }

    const supabase = createClient();
    let actuales = fotos;
    const lote = archivos.slice(0, libres);

    for (const [i, archivo] of lote.entries()) {
      setOcupado(`Subiendo ${i + 1} de ${lote.length}...`);
      setProgreso({ hechas: i, total: lote.length });
      try {
        const { blob, extension } = await prepararFoto(archivo);
        const ruta = `${id}/${crypto.randomUUID()}.${extension}`;
        const { error } = await supabase.storage
          .from(BUCKET)
          .upload(ruta, blob, { contentType: blob.type, cacheControl: "31536000" });
        if (error) throw new Error(`No se pudo subir "${archivo.name}": ${error.message}`);

        const url = supabase.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl;
        const nuevas = {
          galeria: [...actuales.galeria, url],
          principal: actuales.principal ?? url,
        };
        if (await guardar(nuevas)) {
          actuales = nuevas;
        } else if (await descartar(supabase, ruta, url)) {
          actuales = nuevas;
          setFotos(nuevas);
        }
      } catch (error) {
        unstable_rethrow(error);
        avisar(error instanceof Error ? error.message : `No se pudo subir "${archivo.name}".`);
      }
    }
    setProgreso(null);
    setOcupado("");
  }

  const mover = (desde: number, hacia: number) => {
    const lista = [...fotos.galeria];
    lista.splice(hacia, 0, ...lista.splice(desde, 1));
    cambiar({ ...fotos, galeria: lista });
  };

  const eliminar = (url: string) => {
    if (!window.confirm("¿Eliminar esta foto?")) return;
    const lista = fotos.galeria.filter((otra) => otra !== url);
    cambiar({
      galeria: lista,
      principal: fotos.principal === url ? (lista[0] ?? null) : fotos.principal,
    });
  };

  const bloqueado = ocupado !== "";

  return (
    <Card className="mb-4">
      <CardHeader>
        <h2 className="text-base font-bold">
          Fotos ({fotos.galeria.length} de {MAXIMO_FOTOS})
        </h2>
      </CardHeader>
      <CardContent className="space-y-4">
        {fotos.galeria.length === 0 ? (
          <p className="text-sm text-zinc-600">Este equipo aún no tiene fotos.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {fotos.galeria.map((url, i) => (
              <li key={url} className="space-y-2">
                <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-zinc-100">
                  <Image src={url} alt={`Foto ${i + 1}`} fill sizes="200px" className="object-cover" />
                  {url === fotos.principal && (
                    <Badge variant="ambar" className="absolute left-1 top-1 bg-[#FAAE34] text-[#21272A]">
                      Principal
                    </Badge>
                  )}
                </div>
                {!soloLectura && (
                  <div className="flex flex-wrap gap-1">
                    <Button variant="outline" size="xs" aria-label={`Mover foto ${i + 1} antes`} disabled={bloqueado || i === 0} onClick={() => mover(i, i - 1)}>
                      ←
                    </Button>
                    <Button variant="outline" size="xs" aria-label={`Mover foto ${i + 1} después`} disabled={bloqueado || i === fotos.galeria.length - 1} onClick={() => mover(i, i + 1)}>
                      →
                    </Button>
                    <Button variant="outline" size="xs" disabled={bloqueado || url === fotos.principal} onClick={() => cambiar({ ...fotos, principal: url })}>
                      Principal
                    </Button>
                    <Button variant="destructive" size="xs" disabled={bloqueado} onClick={() => eliminar(url)}>
                      Eliminar
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        {!soloLectura && (
          <div className="space-y-2">
            {/* El selector nativo queda oculto; el botón es el que recibe el foco */}
            <input
              ref={selector}
              type="file"
              multiple
              accept="image/*,.heic,.heif"
              className="hidden"
              onChange={(e) => {
                const archivos = [...(e.target.files ?? [])];
                e.target.value = "";
                if (archivos.length) subir(archivos);
              }}
            />
            <Button
              size="lg"
              disabled={bloqueado || fotos.galeria.length >= MAXIMO_FOTOS}
              aria-describedby="ayuda-fotos"
              onClick={() => selector.current?.click()}
            >
              <ImagePlus aria-hidden="true" />
              Elegir fotos
            </Button>
            <p id="ayuda-fotos" className="text-xs text-zinc-500">
              JPG, PNG o WebP. Las grandes se reducen solas.
            </p>
          </div>
        )}

        {ocupado && (
          <div className="space-y-1">
            <p role="status" className="text-sm font-semibold">{ocupado}</p>
            {progreso && (
              <progress
                aria-label="Fotos subidas"
                value={progreso.hechas}
                max={progreso.total}
                className="h-2 w-full accent-[#FAAE34]"
              />
            )}
          </div>
        )}
        {avisos.length > 0 && (
          <ul role="alert" className="space-y-1 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            {avisos.map((aviso, i) => (
              <li key={i}>{aviso}</li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
