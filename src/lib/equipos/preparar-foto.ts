// Solo navegador: valida el formato y reduce la foto antes de subirla
const LADO_MAXIMO = 2000;
const PESO_MAXIMO = 5 * 1024 * 1024;
const EXTENSIONES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const aBlob = (lienzo: HTMLCanvasElement, tipo: string) =>
  new Promise<Blob | null>((resolver) => lienzo.toBlob(resolver, tipo, 0.85));

export async function prepararFoto(archivo: File) {
  if (/hei[cf]/i.test(archivo.type) || /\.hei[cf]$/i.test(archivo.name)) {
    throw new Error(
      `"${archivo.name}" está en formato HEIC (el de iPhone), que la web no puede mostrar. Expórtala como JPG, o en el iPhone elige Ajustes > Cámara > Formatos > Más compatible.`
    );
  }
  if (!EXTENSIONES[archivo.type]) {
    throw new Error(`"${archivo.name}" no es compatible. Usa fotos JPG, PNG o WebP.`);
  }

  let imagen: ImageBitmap;
  try {
    imagen = await createImageBitmap(archivo, { imageOrientation: "from-image" });
  } catch {
    throw new Error(`No se pudo leer "${archivo.name}". Puede que el archivo esté dañado.`);
  }

  const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height));
  let resultado: Blob = archivo;

  if (escala < 1 || archivo.size > PESO_MAXIMO) {
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.round(imagen.width * escala);
    lienzo.height = Math.round(imagen.height * escala);
    lienzo.getContext("2d")!.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);

    let blob = await aBlob(lienzo, archivo.type);
    // Un PNG fotográfico puede seguir pesando demasiado: WebP conserva la transparencia
    if (blob && blob.size > PESO_MAXIMO) blob = await aBlob(lienzo, "image/webp");
    if (!blob) throw new Error(`No se pudo reducir "${archivo.name}".`);
    resultado = blob;
  }
  imagen.close();

  if (resultado.size > PESO_MAXIMO) {
    throw new Error(`"${archivo.name}" sigue pesando más de 5 MB después de reducirla.`);
  }
  // El tipo se toma del resultado: algunos navegadores no generan WebP
  return { blob: resultado, extension: EXTENSIONES[resultado.type] };
}
