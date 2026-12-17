/* eslint @typescript-eslint/no-require-imports: "off" -- same isolated browser fixture as meeting1-smoke.cjs */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
if (process.env.PGUSER !== 'jam_fixture' || !process.env.PGHOST?.includes('/jam-privacy.')) throw Error('Fixture database required');
const sql = input => execFileSync('psql', ['-XAtq', '-v', 'ON_ERROR_STOP=1'], {input, encoding:'utf8'}).trim();
const base = 'http://127.0.0.1:34931';
(async () => {
  sql(`update meeting set status='ferdig';
    insert into meeting(number,title,status) values (99,'Papir','planlagt');
    insert into agenda_item(meeting_id,"order",kind,round,title)
      select m.id,a.n,a.kind,1,a.kind from meeting m cross join (values (0,'oppgave'),(1,'spill'),(2,'resultat')) a(n,kind) where m.number=99;
    insert into game(meeting_id,"order",kind,name,mode,medium)
      select id,1,'kveld','På papir','manuell','papir' from meeting where number=99;`);
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const context=await browser.newContext();
    const host=await context.newPage();
    const click=async name=>{const [r]=await Promise.all([host.waitForResponse(r=>r.request().method()==='POST'),host.getByRole('button',{name,exact:true}).click()]); await r.finished();};
    await host.goto(base+'/admin/inn');
    await host.locator('[name=pin]').fill(process.env.ADMIN_PIN);
    await host.getByRole('button',{name:'Logg inn'}).click();
    await host.waitForURL('**/admin');
    for (const id of ['adrian','malin']) await host.locator(`[name=present][value=${id}]`).check();
    await click('Start kvelden →');
    const stale=await host.context().newPage();
    await stale.goto(base+'/admin');
    await stale.getByRole('button',{name:'Start spill'}).waitFor();
    await click('Start spill');
    await stale.getByRole('button',{name:'Start spill'}).click();
    await stale.getByLabel('Plassering for Adrian').waitFor();
    await stale.close();
    await host.getByLabel('Plassering for Adrian').fill('2');
    await host.getByLabel('Plassering for Malin').fill('1');
    await click('Lagre plasseringer');
    await click('Vis resultat');
    await host.reload();
    await host.getByRole('listitem').filter({hasText:'Malin'}).getByText('2 p',{exact:true}).waitFor();
    assert.equal(sql(`select player_id,placement from result join game on game.id=result.game_id where name='På papir' order by placement`),'malin|1\nadrian|2');
    console.log('PASS stale host action, manual placements, reveal and refresh');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
