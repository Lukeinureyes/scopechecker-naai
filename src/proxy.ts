import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_ANON_KEY, SUPABASE_URL, demoMode, supabaseConfigured } from "@/lib/supabase/config";

// Trang mở được khi chưa đăng nhập
const PUBLIC = ["/login", "/set-password", "/auth/"];
const isPublic = (p: string) => PUBLIC.some((x) => p === x || p.startsWith(x.endsWith("/") ? x : x + "/"));

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (demoMode) return NextResponse.next();

  const toLogin = () => {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = path === "/" ? "" : `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
    return NextResponse.redirect(url);
  };

  if (!supabaseConfigured) return isPublic(path) ? NextResponse.next() : toLogin();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list, headers) {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  // Làm mới phiên đăng nhập; kiểm tra chữ ký nên không giả mạo được
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  if (!signedIn && !isPublic(path)) {
    const r = toLogin();
    response.cookies.getAll().forEach((c) => r.cookies.set(c));
    return r;
  }
  if (signedIn && path === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  // Bỏ qua file tĩnh (hình, chữ, mã giao diện)
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)"],
};
