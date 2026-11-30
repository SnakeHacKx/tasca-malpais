/** Interruptor de 36×22 (Figma 15:3952) dentro de una zona pulsable de 44 px. */
export function Switch({
  checked,
  label,
  onChange,
  className = "",
}: {
  checked: boolean;
  /** Nombre accesible. */
  label: string;
  onChange: (checked: boolean) => void;
  /** Para la maqueta que lo rodea, p. ej. el margen de scroll. */
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      // Los márgenes negativos dejan que ocupe en la maqueta solo lo que se ve.
      className={`group -mx-1 -my-2.75 flex size-11 shrink-0 cursor-pointer items-center justify-center outline-hidden ${className}`}
    >
      <span
        className={`flex h-5.5 w-9 items-center rounded-full px-[3px] transition-colors group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-primary motion-reduce:transition-none ${
          checked ? "bg-secondary" : "bg-muted"
        }`}
      >
        <span
          className={`size-4 rounded-full bg-surface transition-transform motion-reduce:transition-none ${
            checked ? "translate-x-3.5" : ""
          }`}
        />
      </span>
    </button>
  );
}
