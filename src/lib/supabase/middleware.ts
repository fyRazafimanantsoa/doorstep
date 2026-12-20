import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "./env";
import { USER_ID_HEADER, USER_EMAIL_HEADER } from "./auth-headers";

export async function updateSession(request: NextRequest) {
  const { url, anonKey } = getSupabaseEnv();
  let pendingCookies: { name: string; value: string; options?: CookieOptions }[] = [];

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        pendingCookies = cookiesToSet;
      },
    },
  });

  // Verify the session once per request and refresh cookies if needed.
  // With asymmetric signing keys, getClaims checks the token locally with no
  // network call. With an old shared-secret key, it calls Supabase auth,
  // the same as getUser did before.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims ?? null;
  const userId = typeof claims?.sub === "string" ? claims.sub : null;
  const email = typeof claims?.email === "string" ? claims.email : null;

  // Never trust values that came from the client.
  request.headers.delete(USER_ID_HEADER);
  request.headers.delete(USER_EMAIL_HEADER);
  if (userId) {
    request.headers.set(USER_ID_HEADER, userId);
    if (email) request.headers.set(USER_EMAIL_HEADER, email);
  }

  const response = NextResponse.next({ request: { headers: request.headers } });
  pendingCookies.forEach(({ name, value, options }) =>
    response.cookies.set(name, value, options),
  );
  return response;
}
