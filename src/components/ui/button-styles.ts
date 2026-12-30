const base =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition-colors disabled:opacity-50';

export const buttonStyles = {
  primary: `${base} bg-accent text-accent-foreground hover:bg-accent-hover`,
  secondary: `${base} bg-surface-elevated text-foreground hover:bg-border`,
  ghost: `${base} text-muted hover:bg-surface-elevated hover:text-foreground`,
  danger: `${base} bg-red-700 text-white hover:bg-red-800`,
} as const;
