const rawBaseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080';
const rawTaxRate = Number(import.meta.env.VITE_TAX_RATE ?? '0.18');

export const env = {
  apiBaseUrl: rawBaseUrl.replace(/\/+$/, ''),
  taxRate: Number.isFinite(rawTaxRate) && rawTaxRate >= 0 ? rawTaxRate : 0.18,
} as const;
