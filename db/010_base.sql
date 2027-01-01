-- Витрина приложений. Своя база: другие приложения сервера её не видят.
create schema if not exists home;
create table if not exists home.kv (key text primary key, value text not null);
create schema if not exists vit;
-- Версии сайта. Действует самая новая.
create table if not exists vit.site (v int generated always as identity primary key, body jsonb not null, at timestamptz not null default now());
-- Пароль владельца: в базе лежит только отпечаток. Новый пароль закрывает прежние входы.
create table if not exists vit.owner (id int primary key check (id = 1), hash text not null, ver int not null default 1, at timestamptz not null default now());
create table if not exists vit.sess (hash text primary key, ver int not null, until timestamptz not null);
-- Переписка: ключ знает только устройство посетителя, здесь лежит отпечаток ключа.
create table if not exists vit.chat (id int generated always as identity primary key, key text not null unique, lang text not null default 'ru', name text not null default '', contact text not null default '', need boolean not null default false, seen bigint not null default 0, at timestamptz not null default now());
create table if not exists vit.msg (id bigint generated always as identity primary key, chat int not null references vit.chat(id) on delete cascade, w text not null check (w in ('me', 'bot', 'own')), t text not null, at timestamptz not null default now());
create index if not exists msg_chat on vit.msg(chat, id);
create index if not exists chat_at on vit.chat(at desc);
revoke all on schema home, vit from public;
