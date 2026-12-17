/* eslint @typescript-eslint/no-require-imports: "off" -- Playwright via NODE_PATH as in dilemma-smoke.cjs */
// Build first. MEETING1_BROWSER=1 bash scripts/privacy-smoke.sh. INTERACTIVE_JAM=1 leaves host actions to a human.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { setTimeout: wait } = require('node:timers/promises');
const base = 'http://127.0.0.1:34931';
const interactive = process.env.INTERACTIVE_JAM === '1';
if (process.env.PGUSER !== 'jam_fixture' || !process.env.PGHOST?.includes('/jam-privacy.')) throw Error('Fixture database required');
const sql = input => execFileSync('psql', ['-XAtq', '-v', 'ON_ERROR_STOP=1'], {input, encoding:'utf8'}).trim();
const ids = sql('select player_id from player_pin order by player_id limit 11').split('\n');
const guesses = [300,200,100,400,500,600,700,800,100,400,300];
const button = (p,name) => p.getByRole('button',{name,exact:true});
const heading = (p,name) => p.getByRole('heading',{name,exact:true}).first().waitFor();
const row = (p,name) => p.getByRole('listitem').filter({hasText:name}).first();
const post = async (p,control) => {
  const [response] = await Promise.all([p.waitForResponse(r=>r.request().method()==='POST'),control.click()]);
  assert.equal(response.status(),200);
  await response.finished();
};
async function batches(items, fn) {
  for (let i=0;i<items.length;i+=2) await Promise.all(items.slice(i,i+2).map(fn));
}
const current = () => sql("select coalesce(a.kind,'-'),coalesce(a.round,0),coalesce(g.dilemma_turn,0) from meeting m left join agenda_item a on a.id=m.current_agenda_item_id left join game g on g.meeting_id=m.id and g.\"order\"=a.round where m.number=1");
const pairs = () => JSON.parse(sql("select groups from game where score_rule='dilemmaRepeated' and meeting_id=1"));
const totals = round => sql(`select player_id,raw_value from result r join game g on r.game_id=g.id where meeting_id=1 and g."order"=${round} order by player_id`);
const countMoves = round => Number(sql(`select count(*) from dilemma_move d join game g on d.game_id=g.id where meeting_id=1 and g."order"=${round}`));
const pages = new Map();
async function answer(p,value) {
  await p.locator('[name=answer]').fill(String(value));
  await post(p,button(p,'Send'));
  await p.getByText('Svar lagret.',{exact:true}).first().waitFor();
}
async function login(browser,id) {
  const p=await browser.newPage({viewport:{width:390,height:844}});
  p.setDefaultTimeout(15000);
  await p.goto(base+'/meg?mote=1');
  await p.locator('[name=player]').selectOption(id);
  await p.locator('[name=pin]').fill(String(101+ids.indexOf(id)));
  await button(p,'Inn').click();
  await p.waitForURL('**/meg?mote=1');
  pages.set(id,p);
  return p;
}
async function play(round,turn) {
  const roster=sql(`select player_id from game_player p join game g on p.game_id=g.id where meeting_id=1 and g."order"=${round} and p.player_id is distinct from g.game_master_id order by player_id`).split('\n').filter(Boolean);
  if(!interactive) assert.equal(roster.length,10);
  await batches(roster,async id=>{
    const p=pages.get(id);
    if(!p) return;
    await p.reload();
    await heading(p,round===1?'Fangens dilemma, gjentatt':'Alle mot alle');
    const opponents=await p.locator('input[name=opponent]').evaluateAll(inputs=>inputs.map(i=>i.value));
    if(!interactive) assert.equal(opponents.length,round===1?1:9);
    for(const opponent of opponents) {
      const form=p.locator('form').filter({has:p.locator(`input[name=opponent][value="${opponent}"]`)});
      const defect=interactive ? (ids.indexOf(id)*3+ids.indexOf(opponent)+turn)%4===0 : round===1?turn===3:id==='adrian';
      await post(p,button(form,defect?'Svik':'Samarbeid'));
    }
  });
  console.log(`Round ${round}, turn ${turn}: ${countMoves(round)} moves in game`);
}
async function simulate() {
  let last='';
  console.log('READY local host: '+base+'/admin');
  while(true) {
    const step=current();
    if(step!==last) {
      console.log('Host step',step);
      last=step;
      const [kind,round,turn]=step.split('|');
      if(kind==='spill') {
        try { await play(Number(round),Number(turn)); }
        catch (err) {
          console.log('Player retry:',err.name);
          last='';
        }
      }
    }
    await wait(2000);
  }
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  let stage='invitations';
  try {
    await batches(ids,async id=>{
      const p=await login(browser,id);
      if(id==='adrian') await answer(p,765);
      await answer(p,guesses[ids.indexOf(id)]);
    });
    const game=sql("select id from game where before_meeting_number=1 and score_rule='snitt34'");
    assert.match(game,/^\d+$/);
    assert.equal(sql(`select count(*) from game_score where game_id=${game}`),'11');
    assert.equal(sql(`select count(*) from result where game_id=${game}`),'0');
    console.log('PASS 11 invitations, private answers and edit');
    if(interactive) return await simulate();
    stage='host';
    const hostContext=await browser.newContext({viewport:{width:1920,height:1080}});
    const host=await hostContext.newPage();
    await host.goto(base+'/admin/inn');
    await host.locator('[name=pin]').fill(process.env.ADMIN_PIN);
    await button(host,'Logg inn').click();
    await host.waitForURL('**/admin');
    const screen=await hostContext.newPage();
    await screen.goto(base+'/skjerm');
    await heading(screen,'Svik eller samarbeid');
    stage='close and preview';
    const first=row(host,'3/4 av snittet');
    await first.getByText(/Svarrunde åpen · 11 svar/).waitFor();
    assert(await button(host,'Start kvelden →').isDisabled());
    assert.equal(await host.getByText('300',{exact:true}).count(),0);
    await post(host,button(first,'Steng'));
    await button(first,'Åpne igjen').waitFor();
    assert.equal(sql(`select count(*) from result where game_id=${game} and placement=1 and raw_value='300'`),'2');
    await first.getByText('Forhåndsvisning',{exact:true}).click();
    assert.deepEqual(await host.locator('dl dd').allTextContents(),['400','300']);
    await heading(screen,'Svik eller samarbeid');
    const board=await hostContext.newPage();
    await board.goto(base+'/ledertavle');
    await row(board,'Vegard').waitFor();
    assert.equal(await board.locator('[title="Mellomspill-bonus"]').count(),0);
    stage='attendance and start';
    for(const id of ids.slice(0,10)) await host.locator(`[name=present][value=${id}]`).check();
    await post(host,button(host,'Start kvelden →'));
    await heading(screen,'3/4 av snittet (0–1000)');
    await screen.getByText(/Velg et tall fra 0 til 1000/).waitFor();
    assert.equal(await screen.locator('dl dd').count(),0);
    assert.equal(await screen.getByText('Vegard',{exact:true}).count(),0);
    assert.equal(sql('select count(*) from meeting_player where meeting_id=1 and present'),'10');
    await board.goto(base+'/ledertavle');
    await row(board,'Vegard').getByText('+3 bonus').waitFor();
    await board.close();
    stage='reveal';
    await post(host,button(host,'Vis resultat'));
    await heading(screen,'3/4 av snittet (0–1000)');
    for (const [name,n] of [['Adrian',3],['Vegard',3],['Anders',1]]) await row(screen,name).getByText('+'+n,{exact:true}).waitFor();
    assert.deepEqual(await screen.locator('dl dd').allTextContents(),['400','300']);
    assert.equal(await screen.getByText(/Venter du et snitt/).count(),0);
    await post(host,button(host,'Vis teori'));
    await screen.getByText(/Venter du et snitt/).waitFor();
    console.log('PASS manual close, mean 400, target 300, tied winners, absent bonus, host reveal and theory');
    const next=async (label,action='Neste →')=>{stage=label;await post(host,button(host,action));};
    await next('welcome');await heading(screen,'Svik eller samarbeid');
    await next('task 1');await heading(screen,'Fangens dilemma, gjentatt');
    await screen.getByText(/Sett dere sammen/).waitFor();
    await post(host,button(host,'Lag par'));
    await screen.getByText('Gruppe 1',{exact:true}).waitFor();
    await next('play 1','Start spill');await screen.getByText('Spill · runde 1',{exact:true}).waitFor();
    const absent=pages.get('vegard');await absent.reload();await heading(absent,'Vegard');
    assert.equal(await absent.locator('[name=opponent]').count(),0);
    const original=pairs();assert.equal(original.length,5);
    for(let turn=1;turn<=3;turn++) {
      stage='turn '+turn;
      await heading(host,'Omgang '+turn);
      assert(await button(host,'Vis resultat').isDisabled());
      if(turn===2) assert.deepEqual(pairs(),original);
      if(turn===3) for(const [a,b] of pairs()) assert(!original.find(pair=>pair.includes(a)).includes(b));
      await play(1,turn);
      assert.equal(countMoves(1),turn*10);
      await pages.get('adrian').reload();
      await pages.get('adrian').getByText('Låst',{exact:true}).waitFor();
      await pages.get('adrian').getByText(turn===3?'Du: Svik':'Du: Samarbeid',{exact:true}).waitFor();
      assert.equal(totals(1),ids.slice(0,10).map(id=>id+'|'+[0,3,6,7][turn]).join('\n'));
      await host.reload();
      assert.equal(await button(host,'Samme par').count(),0);
      assert.equal(await screen.getByText(/Gevinst · omgang/).count(),0);
      await post(host,button(host,'Vis resultat'));
      await heading(screen,'Gevinst · omgang '+turn);
      await screen.getByText(turn===3?'1 : 1':'3 : 3',{exact:true}).nth(4).waitFor();
      await host.reload();
      await heading(host,'Gevinst · omgang '+turn);
      assert.equal(await screen.getByText('+10',{exact:true}).count(),0);
      assert.equal(sql(`select status from game where score_rule='dilemmaRepeated' and meeting_id=1`),'aapen');
      await post(host,button(host,['','Samme par','Nye par','Avslutt parspill'][turn]));
    }
    await row(screen,'Adrian').getByText('+10',{exact:true}).waitFor();
    await next('theory','Vis teori');await heading(screen,'Gjentatte spill');
    await screen.getByText(/18 > 10/).first().waitFor();
    assert.equal(await screen.getByText(/Case:/).count(),0);
    console.log('PASS same pairs, all new opponents, cumulative payoffs, host finish and theory');
    await next('task 2');await heading(screen,'Alle mot alle');
    await next('play 2','Start spill');await screen.getByText('Spill · runde 2',{exact:true}).waitFor();
    await heading(screen,'Valg levert');
    await play(2,1);
    assert.equal(countMoves(2),90);
    assert.equal(totals(2),ids.slice(0,10).map(id=>id+'|'+(id==='adrian'?45:24)).join('\n'));
    await screen.getByText('9 / 9',{exact:true}).nth(9).waitFor();
    await next('result 2','Vis resultat');await row(screen,'Adrian').getByText('+10',{exact:true}).waitFor();
    assert.equal(await screen.getByRole('cell').count(),0);
    await next('theory 2','Vis teori');await heading(screen,'Dominant strategi');
    await screen.getByRole('cell',{name:'0, 5',exact:true}).waitFor();
    assert.equal(await screen.getByText(/Case:/).count(),0);
    console.log('PASS finale: 45 encounters, all payoffs, standings and matrix');
    await next('winner');await heading(screen,'Adrian');
    await row(screen,'Adrian').getByText('+20',{exact:true}).waitFor();
    assert.equal(await screen.getByText('Vegard',{exact:true}).count(),0);
    await next('season');await heading(screen,'Ledertavle');
    await row(screen,'Adrian').getByText('23',{exact:true}).waitFor();
    await row(screen,'Vegard').getByText('3',{exact:true}).first().waitFor();
    assert.equal(host.url(),base+'/admin');
    await post(host,button(host,'Avslutt'));
    assert.equal(sql('select status from meeting where number=1'),'ferdig');
    console.log('PASS evening 20, season 23, absent player 3, meeting finished');
  } catch(err){console.error('Stage:',stage);throw err;} finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
