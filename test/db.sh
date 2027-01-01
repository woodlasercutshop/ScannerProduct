# Учебная база и сервер: bash test/db.sh <папка>
set -e; W=${1:-/tmp/vt}; R=$(cd "$(dirname "$0")/.." && pwd); B=$(ls -d /usr/lib/postgresql/*/bin | tail -1); mkdir -p $W/files; U=$(id -un)
if [ "$U" = root ]; then id pgt >/dev/null 2>&1 || useradd -r -M pgt; mkdir -p $W/pg $W/s; chown pgt $W/pg $W/s; chmod 755 $W; AS="runuser -u pgt --"; else mkdir -p $W/pg $W/s; AS=""; fi
[ -f $W/pg/PG_VERSION ] || $AS $B/initdb -D $W/pg -A trust -U postgres --locale=C.UTF-8 -E UTF8 >/dev/null
$AS $B/pg_ctl -D $W/pg status >/dev/null 2>&1 || $AS $B/pg_ctl -D $W/pg -o "-k $W/s -p 5498 -c listen_addresses=" -l $W/s/log -w start >/dev/null
P="psql -h $W/s -p 5498 -U postgres -XqAt -v ON_ERROR_STOP=1"; $P -c "drop database if exists shop_vitrina with (force)"; $P -c "do \$\$ begin if not exists (select 1 from pg_roles where rolname='shop_vitrina') then create role shop_vitrina login; end if; end \$\$"; $P -c "create database shop_vitrina owner shop_vitrina"
cat $R/vitrina/db/*.sql $R/vitrina/db/*.sql | psql -h $W/s -p 5498 -U shop_vitrina -d shop_vitrina -Xq -v ON_ERROR_STOP=1 2>&1 | grep -v NOTICE || true
H=$(node -e "const c=require('crypto'),s=c.randomBytes(16);console.log('s1\$'+s.toString('base64url')+'\$'+c.scryptSync('uchebny-parol-1',s,32,{N:32768,r:8,p:3,maxmem:83886080}).toString('base64url'))")
[ "$2" = nopass ] || psql -h $W/s -p 5498 -U shop_vitrina -d shop_vitrina -Xq -c "insert into vit.owner(id,hash) values (1,'$H')"
for f in srv px; do [ -f $W/$f.pid ] && kill $(cat $W/$f.pid) 2>/dev/null || true; done; rm -rf $W/files/*; sleep .5
SHOP_PGHOST=$W/s SHOP_PGPORT=5498 SHOP_DB=shop_vitrina SHOP_SOCK=$W/http.sock SHOP_FILES=$W/files SHOP_WWW=$R/site nohup node $R/vitrina/server.mjs >$W/srv.log 2>&1 & echo $! >$W/srv.pid
nohup node $R/test/px.mjs $W/http.sock >$W/px.log 2>&1 & echo $! >$W/px.pid
sleep 2; cat $W/srv.log
