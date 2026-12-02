import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    import.meta.env.VITE_SUPABASE_URL?.trim() &&
      import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim(),
  );
}

export function getSupabaseClient(): SupabaseClient {
  if (client) return client;

  const url = import.meta.env.VITE_SUPABASE_URL?.trim();
  const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !publishableKey) {
    throw new Error(
      "Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.",
    );
  }
  if (publishableKey.startsWith("sb_secret_") || publishableKey.includes("service_role")) {
    throw new Error("A Supabase secret key cannot be used in the frontend.");
  }
  const legacyJwtParts = publishableKey.split(".");
  if (legacyJwtParts.length === 3) {
    try {
      const payload = JSON.parse(
        atob(legacyJwtParts[1].replace(/-/g, "+").replace(/_/g, "/")),
      ) as { role?: string };
      if (payload.role !== "anon") {
        throw new Error("Only a Supabase publishable or legacy anon key is allowed in the frontend.");
      }
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("Only a Supabase")) throw error;
      throw new Error("VITE_SUPABASE_PUBLISHABLE_KEY is not a valid publishable key.", {
        cause: error,
      });
    }
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch (error) {
    throw new Error("VITE_SUPABASE_URL must be a valid URL.", { cause: error });
  }
  const localHttp =
    parsedUrl.protocol === "http:" &&
    (parsedUrl.hostname === "localhost" || parsedUrl.hostname === "127.0.0.1");
  if (parsedUrl.protocol !== "https:" && !localHttp) {
    throw new Error("VITE_SUPABASE_URL must use HTTPS outside local development.");
  }

  client = createClient(url, publishableKey, {
    auth: {
      autoRefreshToken: true,
      detectSessionInUrl: true,
      persistSession: true,
    },
  });
  return client;
}
