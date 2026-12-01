export function getSafeRedirect(target) {
  if (!target || !target.startsWith("/") || target.startsWith("//")) return "/";
  try {
    const base = "https://codemy.invalid";
    const resolved = new URL(target, base);
    if (resolved.origin !== base) return "/";
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return "/";
  }
}
