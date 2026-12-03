-- ============================================================================
-- Zazi Pay (Ziza Pay) — Ziza Ecosystem
-- Complete, idempotent Supabase schema: tables, RLS, storage bucket, triggers.
-- Safe to run multiple times.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Extensions
-- ----------------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- Helpers
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. businesses  (1 row per owner/user; also stores Pro plan state)
-- ----------------------------------------------------------------------------
create table if not exists public.businesses (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null references auth.users(id) on delete cascade,
  business_name       text not null default 'My Shop',
  owner_name          text,
  phone               text,
  email               text,
  address             text,
  logo_url            text,
  bank_name           text,
  bank_account_name   text,
  bank_account_number text,
  receipt_footer      text default 'Generated with Zazi Pay',
  plan                text not null default 'free'
                        check (plan in ('free', 'monthly', 'yearly')),
  plan_expires_at     timestamptz,
  receipt_counter     integer not null default 1000,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (owner_id)
);

create index if not exists idx_businesses_owner on public.businesses(owner_id);

-- ----------------------------------------------------------------------------
-- 2. customers  (directory, optional but links receipts & debts)
-- ----------------------------------------------------------------------------
create table if not exists public.customers (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references public.businesses(id) on delete cascade,
  name         text not null,
  phone        text,
  created_at   timestamptz not null default now(),
  unique (business_id, name)
);

create index if not exists idx_customers_business on public.customers(business_id);

-- ----------------------------------------------------------------------------
-- 3. receipts  (receipts + invoices)
--    kind: 'receipt' (paid) | 'invoice' (unpaid / part-paid)
--    status: 'paid' | 'unpaid' | 'partial'
-- ----------------------------------------------------------------------------
create table if not exists public.receipts (
  id                  uuid primary key default gen_random_uuid(),
  business_id         uuid not null references public.businesses(id) on delete cascade,
  receipt_number      text not null,                 -- e.g. ZP-1001
  kind                text not null default 'receipt'
                        check (kind in ('receipt', 'invoice')),
  status              text not null default 'paid'
                        check (status in ('paid', 'unpaid', 'partial')),
  customer_id         uuid references public.customers(id) on delete set null,
  customer_name       text,
  customer_phone      text,
  items               jsonb not null default '[]'::jsonb, -- [{item_name, qty, unit_price_ngn}]
  subtotal_ngn        numeric(14,2) not null default 0,
  discount_ngn        numeric(14,2) not null default 0,
  delivery_fee_ngn    numeric(14,2) not null default 0,
  total_ngn           numeric(14,2) not null default 0,
  amount_paid_ngn     numeric(14,2) not null default 0,
  balance_ngn         numeric(14,2) not null default 0,
  payment_method      text check (payment_method in ('transfer','cash','pos','paystack')),
  note                text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists idx_receipts_business on public.receipts(business_id);
create index if not exists idx_receipts_created on public.receipts(created_at desc);
create unique index if not exists idx_receipts_number
  on public.receipts(business_id, receipt_number);

-- ----------------------------------------------------------------------------
-- 4. debts  ("Pay Me Later" ledger)
-- ----------------------------------------------------------------------------
create table if not exists public.debts (
  id                uuid primary key default gen_random_uuid(),
  business_id       uuid not null references public.businesses(id) on delete cascade,
  customer_name     text not null,
  customer_phone    text,
  total_owed_ngn    numeric(14,2) not null default 0,
  amount_paid_ngn   numeric(14,2) not null default 0,
  due_date          date,
  notes             text,
  status            text not null default 'unpaid'
                      check (status in ('unpaid', 'partial', 'paid')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists idx_debts_business on public.debts(business_id);
create index if not exists idx_debts_status on public.debts(business_id, status);

-- ----------------------------------------------------------------------------
-- 5. expenses  (daily bookkeeping)
-- ----------------------------------------------------------------------------
create table if not exists public.expenses (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references public.businesses(id) on delete cascade,
  category     text not null
                 check (category in ('restock','fuel','transport','rent_data','staff','other')),
  description  text,
  amount_ngn   numeric(14,2) not null default 0,
  spent_at     timestamptz not null default now(),
  created_at   timestamptz not null default now()
);

create index if not exists idx_expenses_business on public.expenses(business_id);
create index if not exists idx_expenses_spent on public.expenses(spent_at desc);

-- ----------------------------------------------------------------------------
-- 6. zazipay_payments  (Pro subscription records via Paystack)
-- ----------------------------------------------------------------------------
create table if not exists public.zazipay_payments (
  id                uuid primary key default gen_random_uuid(),
  business_id       uuid not null references public.businesses(id) on delete cascade,
  reference         text not null unique,
  plan              text not null check (plan in ('monthly','yearly')),
  amount_ngn        numeric(14,2) not null default 0,
  status            text not null default 'pending'
                      check (status in ('pending','success','failed')),
  paystack_data     jsonb,
  created_at        timestamptz not null default now()
);

create index if not exists idx_payments_business on public.zazipay_payments(business_id);

-- ----------------------------------------------------------------------------
-- updated_at triggers
-- ----------------------------------------------------------------------------
drop trigger if exists trg_businesses_updated on public.businesses;
create trigger trg_businesses_updated before update on public.businesses
  for each row execute function public.set_updated_at();

drop trigger if exists trg_receipts_updated on public.receipts;
create trigger trg_receipts_updated before update on public.receipts
  for each row execute function public.set_updated_at();

drop trigger if exists trg_debts_updated on public.debts;
create trigger trg_debts_updated before update on public.debts
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Auto-create a business profile when a new auth user signs up
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  uname text;
  bname text;
begin
  uname := coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1), 'user');
  bname := coalesce(new.raw_user_meta_data->>'business_name', uname || '''s Shop');
  insert into public.businesses (owner_id, business_name, owner_name, phone, email)
  values (new.id, bname, uname, new.raw_user_meta_data->>'phone', new.email)
  on conflict (owner_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------
alter table public.businesses       enable row level security;
alter table public.receipts         enable row level security;
alter table public.customers        enable row level security;
alter table public.debts            enable row level security;
alter table public.expenses         enable row level security;
alter table public.zazipay_payments enable row level security;

-- businesses: owner-only CRUD
drop policy if exists "businesses_select_own" on public.businesses;
create policy "businesses_select_own" on public.businesses
  for select using (auth.uid() = owner_id);
drop policy if exists "businesses_insert_own" on public.businesses;
create policy "businesses_insert_own" on public.businesses
  for insert with check (auth.uid() = owner_id);
drop policy if exists "businesses_update_own" on public.businesses;
create policy "businesses_update_own" on public.businesses
  for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "businesses_delete_own" on public.businesses;
create policy "businesses_delete_own" on public.businesses
  for delete using (auth.uid() = owner_id);

-- Generic owner-scoped policy helper pattern for child tables.
-- receipts
drop policy if exists "receipts_select_own" on public.receipts;
create policy "receipts_select_own" on public.receipts
  for select using (exists (
    select 1 from public.businesses b
    where b.id = receipts.business_id and b.owner_id = auth.uid()));
drop policy if exists "receipts_insert_own" on public.receipts;
create policy "receipts_insert_own" on public.receipts
  for insert with check (exists (
    select 1 from public.businesses b
    where b.id = receipts.business_id and b.owner_id = auth.uid()));
drop policy if exists "receipts_update_own" on public.receipts;
create policy "receipts_update_own" on public.receipts
  for update using (exists (
    select 1 from public.businesses b
    where b.id = receipts.business_id and b.owner_id = auth.uid()))
  with check (exists (
    select 1 from public.businesses b
    where b.id = receipts.business_id and b.owner_id = auth.uid()));
drop policy if exists "receipts_delete_own" on public.receipts;
create policy "receipts_delete_own" on public.receipts
  for delete using (exists (
    select 1 from public.businesses b
    where b.id = receipts.business_id and b.owner_id = auth.uid()));

-- customers
drop policy if exists "customers_select_own" on public.customers;
create policy "customers_select_own" on public.customers
  for select using (exists (
    select 1 from public.businesses b
    where b.id = customers.business_id and b.owner_id = auth.uid()));
drop policy if exists "customers_insert_own" on public.customers;
create policy "customers_insert_own" on public.customers
  for insert with check (exists (
    select 1 from public.businesses b
    where b.id = customers.business_id and b.owner_id = auth.uid()));
drop policy if exists "customers_update_own" on public.customers;
create policy "customers_update_own" on public.customers
  for update using (exists (
    select 1 from public.businesses b
    where b.id = customers.business_id and b.owner_id = auth.uid()))
  with check (exists (
    select 1 from public.businesses b
    where b.id = customers.business_id and b.owner_id = auth.uid()));
drop policy if exists "customers_delete_own" on public.customers;
create policy "customers_delete_own" on public.customers
  for delete using (exists (
    select 1 from public.businesses b
    where b.id = customers.business_id and b.owner_id = auth.uid()));

-- debts
drop policy if exists "debts_select_own" on public.debts;
create policy "debts_select_own" on public.debts
  for select using (exists (
    select 1 from public.businesses b
    where b.id = debts.business_id and b.owner_id = auth.uid()));
drop policy if exists "debts_insert_own" on public.debts;
create policy "debts_insert_own" on public.debts
  for insert with check (exists (
    select 1 from public.businesses b
    where b.id = debts.business_id and b.owner_id = auth.uid()));
drop policy if exists "debts_update_own" on public.debts;
create policy "debts_update_own" on public.debts
  for update using (exists (
    select 1 from public.businesses b
    where b.id = debts.business_id and b.owner_id = auth.uid()))
  with check (exists (
    select 1 from public.businesses b
    where b.id = debts.business_id and b.owner_id = auth.uid()));
drop policy if exists "debts_delete_own" on public.debts;
create policy "debts_delete_own" on public.debts
  for delete using (exists (
    select 1 from public.businesses b
    where b.id = debts.business_id and b.owner_id = auth.uid()));

-- expenses
drop policy if exists "expenses_select_own" on public.expenses;
create policy "expenses_select_own" on public.expenses
  for select using (exists (
    select 1 from public.businesses b
    where b.id = expenses.business_id and b.owner_id = auth.uid()));
drop policy if exists "expenses_insert_own" on public.expenses;
create policy "expenses_insert_own" on public.expenses
  for insert with check (exists (
    select 1 from public.businesses b
    where b.id = expenses.business_id and b.owner_id = auth.uid()));
drop policy if exists "expenses_update_own" on public.expenses;
create policy "expenses_update_own" on public.expenses
  for update using (exists (
    select 1 from public.businesses b
    where b.id = expenses.business_id and b.owner_id = auth.uid()))
  with check (exists (
    select 1 from public.businesses b
    where b.id = expenses.business_id and b.owner_id = auth.uid()));
drop policy if exists "expenses_delete_own" on public.expenses;
create policy "expenses_delete_own" on public.expenses
  for delete using (exists (
    select 1 from public.businesses b
    where b.id = expenses.business_id and b.owner_id = auth.uid()));

-- zazipay_payments
drop policy if exists "payments_select_own" on public.zazipay_payments;
create policy "payments_select_own" on public.zazipay_payments
  for select using (exists (
    select 1 from public.businesses b
    where b.id = zazipay_payments.business_id and b.owner_id = auth.uid()));
drop policy if exists "payments_insert_own" on public.zazipay_payments;
create policy "payments_insert_own" on public.zazipay_payments
  for insert with check (exists (
    select 1 from public.businesses b
    where b.id = zazipay_payments.business_id and b.owner_id = auth.uid()));
drop policy if exists "payments_update_own" on public.zazipay_payments;
create policy "payments_update_own" on public.zazipay_payments
  for update using (exists (
    select 1 from public.businesses b
    where b.id = zazipay_payments.business_id and b.owner_id = auth.uid()))
  with check (exists (
    select 1 from public.businesses b
    where b.id = zazipay_payments.business_id and b.owner_id = auth.uid()));

-- ----------------------------------------------------------------------------
-- Public (anonymous) read access for receipt verification page /r?id=...
-- Only non-sensitive receipt fields exposed via a view.
-- ----------------------------------------------------------------------------
create or replace view public.public_receipts
with (security_invoker = false) as
select
  r.id,
  r.receipt_number,
  r.kind,
  r.status,
  r.customer_name,
  r.items,
  r.subtotal_ngn,
  r.discount_ngn,
  r.delivery_fee_ngn,
  r.total_ngn,
  r.amount_paid_ngn,
  r.balance_ngn,
  r.note,
  r.created_at,
  b.business_name,
  b.phone,
  b.address,
  b.logo_url,
  b.receipt_footer
from public.receipts r
join public.businesses b on b.id = r.business_id;

grant select on public.public_receipts to anon, authenticated;

-- ----------------------------------------------------------------------------
-- Storage bucket: zazipay-logos
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('zazipay-logos', 'zazipay-logos', true)
on conflict (id) do nothing;

-- Allow anyone to view logos (public bucket already serves them), owners to manage.
drop policy if exists "zazipay_logos_public_read" on storage.objects;
create policy "zazipay_logos_public_read" on storage.objects
  for select using (bucket_id = 'zazipay-logos');

drop policy if exists "zazipay_logos_owner_insert" on storage.objects;
create policy "zazipay_logos_owner_insert" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'zazipay-logos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "zazipay_logos_owner_update" on storage.objects;
create policy "zazipay_logos_owner_update" on storage.objects
  for update to authenticated using (
    bucket_id = 'zazipay-logos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "zazipay_logos_owner_delete" on storage.objects;
create policy "zazipay_logos_owner_delete" on storage.objects
  for delete to authenticated using (
    bucket_id = 'zazipay-logos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ----------------------------------------------------------------------------
-- Done
-- ----------------------------------------------------------------------------