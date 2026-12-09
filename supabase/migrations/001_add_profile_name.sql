-- Migration for existing DBs: add display name to profiles.
-- Run after supabase/schema.sql if you already created tables.
alter table profiles add column if not exists name text;
