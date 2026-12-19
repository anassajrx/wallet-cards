// Public base URL used in QR codes. NEXT_PUBLIC_APP_URL wins; on Vercel we fall back to the
// production domain Vercel provides, so a missing value still gives working QR codes.
export function appUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_APP_URL;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return (explicit || (vercel ? `https://${vercel}` : "http://localhost:3000")).replace(/\/$/, "");
}
