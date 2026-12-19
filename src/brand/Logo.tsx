/** Gélule inclinée à −45°, coupée en deux, moitié verte en haut à droite. */
export function Symbole({
  size = 32,
  ink = 'currentColor',
  accent = 'var(--vert)',
  className,
  ouvert = false,
}: {
  size?: number;
  ink?: string;
  accent?: string;
  className?: string;
  /** Les deux moitiés s'écartent (animation d'ouverture, 400 ms). */
  ouvert?: boolean;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 98.91 98.91"
      aria-hidden="true"
      className={className}
      style={{ overflow: 'visible' }}
    >
      <g transform="translate(49.456 49.456) rotate(-45) translate(-60 -24)">
        <path
          d="M24 0H58V48H24A24 24 0 0 1 24 0Z"
          fill={ink}
          style={{ transition: 'transform var(--open)', transform: ouvert ? 'translateX(-14px)' : 'none' }}
        />
        <path
          d="M62 0H96A24 24 0 0 1 96 48H62Z"
          fill={accent}
          style={{ transition: 'transform var(--open)', transform: ouvert ? 'translateX(14px)' : 'none' }}
        />
      </g>
    </svg>
  );
}

/** Le mot CAPSULE en Inter Black, capitales espacées. Lu « Capsule » par les lecteurs d’écran. */
export function Wordmark({ size = 24 }: { size?: number }) {
  return (
    <span
      aria-label="Capsule"
      role="img"
      style={{
        fontFamily: 'var(--font-display)',
        fontSize: size,
        fontWeight: 900,
        letterSpacing: '0.04em',
        lineHeight: 1,
      }}
    >
      CAPSULE
    </span>
  );
}

/** Symbole et mot : écart d’une demi-taille de symbole, mot à 0,78 fois la taille du symbole. */
export function Lockup({ size = 32 }: { size?: number }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: Math.round(size / 2) }}>
      <Symbole size={size} ink="var(--ink)" />
      <Wordmark size={Math.round(size * 0.78)} />
    </span>
  );
}
