/**
 * Ícone do Design System (Material Symbols Outlined, servido pelo próprio
 * portal via @fontsource). Sempre decorativo: o significado vem do texto ao lado.
 * Usado pelas telas já incorporadas ao Stitch (shell e P-01).
 */
export function Icon({
  name,
  size,
  className = "",
}: {
  /** Nome do símbolo, ex.: "home", "calendar_today". */
  name: string;
  /** Tamanho em px; padrão herda o contexto (20 px). */
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={`ds-icon ${className}`}
      style={size ? { fontSize: size } : undefined}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}
