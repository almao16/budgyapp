-- Run this AFTER deploying the check-alerts Edge Function (see README).
-- Schedules it to run every 4 hours via pg_cron + pg_net.
--
-- Replace the two placeholders below before running:
--   <PROJECT_REF>          e.g. ovcdegwqqfsgtbrldnzm (from your Supabase project URL)
--   <SERVICE_ROLE_KEY>     Project Settings -> API -> service_role key (NOT the anon/publishable key)

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'check-alerts-every-4-hours',
  '0 */4 * * *',
  $$
  select net.http_post(
    url := 'https://<PROJECT_REF>.functions.supabase.co/check-alerts',
    headers := jsonb_build_object(
      'Authorization', 'Bearer <SERVICE_ROLE_KEY>',
      'Content-Type', 'application/json'
    )
  );
  $$
);

-- To remove the schedule later:
-- select cron.unschedule('check-alerts-every-4-hours');
