'use strict';
// Node 22+ 自带 WebSocket。只访问本地静态页，Chrome 使用一次性用户目录。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const {setTimeout: sleep} = require('node:timers/promises');

const root = path.resolve(process.argv[2] || path.join(__dirname,'..'));
const url = pathToFileURL(path.join(root,'index.html')).href;
const chrome = process.env.CHROME_PATH || (process.platform === 'win32'
  ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : 'google-chrome');

async function main() {
  assert.equal(typeof WebSocket,'function','Use Node 22+');
  const profile = fs.mkdtempSync(path.join(os.tmpdir(),'pokecatch-check-'));
  const child = spawn(chrome, ['--headless=new','--no-first-run','--no-default-browser-check',
    '--disable-sync','--disable-background-networking','--disable-extensions',
    '--user-data-dir='+profile,'--remote-debugging-port=0','--host-resolver-rules=MAP * ~NOTFOUND','about:blank'],
    {windowsHide:true,stdio:'ignore'});
  let startupError, ws;
  child.on('error', e => { startupError = e; });
  const closed = new Promise(resolve => child.once('close',resolve));
  try {
    const portFile = path.join(profile,'DevToolsActivePort');
    for (let i=0; i<150 && !fs.existsSync(portFile); i++) {
      if (startupError) throw startupError;
      if (child.exitCode !== null) throw Error('Chrome exited '+child.exitCode);
      await sleep(100);
    }
    const port = Number(fs.readFileSync(portFile,'utf8').split('\n')[0]);
    const pages = await (await fetch('http://127.0.0.1:'+port+'/json/list',{signal:AbortSignal.timeout(5000)})).json();
    ws = new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
    await once(ws,'open',{signal:AbortSignal.timeout(5000)});
    const pending = new Map(), errors = [];
    let seq = 0;
    ws.onmessage = e => {
      const msg = JSON.parse(e.data);
      if (msg.method === 'Runtime.exceptionThrown') {
        const detail = msg.params.exceptionDetails;
        errors.push(detail.exception?.description || detail.text);
      }
      pending.get(msg.id)?.(msg);
    };
    const send = (method,params={}) => new Promise((resolve,reject)=>{
      const id = ++seq;
      const timer = setTimeout(()=>reject(Error('Timeout '+method)),30000);
      pending.set(id,msg=>{
        pending.delete(id);
        clearTimeout(timer);
        if (msg.error) reject(Error(msg.error.message));
        else resolve(msg.result);
      });
      ws.send(JSON.stringify({id,method,params}));
    });
    async function run(fn) {
      const result = await send('Runtime.evaluate',{expression:'('+fn.toString()+')()',returnByValue:true,awaitPromise:true});
      if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
      assert.deepEqual(errors,[]);
      return result.result.value;
    }
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Network.enable');
    await send('Network.setBlockedURLs',{urls:['http://*','https://*']});
    const resize = width => send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:width<700});
    async function load(reload=false) {
      const done = new Promise(resolve=>{
        const onload = e => {
          if (JSON.parse(e.data).method !== 'Page.loadEventFired') return;
          ws.removeEventListener('message',onload);
          resolve();
        };
        ws.addEventListener('message',onload);
      });
      if (reload) await send('Page.reload');
      else await send('Page.navigate',{url});
      await Promise.race([done, sleep(20000,null,{ref:false}).then(()=>{throw Error('Page load timed out');})]);
      assert.ok(await run(()=>!!(window.PCApp && window.PCBox && window.PCDaily && window.PCStory && window.PCTypeTools)));
    }
    await resize(390);
    await load();
    const startup = () => ({
      elements:document.querySelectorAll('*').length,
      hidden:document.querySelectorAll('#dex-grid > *, #tc-full-matrix tr, #story-starter-grid > *, #box-grid > *, #farm-loops-table tr, #dispatch-result-grid > *, #leg-boss option, #mega-tiers-container > *').length,
    });
    const first = await run(startup);
    assert.equal(first.hidden,0);
    console.log('Initial DOM elements:',first.elements);
    const snapshot = () => JSON.stringify(Object.entries(localStorage).sort());
    await run(()=>{
      PCBox.importBoxPayload({format:'pc-box-1',mons:[{id:25,level:5,rank:2,ban:['thunder-shock'],up:{atk:8},h:'spa'}]});
    });
    const original = await run(snapshot);
    assert.equal((await run(startup)).hidden,0,'import should not mount unopened tabs');
    await load(true);
    assert.equal((await run(startup)).hidden,0);
    assert.equal(await run(snapshot),original);
    await run(failWrites);
    assert.equal(await run(snapshot),original);
    await load(true);
    assert.equal(await run(snapshot),original);
    const state = () => {
      const [u] = PCBox.getAllOwnedUnits(true);
      return [u.id,u.level,u.rank,u.meta.up.atk,u.meta.h,u.meta.ban,document.getElementById('scorer-shiny-mode').value];
    };
    assert.deepEqual(await run(state),[25,5,2,8,'spa',['thunder-shock'],'shinydex']);
    await run(()=>{
      const select=document.getElementById('scorer-shiny-mode');
      select.value='none';
      select.dispatchEvent(new Event('change'));
      PCApp.openProfile(25);
      document.querySelectorAll('#dlg-box-ctrl .variant-row.owned .box-rank-btn')[4].click();
    });
    const retried = await run(snapshot);
    await load(true);
    assert.equal(await run(snapshot),retried);
    assert.deepEqual(await run(state),[25,5,4,8,'spa',['thunder-shock'],'none']);
    for (const width of [320,360,390,430,1440]) {
      await resize(width);
      const count = await run(screenChecks);
      console.log(width+'px:',count,'views');
      assert.ok(count>=33);
    }
    const after = await run(snapshot);
    const permanent = raw => JSON.parse(raw).filter(([k])=>!['pokecatch-zh-daily-v1','pokecatch-zh-story-v1'].includes(k));
    assert.deepEqual(permanent(after),permanent(retried));
    await load(true);
    assert.equal(await run(snapshot),after);
    await run(rollbackFailure);
    assert.deepEqual(errors,[]);
    console.log('Browser OK: deferred panels, navigation, narrow layouts, storage failures, reload and retry');
    ws.send(JSON.stringify({id:++seq,method:'Browser.close'}));
  } finally {
    ws?.close();
    if (child.pid && child.exitCode===null) {
      await Promise.race([closed,sleep(1500,null,{ref:false})]);
      if (child.exitCode===null) child.kill();
    }
    await closed;
    fs.rmSync(profile,{recursive:true,force:true,maxRetries:6,retryDelay:200});
  }
}

function failWrites() {
  const $ = id=>document.getElementById(id);
  const check = (ok,name)=>{ if (!ok) throw Error(name); };
  const raw = ()=>JSON.stringify(Object.entries(localStorage).sort());
  const initial = raw(), set = Storage.prototype.setItem, prior=window.confirm;
  let block='*';
  function denied(name,act) {
    $('toast').textContent='';
    act();
    check(raw()===initial,name+' changed storage');
    check($('toast').textContent.includes('未保存'),name+' missing failure');
    const units=PCBox.getAllOwnedUnits(true);
    check(units.length===1 && units[0].level===5 && units[0].rank===2,name+' changed box');
  }
  try {
    Storage.prototype.setItem=function(k,v){
      if (block==='*'||k===block) throw new DOMException('mock','QuotaExceededError');
      return set.call(this,k,v);
    };
    window.confirm=()=>true;
    for (const [id,value] of [['scorer-shiny-mode','none'],['scorer-boss-mode','chroma'],['scorer-tower-mode','0'],['dispatch-team-size','1']]) {
      const old=$(id).value;
      denied(id,()=>{ $(id).value=value; $(id).dispatchEvent(new Event('change')); });
      check($(id).value===old,id+' changed');
    }
    PCApp.openProfile(25);
    denied('dialog',()=>document.querySelector('#dlg-box-ctrl .variant-row.owned .variant-toggle').click());
    check($('pokemon-dialog').contains($('toast')),'toast under modal');
    $('pokemon-dialog').close();
    PCApp.switchTab('tab-story');
    denied('story',()=>$('story-budget-only').click());
    PCApp.switchTab('tab-box');
    for (const payload of [{weights:{}},{format:'pc-box-1',mons:[]},{format:'pc-box-1',mons:[{id:999999}]}]) {
      let rejected=false;
      try { PCBox.importBoxPayload(payload); } catch { rejected=true; }
      check(rejected && raw()===initial,'invalid import');
    }
    if ($('box-final-only').checked) $('box-final-only').click();
    const row=document.querySelector('#box-grid .variant-row.owned');
    denied('rank',()=>row.querySelectorAll('.box-rank-btn')[5].click());
    denied('preset',()=>$('box-btn-preset').click());
    denied('dex',()=>$('box-btn-shinydex-reset').click());
    for (block of ['pokecatch-zh-box-v2','pokecatch-zh-box-meta-v1']) {
      denied('remove '+block,()=>row.querySelector('.variant-toggle').click());
      denied('clear '+block,()=>$('box-btn-clear').click());
    }
  } finally { Storage.prototype.setItem=set; window.confirm=prior; }
}

function rollbackFailure() {
  const set=Storage.prototype.setItem, prior=window.confirm;
  let writes=0;
  try {
    PCApp.switchTab('tab-box');
    window.confirm=()=>true;
    Storage.prototype.setItem=function(k,v) {
      if (++writes>1) throw new DOMException('mock','QuotaExceededError');
      return set.call(this,k,v);
    };
    document.getElementById('box-btn-clear').click();
    document.getElementById('box-btn-export').click();
    const saved=JSON.parse(document.getElementById('io-textarea').value);
    if (writes!==3 || document.getElementById('box-storage-warning').hidden ||
        saved.box[25].n.rank!==4 || saved.boxMeta['25:n'].level!==5) throw Error('rollback recovery');
  } finally { Storage.prototype.setItem=set; window.confirm=prior; }
}

function screenChecks() {
  const $=s=>document.querySelector(s);
  const check=(ok,label)=>{ if (!ok) throw Error(innerWidth+'px '+label); };
  let count=0;
  function view(label) {
    const width=document.documentElement.clientWidth;
    check(document.documentElement.scrollWidth<=width+1,label+' overflow '+document.documentElement.scrollWidth);
    count++;
  }
  const nav=document.querySelectorAll('#main-nav [data-tab]');
  check(nav.length===14,'navigation');
  for (const button of nav) {
    button.click();
    const id=button.dataset.tab, panel=$('#'+id);
    check(panel.classList.contains('active') && panel.offsetWidth,id);
    if (id==='tab-box' && $('#box-final-only').checked) $('#box-final-only').click();
    view(id);
    const sections=['story-view','box-view','ug-mode','dispatch-view','daily-sub','leg-sub','mega-sub','farm-sub','care'];
    for (const attr of sections) {
      const buttons=panel.querySelectorAll('[data-'+attr+']');
      for (const b of buttons) {
        check(b.getClientRects().length,attr+' hidden');
        b.click();
        const key=b.getAttribute('data-'+attr);
        check(b.classList.contains('active') || b.getAttribute('aria-pressed')==='true',attr+' inactive '+key);
        if (attr==='leg-sub' && key==='zygarde') {
          const wins=$('#zyg-wins');
          wins.value='600';
          wins.dispatchEvent(new Event('input'));
          check($('#zyg-howlong').textContent.includes('30 个'),'cell estimate');
        }
        view(attr+' '+key);
      }
      if (buttons.length) buttons[0].click();
    }
  }
  for (const sel of ['#board .ranked-btn','#story-starter-grid button','#box-grid .variant-row',
    '#onemap-benchmarks-table tr','#sf-matrix-table tr','#ug-zones-container > *','#candy-picks-grid > *',
    '#arc-team > *','#slm-team > *','#tab-invest .invest-card','#farm-loops-table tr','#berry-loops-table tr',
    '#taste-concepts > *','#tc-full-matrix tr','#cov-type-grid button','#dex-grid > *']) {
    check($(sel),'empty '+sel);
  }
  check($('#leg-boss').options.length===71 && $('#slm-target').options.length===8,'duplicate options');
  check(document.querySelectorAll('#zyg-places > *').length===6,'historical samples');
  PCApp.openProfile(25);
  $('#dlg-btn-typechart').click();
  check($('#tab-typechart').classList.contains('active'),'profile jump');
  view('profile to chart');
  return count;
}

main().catch(e=>{console.error(e);process.exitCode=1;});
