import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/** Cliente tipado: sirve tanto el de sesión (admin) como el de service_role (cron). */
export type Db = SupabaseClient<Database>;
