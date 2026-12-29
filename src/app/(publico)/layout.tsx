import { MarcoPublico } from "@/components/MarcoPublico";

export default function LayoutPublico({
  children,
}: {
  children: React.ReactNode;
}) {
  return <MarcoPublico>{children}</MarcoPublico>;
}
