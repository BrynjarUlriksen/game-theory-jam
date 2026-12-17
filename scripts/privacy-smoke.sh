#!/usr/bin/env bash
# Run from the repo root. Uses an isolated Postgres database and local Next dev server.
set -euo pipefail
umask 077
D=$(mktemp -d "${TMPDIR:-/tmp}/jam-privacy.XXXXXXXX"); pg=$(pg_config --bindir)
server=''
cleanup() {
  if [[ -n "$server" ]]; then kill "$server" 2>/dev/null || true; wait "$server" 2>/dev/null || true; fi
  if [[ -f "$D/pg/postmaster.pid" ]]; then "$pg/pg_ctl" -D "$D/pg" -m fast -w stop >/dev/null; fi
  rm -rf -- "$D"
}
trap cleanup EXIT
export PGPASSWORD=$(openssl rand -hex 18)
printf '%s\n' "$PGPASSWORD" > "$D/pw"
"$pg/initdb" -D "$D/pg" -U jam_fixture --pwfile="$D/pw" --auth-host=scram-sha-256 --auth-local=trust --no-locale -E UTF8 > "$D/init.log"
export PGHOST="$D" PGPORT=${JAM_TEST_PGPORT:-54983} PGDATABASE=postgres PGUSER=jam_fixture
unset PGHOSTADDR PGSERVICE PGSERVICEFILE
"$pg/pg_ctl" -D "$D/pg" -l "$D/pg.log" -o "-c listen_addresses=127.0.0.1 -k $D -p $PGPORT" -w start >/dev/null
export DATABASE_URL="postgres://jam_fixture:$PGPASSWORD@127.0.0.1:$PGPORT/postgres" ADMIN_PIN=host-fixture COOKIE_SECRET=$(openssl rand -hex 32) NEXT_TELEMETRY_DISABLED=1
for f in drizzle/00*.sql; do "$pg/psql" -X -v ON_ERROR_STOP=1 --single-transaction -q -f "$f" >/dev/null; done
if [[ ${MEETING1_BROWSER:-0} == 1 ]]; then
  nice -n 19 pnpm db:seed
  "$pg/psql" -X -v ON_ERROR_STOP=1 -q <<'SQL'
-- Rehearse an older ballot without saved theory.
update game set status='aapen', theory=null where before_meeting_number=1 and score_rule='snitt34';
update player_pin set pin=(100+idx)::text from (
  select player_id as id, row_number() over(order by player_id) idx from player_pin
) p where player_id=p.id;
SQL
  if [[ ${INTERACTIVE_JAM:-0} == 1 ]]; then
    # Use the app's usual default for the local host, never a production setting.
    export ADMIN_PIN=''
    "$pg/psql" -X -v ON_ERROR_STOP=1 -q -c "insert into meeting_player(meeting_id,player_id,present) select 1,player_id,true from player_pin order by player_id limit 10"
  fi
else
"$pg/psql" -X -v ON_ERROR_STOP=1 -q <<'SQL'
insert into player_pin values ('adrian','111'),('malin','222');
insert into meeting(number,title,status) values (1,'Fixture live','live'),(2,'Fixture planned','planlagt');
insert into game(kind,name,status,before_meeting_number,score_rule) values ('mellomspill','Open Own Prompt','aapen',1,'highest'),('mellomspill','Closed Secret Prompt','ferdig',1,'highest'),('mellomspill','Other Meeting Prompt','aapen',2,'highest');
insert into game(kind,name,status,meeting_id,mode) values ('kveld','Not Assigned Prompt','aapen',1,'mobil');
insert into game_player values(4,'malin');
insert into game_score(game_id,player_id,score,report_id,reported_by) values (1,'adrian',481725,'aaa','adrian'),(1,'malin',836219,'bbb','malin');
insert into audit_log(action,details) values ('score.report','{"gameId":1,"reportedBy":"malin","rows":[{"score":836219}]}');
SQL
fi
if [[ ${MEETING1_BROWSER:-0} == 1 || ${JAM_BUILD:-0} == 1 ]]; then
  server_mode=start
else
  server_mode=dev
fi
nice -n 19 node node_modules/next/dist/bin/next "$server_mode" -H 127.0.0.1 -p 34931 > "$D/server.log" 2>&1 & server=$!
for ((i=0;i<60;i++)); do
  kill -0 "$server" 2>/dev/null || { tail -15 "$D/server.log"; exit 1; }
  if curl -sf --max-time 1 -o /dev/null http://127.0.0.1:34931/program; then break; fi
  sleep 1
done
if [[ ${MEETING1_BROWSER:-0} == 1 ]]; then
  node scripts/meeting1-smoke.cjs
  exit 0
fi
node --input-type=module <<'JS'
import {createHmac} from 'node:crypto';
import assert from 'node:assert/strict';
const sign=x=>createHmac('sha256',process.env.COOKIE_SECRET).update(x).digest('hex');
const player='gtj_player=adrian.'+sign('player:adrian:111');
const host='gtj_admin='+sign('admin:host-fixture');
const base='http://127.0.0.1:34931';
const req=(p,c)=>fetch(base+p,{headers:{cookie:c},redirect:'manual',signal:AbortSignal.timeout(60000)});
const html=async(p,c)=>{const r=await req(p,c);assert.equal(r.status,200,p);return r.text()};
const contains=(s,t)=>assert(s.includes(t),'missing '+t);
const absent=(s,t)=>assert(!s.includes(t),'unexpected '+t);
for(const p of ['/','/admin/spill/1','/ledertavle','/skjerm']) {
  const r=await req(p,player); assert.equal(new URL(r.headers.get('location'),base).pathname,'/meg');
}
console.log('PASS player denied host, standings and projector routes');
let s=await html('/meg?mote=1',player);
contains(s,'Open Own Prompt');contains(s,'481725');
for(const t of ['836219','Closed Secret Prompt','Other Meeting Prompt','Not Assigned Prompt','I dag'])absent(s,t);
console.log('PASS player response contains only own open assignment and answer');
s=await html('/admin/spill/1',host);
contains(s,'Open Own Prompt');contains(s,'Adrian');contains(s,'Malin');absent(s,'481725');absent(s,'836219');
console.log('PASS host sees respondents but not open answers');
s=await html('/admin/logg',host);contains(s,'score.report');absent(s,'836219');
console.log('PASS historical audit log redacts answer');
JS
if [[ ${MATVALG_BROWSER:-0} == 1 ]]; then node scripts/matvalg-smoke.cjs; fi
if [[ ${DILEMMA_BROWSER:-0} == 1 ]]; then node scripts/dilemma-smoke.cjs; fi
if [[ ${MANUAL_BROWSER:-0} == 1 ]]; then node scripts/manual-smoke.cjs; fi
