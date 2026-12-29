import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Panel | GRUPO GADAL",
  robots: { index: false, follow: false },
};

// Nada del panel se genera en el build ni se guarda en caché
export const dynamic = "force-dynamic";

export default function LayoutAdmin({ children }: { children: React.ReactNode }) {
  return children;
}
