import { afterEach, describe, expect, it, vi } from "vitest";

import { getSupabaseClient, isSupabaseConfigured } from "../src/services/supabase";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Supabase browser configuration", () => {
  it("reports missing public configuration without creating a client", () => {
    vi.stubEnv("VITE_SUPABASE_URL", "");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "");

    expect(isSupabaseConfigured()).toBe(false);
    expect(() => getSupabaseClient()).toThrow(/VITE_SUPABASE_URL/);
  });

  it("rejects a Supabase secret key before creating a client", () => {
    vi.stubEnv("VITE_SUPABASE_URL", "https://sample-project.supabase.co");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_secret_do_not_use");

    expect(() => getSupabaseClient()).toThrow(/secret key cannot be used/i);
  });
});
