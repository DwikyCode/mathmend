import { NextResponse, type NextRequest } from "next/server";
import { ACCESS, cookieOptions, forwarded, needsRefresh, REFRESH, visitorIp, type Tokens } from "@/lib/session";

/** Memperpanjang sesi guru sebelum halamannya dibuat. Izinnya tetap diperiksa di setiap halaman dan tindakan. */
export async function proxy(request: NextRequest) {
  const refresh = request.cookies.get(REFRESH)?.value;
  if (!refresh || !needsRefresh(request.cookies.get(ACCESS)?.value)) return NextResponse.next();
  let tokens: Tokens | null = null;
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST",
      headers: { apikey: process.env.SUPABASE_SECRET_KEY ?? "", "Content-Type": "application/json", ...forwarded(visitorIp(request.headers)) },
      body: JSON.stringify({ refresh_token: refresh }),
      signal: AbortSignal.timeout(8_000),
    });
    if (res.ok) tokens = (await res.json()) as Tokens;
    // Terlalu banyak permintaan atau Supabase terganggu: sesinya jangan dibuang.
    else if (res.status !== 400 && res.status !== 401 && res.status !== 403) return NextResponse.next();
  } catch {
    return NextResponse.next();
  }
  for (const [name, value] of [[ACCESS, tokens?.access_token], [REFRESH, tokens?.refresh_token]] as const) {
    if (value) request.cookies.set(name, value);
    else request.cookies.delete(name);
  }
  const response = NextResponse.next({ request });
  for (const [name, value] of [[ACCESS, tokens?.access_token], [REFRESH, tokens?.refresh_token]] as const) {
    if (value) response.cookies.set(name, value, cookieOptions);
    else response.cookies.delete(name);
  }
  return response;
}

// Halaman siswa (/q, /b, /api) tidak pernah memakai akun.
export const config = { matcher: ["/classes/:path*", "/account/:path*", "/admin/:path*", "/move-classes", "/about", "/sign-in", "/sign-up", "/forgot-password", "/new-password"] };
