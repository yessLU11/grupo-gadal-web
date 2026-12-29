// URLs que no existen: no pasan por el layout (publico), así que aquí va su marco
import { Contenido404 } from "@/components/Contenido404";
import { MarcoPublico } from "@/components/MarcoPublico";

export default function NoEncontrado() {
  return (
    <MarcoPublico>
      <Contenido404 />
    </MarcoPublico>
  );
}
