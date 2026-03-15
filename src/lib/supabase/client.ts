import { createBrowserClient } from '@supabase/ssr'

// Using untyped client to avoid complex Supabase generic constraints;
// cast query results to the explicit types in src/types/database.ts
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
