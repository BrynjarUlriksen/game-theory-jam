/* eslint @typescript-eslint/no-require-imports: "off" -- CommonJS runner also supports a locally installed Playwright via NODE_PATH. */
// Run with the isolated DB/server from scripts/privacy-smoke.sh (MATVALG_BROWSER=1).
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const base = 'http://127.0.0.1:34931';
if (process.env.PGUSER !== 'jam_fixture' || !process.env.PGHOST?.includes('/jam-privacy.')) throw Error('Fixture database required');
execFileSync('psql',['-X','-v','ON_ERROR_STOP=1','-q'],{input:`
update meeting set status='ferdig' where number=1;
insert into agenda_item(meeting_id,"order",kind,title) values(2,0,'mellomspill','Mellomspill'),(2,1,'intro','Velkommen');
insert into agenda_item(meeting_id,"order",kind,title,body,round) values(2,2,'oppgave','Prøveoppgave','Velg i skjul.',1);
insert into agenda_item(meeting_id,"order",kind,title,theory,theory_ref) values(2,3,'teori','Teori','Dominant strategi\nSvik gir mer uansett.','svik-eller-samarbeid:1');
update game set status='ferdig' where id=3;
insert into game(kind,name,mode,status,before_meeting_number,score_rule,food_options) values('mellomspill','Matvalg','mobil','planlagt',2,'matvalg','["Pizza","Sushi","Indisk"]');`});
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
 const hostContext=await browser.newContext(); const host=await hostContext.newPage(); await host.goto(base+'/admin/inn'); await host.locator('[name=pin]').fill('host-fixture'); await host.getByRole('button',{name:'Logg inn'}).click();await host.waitForURL('**/admin');
 await host.goto(base+'/admin/spill/5'); await host.waitForLoadState('networkidle');
 const menu=host.getByLabel('Meny (én matrett per linje)'); await menu.fill('Taco\nSushi\nIndisk');
 assert.equal(await menu.inputValue(),'Taco\nSushi\nIndisk');
 const [saved]=await Promise.all([host.waitForResponse(r=>r.request().method()==='POST' && r.url().endsWith('/admin/spill/5')),host.getByRole('button',{name:'Lagre meny'}).click()]);
 assert.equal(saved.status(),200,'menu save');

 const control=async(label)=>{await host.goto(base+'/admin/mellomspill');const row=host.getByRole('listitem').filter({has:host.getByRole('link',{name:/Matvalg/})});await row.getByRole('button',{name:label,exact:true}).click();await row.getByRole('button',{name:label==='Åpne'?'Steng':'Åpne',exact:true}).waitFor();};
 await control('Åpne');
 const answer=async(id,pin,vote,pred)=>{const page=await browser.newPage();await page.goto(base+'/meg?mote=2');await page.locator('[name=player]').selectOption(id);await page.locator('[name=pin]').fill(pin);await page.getByRole('button',{name:'Inn',exact:true}).click();await page.waitForURL('**/meg?mote=2');await page.locator('[name=vote]').selectOption(vote);await page.locator('[name=prediction]').selectOption(pred);await page.getByRole('button',{name:'Lagre svar'}).click();await page.getByText('Svar lagret.',{exact:true}).waitFor();return page;};
 const a=await answer('adrian','111','Taco','Sushi');await answer('malin','222','Sushi','Indisk');
 await control('Steng');await control('Åpne');await a.reload();assert.equal(await a.locator('[name=vote]').inputValue(),'Taco');await control('Steng');
 await host.goto(base+'/admin/spill/5');await host.getByText('Taco: 1',{exact:true}).waitFor();await host.getByText('Sushi: 1',{exact:true}).waitFor();assert.deepEqual(await host.locator('[name=food] option').allTextContents(),['Taco','Sushi']);await host.locator('[name=food]').selectOption('Taco');await host.getByRole('button',{name:'Bekreft bestilling'}).click();await host.getByText('Bestilt: Taco',{exact:true}).waitFor();
 const board=host.getByRole('listitem').filter({has:host.getByRole('link',{name:'Adrian',exact:true})});await host.goto(base+'/ledertavle');await board.first().waitFor();assert.equal(await board.first().locator('[title="Mellomspill-bonus"]').count(),0);
 await host.goto(base+'/admin/kveld?mote=2');await host.getByRole('button',{name:'Start →'}).click();await host.getByRole('button',{name:'Vis på storskjerm'}).first().waitFor();
 const screen=await host.context().newPage();await screen.goto(base+'/skjerm');await screen.getByRole('heading',{name:'Mellomspill',exact:true}).waitFor();
 const reveal=async(name)=>{await host.getByRole('link',{name,exact:true}).locator('..').getByRole('button',{name:'Vis på storskjerm'}).click();await screen.getByRole('heading',{name,exact:true}).waitFor();};await reveal('Other Meeting Prompt');await host.goto(base+'/admin/spill/5');await screen.reload();await screen.getByRole('heading',{name:'Other Meeting Prompt',exact:true}).waitFor();await host.goto(base+'/admin/kveld?mote=2');await reveal('Matvalg');await screen.getByText('Bestilt: Taco',{exact:true}).waitFor();await screen.getByRole('listitem').filter({hasText:'Adrian'}).getByText('+3',{exact:true}).waitFor();await screen.getByRole('listitem').filter({hasText:'Malin'}).getByText('+0',{exact:true}).waitFor();
 await host.goto(base+'/ledertavle');await board.first().getByText('+3 bonus').waitFor();await a.reload();assert.equal(await a.locator('[name=vote]').count(),0);assert(!(await a.locator('body').innerText()).includes('Bestilt:'));
 await host.goto(base+'/admin/kveld?mote=2');
 await host.getByRole('button',{name:'2. Oppgave 1',exact:true}).click();
 await screen.getByRole('heading',{name:'Prøveoppgave',exact:true}).waitFor();
 await screen.getByText('Runde 1',{exact:true}).waitFor();
 await screen.getByText('Velg i skjul.',{exact:true}).waitFor();
 assert.equal(await screen.getByRole('table').count(),0);
 await host.getByRole('button',{name:'Neste →',exact:true}).click();
 await screen.getByRole('heading',{name:'Dominant strategi',exact:true}).waitFor();
 await screen.getByRole('cell',{name:'0, 5',exact:true}).waitFor();
 await screen.getByText('Svik er best uansett.',{exact:false}).waitFor();
 assert.equal(await screen.getByText('Velg i skjul.',{exact:true}).count(),0);
 console.log('PASS projector task → theory: instructions replaced by payoff matrix and worked solution');
 console.log('PASS invitation, menu, manual open/close/reopen, retained ballot, tie/order, season timing, private preview, two explicit reveals and player privacy');
} finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
