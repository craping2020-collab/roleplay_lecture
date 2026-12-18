import { localRepo } from "./local";
import { hasSupabase, supabaseRepo } from "./supabase";
import type { Repo } from "./types";

/** 환경변수(NEXT_PUBLIC_SUPABASE_URL/ANON_KEY)가 있으면 Supabase, 없으면 브라우저 안(체험 모드). */
export const repo: Repo = hasSupabase ? supabaseRepo : localRepo;
export * from "./types";
