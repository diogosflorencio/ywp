const CORES: Record<string, string> = {
  catallogo: "#b49cff",
  agenndo: "#5fc9ff",
  obrando: "#ffb454",
  pagga: "#ff7a8a",
  turmma: "#6fe3b2",
  estoquee: "#f59ad0",
  clinnica: "#e6e08a",
  eventtos: "#a8b0c0",
};

export const corDe = (slug: string) => CORES[slug] ?? "var(--accent)";
