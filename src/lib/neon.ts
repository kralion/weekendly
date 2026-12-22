import { createClient } from "@neon/neon-js";
import { BetterAuthReactAdapter } from "@neon/neon-js/auth/react/adapters";
import type { Database } from "~/types/public.types";

const authUrl = import.meta.env.VITE_NEON_AUTH_URL;
const dataApiUrl = import.meta.env.VITE_NEON_DATA_API_URL;

if (!authUrl) throw new Error("Missing VITE_NEON_AUTH_URL. Set it in your .env");
if (!dataApiUrl) throw new Error("Missing VITE_NEON_DATA_API_URL. Set it in your .env");

export const client = createClient<Database>({
  auth: { adapter: BetterAuthReactAdapter(), url: authUrl },
  dataApi: { url: dataApiUrl },
});
