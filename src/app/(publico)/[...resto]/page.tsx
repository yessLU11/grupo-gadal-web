// Las URLs que no existen caen aquí para que el 404 salga con el menú y el pie
import { notFound } from "next/navigation";

export default function RutaInexistente() {
  notFound();
}
