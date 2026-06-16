import type { CSSProperties } from "react";

/**
 * Parse a plain CSS declaration string (e.g. "background:#fff;border-radius:10px")
 * into a React style object. This lets us port the design prototype's inline
 * style strings verbatim while keeping pixel fidelity.
 */
export function css(input: string): CSSProperties {
  const style: Record<string, string> = {};
  for (const decl of input.split(";")) {
    const idx = decl.indexOf(":");
    if (idx === -1) continue;
    const prop = decl.slice(0, idx).trim();
    const value = decl.slice(idx + 1).trim();
    if (!prop || !value) continue;
    const key = prop.startsWith("--")
      ? prop
      : prop.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
    style[key] = value;
  }
  return style as CSSProperties;
}
