export const DEFAULT_BRAND = "#f97316";

export function applyBrandTheme(color = DEFAULT_BRAND) {
  const brand = color || DEFAULT_BRAND;
  const root = document.documentElement;
  root.style.setProperty("--brand", brand);
  root.style.setProperty(
    "--brand-strong",
    `color-mix(in srgb, ${brand} 75%, black)`
  );
  root.style.setProperty(
    "--brand-soft",
    `color-mix(in srgb, ${brand} 14%, white)`
  );
  root.style.setProperty(
    "--brand-ink",
    `color-mix(in srgb, ${brand} 55%, black)`
  );
  root.style.setProperty(
    "--brand-muted",
    `color-mix(in srgb, ${brand} 55%, white)`
  );
  localStorage.setItem("theme_color", brand);
}

export function readStoredBrand() {
  return localStorage.getItem("theme_color") || DEFAULT_BRAND;
}
