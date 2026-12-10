import type { Sistema } from "@/lib/empresa";

// Imagem de capa de cada sistema.
export default function SystemShot({ s, className = "" }: { s: Sistema; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={`shot ${className}`} src={s.prints[0].src} alt={`Tela do ${s.nome}`} loading="lazy" />;
}
