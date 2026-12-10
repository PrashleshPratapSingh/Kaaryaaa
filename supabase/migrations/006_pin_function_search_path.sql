-- Migration 006: pin function search_path (Supabase advisor 0011, docs/07 B0).
-- Applied live to the fresh project via MCP 2026-12-10; recorded here so
-- schema.sql-created databases get the same hardening. Safe to re-run.

alter function public.increment_applications_count(uuid) set search_path = public;
alter function public.add_user_earnings(text, int) set search_path = public;
alter function public.deduct_user_balance(text, int) set search_path = public;
alter function public.recompute_user_rating(text) set search_path = public;
alter function public.apply_to_gig(uuid, text, text, int, int) set search_path = public;
alter function public.submit_review(uuid, text, text, int, text) set search_path = public;
