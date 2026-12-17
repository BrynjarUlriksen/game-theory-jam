/* eslint @typescript-eslint/no-require-imports: "off" -- same Playwright runner as matvalg-smoke.cjs */
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
const base = 'http://127.0.0.1:34931';
if (process.env.PGUSER !== 'jam_fixture' || !process.env.PGHOST?.includes('/jam-privacy.')) throw Error('Fixture database required');
const sql = input => execFileSync('psql', ['-XAtq', '-v', 'ON_ERROR_STOP=1'], { input, encoding: 'utf8' }).trim();
const id = sql(`
  update meeting set status='ferdig';
  insert into player_pin values ('anders','333');
  insert into meeting(number,title,status) values(3,'Parspill','planlagt');
  insert into agenda_item(meeting_id,"order",kind,round,title) values(3,1,'spill',1,'Spill'),(3,2,'resultat',1,'Resultat');
  insert into meeting_player values(3,'adrian',true),(3,'malin',true),(3,'anders',true),(3,'brynjar',true);
  insert into game(kind,meeting_id,"order",name,mode,medium,play,score_rule,game_master_id)
    values('kveld',3,1,'Fangens dilemma','mobil','app','rundbord','dilemma','brynjar') returning id;
`);
assert.match(id, /^\d+$/);
const totals = () => sql(`select player_id, raw_value from result where game_id=${id} order by player_id;`);
const pair = (page, name) => page.getByRole('form', { name, exact:true });
const choose = async (page, name, move) => {
  const [res] = await Promise.all([
    page.waitForResponse(r => r.request().method() === 'POST' && r.url().includes('/meg')),
    pair(page,name).getByRole('button',{ name:move, exact:true }).click(),
  ]);
  assert.equal(res.status(),200);
  await res.finished();
};
(async () => {
  const browser = await chromium.launch({ channel:'chrome', headless:true });
  try {
    const hostContext = await browser.newContext();
    const host = await hostContext.newPage();
    await host.goto(base+'/admin/inn');
    await host.locator('[name=pin]').fill('host-fixture');
    await host.getByRole('button',{ name:'Logg inn' }).click();
    await host.waitForURL('**/admin');
    await host.goto(base+'/admin/kveld?mote=3');
    await host.getByRole('button',{ name:'Start kvelden →' }).click();
    await host.getByRole('button',{ name:'Vis resultat' }).waitFor();
    const login = async (player,pin) => {
      const page = await browser.newPage();
      await page.goto(base+'/meg?mote=3');
      await page.locator('[name=player]').selectOption(player);
      await page.locator('[name=pin]').fill(pin);
      await page.getByRole('button',{ name:'Inn', exact:true }).click();
      await page.waitForURL('**/meg?mote=3');
      await page.getByRole('heading',{ name:'Fangens dilemma' }).waitFor();
      return page;
    };
    const [a,b,c] = await Promise.all([login('adrian','111'),login('malin','222'),login('anders','333')]);
    assert.equal(await a.getByRole('form').count(),2);
    assert.equal(await a.locator('input[type=number]').count(),0);
    await choose(a,'Malin','Svik');
    await pair(a,'Malin').getByRole('button',{ name:'Svik',pressed:true }).waitFor();
    await choose(a,'Malin','Samarbeid');
    await a.reload();
    await pair(a,'Malin').getByRole('button',{ name:'Samarbeid',pressed:true }).waitFor();
    assert.equal(totals(),'');
    await b.reload();
    await pair(b,'Adrian').waitFor();
    assert.equal(await pair(b,'Adrian').getByRole('button',{ pressed:true }).count(),0);
    const stale = await login('adrian','111');
    // Keep a stale form to check retries after the other player locks the pair.
    await stale.clock.install();
    await stale.clock.pauseAt(new Date(Date.now()+500));
    await choose(b,'Adrian','Svik');
    await pair(b,'Adrian').getByText('Låst').waitFor();
    assert.equal(totals(),'adrian|0\nmalin|5');
    await choose(stale,'Malin','Svik');
    assert.equal(totals(),'adrian|0\nmalin|5');
    await a.reload();
    await pair(a,'Malin').getByText('Låst').waitFor();
    assert.equal(await pair(a,'Malin').getByRole('button').count(),0);
    await Promise.all([choose(a,'Anders','Samarbeid'),choose(c,'Adrian','Samarbeid')]);
    assert.equal(totals(),'adrian|3\nanders|3\nmalin|5');
    await Promise.all([choose(c,'Malin','Svik'),choose(b,'Anders','Svik')]);
    assert.equal(totals(),'adrian|3\nanders|4\nmalin|6');
    assert.equal(sql(`select count(*) from dilemma_move where game_id=${id}`),'6');
    assert.equal(sql(`select count(*) from game_score where game_id=${id}`),'0');
    const screen = await host.context().newPage();
    await screen.goto(base+'/skjerm');
    await screen.getByText('2 / 2',{ exact:true }).first().waitFor();
    assert.equal(await screen.getByText('+3',{ exact:true }).count(),0);
    await host.reload();
    await host.getByRole('button',{ name:'Vis resultat' }).click();
    await screen.getByRole('listitem').filter({ hasText:'Malin' }).getByText('+3',{ exact:true }).waitFor();
    await a.reload();
    await a.getByRole('heading',{ name:'Adrian' }).waitFor();
    assert.equal(await a.getByRole('form').count(),0);
    assert.equal(totals(),'adrian|3\nanders|4\nmalin|6');
    console.log('PASS Fangens dilemma: private edit, independent lock, stale retry, concurrent moves, totals and reveal');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode=1; });
