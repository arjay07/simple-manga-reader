const base =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50';

export const buttonStyles = {
  primary: `${base} bg-accent text-accent-foreground hover:bg-accent-hover`,
  secondary: `${base} bg-foreground/10 text-foreground hover:bg-foreground/15`,
  ghost: `${base} text-muted hover:bg-foreground/10 hover:text-foreground`,
  danger: `${base} bg-red-700 text-white hover:bg-red-800`,
} as const;
