"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

// Se ve solo al llegar desde "Crear equipo": ?creado=1 se retira de la URL
export function AvisoCreado({ creado, pendiente }: { creado: boolean; pendiente: boolean }) {
  const pathname = usePathname();
  const [visible, setVisible] = useState(creado);

  // Al publicar o subir la primera foto deja de tener sentido, y no vuelve
  if (visible && !pendiente) setVisible(false);

  useEffect(() => {
    if (creado) window.history.replaceState(null, "", pathname);
  }, [creado, pathname]);

  if (!visible) return null;
  return (
    <p role="status" className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
      Equipo creado y oculto. Ahora añade sus fotos.
    </p>
  );
}
