function compose(host){
 const modes=['Listicle','Vs','Alternatives','Other']
 const tag=(n,req)=>'<label class="fLabel">'+n+(req?'':' <em>Optional</em>')+'</label>'
 host.innerHTML='<section class="composer desk two"><form id="quick" class="noKw"><div class="deskMain"><div class="deskCard"><h3 class="deskCap">What to write</h3>'+
 '<div class="fRow">'+tag('Primary keyword',1)+'<label class="cmd">'+icon('Search',18)+'<input required maxlength="240" list="suggestions" id="targetQuery" autocomplete="off" placeholder="Choose or enter a keyword"><span class="kwVol" id="kwVol" hidden></span><button type="button" id="kwGo" class="kwGo" aria-label="Fetch details for this keyword">Fetch details ↵</button></label><datalist id="suggestions"></datalist><div class="kwChips" id="kwChips"></div></div>'+'<div class="kwType"><span>Content type</span>'+'<div class="path twoType"><button type="button" id="modeAuto">Auto detect</button>'+modes.map(m=>'<button type="button" data-mode="'+m+'">'+esc(playbooks[m].label)+'</button>').join('')+'</div></div><div class="kwType kwPair" id="kwPair" hidden></div><p id="writerHint"></p></div>'+
 '<div class="crProg" id="crProg" hidden><div><i id="crBar"></i></div><span id="crCount" aria-live="polite"></span></div>'+
 '<p class="deskEmpty">Type a keyword and press Enter. Search volume, audience, keywords, buyer prompts, entities and word count then fill in one by one.</p>'+
 '<h3 class="rcSec"><span>Keywords</span><em></em></h3><div class="rcGrid">'+(rc=>rc('sec','Secondary keywords and variations','<div class="tagBox" id="secBox"><span id="secTags"></span><input id="secInput" maxlength="80" autocomplete="off" placeholder="Type a keyword and press Enter" aria-label="Add a secondary keyword"></div><p class="fHelp" id="secHelp">Suggested from the keyword once you choose one.</p>')+
  rc('ent','Entity keywords','<div class="tagBox"><span id="entitiesTags"></span><input id="entitiesInput" maxlength="80" autocomplete="off" placeholder="Type a term and press Enter" aria-label="Add to entity keywords"></div><p class="fHelp" id="entitiesHelp">Filled from the search results once you enter a keyword.</p>')+
  rc('fan','Buyer prompts','<div class="tagBox"><span id="fanoutsTags"></span><input id="fanoutsInput" maxlength="120" autocomplete="off" placeholder="Type a question and press Enter" aria-label="Add a buyer prompt"></div><p class="fHelp" id="fanoutsHelp">Filled from the search results once you enter a keyword.</p>')+
  '</div><h3 class="rcSec"><span>Reader and length</span><em></em></h3><div class="rcGrid three">'+
  rc('aud','Target audience','<div class="tagBox" id="audBox"><span id="audChips"></span><input id="audInput" maxlength="40" autocomplete="off" list="audList" placeholder="Add a reader and press Enter" aria-label="Add a target audience"><datalist id="audList"></datalist></div><p class="fHelp" id="audHelp">Chosen from the keyword once you enter one.</p>')+
  rc('level','Reading level','<label class="kwCountry plain"><select id="artLevel" aria-label="Reading level">'+['6th grade','8th grade','10th grade','12th grade'].map(l=>'<option'+(l==='8th grade'?' selected':'')+'>'+l+'</option>').join('')+'</select></label><p class="fHelp" id="levelHelp">Suggested from the target audience once you enter a keyword.</p>')+
  rc('words','Word count','<div class="rcWords"><input id="sumWords" type="number" min="500" max="8000" step="100" inputmode="numeric" placeholder="Auto" aria-label="Target length in words"><span>words</span></div><p class="fHelp" id="wordsHelp">Measured on the top-ranking pages once you enter a keyword.</p>'))((k,t,body)=>'<section class="rc done" data-rc="'+k+'"><header><span class="rcDot"></span><b>'+t+'</b><em></em><button type="button" class="rcRetry" hidden>Retry</button></header><div class="rcSk" aria-hidden="true"><i></i><i></i></div><div class="rcBody">'+body+'</div></section>')+'</div>'+
 '<div class="deskCard details"><h3 class="deskCap">Options</h3><div class="optStack">'+
 '<div class="fRow">'+tag('Point of view')+'<label class="kwCountry plain"><select id="artPov" aria-label="Point of view"><option value="We and you">We, our · reader as you</option><option value="I and you">I, my · reader as you</option></select></label></div>'+
 '<div class="fRow">'+tag('Additional instructions')+'<textarea id="artNotes" rows="3" maxlength="1500" placeholder="Anything specific to this article: an angle to take, a product to stress, something to leave out."></textarea></div></div>'+
 '</div></div><aside class="deskSide"><h3 class="deskCap">This article</h3><dl class="sumList"><div><dt>Keyword</dt><dd id="sumKw">Not chosen yet</dd></div><div><dt>Content type</dt><dd id="sumType"></dd></div><div><dt>Country</dt><dd id="sumMarket"></dd></div><div class="sumAuto sumStack"><dt>Target audience</dt><dd id="sumAud">—</dd></div><div class="sumAuto"><dt>Reading level</dt><dd id="sumLevel">—</dd></div><div class="sumAuto"><dt>Word count</dt><dd id="sumWordsOut">—</dd></div><div class="sumAuto sumStack"><details class="sumFold"><summary><span>Secondary keywords</span><b id="sumSecN">0</b></summary><dd id="sumSec">—</dd></details></div></dl><div class="kwProj" id="kwProj"></div><p class="fetchLine" id="sumFetch" hidden><i></i>Fetching details for this keyword…</p><div class="row"><button value="brief" class="primary">Build content brief →</button></div><p class="hint">Next step: the content brief. You check what the research found, then approve the outline before any writing starts.</p></aside></form></section>'
 const aud=new Set(),sec=[];let audTouched=false,audExtra=[],committed=''
 // Result cards fill in place, one by one, once a keyword is confirmed; a card that is still waiting shows a placeholder.
 var stage=null,stageTimer=0,volReady=false,wordsTouched=false,wordsTop=[],levelTouched=false,termFail={terms:false,ents:false}
 const rcEmpty=k=>k==='sec'?!sec.length:k==='fan'?!extra.fanouts.length:k==='ent'?!extra.entities.length:k==='words'?!$('sumWords').value:false
 const rcKey={type:'vol',aud:'assist',level:'assist',sec:'terms',fan:'terms',ent:'ents',words:'ents'}
 function rcMeta(k){const n=v=>v?v+' found':'None found';return k==='type'?(($('sumType')||{}).textContent||''):k==='aud'?(aud.size?aud.size+' chosen':'Every buyer'):k==='level'?$('artLevel').value:k==='sec'?n(sec.length):k==='fan'?n(typeof extra==='undefined'?0:extra.fanouts.length):k==='ent'?n(typeof extra==='undefined'?0:extra.entities.length):($('sumWords').value?(+$('sumWords').value).toLocaleString()+' words':'Set by the research')}
 function stageDraw(){const f=$('quick');if(!f)return;const cards=[...f.querySelectorAll('[data-rc]')];let run=false,ready=0
  cards.forEach(el=>{const done=!stage||stage[rcKey[el.dataset.rc]],key=rcKey[el.dataset.rc];let failed=false;try{failed=done&&termFail[key]&&rcEmpty(el.dataset.rc)}catch(e){}const cls=failed?'fail':done?'done':run?'wait':'run';if(done)ready++;else run=true;if(!el.classList.contains(cls)){el.classList.remove('done','run','wait','fail');el.classList.add(cls)}let part=0;if(!done&&!failed){try{part=el.dataset.rc==='sec'?sec.length:0}catch(e){}}el.classList.toggle('has',part>0);el.querySelector('.rcRetry').hidden=!failed
   let meta='Waiting';if(failed)meta='Could not fetch';else if(done){try{meta=rcMeta(el.dataset.rc)}catch(e){meta=''}}else if(part)meta=part+' so far · fetching more…';else if(cls==='run')meta='Fetching…';el.querySelector('em').textContent=meta})
  f.querySelectorAll('.rcGrid').forEach(g=>{const n=g.querySelectorAll('[data-rc]').length,d=g.querySelectorAll('.rc.done').length;g.previousElementSibling.querySelector('em').textContent=stage?d+' of '+n+' ready':''})
  $('sumLevel').textContent=stage&&!stage.assist?'Fetching…':$('artLevel').value;$('sumWordsOut').textContent=stage&&!stage.ents?'Fetching…':$('sumWords').value?(+$('sumWords').value).toLocaleString()+' words':'Set by the research'
  $('crProg').hidden=!stage;$('crBar').style.width=Math.round(ready/cards.length*100)+'%';$('crCount').textContent=ready+' of '+cards.length+' ready';gate()}
 // The build button opens only when the keyword is confirmed and every card has finished (a failed card counts as finished).
 function gate(){try{const f=$('quick'),now=$('targetQuery').value.trim(),has=now.length>1,okKw=has&&now===committed,busy=!!stage&&Object.values(stage).some(v=>!v);f.querySelectorAll('.deskSide .row button').forEach(b=>{b.disabled=!okKw||busy;if(b.value==='brief')b.textContent=busy?'Fetching details…':has&&!okKw?'Press Enter to fetch details':c.pendingOutline?'Rebuild content brief →':'Build content brief →'})}catch(e){}}
 function stageEnd(){if(!stage)return;stage=null;clearTimeout(stageTimer);stageDraw()}
 function stageMark(k){if(!stage||stage[k])return;stage[k]=true;stageDraw();if(Object.values(stage).every(Boolean)){clearTimeout(stageTimer);stageTimer=setTimeout(stageEnd,900)}}
 function stageNeed(...ks){if(demo)return;if(!stage)stage={vol:true,assist:true,terms:true,ents:true};ks.forEach(k=>stage[k]=false);stageDraw();clearTimeout(stageTimer);stageTimer=setTimeout(stageEnd,180000)}
 function stageStart(){if(demo)return;stage={vol:volReady,assist:false,terms:false,ents:false};stageDraw();clearTimeout(stageTimer);stageTimer=setTimeout(stageEnd,180000)}
 // Keyword cards fold: all open by default, each shuts on a click of its header.
 $('quick').querySelectorAll('.rcGrid:not(.three) .rc').forEach((el,n)=>{el.classList.add('fold');const h=el.querySelector('header');h.setAttribute('role','button');h.tabIndex=0;const flip=()=>{el.classList.toggle('shut');h.setAttribute('aria-expanded',!el.classList.contains('shut'))};h.setAttribute('aria-expanded',true);h.onclick=e=>{if(!e.target.closest('.rcRetry'))flip()};h.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();flip()}}})
 $('quick').querySelectorAll('.rcRetry').forEach(b=>b.onclick=()=>{termsFor='';stage={vol:true,assist:true,terms:false,ents:false};clearTimeout(stageTimer);stageTimer=setTimeout(stageEnd,180000);loadTerms()})
 $('artLevel').addEventListener('change',()=>{levelTouched=true;$('levelHelp').textContent='Your choice.';stageDraw()})
 $('sumWords').addEventListener('input',e=>{e.stopPropagation();wordsTouched=$('sumWords').value!=='';stageDraw()})
 const drawAud=()=>{const list=[...aud];$('audChips').innerHTML=list.map((a,n)=>'<i>'+esc(a)+'<button type="button" data-aud="'+n+'" aria-label="Remove '+esc(a)+'">×</button></i>').join('')
  $('audList').innerHTML=((c.brand&&c.brand.segments)||[]).filter(a=>!aud.has(a)).map(a=>'<option value="'+esc(a)+'"></option>').join('')
  $('audChips').querySelectorAll('[data-aud]').forEach(b=>b.onclick=()=>{audTouched=true;aud.delete(list[+b.dataset.aud]);drawAud()})}
 const addAud=()=>{const v=$('audInput').value.replace(/\s+/g,' ').trim().slice(0,40);$('audInput').value='';if(!v||aud.size>=8||[...aud].some(a=>a.toLowerCase()===v.toLowerCase()))return;audTouched=true;aud.add(v);drawAud()}
 $('audInput').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===','){e.preventDefault();addAud()}});$('audInput').addEventListener('change',addAud);$('audInput').addEventListener('input',e=>e.stopPropagation())
 const drawSec=()=>{$('secTags').innerHTML=sec.map(([k,v],n)=>'<i>'+esc(k)+(v?' <b>'+(+v).toLocaleString()+'</b>':'')+'<button type="button" data-sec="'+n+'" aria-label="Remove '+esc(k)+'">×</button></i>').join('')
  $('secTags').querySelectorAll('[data-sec]').forEach(b=>b.onclick=()=>{sec.splice(+b.dataset.sec,1);drawSec()})}
 const addSec=(k,v)=>{k=String(k||'').replace(/\s+/g,' ').trim();if(k&&sec.length<16&&!sec.some(([q])=>q.toLowerCase()===k.toLowerCase()))sec.push([k,v||0])}
 let secFrom=''
 const planSec=()=>{const q=norm($('targetQuery').value),pg=c.plan.pages.find(p=>norm(p.keyword)===q);if(q===secFrom)return;secFrom=q
  for(let n=sec.length-1;n>=0;n--)if(sec[n][2])sec.splice(n,1)
  if(pg)(pg.secondary||[]).slice(0,8).forEach(s=>{const k=typeof s==='string'?s:s.keyword;addSec(k,s.volume);const row=sec.find(([x])=>x.toLowerCase()===String(k||'').toLowerCase());if(row)row[2]=1});drawSec()}
 $('secInput').onkeydown=e=>{if(e.key==='Enter'||e.key===','){e.preventDefault();addSec($('secInput').value);$('secInput').value='';drawSec()}else if(e.key==='Backspace'&&!$('secInput').value&&sec.length){sec.pop();drawSec()}}
 $('secInput').onblur=()=>{if($('secInput').value.trim()){addSec($('secInput').value);$('secInput').value='';drawSec()}}
 $('targetQuery').addEventListener('input',planSec)
 const helpMemo=new Map(),autoPick={intent:'',funnel:''};let helpTimer=0,helpSeq=0
 const setAuto=()=>{}
 const busy=(on,sec)=>{const f=$('quick');if(!f)return;if(on)setAuto();f.classList.toggle('fetching',!!on);f.classList.toggle('fetchSec',!!(on&&sec));const l=$('sumFetch');if(l)l.hidden=!on;if(!on)stageMark('assist')}
 const applyHelp=(v,inPlan)=>{if(!$('audChips')||!$('secTags'))return;busy(0);if(!inPlan){for(let n=sec.length-1;n>=0;n--)if(sec[n][2]===1)sec.splice(n,1);(v.secondary||[]).forEach(r=>{addSec(r.keyword,r.volume);const row=sec.find(([x])=>x.toLowerCase()===String(r.keyword).toLowerCase());if(row)row[2]=1});drawSec()}
  
  setAuto(v.intent,v.funnel,v.words);autoPick.intent=v.intent||'';autoPick.funnel=v.funnel||''
  if(!levelTouched){$('artLevel').value=v.level||'8th grade';$('levelHelp').textContent=v.level?(v.level_why||'Suggested for the target audience.')+' Change it if you need to.':'No suggestion for this keyword, so the default is used. Change it if you need to.'}
  if(!audTouched){aud.clear();audExtra=(v.extra||[]).slice(0,2);[...(v.audience||[]),...audExtra].forEach(a=>aud.add(a));drawAud()}
  $('audHelp').textContent=audTouched?'Your choice. Empty means every buyer in the brand profile.':(v.audience||[]).length||(v.extra||[]).length?'Chosen for this keyword. Remove any or add your own; empty means every buyer.':'No specific reader found. Add one, or leave empty to write for every buyer.'}
 const assist=()=>{clearTimeout(helpTimer);const q=norm($('targetQuery').value),m=c.market;if(demo||q.length<6||q.split(' ').length<2||$('targetQuery').value.trim()!==committed){helpSeq++;return busy(0)}
  const inPlan=c.plan.pages.some(p=>norm(p.keyword)===q&&(p.secondary||[]).length),key=q+'|'+m+'|'+format;if(helpMemo.has(key))return applyHelp(helpMemo.get(key),inPlan)
  const seq=++helpSeq;busy(1,0)
  helpTimer=setTimeout(()=>{if(seq!==helpSeq)return;if(!audTouched)$('audHelp').textContent='Choosing the likely readers…'
   stageNeed('assist')
   fetch('/run',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'kwAssist',id:c.id,keyword:q,market:m,format,secondary:false})}).then(r=>r.json()).then(v=>{if(seq!==helpSeq)return;if(v.error)return busy(0);helpMemo.set(key,v);applyHelp(v,inPlan)}).catch(()=>{if(seq===helpSeq)busy(0)})},1300)}
 $('targetQuery').addEventListener('input',assist)
 // Details load when the keyword is confirmed with Enter or the button; a keyword set by the tool or picked from the list counts as confirmed.
 $('quick').addEventListener('input',e=>{if(e.target.id==='targetQuery'&&(!e.isTrusted||e.inputType==='insertReplacementText'))committed=e.target.value.trim()},true)
 const sumMore=()=>{if(!$('sumAud'))return;$('sumAud').textContent=[...aud].join(', ')||'Every buyer';$('sumSec').textContent=sec.length?sec.map(([k])=>k).join(', '):'None';if($('sumSecN'))$('sumSecN').textContent=sec.length}
 new MutationObserver(sumMore).observe($('audChips'),{childList:true});new MutationObserver(sumMore).observe($('secTags'),{childList:true});sumMore()
 const commitKw=()=>{committed=$('targetQuery').value.trim();if(committed.length<2)return notify('Enter a keyword');levelTouched=false;stageStart();sumUp();assist();loadTerms()}
 $('targetQuery').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();commitKw()}});$('kwGo').onclick=commitKw
 drawAud();drawSec()
 // Variations and entity keywords the user wants included; the research adds its own to both.
 const extra={entities:[],fanouts:[]},vols=new Map()
 // Search volume for the secondary keywords and variations, from Google Ads for the project's country.
 const loadVols=list=>{const want=[...new Set(list.map(k=>norm(k)))].filter(k=>k&&!vols.has(k)&&k.length<=80&&k.split(' ').length<=10);if(demo||!want.length)return
  fetch('/run',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'kwVolumes',id:c.id,keywords:want,market:c.market})}).then(r=>r.json()).then(v=>{if(!v.volumes||!$('secTags'))return;want.forEach(k=>vols.set(k,+v.volumes[k]||0));sec.forEach(r=>{if(!r[1]&&vols.get(norm(r[0])))r[1]=vols.get(norm(r[0]))});drawSec()}).catch(()=>{})}
 const drawExtra=k=>{const box=$(k+'Tags');box.innerHTML=extra[k].map((t,n)=>'<i>'+esc(t)+'<button type="button" data-x="'+n+'" aria-label="Remove '+esc(t)+'">×</button></i>').join('');box.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{extra[k].splice(+b.dataset.x,1);drawExtra(k)})}
 const addExtra=k=>{const i=$(k+'Input'),v=i.value.replace(/\s+/g,' ').trim().slice(0,120);i.value='';if(v&&extra[k].length<20&&!extra[k].some(t=>t.toLowerCase()===v.toLowerCase())){extra[k].push(v);drawExtra(k)}}
 Object.keys(extra).forEach(k=>{$(k+'Input').onkeydown=e=>{if(e.key==='Enter'||e.key===','){e.preventDefault();addExtra(k)}else if(e.key==='Backspace'&&!$(k+'Input').value&&extra[k].length){extra[k].pop();drawExtra(k)}};$(k+'Input').onblur=()=>addExtra(k);$(k+'Input').addEventListener('input',e=>e.stopPropagation())})
 // The three keyword lists fill from the live search results once a keyword is confirmed; the outline research refines them later.
 const termMemo=new Map(),termText={sec:'Related searches and other wordings of this keyword. Remove any, or add your own.',entities:'Terms the top-ranking pages share. Remove any, or add your own.',fanouts:'Questions buyers type into AI assistants like ChatGPT. The FAQ answers each one. Remove any, or add your own.'};let termSeq=0,termsFor=''
 const busyBox=(id,on,msg)=>{const b=$(id)&&$(id).closest('.tagBox');if(!b)return;b.classList.toggle('loading',!!on);const i=b.querySelector('input');if(!i)return;i.dataset.ph=i.dataset.ph||i.placeholder;i.placeholder=on?msg:i.dataset.ph}
 const termHelp=on=>{if(!$('secHelp'))return;busyBox('secTags',on,'Fetching related searches…');busyBox('fanoutsTags',on,'Fetching buyer prompts…');busyBox('entitiesTags',on,'Reading the top-ranking pages…');$('secHelp').textContent=on?'Finding these in the search results…':termText.sec;$('fanoutsHelp').textContent=on?'Working out the follow-up searches…':termText.fanouts;$('entitiesHelp').textContent=on?'Reading the top-ranking pages…':termText.entities}
 const applyTerms=v=>{if(!$('secHelp'))return;if(v.secondary||v.variations){busyBox('secTags',0);busyBox('fanoutsTags',0);[...(v.secondary||[]),...(v.variations||[])].forEach(k=>{const had=sec.length;addSec(k,0);if(sec.length>had)sec[sec.length-1][2]=2});drawSec();$('secHelp').textContent=termText.sec;(v.fanouts||[]).forEach(t=>{if(extra.fanouts.length<12&&!extra.fanouts.some(x=>x.toLowerCase()===String(t).toLowerCase()))extra.fanouts.push(String(t))});drawExtra('fanouts');$('fanoutsHelp').textContent=termText.fanouts;loadVols(sec.map(r=>r[0]))}
  if(v.entities){wordsTop=v.words_top||[];if(!wordsTouched){$('sumWords').value=v.words||'';$('wordsHelp').textContent=v.words&&(v.words_top||[]).length?'Matches the longest ranking page. Write at least '+(Math.round(v.words*.9/100)*100).toLocaleString()+' words; going over is fine. Pages: '+v.words_top.map(r=>'rank '+r.rank+' '+(+r.words).toLocaleString()).join(', ')+'.':'Could not measure the ranking pages. The research sets the length.'}busyBox('entitiesTags',0);v.entities.forEach(t=>{if(extra.entities.length<20&&!extra.entities.some(x=>x.toLowerCase()===String(t).toLowerCase()))extra.entities.push(String(t))});drawExtra('entities');$('entitiesHelp').textContent=v.entities.length?termText.entities+(v.pages?' Read from '+v.pages+' pages.':''):'Could not read the ranking pages. Add your own; the research finds them later.'}}
 const loadTerms=()=>{const q=norm($('targetQuery').value);if(demo||q.length<3||q===termsFor){stageMark('terms');stageMark('ents');return}
  // A new primary keyword starts clean: nothing fetched or typed for the last keyword carries over.
  if(termsFor)sec.length=0;else for(let n=sec.length-1;n>=0;n--)if(sec[n][2]===2)sec.splice(n,1)
  drawSec();extra.entities=[];extra.fanouts=[];drawExtra('entities');drawExtra('fanouts');if(!wordsTouched){$('sumWords').value='';$('wordsHelp').textContent='Measured on the top-ranking pages for this keyword.'}
  if(termMemo.has(q)){termsFor=q;applyTerms(termMemo.get(q));stageMark('terms');stageMark('ents');return}
  const seq=++termSeq;termHelp(1);termFail.terms=termFail.ents=false;stageNeed('terms','ents')
  const part=op=>fetch('/run',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,id:c.id,keyword:q,market:c.market})}).then(r=>r.json()).then(v=>{if(seq!==termSeq||v.error)return null;applyTerms(v);return v}).catch(()=>null).then(v=>{if(seq===termSeq){const k=op==='kwTerms'?'terms':'ents';termFail[k]=!v;stageMark(k);stageDraw()}return v})
  Promise.all([part('kwTerms'),part('kwEntities')]).then(([a,b])=>{if(seq!==termSeq||!$('secHelp'))return;['secTags','fanoutsTags','entitiesTags'].forEach(i=>busyBox(i,0));if(!a){$('secHelp').textContent=termText.sec;$('fanoutsHelp').textContent=termText.fanouts}if(!b)$('entitiesHelp').textContent=termText.entities;if(a&&b&&((a.secondary||[]).length||(a.variations||[]).length||(a.fanouts||[]).length||(b.entities||[]).length)){termsFor=q;termMemo.set(q,{...a,...b});saveDraft()}})}
 const flagOf=m=>({india:'🇮🇳','united states':'🇺🇸',usa:'🇺🇸',us:'🇺🇸','united kingdom':'🇬🇧',uk:'🇬🇧',uae:'🇦🇪','united arab emirates':'🇦🇪',canada:'🇨🇦',australia:'🇦🇺',singapore:'🇸🇬',germany:'🇩🇪'}[String(m||'').trim().toLowerCase()]||'🌐')
 const sumUp=()=>{const now=$('targetQuery').value.trim(),has=now.length>1,ready=has&&now===committed;$('quick').classList.toggle('noKw',!ready);$('quick').classList.toggle('kwTyped',has&&!ready);gate();$('sumKw').textContent=$('targetQuery').value.trim()||'Not chosen yet';$('sumType').textContent=(format==='Other'&&autoType&&!modes.includes(autoType)?autoType:host.querySelector('[data-mode][aria-pressed=true]')?.textContent)||'';$('sumMarket').textContent=flagOf(c.market)+' '+c.market}
 $('quick').addEventListener('input',sumUp);$('quick').addEventListener('click',()=>setTimeout(sumUp))
 setTimeout(sumUp)
 const A={multiplier:4,traffic_rate:.02,lead_rate:.02,...(c.assumptions||{})},volMemo=new Map()
 let volTimer=0,volSeq=0
 const showProj=(v,m,note)=>{if(!$('kwProj'))return;volReady=!/^Checking/.test(note||'');if(volReady)stageMark('vol');const f=n=>n>=10?Math.round(n).toLocaleString():(Math.round(n*10)/10).toLocaleString(),vis=(v||0)*A.multiplier*A.traffic_rate
  $('kwProj').innerHTML=note?'<small>'+esc(note)+'</small>':'<div><b>'+(v||0).toLocaleString()+'</b><span>searches / month in '+esc(m)+'</span></div>'
  if($('rcVolN'))$('rcVolN').textContent=note?'–':(v||0).toLocaleString()
  const b=$('kwVol');if(b){b.hidden=!!note||!$('targetQuery').value.trim();b.innerHTML='<b>'+(v||0).toLocaleString()+'</b> searches / mo'}}
 const lookVol=()=>{clearTimeout(volTimer);const q=norm($('targetQuery').value),m=String(c.market||'').trim();if(!q||!m){$('kwProj').innerHTML='<small>Choose a keyword to see its search volume.</small>';if($('kwVol'))$('kwVol').hidden=true;return}
  const own=m.toLowerCase()===String(c.market||'').toLowerCase(),known=own?(c.metrics||{})[q]:undefined,key=q+'|'+m.toLowerCase()
  if(known!=null)return showProj(+known,m)
  if(volMemo.has(key))return showProj(volMemo.get(key),m)
  if(demo)return
  showProj(0,m,'Checking search volume in '+m+'…');const seq=++volSeq
  volTimer=setTimeout(()=>fetch('/run',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'kwVolume',id:c.id,keyword:q,market:m})}).then(r=>r.json()).then(v=>{if(seq!==volSeq)return;if(v.error)return showProj(0,m,v.error);volMemo.set(key,v.volume||0);v.volume==null?showProj(0,m,'Google Ads has no search volume for this keyword in '+m+'.'):showProj(v.volume,m)}).catch(()=>{if(seq===volSeq)showProj(0,m,'Search volume is not available right now.')}),900)}
 $('targetQuery').addEventListener('input',lookVol);lookVol()
 const terms=new Map()
 for(const page of c.plan.pages)for(const q of [page.keyword,...page.variants])terms.set(norm(q),[q,page.type])
 // Suggestions: at most six plan keywords, highest volume first, narrowed to what is typed.
 const fillSug=()=>{const typed=norm($('targetQuery').value),m=c.metrics||{},v=q=>+(m[q]??m[String(q).toLowerCase()]??0)||0;$('suggestions').innerHTML=c.plan.pages.map(p=>p.keyword).filter(q=>!typed||(norm(q).includes(typed)&&norm(q)!==typed)).sort((a,b)=>v(b)-v(a)).slice(0,6).map(q=>'<option value="'+esc(q)+'"></option>').join('')}
 fillSug();$('targetQuery').addEventListener('input',fillSug)
 const vol=q=>{const m=c.metrics||{};return +(m[q]??m[String(q).toLowerCase()]??0)||0},tops=c.plan.pages.map(p=>[p.keyword,vol(p.keyword)]).sort((a,b)=>b[1]-a[1]).slice(0,6)
 $('kwChips').innerHTML=tops.length?'<span>From your plan</span>'+tops.map(([q,v])=>'<button type="button" data-kw="'+esc(q)+'">'+esc(q)+(v?' <b>'+v.toLocaleString()+'</b>':'')+'</button>').join(''):''
 $('kwChips').querySelectorAll('[data-kw]').forEach(b=>b.onclick=()=>{$('targetQuery').value=b.dataset.kw;$('targetQuery').dispatchEvent(new Event('input',{bubbles:true}));$('targetQuery').focus()})
 let format='Listicle',manual=false,pair=['',''],repl='',pairTouched=false
 // Versus names its two products and Alternatives the product being replaced; both are read from the keyword and stay editable.
 const flatKey=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]/g,''),isOurs=v=>{const k=flatKey(v),o=flatKey(c.brand?.company||c.label),d=flatKey(String(c.domain||'').split('.')[0]);return k.length>1&&(k===o||k===d||(o.length>2&&(k.includes(o)||o.includes(k))))}
 const drawPair=()=>{const el=$('kwPair');if(!el)return;const q=$('targetQuery').value.trim()
  if(format==='Vs'){
   if(!pairTouched){const m=q.split(/\s+(?:vs\.?|versus)\s+/i);pair=[m[0]||'',m[1]||''].map(v=>v.trim().slice(0,60))}
   el.innerHTML='<span>Products compared</span><div class="kwPairIn">'+pair.map((v,i)=>'<label><input data-pair="'+i+'" maxlength="60" aria-label="Product '+(i+1)+'" placeholder="Product '+(i+1)+'" value="'+esc(v)+'"><i'+(isOurs(v)?'':' hidden')+'>Yours</i></label>').join('<b>vs</b>')+'</div>'
  }else if(format==='Alternatives'){
   if(!pairTouched)repl=q.replace(/\b(best|top|\d+|free|paid|and|competitors?)\b/gi,' ').replace(/\balternatives?(\s+(to|for))?\b/i,' ').replace(/\s+/g,' ').trim().slice(0,60)
   el.innerHTML='<span>Product being replaced</span><div class="kwPairIn"><label><input data-repl maxlength="60" aria-label="Product being replaced" placeholder="Product name" value="'+esc(repl)+'"></label></div>'
  }else{el.hidden=true;el.innerHTML='';return}
  el.hidden=false
  el.querySelectorAll('input').forEach(n=>n.oninput=e=>{e.stopPropagation();pairTouched=true;if(n.dataset.pair){pair[+n.dataset.pair]=n.value.trim();n.nextElementSibling.hidden=!isOurs(n.value)}else repl=n.value.trim();saveDraft()})}
 const pick=m=>{
 format=m;drawPair()
 // Two choices on screen: the type read from the keyword, or a custom page. aria-pressed keeps the real type.
 const custom=manual&&m==='Other'
 host.querySelectorAll('[data-mode]').forEach(b=>{b.classList.toggle('active',custom&&b.dataset.mode==='Other');b.setAttribute('aria-pressed',m===b.dataset.mode)})
 if($('modeAuto')){$('modeAuto').classList.toggle('active',!custom);$('modeAuto').innerHTML='Auto detect'+(custom?'':' <b>'+esc(playbooks[m].label)+'</b>')}
 $('writerHint').textContent=playbooks[m].question+' '+playbooks[m].research[0]
 const bb=host.querySelector('button[value=brief]');if(bb)bb.textContent='Build content brief →'
 }
 const sigOf=q=>/alternatives?/.test(q)?'Alternatives':/\b(vs\.?|versus)\b/.test(q)?'Vs':/\b(best|top)\b/.test(q)?'Listicle':'';let manualSig=''
 host.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{manual=true;manualSig=sigOf(norm($('targetQuery').value));pick(b.dataset.mode)})
 $('modeAuto').onclick=()=>{manual=false;$('targetQuery').oninput({target:$('targetQuery')})}
 pick(format)
 $('targetQuery').oninput=e=>{
 const q=norm(e.target.value),type=terms.get(q)?.[1]
 const sig=sigOf(q)
 // Custom page, picked by hand, holds until the keyword changes to name another type.
 if(manual){if(!sig||sig===format||sig===manualSig)return;manual=false}
 pick(modes.includes(type)?type:sig||'Other')
 }
 $('targetQuery').addEventListener('input',()=>{pairTouched=false;drawPair()})
  // Page type and new-or-refresh come from the keyword plan; tone and call to action from the brand profile. All stay editable.
  let autoType='',autoUrl=''
  const flat=v=>(Array.isArray(v)?v.join(', '):String(v||'')).replace(/\s+/g,' ').trim()
  const planMeta=()=>{const q=norm($('targetQuery').value),pg=c.plan.pages.find(p=>norm(p.keyword)===q||(p.variants||[]).some(v=>norm(v)===q))
   autoType=(pg&&cat(pg))||''
   autoUrl=pg&&exists(pg)?existUrl(pg):'';sumUp()}
  $('targetQuery').addEventListener('input',planMeta);planMeta()
 // The form survives a page refresh: everything filled for the confirmed keyword is kept in this browser until the outline is built.
 const draftKey='req-'+c.id,helpKey=()=>norm($('targetQuery').value)+'|'+c.market+'|'+format
 const saveDraft=()=>{if(demo||!$('targetQuery'))return;stageDraw();const now=$('targetQuery').value.trim();try{if(!now)return localStorage.removeItem(draftKey);if(now!==committed)return
  localStorage.setItem(draftKey,JSON.stringify({kw:now,format,manual,pair,repl,pairTouched,aud:[...aud],audTouched,sec,entities:extra.entities,fanouts:extra.fanouts,termsFor,words:$('sumWords').value,wordsTouched,wordsHelp:$('wordsHelp').textContent,wordsTop,level:$('artLevel').value,levelTouched,levelHelp:$('levelHelp').textContent,notes:$('artNotes').value,pov:$('artPov').value,help:helpMemo.get(helpKey())||null}))}catch(e){}}
 try{const d=demo?null:JSON.parse(localStorage.getItem(draftKey)||'null')
  if(d&&d.kw){if(d.manual&&modes.includes(d.format)){manual=true;pick(d.format)}
   $('targetQuery').value=d.kw;committed=d.kw
   if(d.pairTouched){pairTouched=true;if(Array.isArray(d.pair))pair=d.pair.map(v=>String(v||'')).slice(0,2);repl=String(d.repl||'')}
   drawPair()
   if(d.help)helpMemo.set(norm(d.kw)+'|'+c.market+'|'+d.format,d.help)
   $('targetQuery').dispatchEvent(new Event('input',{bubbles:true}));committed=d.kw;assist()
   if(d.audTouched){audTouched=true;aud.clear();(d.aud||[]).forEach(a=>aud.add(a));drawAud()}
   Object.keys(extra).forEach(k=>{if(Array.isArray(d[k])){extra[k]=d[k].slice(0,20);drawExtra(k)}})
   if(Array.isArray(d.sec)){sec.length=0;d.sec.forEach(r=>sec.push(r));drawSec()}
   if(d.words&&!d.wordsTouched&&/^(Typical|Matches the top|Shortest)/.test(d.wordsHelp||'')){d.words='';d.termsFor=''}
   if(Array.isArray(d.wordsTop))wordsTop=d.wordsTop
   if(d.words){$('sumWords').value=d.words;wordsTouched=!!d.wordsTouched;if(d.wordsHelp)$('wordsHelp').textContent=d.wordsHelp}
   if(d.level){$('artLevel').value=d.level;levelTouched=!!d.levelTouched;if(d.levelHelp)$('levelHelp').textContent=d.levelHelp}
   termsFor=d.termsFor||'';if(termsFor===norm(d.kw))termHelp(0);else loadTerms()
   $('artNotes').value=d.notes||'';if(['We and you','I and you'].includes(d.pov))$('artPov').value=d.pov
   sumUp()}}catch(e){}
 {let t=0;const later=()=>{clearTimeout(t);t=setTimeout(saveDraft,300)};['input','change','click','keyup'].forEach(k=>$('quick').addEventListener(k,later,true));['audChips','secTags','entitiesTags','fanoutsTags'].forEach(i=>new MutationObserver(later).observe($(i),{childList:true}))}
 stageDraw()
 const buttons=host.querySelectorAll('button[value]')
 buttons.forEach(b=>b.disabled=!!c.job.stage)
 $('quick').onsubmit=async e=>{
 e.preventDefault()
 if(!$('targetQuery').value.trim())return notify('Enter a keyword')
 const op=e.submitter?.value||'brief',po=c.pendingOutline
 buttons.forEach(b=>b.disabled=true);window.__slide=true
 await run(op,{compared:format==='Vs'?pair:[],replaces:format==='Alternatives'?repl:'',replace:!!(po&&op==='brief'),target:$('targetQuery').value.trim(),format,secondary:sec.map(([k])=>k),entities:extra.entities,fanouts:extra.fanouts,audience:[...aud],instructions:$('artNotes').value,level:$('artLevel').value,levelBy:levelTouched?'you':'suggested',words:(n=>n>=500&&n<=8000?n:0)(Math.round(+$('sumWords').value||0)),wordsBy:wordsTouched?'you':'suggested',wordsTop,intent:autoPick.intent,funnel:autoPick.funnel,pageType:manual&&format!=='Other'?format:autoType||format,pageStatus:autoUrl?'Refresh':'New page',pageUrl:autoUrl,pov:$('artPov').value})
 try{localStorage.removeItem(draftKey)}catch(e){}
 buttons.forEach(b=>b.disabled=false)
 }
}
function editProfile(){
 const labels={company:'Company',category:'Primary category',business_model:'Business model',description:'Positioning',pricing:'Pricing or engagement model',products:'Products or services',competitors:'Competitors',segments:'Buyers and ICP',company_types:'Company types',industries:'Industries',compliance:'Compliance',differentiators:'Differentiators',voice:'Brand voice',cta:'Conversion goal'}
 const dialog=document.createElement('dialog')
 dialog.className='profileEdit'
 dialog.innerHTML='<form><div class="row"><h2>Edit brand profile</h2><button type="button">Cancel</button></div><p>Use one item per line for lists. The research sources stay attached. Saving resets the scope to include all items.</p>'+Object.entries(labels).map(([k,l])=>{
 let v=c.brand[k]??'';return '<label>'+l+(Array.isArray(v)?' · One per line':'')+'<textarea name="'+k+'" rows="'+(Array.isArray(v)?4:2)+'">'+esc(Array.isArray(v)?v.join('\n'):v)+'</textarea></label>'
 }).join('')+'<button class="primary">Save profile</button></form>'
 document.body.append(dialog)
 dialog.onclose=()=>dialog.remove()
 dialog.querySelector('button').onclick=()=>dialog.close()
 dialog.querySelector('form').onsubmit=async e=>{
 e.preventDefault()
 let profile=Object.fromEntries(new FormData(e.target))
 if(!profile.company.trim()||!profile.category.trim())return dialog.querySelector('p').textContent='Company and primary category are required.'
 let key='scope-'+id,old=localStorage.getItem(key)
 localStorage.removeItem(key)
 if(await run('profile',{profile}))dialog.close()
 else {if(old)localStorage.setItem(key,old);dialog.querySelector('p').textContent=$('toast').textContent}
 }
 dialog.showModal()
}

function stepNote(j,stage,i,step,total,done){
 if(i>step)return ''
 if(i===0)return stage==='brand'?'Connected to Claude':'Profile and settings loaded'
 if(i===1){
 const parts=stage==='brand'&&j.partial?['company','competitors','compliance'].filter(k=>k in j.partial).length:-1
 const checks=total?done+' of '+total+' source checks':'Starting source checks'
 const sections=parts>=0?' · '+parts+' of 3 sections ready':''
 return i<step?total+' checks completed':checks+sections
 }
 return i<step?'Saved':'Validating and saving'
}
function outlineChecks(j,step){
 const keys=Object.keys(j.searches||{}),urls=keys.filter(k=>/^https?:/i.test(k)).length,queries=keys.length-urls,ai=j.aiNotes||[],end=step>=2
 const row=(state,name,tool,note)=>'<li class="oc-'+state+'"><span>'+(state==='done'?'✓':state==='skip'?'–':state==='run'?'<i class="loader"></i>':'')+'</span><div><b>'+name+'</b><small>'+tool+'</small></div><em>'+note+'</em></li>'
 const chrome=n=>row(ai.includes(n)?'done':j.capturing?'run':'skip',/^AI /.test(n)?'Google '+n:n+' answer','Screenshot or notes',ai.includes(n)?'Captured':j.capturing?'Reading':'Not supplied')
 return '<div class="outChecks"><div class="feedtitle"><b>Outline research</b><small>What is being checked for this outline</small></div><ol>'+
 chrome('AI Overview')+(ai.includes('AI Mode')?chrome('AI Mode'):'')+chrome('ChatGPT')+chrome('Perplexity')+(ai.includes('Gemini')?chrome('Gemini'):'')+
 row(queries?'done':j.capturing?'wait':'run','Search results for the keyword','Web search',queries?queries+(queries>1?' searches':' search')+' run':j.capturing?'Waiting':'Searching')+
 row(end?'done':queries||urls?'run':'wait','Top-ranking pages','Page reads',urls?urls+(urls>1?' pages':' page')+' read':'Waiting')+
 row(end?'done':urls>=3?'run':'wait','Buyer questions and search intent','From results and AI answers',end?'Done':urls>=3?'Working':'Waiting')+
 row(end?'run':'wait','Brands picked and outline built','Recommended outline',end?'Saving':'Waiting')+'</ol></div>'
}
// What the research is doing right now, in plain words, with the last few steps under it: the same idea as a status
// "Strategy & sources" under the keyword plan: the summary as short points, what was left out as its own list, and the
// sources grouped by site, instead of one long paragraph and a column of raw addresses.
function stratView(plan){
 const parts=String(plan.summary||'').split(/(?<=[.!?])\s+(?=[A-Z0-9])/).map(x=>x.trim()).filter(Boolean)
 const out=[],made=[]
 for(const x of parts){const m=x.match(/^(?:Exclusions?|Excluded|Left out)\s*:\s*(.+)$/i);if(m)out.push(...m[1].replace(/\.$/,'').split(/;\s*/).map(v=>v.replace(/^and\s+/i,'').trim()).filter(Boolean));else made.push(x)}
 const sites=new Map()
 for(const u of plan.sources||[]){let h='',path=String(u);try{const x=new URL(/^https?:/i.test(u)?u:'https://'+u);h=x.hostname.replace(/^www\./,'');path=(x.pathname.replace(/\/$/,'')||'/')+x.search}catch(e){}
  if(!sites.has(h))sites.set(h,[]);sites.get(h).push([path,/^https?:/i.test(u)?u:'https://'+u])}
 const cap=v=>v.charAt(0).toUpperCase()+v.slice(1)
 return '<div class="strat">'+
  (made.length?'<section><h4>How this plan was built</h4><ul>'+made.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></section>':'')+
  (out.length?'<section><h4>Left out on purpose <small>'+out.length+'</small></h4><ul class="stratOut">'+out.map(x=>'<li>'+esc(cap(x))+'</li>').join('')+'</ul></section>':'')+
  (sites.size?'<section class="stratSrc"><h4>Sources <small>'+(plan.sources||[]).length+'</small></h4><div class="stratSites">'+[...sites].map(([h,l])=>'<div><b>'+esc(h||'Other')+'<small>'+l.length+'</small></b>'+l.map(([t,u])=>'<a href="'+esc(u)+'" target="_blank" rel="noreferrer" title="'+esc(u)+'">'+esc(t==='/'?'Home page':t)+'</a>').join('')+'</div>').join('')+'</div></section>':'')+'</div>'
}
// The search a competitor page is aiming at, worked out from its address text: "25 best b2b paid search agencies that…"
// reads as "best b2b paid search agencies", "… compared 6sense vs demandbase and when to use each" as "6sense vs demandbase".
// Display only; the full address text stays in the link's tooltip. Falls back to the text itself when too little is left.
function cmKeyword(kind,text){
 let s=' '+String(text).toLowerCase().replace(/\b(?:19|20)\d\d\b/g,' ').replace(/\s+/g,' ').trim()+' '
 s=s.replace(/^ (?:blog|blogs|resources?|guides?|articles?|insights?|learn|posts?|news) /,' ')
 s=s.replace(/^ (?:the |a |an )?(?:\w+ )?guide to /,' ')
 s=s.replace(/^ (?:the )?(?:top |best )?\d+ (?:top |best )?/,' best ').replace(/^ (?:the )?top /,' best ')
 if(kind==='vs'){
  s=s.replace(/^.* compared (?=.* vs )/,' ')
  s=s.replace(/ (?:and when|comparison|compared|\d+ (?:key )?differences?|differences?|know the|which is|which one|whats|what is|explained|a \w+ \w+ blueprint|every \w+|b2b guide|guide) .*$/,' ')
 }else{
  s=s.replace(/ (?:that|which|built for|for powering|turning|driving|powering|you need|you should|to (?:try|use|consider|know|watch|hire)|how to|and how|every \w+|compared|reviewed|ranked) .*$/,' ')
 }
 s=s.trim().replace(/(?: (?:in|for|to|and|of|the|a|with|vs))+$/,'').replace(/^best best /,'best ')
 return s.split(' ').length>=2?s:String(text)
}
// line in a chat. A web address reads as "Reading example.com sitemap", anything else as a search.
function nowLine(j,entries,fallback){
 const say=(q,ok)=>{const m=String(q).match(/^(?:https?:\/\/)?([a-z0-9-]+(?:\.[a-z0-9-]+)+)(\/\S*)?$/i)
  if(m)return (ok?'Read ':'Reading ')+m[1].replace(/^www\./,'')+(/sitemap/i.test(m[2]||'')?' sitemap':m[2]&&m[2]!=='/'?' page':'')
  return (ok?'Searched ':'Searching ')+'\u201c'+q+'\u201d'}
 const open=entries.filter(([,ok])=>!ok),cur=open.length?say(open.at(-1)[0],false):(j.detail||fallback||'Working')
 const key=j.stage+'|'+cur
 if(window._nowKey!==key){window._nowKey=key;window._nowAt=Date.now()/1000}
 const past=entries.filter(([,ok])=>ok).slice(-4).reverse()
 return '<div class="nowLine" aria-live="polite"><span class="loader mini"></span><b>'+esc(cur)+'</b><time data-start="'+window._nowAt+'">'+duration(Date.now()/1000-window._nowAt)+'</time></div>'+
  (past.length?'<ol class="nowPast">'+past.map(([q])=>'<li>'+icon('Check',13)+'<span>'+esc(say(q,true))+'</span></li>').join('')+'</ol>':'')
}
function livePanel(x,groups){
 const j=x.job,entries=Object.entries(j.searches||{}),done=entries.filter(([,ok])=>ok).length
 const stage=j.stage,deep=/each product|brands|Checked|finalising/.test(j.detail||'')
 const phases={
 brand:['Connect to Claude','Research the brand','Save profile'],
 plan:['Load profile','Research buyer queries','Save keyword map'],
 brief:j.kind==='discovery'?['Load profile','Search and build the shortlist','Save outline for approval']:j.kind==='research'?['Outline approved','Research each product','Write the brief']:['Search and shortlist','Research products','Save Markdown'],
 draft:['Load research','Write and verify','Save article']
 }[stage]
 const step=stage==='brief'&&!j.kind?(deep?(j.phase==='validation'?2:1):0):stage==='brief'&&j.kind==='research'?(/brief|Writing|synth/i.test(j.detail||'')?2:1):j.phase==='starting'?0:j.phase==='validation'?2:1
 const title=j.target||x.domain
 const captions={brand:'Checking products, pricing, buyers and competitors',plan:'Comparing buyer queries and checking existing pages',brief:deep?'Checking each product and recording evidence':'Reviewing search intent and building the shortlist',draft:'Writing from saved research and verifying claims'}
 const desc=(j.detail&&(stage==='brief'||stage==='draft'))?j.detail:step===2?phases[2]+' · Checking the result':j.phase==='starting'?'Preparing your workspace':captions[stage]
 return '<div class="runhero"><div class="runline"><span class="air rocketPad"><svg class="rocket" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path class="flame" d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path class="body" d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path class="fin" d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path class="fin" d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg></span><div><div class="k">'+esc(stages[stage])+' in progress</div><h2>'+esc(title)+'</h2></div><time data-start="'+j.start+'" data-est="'+estFor(stage,x)+'">'+etaText(j.start,estFor(stage,x))+'</time><button type="button" class="stopJob" onclick="stopJob(\''+x.id+'\')">Stop</button></div><p role="status">'+esc(desc)+'</p><div class="runsteps">'+phases.map((label,i)=>'<div class="'+(i<step?'finished':i===step?'moving':'waiting')+'"><i></i>'+(i<step?'<span class="ok">✓</span> ':i===step?'<span class="loader mini"></span> ':('0'+(i+1)+' &nbsp;'))+label+'<small>'+esc(stepNote(j,stage,i,step,entries.length,done))+'</small></div>').join('')+'</div></div>'+
 (stage==='brief'&&j.kind==='discovery'?outlineChecks(j,step):'')+
 '<div class="feed"><div class="feedtitle"><b>'+(stage==='brief'&&j.kind==='discovery'?'Sources opened':'Research activity')+'</b><small>'+done+' of '+entries.length+' checks done'+(entries.length&&done===entries.length?' · '+esc(((phases||[])[2]||'saving').toLowerCase())+' next':'')+'</small></div>'+
 nowLine(j,entries,desc)+(entries.length?'':'<div class="lastCheck" hidden><span class="loader"></span>Waiting for the first source check…</div>')+
 '<div class="topics">'+groups+'</div><p class="hint">You can switch projects while Claude works. Keep this Mac awake.</p></div>'
}
// Live run view: shown on the Content brief screen while the outline research runs, and on the Content draft screen
// while vendors are researched and the article is written. Redrawn on every poll; the clock ticks on its own.
function runLive(x){
 const j=x.job,keys=Object.keys(j.searches||{}),done=keys.filter(k=>j.searches[k]).length,urls=keys.filter(k=>/^https?:/i.test(k)),queries=keys.length-urls.length
 const mode=j.stage==='draft'?'draft':j.kind==='research'?'research':'discovery',ai=j.aiNotes||[],end=j.phase==='validation'||(mode==='draft'?/^recheck|verif|opening|saving/i.test(j.detail||''):/sav|final/i.test(j.detail||''))
 const est=estFor(j.stage,x)+(mode==='research'&&j.automatic?estFor('draft',x):0),el=Math.max(0,Date.now()/1000-j.start),pct=Math.min(96,Math.round(el/est*100))
 const st=(d,r)=>d?'done':r?'run':'wait',writing=/brief|writing|synth/i.test(j.detail||'')
 const short=k=>/^https?:/i.test(k)?'Reading '+k.replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,'').slice(0,70):'Searching “'+k.slice(0,70)+'”'
 const nowOf=l=>{const p=l.filter(k=>!j.searches[k]),t=(p.length?p:l).slice(-3);return t.map(k=>[short(k),!j.searches[k]])}
 let firstRun=true
 const live=(r,i)=>{if(r[0]!=='run')return '';let rows=[];const d=String(j.detail||'').trim()
  if(mode==='discovery'){rows=i===1?nowOf(keys.filter(k=>!/^https?:/i.test(k))):i===2?nowOf(urls):i===3&&d?[[d,true]]:[]}
  else if(firstRun){rows=nowOf(keys).slice(-2);if(d)rows.push([d,true])}
  firstRun=false;return rows.length?'<ul class="rvNow">'+rows.map(([t,on])=>'<li class="'+(on?'on':'')+'">'+esc(t)+'</li>').join('')+'</ul>':''}
 const steps=mode==='discovery'?[
  [ai.includes('AI Overview')?'done':j.capturing?'run':ai.length?'done':'skip','Check the AI answers','Google AI Overview, ChatGPT and Perplexity, read in Chrome for the target country',j.capturing?'Reading':ai.length?ai.join(' · ')+' captured':'Not captured'],
  [st(queries,!j.capturing),'Find the top-ranking pages','Live web search for the keyword',queries?queries+(queries>1?' searches run':' search run'):'Searching'],
  [st(end,queries||urls.length),'Read the top-ranking pages','How each page is built and which brands it lists',urls.length?urls.length+(urls.length>1?' pages read':' page read'):'Waiting'],
  [st(false,end||urls.length>=5),'Finalise the outline','Search intent, buyer questions, brands and headings',end?'Saving':urls.length>=5?'Working':'Waiting']]
 :mode==='research'?[
  ['done','Outline approved','Your edits are locked in','Done'],
  ...(j.reviews?[[(j.needs&&j.needs.kind==='reviews')||/G2 and Capterra/.test(j.detail||'')?'run':j.reviews.done.length?'done':'skip','Read G2 and Capterra reviews','Ratings and reviewer quotes, read in Chrome'+(j.needs&&j.needs.kind==='reviews'?' by Claude Code':''),(j.reviews.done.length+' of '+j.reviews.total+' brands read')+(j.reviews.missed.length?' · '+j.reviews.missed.length+' not found':'')]]:[]),
  [st(writing,true),'Research each brand','Pricing, features, reviews and limits from live pages',done+' of '+keys.length+' checks done'],
  [st(end,writing),'Write the brief','Evidence compared on the same criteria',writing?(end?'Done':'Writing'):'Waiting'],
  [st(false,false),'Write the article','Starts when the brief is saved',j.automatic?'Next':'After you click Write draft']]
 :[
  ['done','Research and brief','Saved and ready','Done'],
  [st(end,true),'Write the article','Section by section from the saved research',end?'Done':'Writing'],
  [st(false,end),'Verify claims and save','Each claim checked against its source',end?'Checking':'Waiting']]
 const title=mode==='discovery'?'Researching the outline':mode==='research'?'Researching the vendors':'Writing the draft'
 const cur=steps.find(r=>r[0]==='run'),recent=keys.slice(-7).reverse()
 const bar=m=>{const n=m+1;return '<div class="apSteps rvBarTop">'+['Content requirements','Content brief','Content outline','Content draft'].map((s,i)=>'<button type="button" disabled class="'+(i<n?'was':i===n?'on live':'')+'"><i>'+(i<n?'✓':i+1)+'</i>'+s+'</button>').join('<span></span>')+'</div>'}
 const a=(x.articleInputs||{})[norm(j.target||'')]||{},pg=(x.plan?.pages||[]).find(p=>norm(p.keyword)===norm(j.target||''))
 const req=[['Primary keyword',j.target||x.domain],['Content type',String(a.page_type||j.format||pg?.type||'—').replace(/^Vs$/,'Versus')],['Target country',x.market],['Search intent',a.search_intent||'From the research'],['Funnel stage',a.funnel_stage||'—'],['Target length',a.target_words?(+a.target_words).toLocaleString()+' words'+(a.words_source==='you'?' (set by you)':' (suggested)'):'Set by the research'],['Target audience',(a.audience||[]).join(', ')||'Every buyer in the brand profile'],['New or refresh',a.page_status==='Refresh'?'Refresh '+(a.existing_url||'an existing page'):'New page'],['Tone of voice',a.tone||'From the brand profile'],['Reading level',a.reading_level||'Set by the research'],['Call to action',a.cta||'From the brand profile'],['Point of view',a.pov==='I and you'?'I, my · reader as you':a.pov==='We and you'?'We, our · reader as you':a.pov||'Set by the research'],['Secondary keywords',(a.secondary_keywords||[]).join(', ')||'None given'],['Your instructions',a.instructions||'None given']]
 if(mode!=='discovery'){
  const brief=(x.briefs||[]).filter(b=>norm(b.target||'')===norm(j.target||'')).pop(),outline=String(j.outline||brief?.outline||'')
  const heads=outline.split('\n').filter(l=>/^##? /.test(l)).map(l=>({h1:/^# /.test(l),t:l.replace(/^#+\s*/,'').split(/\s+[—–]\s+/)[0]})),h1=heads.find(h=>h.h1)?.t||j.target||'',h2=heads.filter(h=>!h.h1)
  const full=String(j.writing||''),ty=window.__rvType=window.__rvType&&window.__rvType.key===j.target+'|'+j.start?window.__rvType:{key:j.target+'|'+j.start,n:Math.max(0,full.length-240)}
  ty.full=full;ty.n=Math.min(ty.n,full.length);const shown=full.slice(0,ty.n),k=(shown.match(/^## /gm)||[]).length,allIn=mode==='draft'&&end&&full
  const target=parseInt(a.target_words||brief?.targetWords)||0,wc=shown.trim()?shown.trim().split(/\s+/).length:0
  ty.ctx={target:j.target||'',goal:target||3000,sec:(a.secondary_keywords||[]).slice(0,8),brands:(brief?.shortlist||[]).slice(0,12),industries:x.brand?.industries||[],kind:pg?.type||j.format||'',planned:h2.length,done:!!allIn}
  const hs=i=>allIn||i<k-1?'done':i===k-1?'run':'wait'
  const phase=mode==='research'?(writing?'Writing the evidence brief':'Researching the brands'):full?(end?'Verifying every claim':'Writing the article'):'Reading the saved research'
  const doc=full?(end?mdLite(shown):withCaret(mdLite(shown))):'<h1>'+esc(h1)+'</h1><p class="rvNote"><i class="loader mini"></i>'+(mode==='research'?'The article is written after the research. Each section below fills in once its facts are checked.':'Reading the saved research before the first line is written.')+'</p>'+h2.map(h=>'<h2 class="ghost">'+esc(h.t)+'</h2><div class="rvSk"><i></i><i></i><i style="width:62%"></i></div>').join('')
  return bar(2)+'<header class="rvHead"><div><span class="rvLive"><i></i>Live</span><h1>'+phase+'</h1><p><b>'+esc(j.target||x.domain)+'</b> · '+esc(j.detail||'Starting')+'</p></div><div class="rvMeta"><div class="rvWords"><b id="rvWc">'+wc.toLocaleString()+'</b><small>'+(target?'of '+target.toLocaleString()+' words':'words written')+'</small></div><div class="rvClock"><b data-rv-start="'+j.start+'">'+duration(el)+'</b><small data-rv-eta="'+j.start+'|'+est+'">'+etaText(j.start,est)+'</small></div></div></header>'+
  '<div class="rvProg"><i style="width:'+pct+'%"></i></div>'+
  '<div class="rvWrap3"><div class="rvDocCol"><div class="rvNow" id="rvNow">'+(allIn?'<b>All '+h2.length+' sections written</b><span>Checking each claim against its source</span>':full?'<b>Section '+Math.min(Math.max(k,1),h2.length||k||1)+(h2.length?' of '+h2.length:'')+'</b><span>'+esc((shown.match(/^## .*/gm)||[]).pop()?.replace(/^## /,'')||h1)+'</span>':'<b>'+h2.length+' sections planned</b><span>Writing starts when the research is saved</span>')+'</div>'+
  '<article class="rvCard rvDoc" id="rvDoc" onscroll="window.__rvStick=this.scrollHeight-this.scrollTop-this.clientHeight<80;window.__rvTop=this.scrollTop"><div class="rvPage" id="rvPage">'+doc+'</div></article></div>'+
  '<aside class="rvSide">'+(mode==='draft'?'<section class="rvCard rvScore" id="rvScore">'+liveScore(shown,ty.ctx)+'</section>':'')+'<section class="rvCard"><h3>Steps</h3><ol class="rvSteps tight">'+steps.map((r,i)=>'<li class="s-'+r[0]+'"><span>'+(r[0]==='done'?'✓':r[0]==='run'?'<i class="loader mini"></i>':i+1)+'</span><div><b>'+r[1]+'</b><small>'+esc(r[3])+'</small></div></li>').join('')+'</ol></section>'+
  '<section class="rvCard"><h3>'+(mode==='research'?'Researching now':'Sources checked')+' <small>'+done+' of '+keys.length+'</small></h3>'+(recent.length?'<ul class="rvFeed">'+recent.slice(0,6).map(k=>{const u=/^https?:/i.test(k),host=u?k.replace(/^https?:\/\/(www\.)?/,'').split('/')[0]:'';return '<li class="'+(j.searches[k]?'ok':'now')+'">'+(u?'<img src="https://www.google.com/s2/favicons?sz=32&domain='+esc(host)+'" alt="" width="16" height="16" loading="lazy">':j.searches[k]?'<em>✓</em>':'<i class="loader mini"></i>')+'<span><small>'+(u?(j.searches[k]?'Read':'Reading')+' · '+esc(host):j.searches[k]?'Searched':'Searching')+'</small>'+esc(u?k.replace(/^https?:\/\/(www\.)?[^/]+/,'').slice(0,60)||'/':k.slice(0,80))+'</span></li>'}).join('')+'</ul>':'<p class="rvWait"><span class="loader"></span>Waiting for the first check…</p>')+'</section></aside></div>'+
  '<div class="rvFoot"><span>You can leave this screen; the work continues. Keep this Mac awake.</span><button type="button" onclick="if(confirm(\'Stop this run?\'))run(\'stop\')">Stop</button></div>'
 }
 return bar(mode==='discovery'?0:2)+'<div class="rvWrap"><aside class="rvCard rvReq"><h3>Content requirements</h3><dl class="apReq">'+req.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl></aside><div class="rvMain"><header class="rvHead"><div><span class="rvLive"><i></i>Live</span><h1>'+title+'</h1><p><b>'+esc(j.target||x.domain)+'</b> · '+esc(j.detail||(cur?cur[1]:'Starting'))+'</p></div><div class="rvClock"><b data-rv-start="'+j.start+'">'+duration(el)+'</b><small data-rv-eta="'+j.start+'|'+est+'">'+etaText(j.start,est)+'</small></div></header>'+
 '<div class="rvProg"><i style="width:'+pct+'%"></i></div>'+
 '<div class="rvStats"><div><b>'+done+'</b><span>checks completed</span></div><div><b>'+(keys.length-done)+'</b><span>in progress</span></div><div><b>'+queries+'</b><span>searches run</span></div><div><b>'+urls.length+'</b><span>pages opened</span></div></div>'+
 '<div class="rvGrid"><section class="rvCard"><h3>Research plan</h3><ol class="rvSteps">'+steps.map((r,i)=>'<li class="s-'+r[0]+'"><span>'+(r[0]==='done'?'✓':r[0]==='run'?'<i class="loader mini"></i>':r[0]==='skip'?'–':i+1)+'</span><div><b>'+r[1]+'</b><small>'+r[2]+'</small>'+live(r,i)+'</div><em>'+esc(r[3])+'</em></li>').join('')+'</ol></section>'+
 '<section class="rvCard"><h3>Live activity <small>'+keys.length+' checks</small></h3>'+(recent.length?'<ul class="rvFeed">'+recent.map(k=>'<li class="'+(j.searches[k]?'ok':'now')+'">'+(j.searches[k]?'<em>✓</em>':'<i class="loader mini"></i>')+'<span><small>'+(/^https?:/i.test(k)?'Reading page':'Searching')+'</small>'+esc(k.replace(/^https?:\/\/(www\.)?/,'').slice(0,90))+'</span></li>').join('')+'</ul>':'<p class="rvWait"><span class="loader"></span>Waiting for the first check…</p>')+
 (keys.length>7?'<details class="rvAll"><summary>All checks by topic</summary><div class="topics">'+researchGroups(j)+'</div></details>':'')+'</section></div>'+
 '<div class="rvFoot"><span>You can leave this screen; the work continues. Keep this Mac awake.</span><button type="button" onclick="if(confirm(\'Stop this run?\'))run(\'stop\')">Stop</button></div></div></div>'
}
// Small Markdown view for the live document (headings, lists, tables, bold, links as plain text).
function mdLite(t){
 const inl=v=>esc(v).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/\[([^\]]+)\]\([^)]*\)?/g,'<u>$1</u>').replace(/(^|[\s(])\*([^*\s][^*]*)\*/g,'$1<i>$2</i>')
 let out='',list='',rows=[]
 const flush=()=>{if(list){out+='<'+list+'>'+rows.join('')+'</'+list+'>';list='';rows=[]}}
 for(const raw of String(t).split('\n')){const l=raw.trimEnd(),m=l.match(/^(#{1,4})\s+(.*)/)
  if(m){flush();const n=m[1].length;out+='<h'+n+'>'+inl(m[2])+'</h'+n+'>';continue}
  if(/^\s*\|/.test(l)){if(list!=='table'){flush();list='table'}if(!/^\s*\|[\s:|-]+\|?\s*$/.test(l))rows.push('<tr>'+l.trim().replace(/^\||\|$/g,'').split('|').map(c=>(rows.length?'<td>':'<th>')+inl(c.trim())+(rows.length?'</td>':'</th>')).join('')+'</tr>');continue}
  const li=l.match(/^\s*(?:[-*]|\d+\.)\s+(.*)/)
  if(li){const k=/^\s*\d+\./.test(l)?'ol':'ul';if(list!==k){flush();list=k}rows.push('<li>'+inl(li[1])+'</li>');continue}
  flush();if(l.trim())out+='<p>'+inl(l)+'</p>'}
 flush();return out
}
// Live content score for the text written so far: a gauge, structure counts and the terms to use, as in other
// writing tools. It is a structural score; it does not compare against competitor pages.
function liveScore(text,x){
 const low=norm(text),kw=norm(x.target),words=text.trim()?text.trim().split(/\s+/).length:0
 const cnt=t=>{const n=norm(t);if(!n)return 0;let k=0,i=0;while((i=low.indexOf(n,i))>=0){k++;i+=n.length}return k}
 const h1=(text.match(/^# (.*)/m)||[])[1]||'',h2=(text.match(/^## /gm)||[]).length,h3=(text.match(/^### /gm)||[]).length,paras=text.split(/\n\s*\n/).filter(p=>p.trim()&&!/^[#|\-*]/.test(p.trim())).length
 const tables=(text.match(/^\s*\|[\s:|-]+\|?\s*$/gm)||[]).length,first=norm(text.split(/\s+/).slice(0,130).join(' ')),all=w=>kw.split(' ').every(v=>w.includes(v))
 const secHit=x.sec.filter(t=>cnt(t)||norm(t).split(' ').filter(v=>v.length>2).every(v=>low.includes(v))).length,brHit=x.brands.filter(b=>cnt(b)).length
 const parts=[[30,Math.min(1,words/x.goal)],[10,norm(h1).includes(kw)?1:h1&&all(norm(h1))?.7:0],[10,first.includes(kw)?1:words>40&&all(first)?.6:0],[15,x.sec.length?secHit/x.sec.length:Math.min(1,words/x.goal)],[15,x.brands.length?brHit/x.brands.length:Math.min(1,words/x.goal)],[15,x.planned?Math.min(1,h2/x.planned):Math.min(1,h2/5)],[5,tables||/^\s*[-*] /m.test(text)?1:0]]
 const score=Math.round(parts.reduce((n,[w,v])=>n+w*v,0)),tone=score>=75?'good':score>=45?'mid':'low',arc=Math.PI*52,off=arc*(1-score/100)
 const want=Math.max(3,Math.round(x.goal/600)),row=(l,v,ok)=>'<div class="'+(ok?'ok':'')+'"><b>'+v+'</b><span>'+l+'</span></div>'
 const term=(t,n,need)=>'<li class="'+(n>=need?'ok':n?'part':'')+'"><span>'+esc(t)+'</span><em>'+n+(need>1?' / '+need:'')+'</em></li>'
 const ai=aiScore(text,x)
 return '<h3>Scores <small>'+(x.done?'Draft complete':'Updates as it writes')+'</small></h3><div class="rvTwo">'+gauge(score,'Content')+gauge(ai.score,'AI answer')+'</div>'+
 '<div class="rvStruct">'+row('Words',words.toLocaleString()+'<i> / '+x.goal.toLocaleString()+'</i>',words>=x.goal*.9)+row(x.planned?'H2 sections':'Headings',(x.planned?h2:h2+h3)+(x.planned?'<i> / '+x.planned+'</i>':''),x.planned?h2>=x.planned:h2>=4)+row('Paragraphs',paras,paras>=10)+row('Tables',tables,tables>=1)+'</div>'+
 '<h4>AI answer checks</h4>'+aiRows(ai.rows)+'<h4>Terms to use</h4><ul class="rvTerms">'+term(x.target,cnt(x.target),want)+x.sec.map(t=>term(t,cnt(t),1)).join('')+'</ul>'+
 (x.brands.length?'<h4>Brands covered <small>'+brHit+' of '+x.brands.length+'</small></h4><ul class="rvTerms brands">'+x.brands.map(b=>term(b,cnt(b),1)).join('')+'</ul>':'')
}
// AI answer score: how easy the page is for AI answers (Google AI Overview, ChatGPT, Perplexity) to quote. Measured from
// the article text alone. It scores quotability; it cannot promise a citation.
function aiChecks(text,x){
 const wc=t=>t.trim()?t.trim().split(/\s+/).length:0,low=norm(text),kwWords=norm(x.target||'').split(' ').filter(w=>w.length>2),brands=x.brands||[]
 const blocks=String(text).split(/\n\s*\n/).map(b=>b.trim()).filter(Boolean),kind=b=>/^#{1,6} /.test(b)?'h':/^\s*\|/.test(b)?'t':/^\s*(?:[-*]|\d+\.) /.test(b)?'l':'p'
 const secs=[];let cur=null
 for(const b of blocks){const m=b.match(/^## (.*)/);if(m){cur={title:m[1].split('\n')[0],blocks:[],text:''};secs.push(cur);const rest=b.split('\n').slice(1).join('\n').trim();if(rest){cur.blocks.push(rest);cur.text+=rest+'\n'}}else if(cur){cur.blocks.push(b);cur.text+=b+'\n'}}
 const total=wc(text),isFaq=s=>/faq|frequently asked|common questions/i.test(s.title),faq=secs.find(isFaq),body=secs.filter(s=>!isFaq(s))
 const money=/(?:₹|\$|€|£|\bRs\.?|\bINR|\bUSD|\bEUR|\bGBP|\bAED)\s?\d/i,noPrice=/not (?:published|listed|public|disclosed)|on request|contact (?:sales|the vendor)|custom (?:pricing|quote)|quote[- ]based|no public pric/i
 const secOf=b=>secs.filter(s=>norm(s.title).includes(norm(b))),has=(b,re)=>secOf(b).some(s=>re.test(s.text))
 // 1 direct answer near the top
 const paras=blocks.filter(b=>kind(b)==='p'),lead=paras[0]||'',before=wc(text.slice(0,Math.max(0,text.indexOf(lead)))),lw=wc(lead),ln=norm(lead)
 const named=brands.some(b=>ln.includes(norm(b)))||kwWords.every(w=>ln.includes(w))
 const picks=(text.slice(0,1600).match(/^\s*(?:[-*]|\d+\.)\s.*best for/gim)||[]).length>=3
 const v1=!lead?0:picks&&before<=260?Math.max(.8,(lw>=25&&lw<=90?.7:.5)+(named?.3:0)):(before<=100?.4:before<=220?.2:0)+(lw>=25&&lw<=90?.3:lw>0&&lw<=140?.15:0)+(named?.3:0)
 // 2 each section opens with a short answer
 const opens=body.filter(s=>{const f=s.blocks.find(b=>kind(b)!=='h');return f&&kind(f)==='p'&&wc(f)<=70}).length,v2=body.length?opens/body.length:0
 // 3 comparison table
 const tb=blocks.filter(b=>kind(b)==='t').map(b=>({at:text.indexOf(b)/Math.max(1,text.length),rows:b.split('\n').filter(l=>/^\s*\|/.test(l)&&!/^\s*\|[\s:|-]+\|?\s*$/.test(l)),cols:(b.split('\n')[0].match(/\|/g)||[]).length-1}))
 const big=tb.find(t=>t.cols>=3&&t.rows.length>=Math.min(4,Math.max(3,brands.length))),v3=big?(big.at<=.45?1:.7):tb.length?.4:0
 // 4 pricing stated for each tool
 const priced=brands.filter(b=>has(b,money)||has(b,noPrice)),v4=brands.length?priced.length/brands.length:money.test(text)?1:0
 // 5 evidence: numbers, dated facts and sources per 500 words
 const facts=(text.match(/(?:₹|\$|€|£)\s?\d[\d,.]*|\b\d[\d,.]*\s?(?:%|percent|users?|seats?|reps?|leads?|reviews?|ratings?|minutes?|hours?|days?|GB|MB|x)\b|\b\d\.\d\s?\/\s?5\b|\b20[12]\d\b/gi)||[]).length,cites=(text.match(/\]\(https?:/g)||[]).length
 const quotes=(text.match(/["“][^"“”\n]{40,300}["”]/g)||[]).length,per=total?(facts+cites)/total*500:0,v5=Math.min(1,(facts>=19?.45:facts/19*.45)+Math.min(.35,cites/8*.35)+(quotes>=2?.2:quotes*.1))
 // 6 FAQ in question form with short answers
 const qs=faq?faq.blocks.filter(b=>/^#{3,4} .*\?/.test(b.split('\n')[0])||/^\*\*.*\?\*\*/.test(b)):[]
 const ans=faq?faq.blocks.filter(b=>kind(b)==='p'&&!/^\*\*.*\?\*\*$/.test(b)):[],avg=ans.length?ans.reduce((n,b)=>n+wc(b),0)/ans.length:0
 const v6=!faq?0:.3+(qs.length>=4?.4:qs.length?qs.length/4*.4:0)+(avg&&avg<=70?.3:avg&&avg<=110?.15:0)
 // 7 headings phrased as questions
 const core=kwWords.filter(w=>!['best','top','the','for','and'].includes(w)),qh=secs.filter(s=>core.length&&core.every(w=>norm(s.title).includes(w))).length,v7=secs.length?Math.min(1,qh/Math.max(2,secs.length*.3)):0
 const hype=(text.match(/\b(?:best[- ]in[- ]class|world[- ]class|cutting[- ]edge|game[- ]chang\w+|revolutionar\w+|unparalleled|unmatched|seamless(?:ly)?|robust|next[- ]gen\w*|industry[- ]leading|state[- ]of[- ]the[- ]art|supercharge\w*|unlock\w*)\b/gi)||[]).length,kwN=(low.split(norm(x.target||'~')).length-1),dens=total?kwN*kwWords.length/total*100:0,v10=(hype/Math.max(1,total)*1000<1.5?.5:0)+(dens<3?.5:0)
 // 8 a clear verdict for each tool
 const verd=brands.filter(b=>(secOf(b).some(s=>/best for|pick it if|choose it if|why we picked|ideal for|right (?:choice|fit) (?:for|if)|skip it if|who it suits/i.test(s.title+' '+s.text))||new RegExp(norm(b).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'[^\\n]{0,60}best for','i').test(text))&&has(b,/\bpros?\b/i)&&has(b,/\bcons?\b|limit|drawback|watch out/i)),v8=brands.length?verd.length/brands.length:/best for/i.test(text)?1:0
 // 9 freshness and method
 const dated=/\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? 20[2-9]\d\b|\b20[2-9]\d-\d\d-\d\d\b|(?:updated|checked|reviewed|as of|read)[^.\n]{0,25}20[2-9]\d/i.test(text),method=secs.some(s=>/how (?:did |do )?we (?:evaluat|test|chose|choose|pick|review|compar|rank|select)|methodolog/i.test(s.title))
 // 11 long-tail depth: does the page answer by company size, by budget and by industry
 const grp=list=>list.filter(re=>re.test(text)).length
 const sizeN=grp([/\b(?:small (?:business|team|compan)\w*|smbs?|startups?|solo|freelanc\w+|founders?)\b/i,/\b(?:mid[- ]?(?:size[d]?|market)|medium[- ]sized?|growing (?:team|compan)\w*|scale[- ]?ups?)\b/i,/\b(?:enterprises?|large (?:team|compan|organi[sz]ation|business)\w*)\b/i,/\b(?:teams? of \d+|\d+\s?(?:\+|to \d+|-\d+)\s?(?:reps?|users?|employees|seats?|agents?|people))\b/i])
 const budN=grp([/\bfree (?:plan|tier|forever|version|crm|edition)\b|\bfree for\b/i,/\b(?:budget|low[- ]cost|affordable|cheap(?:er|est)?|lowest[- ]pric\w+|under (?:₹|\$|rs\.?|inr|usd)\s?\d)/i,/\b(?:premium|high[- ]end|top[- ]tier|custom (?:pricing|quote)|enterprise (?:plan|pricing|tier))\b/i,/\bper (?:user|seat|rep|agent)\b|\btotal cost\b|\bcost (?:per|for) \d+/i])
 const inds=[...new Set([...(x.industries||[]).map(v=>String(v).toLowerCase().trim()).filter(v=>v.length>2&&v.length<40),'real estate','education','edtech','healthcare','bfsi','banking','insurance','fintech','lending','e-commerce','ecommerce','retail','saas','manufacturing','travel','hospitality','automotive','logistics'])],indHit=inds.filter(v=>low.includes(norm(v))),indN=indHit.length
 const pk=String(x.kind||'').toLowerCase(),fullLt=!pk||/^listicle|^alternative/.test(pk),useInd=fullLt||pk==='company type',useSize=pk!=='company type'
 const parts11=[useSize&&['company size',sizeN],['budget',budN],useInd&&['industry',indN]].filter(Boolean),needLt=fullLt||pk==='industry'||pk==='company type'?3:1
 const v11=parts11.reduce((n,p)=>n+Math.min(1,p[1]/needLt),0)/parts11.length,thin=parts11.filter(p=>p[1]<needLt).map(p=>p[0])
 const miss=(all,ok)=>all.filter(b=>!ok.includes(b)).slice(0,3).join(', ')
 return [
  ['Direct answer at the top',x.w?.[0]??18,v1,!lead?'No opening paragraph yet':v1>=.99?'A '+lw+'-word answer opens the page':lw>90?'Opening paragraph is '+lw+' words; aim for 40 to 60':picks?'A shortlist of picks opens the page, then a '+lw+'-word answer':before>100?'The first answer starts after '+before+' words':'Name the top pick or the keyword in the opening'],
  ['Answer first in each section',x.w?.[1]??12,v2,body.length?opens+' of '+body.length+' sections open with a short answer':'No sections yet'],
  ['Comparison table',x.w?.[2]??7,v3,big?(big.rows.length-1)+' rows · '+big.cols+' columns'+(big.at>.45?' · move it higher':''):tb.length?'Table is too small to compare the tools':'No comparison table'],
  ['Pricing stated for each tool',x.w?.[3]??8,v4,brands.length?(priced.length===brands.length?'All '+brands.length+' tools have a price or say it is not published':'No price figure for '+miss(brands,priced)):money.test(text)?'Prices given':'No prices found'],
  ['Facts, quotes and sources',x.w?.[4]??18,v5,total?facts+' figures · '+cites+' linked sources · '+quotes+' quotes'+(quotes<2?' · add a quoted review or expert line':''):'No text yet'],
  ['FAQ in question form',x.w?.[5]??5,v6,faq?qs.length+' questions'+(avg?' · answers average '+Math.round(avg)+' words':''):'No FAQ section'],
  ['Headings match the search',x.w?.[6]??8,v7,secs.length?qh+' of '+secs.length+' H2s use the keyword\'s own words':'No headings yet'],
  ['Clear verdict for each tool',x.w?.[7]??8,v8,brands.length?(verd.length===brands.length?'Best for, pros and cons for all '+brands.length:'Missing for '+miss(brands,verd)):'Best for lines'],
  ['Date and method',x.w?.[8]??6,(dated?.5:0)+(method?.5:0),(dated?'Dated':'No check date')+' · '+(method?'method section':'no "how we evaluated" section')],
  ['Long-tail depth',8,v11,parts11.map(p=>p[0][0].toUpperCase()+p[0].slice(1)+' '+Math.min(needLt,p[1])+'/'+needLt).join(' · ')+(thin.length?' · add picks by '+thin.join(' and '):'')],
  ...(()=>{const edu=secs.filter(s=>/^what (?:is|are)\b|what features|features (?:should|to look)|how to (?:choose|pick|select)/i.test(s.title));if(!edu.length||!brands.length)return [];const hit=[...new Set(edu.flatMap(s=>brands.filter(b=>norm(s.text).includes(norm(b)))))];return [['Feature sections stay neutral',0,hit.length?0:1,hit.length?'Brands named in the explainer sections: '+hit.slice(0,4).join(', '):'No brands named in the explainer sections']]})(),
  ...(()=>{const picks=[...text.matchAll(/^\s*(?:[-*]|\d+\.)\s+\[?([^\]\n—–-]+?)\]?(?:\([^)]*\))?\s+[—–-]\s+best for\s+(.+)$/gim)].map(m=>[m[1].trim(),norm(m[2].replace(/[.*]+$/,''))]).filter(p=>p[1].length>8);if(picks.length<3)return [];const off=picks.filter(([b,f])=>low.split(f).length-1<2).map(p=>p[0]);const leak=/\b(?:link to|planned page):/i.test(text);return [['Best-for wording consistent',0,off.length?0:1,off.length?'Worded differently elsewhere for '+off.slice(0,4).join(', '):'Same best-for line used for all '+picks.length+' tools'],...(leak?[['No editor notes left in',0,0,'The text still contains a "link to:" or "planned page:" note']]:[])]})(),
  ...(()=>{const out=[];if(brands.length>=3){const miss=brands.filter(b=>!secs.some(s=>norm(s.title+' '+s.text.split('\n').filter(l=>/^#{3,4} /.test(l)).join(' ')).includes(norm(b))));out.push(['All approved brands covered',0,miss.length?0:1,miss.length?'No section for '+miss.slice(0,5).join(', '):'All '+brands.length+' brands from the outline have a section'])}
   const h=(text.match(/^# (.+)/m)||[])[1];if(x.h1&&h)out.push(['H1 matches the approved outline',0,norm(h)===norm(x.h1)?1:0,norm(h)===norm(x.h1)?'Same as approved':'Approved: '+x.h1,h]);return out})(),
  ['Plain, factual tone',2,v10,hype+' hype words · keyword is '+dens.toFixed(1)+'% of the text']]
}
function gauge(score,label,sub){const tone=score>=75?'good':score>=45?'mid':'low',arc=Math.PI*52
 return '<div class="rvGauge '+tone+'"><svg viewBox="0 0 120 68"><path d="M8 62a52 52 0 0 1 104 0" class="t"/><path d="M8 62a52 52 0 0 1 104 0" class="v" stroke-dasharray="'+arc.toFixed(1)+'" stroke-dashoffset="'+(arc*(1-score/100)).toFixed(1)+'"/></svg><div><b>'+score+'</b><small>'+label+'</small></div>'+(sub?'<em>'+sub+'</em>':'')+'</div>'}
function aiScore(text,x){const rows=aiChecks(text,x);return{rows,score:Math.round(rows.reduce((n,r)=>n+r[1]*Math.min(1,r[2]),0))}}
function aiRows(rows){return '<div class="cRows aiRows">'+rows.map(r=>'<div class="cRow '+(r[2]>=.99?'ok':r[2]>0?'part':'miss')+(r[2]<.99?' jump':'')+'" data-jump="'+esc(r[4]||(String(r[3]).match(/(?:for|sections:|section for|after|in) ([^,.·]{3,60})/i)||[])[1]||'')+'" title="'+(r[2]<.99?'Show in the article':'')+'"><i></i><span><b>'+r[0]+'</b><small>'+esc(r[3])+'</small></span><em>'+(r[1]?Math.round(r[1]*Math.min(1,r[2]))+'/'+r[1]:r[2]>=.99?'OK':'Fix')+'</em></div>').join('')+'</div>'}
// The editor holds HTML; turn it back into simple Markdown so the same checks can read it.
function domMd(root){if(!root)return '';const out=[],t=e=>e.textContent.replace(/\s+/g,' ').trim(),a=e=>{let s='';e.childNodes.forEach(n=>{s+=n.nodeType===1&&n.tagName==='A'&&n.href?'['+n.textContent+']('+n.href+')':n.textContent});return s.replace(/\s+/g,' ').trim()}
 for(const e of root.querySelectorAll('h1,h2,h3,h4,p,li,tr')){const g=e.tagName
  if(/^H\d$/.test(g))out.push('\n'+'#'.repeat(+g[1])+' '+t(e)+'\n')
  else if(g==='TR'){const cells=[...e.children].map(t);out.push('| '+cells.join(' | ')+' |'+(e.parentElement.firstElementChild===e&&(e.parentElement.tagName==='THEAD'||!e.closest('table').querySelector('thead'))?'\n|'+cells.map(()=>'---').join('|')+'|':''))}
  else if(e.closest('table'))continue
  else if(g==='LI')out.push('- '+a(e))
  else if(!e.closest('li'))out.push('\n'+a(e)+'\n')}
 return out.join('\n').replace(/\n{3,}/g,'\n\n')}
function withCaret(h){const c='<span class="rvCaret"></span>',r=h.replace(/(<\/(?:p|h[1-4])>|<\/li><\/(?:ul|ol)>)$/,c+'$1');return r===h?h+c:r}
// Typing effect: the text shown catches up with the text the writer has produced so far, a few characters per tick.
function rvTypeTick(){
 const d=document.getElementById('rvDoc'),pg=document.getElementById('rvPage'),ty=window.__rvType;if(!d||!pg||!ty)return
 if(!d.dataset.init){d.dataset.init=1;d.scrollTop=window.__rvStick===false?(window.__rvTop||0):d.scrollHeight}
 const full=ty.full||'';if(ty.n>=full.length)return
 ty.n=Math.min(full.length,ty.n+Math.max(3,Math.ceil((full.length-ty.n)/70)))
 const shown=full.slice(0,ty.n);pg.innerHTML=withCaret(mdLite(shown))
 const w=document.getElementById('rvWc');if(w)w.textContent=shown.trim().split(/\s+/).length.toLocaleString()
 if(window.__rvStick!==false)d.scrollTop=d.scrollHeight
 const sc=document.getElementById('rvScore');if(sc&&ty.ctx&&(ty.t=(ty.t||0)+1)%8===0)sc.innerHTML=liveScore(shown,ty.ctx)
}
function runScreen(){
 $('panel').innerHTML='<div id="progress" class="rv'+(window.__slide?' slideIn':'')+'" data-mode="run">'+runLive(c)+'</div>';window.__slide=false
 setTimeout(()=>$('progress')?.classList.remove('slideIn'),700)
 if(!window.__rvTypeTick)window.__rvTypeTick=setInterval(rvTypeTick,60)
 if(!window.__rvTick)window.__rvTick=setInterval(()=>{const a=document.querySelector('[data-rv-start]');if(!a)return
  a.textContent=duration(Date.now()/1000-+a.dataset.rvStart);const e=document.querySelector('[data-rv-eta]');if(e){const [s,t]=e.dataset.rvEta.split('|');e.textContent=etaText(+s,+t)}},1000)
}
function runningProjects(){
 if(demo)return
 const host=$('running'),active=projects.filter(p=>p.job.stage)
 const signature=JSON.stringify(active.map(p=>[p.id,p.job.stage]))
 if(host.dataset.signature===signature)return
 host.dataset.signature=signature
 host.innerHTML=active.length?'<label>In progress</label>'+active.map(p=>'<button data-busy="'+p.id+'"><span class="loader"></span><span>'+esc(p.brand?.company||p.domain)+'<small>'+stages[p.job.stage]+'</small></span></button>').join(''):''
 host.querySelectorAll('button').forEach(btn=>btn.onclick=()=>{choose(btn.dataset.busy);go('Overview')})
}
setInterval(()=>{for(const clock of document.querySelectorAll('time[data-start]'))clock.textContent=clock.dataset.est?etaText(Number(clock.dataset.start),Number(clock.dataset.est)):duration(Date.now()/1000-Number(clock.dataset.start))},1000)

// The visual outline edits the original Markdown, preserving unrecognised lines.
function briefText(value){
 return esc(String(value).replace(/^#{1,6}\s+/,'').replace(/^\*\*([^*]+)$/,'$1').replace(/^[-*]\s+/,'')).replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/gi,'<a target="_blank" rel="noreferrer" href="$2">$1</a>').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\*\*/g,'')
}
function insightSections(b){
 return b.brief.split(/\n+/).filter(Boolean).map(line=>{
 const match=line.match(/^(.{2,42}?)\s*(?: — |: )(.+)$/)
 return '<div class="insight">'+(match?'<h3>'+briefText(match[1])+'</h3>'+briefText(match[2]):briefText(line))+'</div>'
 }).join('')
}
function researchSteps(b,lite){
 const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch{return String(u||'')}}
 const chips=a=>'<div class="rsChips">'+a.map(v=>'<span>'+esc(v)+'</span>').join('')+'</div>'
 const steps=[],arr=v=>Array.isArray(v)?v:[],res=arr(b.results).length?arr(b.results):arr(b.rankers),rk=arr(b.rankers),crit=arr(b.criteria),led=arr(b.ledger)
 const pages=[...new Set(res.map(r=>host(r.url)).filter(Boolean))]
 // The angle for the page, and a warning when the client already has a page for this keyword.
 const basis=Array.isArray(b.outlineBasis)?b.outlineBasis.map(x=>x&&(/^(Angle|Shared gap|Existing client page|Length|Intent confirmed|Format check):/i.test(x.section||'')?x.section:x.basis)||'').join('\n'):String(b.outlineBasis||''),grab=k=>(basis.match(new RegExp(k+':\\s*([^\\n]+?)(?=\\s*(?:Angle|Shared gap|Existing client page|Length|Intent confirmed|Format check):|\\n|$)','i'))||[])[1]||''
 const ownPage=grab('Existing client page')||(res.map(r=>r.url).find(u=>{const h=host(u);return c.domain&&(h===c.domain||h.endsWith('.'+c.domain))})||'')
 if(grab('Angle')||grab('Shared gap')||ownPage)steps.push(['The angle for this page','What this page will settle that the ranking pages do not.',
  (grab('Angle')?'<p class="rsAngle"><i>Angle</i>'+esc(grab('Angle'))+'</p>':'')+(grab('Shared gap')?'<p class="rsAngle gap"><i>Shared gap</i>'+esc(grab('Shared gap'))+'</p>':'')+(grab('Intent confirmed')?'<p class="rsAngle"><i>Search intent, confirmed</i>'+esc(grab('Intent confirmed'))+'</p>':'')+(grab('Format check')?'<p class="rsAngle"><i>Page format</i>'+esc(grab('Format check'))+'</p>':'')+(grab('Length')?'<p class="rsAngle"><i>Target length</i>'+esc(grab('Length'))+'</p>':'')+(ownPage?'<p class="rsAngle own"><i>Client already has a page</i>'+esc(ownPage)+' — this article must take a different angle, or update that page instead.</p>':'')])
 if(pages.length)steps.push(['Read the pages ranking in '+esc(c.market),(Number(b.results)>0?Number(b.results):res.length)+' search results opened to see what buyers are shown and how those pages are built.',chips(pages)])
 const said=String(b.mentions||'').replace(/([.;])\s+(?=(?:Google\s+)?(?:AI Overview|AI Mode|ChatGPT|Perplexity|Organic|Rankers|Ranking pages)\b[^:\n]{0,40}:)/gi,'$1\n').split('\n').map(l=>l.trim().replace(/^Google\s+/i,'').replace(/^(AI Overview|ChatGPT|Perplexity)\s*\([^)]*\)\s*:/i,'$1:')).filter(Boolean)
 const ai=['AI Overview','ChatGPT','Perplexity'].map(n=>{
 const line=said.find(l=>l.toLowerCase().startsWith(n.toLowerCase())),names=line&&line.includes(':')?line.slice(line.indexOf(':')+1).split(',').map(v=>v.trim().replace(/\.$/,'')).filter(v=>v&&v.length<40&&!/not supplied|unavailable|\bnot\b/i.test(v)):[]
 return '<div class="rsAi"><b>'+n+'</b><small>'+(names.length?names.length+(names.length>1?' brands':' brand')+' named':'not supplied')+'</small>'+(names.length?'<p>'+esc(names.join(', '))+'</p>':'')+'</div>'
 }).join('')
 if(said.length||b.aiOverview)steps.push(['Checked what the AI answers recommend','Google AI Overview, ChatGPT and Perplexity answers for this keyword, captured in Chrome for the target country.',ai])
 const split=v=>String(v||'').split(/[;,]\s*/).map(x=>x.trim()).filter(Boolean),nk=v=>String(v).toLowerCase().replace(/\([^)]*\)/g,'').replace(/[^a-z0-9]/g,'')
 if(rk.length){
  // What most pages cover (sections on at least half of them) and what they miss: the gap is the angle for our page.
  const count={};rk.forEach(r=>[...new Set(split(r.sections).map(s=>s.toLowerCase()))].forEach(s=>count[s]=(count[s]||0)+1))
  const common=Object.keys(count).filter(s=>count[s]>=Math.max(2,Math.ceil(rk.length/2))).slice(0,8)
  steps.push(['What the top pages cover and miss',rk.length+' ranking pages compared. What they all cover is the baseline; what they miss is where this page can be better.',
   (common.length?'<div class="rsCover"><b>Covered by most pages</b>'+chips(common.map(s=>s[0].toUpperCase()+s.slice(1)))+'</div>':'')+
   rk.map(r=>'<div class="rsPage"><div class="rsPageTop"><img src="https://www.google.com/s2/favicons?sz=32&domain='+esc(host(r.url))+'" alt="" width="16" height="16"><b>'+esc(host(r.url))+'</b><small>'+split(r.tools).length+' tools'+(Number(r.words)?' · '+Number(r.words).toLocaleString()+' words':'')+'</small></div>'+
    (split(r.sections).length?'<p class="rsHas"><i>Covers</i>'+esc(split(r.sections).slice(0,7).join(' · '))+'</p>':'')+(String(r.gap||'').trim()?'<p class="rsGap"><i>Misses</i>'+esc(r.gap)+'</p>':'')+'</div>').join('')])
 }
 const brands=arr(b.products).length?arr(b.products):arr(b.shortlist)
 if(brands.length){
  // Why each brand made the list: which AI answers name it and how many of the top pages list it.
  const aiNames=['AI Overview','ChatGPT','Perplexity'].map(n=>{const line=said.find(l=>l.toLowerCase().startsWith(n.toLowerCase()));return [n,nk(line&&line.includes(':')?line.slice(line.indexOf(':')+1):'')]})
  const own=nk(c.brand?.company||'')
  steps.push(['Picked the brands to cover',brands.length+' brands, the client first. Each line shows where the brand was named.',
   '<div class="rsWhy">'+brands.map(n=>{const k=nk(n),ai=aiNames.filter(a=>k&&a[1].includes(k)).map(a=>a[0]),pg=rk.filter(r=>split(r.tools).some(t=>nk(t).includes(k)||k.includes(nk(t))&&nk(t).length>3)).length
    const why=[k&&own&&(k===own||own.includes(k)||k.includes(own))?'Client':'',ai.join(', '),pg?pg+' of '+rk.length+' top pages':''].filter(Boolean)
    return '<div><b>'+esc(n)+'</b><span>'+esc(why.join(' · ')||'Named in the search results')+'</span></div>'}).join('')+'</div>'])
 }
 if(crit.length){
  const basis=arr(b.criteriaBasis)
  const fixed=['team fit','independent reviews','pricing and contract','integrations','compliance and security','key features','ease of use and setup'],nm=v=>String(v).split(/ — | – |: /)[0],rest=v=>String(v).slice(nm(v).length).replace(/^\s*(?:—|–|:)\s*/,'')
  steps.push(['Buyer evaluation criteria',crit.length+' criteria'+(basis.length?', taken from what the ranking pages and AI answers compare on':'')+'. Every brand is checked against the same ones after you approve the outline.',
   '<div class="rsCrit'+(basis.length?' src':'')+'">'+crit.map((v,n)=>{const f=fixed.includes(nm(v).toLowerCase().trim()),bs=basis.find(r=>String(r.name||'').toLowerCase().trim()===nm(v).toLowerCase().trim()),cap=s=>s?s[0].toUpperCase()+s.slice(1):''
    if(!basis.length)return '<div><b>'+esc(nm(v))+'</b>'+(f?'':'<em>from the research</em>')+'<span>'+esc(rest(v).slice(0,170))+'</span></div>'
    const seen=String(bs&&bs.seen||''),pg=seen.match(/(\d+)\s+of\s+(\d+)/),std=bs&&bs.kind==='standard'
    const tags=std?'<i class="std">Standard check</i>':(pg?'<i class="pg" style="--p:'+Math.round(100*pg[1]/Math.max(1,pg[2]))+'%">'+pg[1]+' of '+pg[2]+' pages</i>':'')+['AI Overview','ChatGPT','Perplexity'].filter(a=>seen.toLowerCase().includes(a.toLowerCase())).map(a=>'<i class="ai">'+a+'</i>').join('')
    return '<div title="'+esc(seen)+'"><u>'+(n+1)+'</u><p><b>'+esc(nm(v))+'</b><span>'+esc(cap(rest(v).slice(0,170)))+'</span><s>'+(tags||'<i class="std">From the research</i>')+'</s></p></div>'}).join('')+'</div>'])
 }
 if(led.length){
 const urls=new Set(led.map(l=>l.url).filter(Boolean)),dates=led.map(l=>l.read_date).filter(Boolean).sort()
 steps.push(['Researched each brand on its own pages',led.length+' facts logged from '+urls.size+' source pages'+(dates.length?', read '+esc(dates[dates.length-1]):'')+'. Pricing, features, security and reviews come from vendor and review pages, each with its link in Sources.',''])
 }
 steps.push(['Built the outline','The page structure for this page type, filled with the sections the ranking pages use'+(lite?'.':' and the facts found above.'),''])
 if(lite)steps.push(['Next, after you approve','Pricing, features, security and reviews are researched for each brand on its own pages, then the brief is written.',''])
 if(lite==='parts'){const g=t=>(steps.find(s=>s[0]===t)||[])[2]||'';return {angle:grab('Angle'),gap:grab('Shared gap'),intent:grab('Intent confirmed'),format:grab('Format check'),length:grab('Length'),own:ownPage,ai:g('Checked what the AI answers recommend'),crit:g('Buyer evaluation criteria'),critN:crit.length}}
 const limits=String(b.gaps||'').split(/(?<=\.)\s+/).slice(0,3).join(' ')
 return (lite?'':'<div class="rsHead"><h3>How this outline was researched</h3><p>'+steps.length+' steps, in the order they ran.</p></div>')+'<ol class="rsSteps">'+steps.map(([t,d,x],i)=>'<li><span>'+(i+1)+'</span><div><b>'+t+'</b><p>'+d+'</p>'+x+'</div></li>').join('')+'</ol>'+
 (limits&&!lite?'<div class="rsLimits"><b>What could not be checked</b><p>'+esc(limits)+'</p></div>':'')+
 (b.brief&&!lite?'<details class="rsFull"><summary>Full research notes</summary>'+insightSections(b)+'</details>':'')
}
function briefLayout(b,list){
 const f=playFor(b)
 const sample=b.results.map(r=>{
 let site=r.url
 try{site=new URL(r.url).hostname.replace(/^www\./,'')}catch{}
 return '<div class="sourceItem"><b>'+esc(site)+'</b><small>'+esc(r.format)+'</small><p>'+esc(r.intent)+'</p>'+esc(r.evidence)+'<br>'+link(r.url)+'</div>'
 }).join('')
 const panels=[['Research',researchSteps(b)],['Sources',filesFor(b)+claims(b)+'<h3>Search results ('+b.results.length+')</h3>'+sample]]
 return '<div class="briefHead"><div><div class="k">Content writer &nbsp; / &nbsp; Search brief</div><h1>'+esc(b.target)+'</h1></div><label>Switch brief<select aria-label="Switch brief" id="pickbrief">'+(list.length?list:c.drafts).map((v,i)=>'<option value="'+i+'" '+(v===b?'selected':'')+'>'+esc(v.target)+'</option>').join('')+'</select></label></div>'+
 '<div class="briefMeta"><span>'+icon('FileText',15)+esc(f.label)+'</span><span>'+icon('Globe',15)+esc(c.market)+' · '+esc(c.language)+'</span><span>'+icon('ScanSearch',15)+b.results.length+' search results</span><span>'+icon('BookOpen',15)+(b.ledger?.length||0)+' evidence entries</span></div>'+
 '<div class="briefGrid"><section class="outlineCard"><div class="boxHead"><h2>'+icon('List',19)+'Article outline</h2><button id="modeBtn">Edit as text</button></div><div class="outScroll"><div id="outlineRows"></div><textarea id="outline" autocomplete="off" aria-label="Article outline" rows="18" '+(!list.length?'readonly':'')+'></textarea></div>'+
 (c.job?.stage&&!demo?'<div class="lockMsg">This project is running another task. Save and write will unlock when it finishes. <button onclick="go(\'Overview\')">View progress →</button></div>':'')+
 '<div class="outFooter"><small id="outlineState"></small>'+(list.length?'<button id="saveoutline">Save outline</button><button class="primary" id="write">Write draft →</button>':'<button class="primary" onclick="go(names[3])">Open existing draft →</button>')+'</div></section>'+
 '<section class="insightCard"><div class="insightTabs">'+panels.map(([t],i)=>'<button data-insight="'+i+'">'+t+'</button>').join('')+'</div><div class="insightScroll">'+panels.map(([,html])=>'<div>'+html+'</div>').join('')+'</div></section></div>'
}
function setupOutline(b){
 const raw=$('outline'), rows=$('outlineRows'),mode=$('modeBtn')
 const tabs=document.querySelectorAll('[data-buyer]')
 tabs.forEach(tab=>tab.onclick=()=>{
 tabs.forEach(t=>t.setAttribute('aria-pressed',t===tab))
 document.querySelectorAll('[data-scenarios]').forEach(panel=>panel.hidden=panel.dataset.scenarios!==tab.dataset.buyer)
 })
 if($('rerunBrief'))$('rerunBrief').onclick=()=>run('brief',{target:b.target,format:'Listicle'})
 for(const btn of document.querySelectorAll('[data-note]'))btn.onclick=()=>getNote(b.id,+btn.dataset.note,true)
 function select(n){
 document.querySelectorAll('[data-insight]').forEach((el,i)=>el.setAttribute('aria-pressed',i===n))
 document.querySelectorAll('.insightScroll>div').forEach((el,i)=>el.hidden=i!==n)
 document.querySelector('.insightScroll').scrollTop=0
 if(n===1&&b.format==='Listicle'&&!demo)showSavedEvidence(b)
 }
 document.querySelectorAll('[data-insight]').forEach((el,i)=>el.onclick=()=>select(i))
 select(0)
 const pattern=/^(\s*(?:H([1-6])|(#{1,6}))[.:)]?\s+)(.*)$/i
 const update=()=>{$('outlineState').textContent=demo?'Preview':raw.readOnly?'Read only':raw.value===b.outline?'Saved outline':'Local edits'}
 raw.addEventListener('input',update)
 update()
 function draw(visual){
 raw.hidden=visual;rows.hidden=!visual
 mode.textContent=visual?'Edit as text':'View structure'
 if(!visual)return
 const lines=raw.value.split('\n')
 rows.replaceChildren()
 let last=null
 lines.forEach((line,i)=>{
 if(!line.trim())return
 const match=line.match(pattern),level=match?.[2]||match?.[3]?.length||0
 const text=match?match[4]:line,sep=level?text.match(/ (?:—|–|\|) /):null,split=sep?sep.index:-1,glue=sep?sep[0]:' — '
 const parts=split<0?[text]:[text.slice(0,split),text.slice(split+glue.length)]
 if(!level&&last){
 let box=last.querySelector('.outNote')
 if(!box){box=document.createElement('details');box.className='outNote';box.innerHTML='<summary>Details</summary>';last.lastElementChild.append(box)}
 const field=document.createElement('textarea')
 field.value=line;field.rows=1;field.readOnly=raw.readOnly
 field.setAttribute('aria-label','Writing note '+(i+1))
 box.append(field);box.addEventListener('toggle',()=>fit(field))
 field.oninput=()=>{lines[i]=field.value;raw.value=lines.join('\n');raw.dispatchEvent(new Event('input'));fit(field)}
 return
 }
 const row=document.createElement('div')
 row.className='outRow level'+level
 row.innerHTML='<span>'+(level?'H'+level:'•')+'</span><div></div>'
 rows.append(row)
 if(level)last=row
 parts.forEach((v,j)=>{
 let field=document.createElement('textarea')
 field.value=v;field.rows=1;field.readOnly=raw.readOnly
 field.setAttribute('aria-label',(j?'Writing note':'Outline line')+' '+(i+1))
 if(j){
 const box=document.createElement('details')
 box.className='outNote'
 box.innerHTML='<summary>'+(level?'Details':'Note')+'</summary>'
 box.append(field);box.ontoggle=()=>fit(field)
 row.lastElementChild.append(box)
 }else row.lastElementChild.append(field)
 field.oninput=()=>{
 parts[j]=field.value
 lines[i]=(match?.[1]||'')+parts.join(glue)
 raw.value=lines.join('\n')
 raw.dispatchEvent(new Event('input'))
 fit(field)
 }
 })
 })
 const notes=[...rows.querySelectorAll('.outNote')]
 if(notes.length){
 const all=document.createElement('button')
 all.type='button';all.className='outAll';all.textContent='Show all details'
 all.onclick=()=>{const open=!notes.every(n=>n.open);notes.forEach(n=>n.open=open);all.textContent=open?'Hide all details':'Show all details'}
 rows.prepend(all)
 }
 resize()
 }
 function fit(t){t.style.height='auto';t.style.height=t.scrollHeight+2+'px'}
 function resize(){if(rows.isConnected&&!rows.hidden)rows.querySelectorAll('textarea').forEach(fit)}
 const watch=new ResizeObserver(()=>{if(!rows.isConnected)watch.disconnect();else resize()})
 watch.observe(rows.parentElement)
 document.fonts.ready.then(resize)
 mode.onclick=()=>draw(!raw.hidden)
 draw(!demo&&raw.value.split('\n').some(line=>pattern.test(line)))
}

function brandWorkspace(b,editable,groups,labels,selected){
 const offer={services:'Services',hybrid:'Services and products'}[b.offering_type]
 if(offer)labels.products=offer
 const domain=c.domain.replace(/^www\./,'')
 const categoryButtons=(keys,iconsList)=>keys.map((k,i)=>'<button class="brandNav" data-jump="'+k+'" aria-controls="brandDetail">'+icon(iconsList[i],17)+'<span>'+labels[k]+'</span>'+(groups.includes(k)?'<b id="total-'+k+'"></b>':Array.isArray(b[k])?'<b>'+b[k].length+'</b>':'')+'</button>').join('')
 if(!Array.isArray(b.segments))b.segments=[]
 groups.forEach(k=>{if(!Array.isArray(b[k]))b[k]=[]})
 const secondary=['segments','pricing','pages','proof','compliance','differentiators','awards','voice','sources']
 labels.sources='Research sources';labels.proof='Proof points';labels.awards='Awards and recognition';if(!Array.isArray(b.awards))b.awards=[];labels.pages='Product pages';if(!Array.isArray(b.proof))b.proof=[];b.pages=Array.isArray(b.product_urls)?b.product_urls:[]
 const sentences=b.description.split(/(?<=[.!?])\s+/)
 const short=sentences[0].length>300?b.description.slice(0,260).replace(/\s+\S*$/,'')+'…':sentences[0]
 const mark=Array.from(b.company.trim())[0]||'•'
 $('panel').innerHTML=`<div class="brandRoom">
 <div class="brandTitle"><div class="brandMark" aria-hidden="true">${esc(mark.toUpperCase())}</div>
 <div class="identity"><div class="k">Brand onboarding</div><h1>${esc(b.company)}</h1>
 <div class="brandByline"><a href="https://${esc(c.domain)}" target="_blank" rel="noreferrer">${esc(domain)} ↗</a><span>${icon('Globe',14)} ${esc(c.market)} · ${esc(c.language)}</span>${b.offering_type?'<span class="heroTag">'+esc({services:'Services company',products:'Product company',hybrid:'Services + products'}[b.offering_type]||b.offering_type)+'</span>':''}</div>
 <div class="heroStats">${[['products',b.offering_type&&b.offering_type!=='products'?'Offerings':'Products'],['competitors','Competitors'],['industries','Industries'],['company_types','Company types']].map(([k,l])=>'<div><b>'+((b[k]||[]).length)+'</b><small>'+l+'</small></div>').join('')}</div></div>
 ${!editable&&c.plan?'<button class="primary" onclick="go(names[1])">View keyword plan '+icon('ArrowRight')+'</button>':''}</div>
 <section class="brandSummary"><div class="sumCard"><div class="eyebrow">${icon('Building2',14)} Company overview</div><p id="companyBody">${esc(short)}</p>${short!==b.description?'<button id="fullCompany" aria-expanded="false">Read full overview</button>':''}</div>
 <div class="sumCard"><div class="eyebrow">${icon('Layers',14)} Primary category</div>${(()=>{const parts=(b.category||'').split(/,\s*/).map(v=>v.trim().replace(/^and\s+/i,'')).filter(Boolean);return parts.length>1&&parts.length<=8&&!/[()]/.test(b.category)?'<div class="chips">'+parts.map(v=>'<span>'+esc(v)+'</span>').join('')+'</div>':'<p>'+esc(b.category||'Unconfirmed')+'</p>'})()}</div>
 <div class="sumCard"><div class="eyebrow">${icon('Table',14)} Business model</div>${b.offering_type?'<span class="modelTag">'+esc({services:'Services company',products:'Product company',hybrid:'Services + products'}[b.offering_type]||b.offering_type)+'</span>':''}<p>${esc(b.business_model||'Not captured for this older project. Re-run brand research to add it.')}</p></div></section>
 <div class="brandBody"><div class="brandRail"><section><h3>Research scope</h3><p class="railNote">Feeds the keyword research. Tick what to include.</p>
 ${categoryButtons(groups,['Layers','Building2','Globe','ScanSearch'])}
 <h3>Brand details</h3><p class="railNote">Used when writing briefs and drafts.</p>${categoryButtons(secondary,['Search','Table','Link','FileText','Clipboard','Check','ListOrdered','PenLine','BookOpen'])}
 </section>${!editable&&c.plan?'<button id="copyBrand" '+(c.job.stage?'disabled':'')+'>'+icon('Plus')+' Copy profile for a new plan</button>':''}</div>
 <div class="brandContent"><select id="brandPicker" aria-label="Profile section">${[...groups,...secondary].map(k=>'<option value="'+k+'">'+labels[k]+' ('+(Array.isArray(b[k])?b[k].length:1)+')</option>').join('')}</select>
 <section id="brandDetail"></section>
 ${editable?'<section class="nextPlan"><label>Corrections or priorities<textarea id="guidance" placeholder="Add a product, buyer or competitor to cover.">'+esc(c.guidance)+'</textarea></label><button id="planbtn" class="primary">'+(demo?'Preview BOFU map →':'Start keyword research →')+'</button></section>':''}
 </div></div></div>`
 preloadLogos(c)
 loadBrandMark(c.id,document.querySelector('.brandMark'),b.company)
 if($('copyBrand'))$('copyBrand').onclick=()=>run('rescope')
 if($('fullCompany'))$('fullCompany').onclick=e=>{
 const expand=e.currentTarget.getAttribute('aria-expanded')!=='true'
 e.currentTarget.setAttribute('aria-expanded',expand)
 e.currentTarget.textContent=expand?'Show less':'Read full overview'
 $('companyBody').textContent=expand?b.description:short
 }
 const update=()=>groups.forEach(k=>$('total-'+k).textContent=selected[k].size+' / '+b[k].length)
 const scope=()=>Object.fromEntries(groups.map(k=>[k,[...selected[k]]]))
 function show(k){window.brandSection=k;
 const values=b[k],list=Array.isArray(values),inScope=groups.includes(k),canPick=inScope&&editable
 $('brandPicker').value=k
 for(const btn of document.querySelectorAll('.brandNav'))btn.setAttribute('aria-pressed',btn.dataset.jump===k)
 const item=(line,i)=>{
 if(k==='sources')return '<div class="brandItem">'+icon('Link',15)+'<div>'+link(line)+'</div></div>'
 if(k==='pages'){const i=line.indexOf('|'),u=line.slice(i+1).trim();return '<div class="brandItem">'+icon('Link',15)+'<div><b>'+esc(line.slice(0,i).trim())+'</b><br>'+link(u)+'</div></div>'}
 if(k==='proof'||k==='awards'){const u=(line.match(/https?:\/\/\S+/)||[''])[0];return '<div class="brandItem">'+icon('Check',15)+'<div>'+esc(line.replace(u,'').replace(/\s*[—–-]\s*$/,''))+(u?'<br>'+link(u):'')+'</div></div>'}
 const chosen=inScope&&selected[k].has(line)
 if(inScope||canPick){const site=k==='competitors'?(b.competitor_sites||[]).map(v=>v.split('|').map(x=>x.trim())).find(([n])=>n.toLowerCase()===line.toLowerCase()):null
 const lg=k==='competitors'?'<span class="lg" '+(site&&site[1]?'data-domain="'+esc(site[1])+'"':'')+'>'+esc(Array.from(line)[0]||'•')+'</span>':''
 const m=line.match(/^(.{2,60}?)\s+[–—-]\s+(.+)$/)||line.match(/^(.{2,40}?):\s+(.+)$/)
 const purl=k==='products'?((b.product_urls||[]).map(v=>{const i=String(v).indexOf('|');return [String(v).slice(0,i).trim(),String(v).slice(i+1).trim()]}).find(([n])=>n.toLowerCase()===line.toLowerCase())||[])[1]||'':''
 const alias0=k==='products'?((b.product_names||[]).map(v=>String(v).split('|').map(x=>x.trim())).find(([n])=>n.toLowerCase()===line.toLowerCase())||[])[1]||'':''
 const alias=[alias0?'Sold as '+alias0:'',purl?(u=>{try{const x=new URL(u),h=x.hostname.replace(/^www\./,''),own=String(c.domain||'').replace(/^https?:\/\//,'').replace(/^www\./,'').replace(/\/.*$/,'');return (h===own?'':h)+(x.pathname.replace(/\/$/,'')||'/')}catch(e){return u.replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,'')}})(purl):''].filter(Boolean).join(' · ')
 if(!canPick)return '<div data-index="'+i+'" class="brandItem roCard hue'+(i%5)+(lg?' withLogo':'')+(chosen?'':' off')+'">'+(lg||'<span class="av">'+esc((m?m[1]:line).replace(/[^A-Za-z0-9 ]/g,'').split(/\s+/).filter(Boolean).slice(0,2).map(v=>v[0]).join('').toUpperCase()||'•')+'</span>')+(chosen?'<i class="tick">'+icon('Check',13)+'</i>':'<em>Excluded</em>')+'<b>'+esc(m?m[1]:line)+'</b>'+(m?'<small>'+esc(m[2])+'</small>':alias?'<small>'+esc(alias)+'</small>':'')+'</div>'
 return '<button class="pick card'+(lg?' withLogo':'')+'" data-index="'+i+'" aria-pressed="'+chosen+'">'+lg+'<i class="tick">'+icon('Check',13)+'</i><b>'+esc(m?m[1]:line)+'</b>'+(m?'<small>'+esc(m[2])+'</small>':alias?'<small class="addr" title="'+esc(alias)+'">'+esc(alias)+'</small>':'')+'</button>'}
 if(k==='pricing')return pricingView(line)
  return '<div class="brandItem">'+(inScope?(chosen?icon('Check',15):'<small>Excluded</small>'):icon('FileText',15))+'<div>'+briefText(line)+'</div></div>'
 }
 $('brandDetail').innerHTML='<div class="brandTools"><h2>'+labels[k]+(list?' <small>'+values.length+'</small>':'')+'</h2>'+(list&&values.length>5?'<label>'+icon('Search',16)+'<input id="brandSearch" aria-label="Filter '+labels[k]+'" placeholder="Filter '+labels[k].toLowerCase()+'"></label>':'')+'</div>'+
 (canPick?'<div class="pickBar"><p class="hint">Select the items to include in your keyword plan.</p><span id="pickCount"></span><button type="button" id="pickAll">Select all</button><button type="button" id="pickNone">Clear</button></div>':'')+
 '<div class="brandList '+(canPick||inScope?'cards':'')+'">'+(list?values.map(item).join(''):(k==='pricing'&&values?pricingView(values):'<div class="brandProse">'+briefText(values||'Unconfirmed')+'</div>'))+'</div><p class="brandEmpty" '+(values.length?'hidden':'')+'>'+(values.length?'No matches. Try a different term.':'No entries were confirmed.')+'</p>'
 if($('brandSearch'))$('brandSearch').oninput=e=>{
 const terms=norm(e.target.value)
 let hits=0
 document.querySelectorAll('.brandList>*').forEach((row,i)=>{row.hidden=!norm(values[i]).includes(terms);if(!row.hidden)hits++})
 document.querySelector('.brandEmpty').hidden=hits>0
 }
 loadCardLogos()
 if(inScope&&!demo){
 const one={products:b.offering_type==='products'||!b.offering_type?'product or feature':'service or offering',competitors:'competitor',industries:'industry',company_types:'company type',segments:'buyer or segment'}[k]
 const host=document.createElement('div');host.className='addRow'
 host.innerHTML='<button type="button" class="addOpen">'+icon('Plus',15)+' Add missing '+esc(one)+'</button><form hidden><input name="value" maxlength="120" placeholder="Name of the '+esc(one)+'" required>'+(k==='competitors'?'<input name="domain" placeholder="Website (optional) e.g. example.com">':'')+'<button class="primary" type="submit">Add</button><button type="button" class="addCancel">Cancel</button><p class="addErr" role="alert"></p></form>'
 $('brandDetail').append(host)
 const form=host.querySelector('form'),open=host.querySelector('.addOpen')
 open.onclick=()=>{open.hidden=true;form.hidden=false;form.value.focus()}
 host.querySelector('.addCancel').onclick=()=>{form.hidden=true;open.hidden=false;form.querySelector('.addErr').textContent=''}
 form.onsubmit=async e=>{
 e.preventDefault()
 const value=form.value.value.trim().replace(/\s+/g,' '),err=form.querySelector('.addErr')
 try{
 const res=await fetch('/run',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'additem',id:c.id,key:k,value,domain:form.domain?.value||''})})
 const out=await res.json()
 if(out.error){err.textContent=out.error;return}
 if(demo)return
 const saved=JSON.parse(localStorage.getItem('scope-'+c.id)||'{}')
 saved[k]=[...selected[k],value];localStorage.setItem('scope-'+c.id,JSON.stringify(Object.assign(scope(),saved)))
 await window.sync(true);notify('Added '+value)
 }catch{err.textContent='Could not save. Check the server is running.'}
 }
 }
 const count=()=>{if($('pickCount'))$('pickCount').textContent=selected[k].size+' of '+values.length+' selected';if($('pickAll')){$('pickAll').hidden=selected[k].size>=values.length;$('pickNone').hidden=!selected[k].size}}
 const sync=()=>{document.querySelectorAll('.brandList .pick').forEach(b=>b.setAttribute('aria-pressed',selected[k].has(values[b.dataset.index])));count();update();if(!demo)localStorage.setItem('scope-'+c.id,JSON.stringify(scope()))}
 if($('pickAll')){$('pickAll').onclick=()=>{values.forEach(v=>selected[k].add(v));sync()};$('pickNone').onclick=()=>{selected[k].clear();sync()};count()}
 for(const btn of document.querySelectorAll('.brandList .pick'))btn.onclick=()=>{
 const v=values[btn.dataset.index]
 if(selected[k].has(v))selected[k].delete(v);else selected[k].add(v)
 btn.setAttribute('aria-pressed',selected[k].has(v));update();count()
 if(!demo)localStorage.setItem('scope-'+c.id,JSON.stringify(scope()))
 }
 }
 update()
 for(const btn of document.querySelectorAll('.brandNav'))btn.onclick=()=>show(btn.dataset.jump)
 $('brandPicker').onchange=e=>show(e.target.value)
 show(labels[window.brandSection]?window.brandSection:'products')
 if(editable)$('planbtn').onclick=()=>{if(demo){tour(4);notify('Preview uses the original Keka keyword map.');return}run('plan',{guidance:$('guidance').value,scope:scope()})}
}
document.addEventListener('DOMContentLoaded',()=>{
 const logo=document.querySelector('.wordmark img')
 if(logo){const light=logo.cloneNode();light.alt='';logo.after(light)}
})

function projectStart(){
 const suggestions=(name,values)=>'<datalist id="'+name+'">'+values.map(v=>'<option value="'+esc(v)+'"></option>').join('')+'</datalist>'
 // Only the markets the team writes for most are suggested, most used first; any other country can still be typed.
 const markets='IN US GB AE AU CA SG SA DE'.split(' ')
 const languages='ar bn de en es fi fr gu hi id it ja kn ko ml mr ms nl pl pt ru sv ta te th tr ur vi zh'.split(' ')
 const display=(codes,type)=>typeof Intl.DisplayNames==='function'?codes.map((x,i,a)=>new Intl.DisplayNames('en',{type}).of(x)).sort():[]
 const flow=[
 ['Building2','Brand onboarding','The studio reads the site and builds the profile: products, buyers and competitors.'],
 ['Layers','Keyword research','Buyer keywords by page type, with search volumes and what the site already has.'],
 ['PenLine','Content writing','Requirements, brief, outline and draft, each checked before the next.']]
 return `<div class="launchScene">
 <form id="setup">
 <div class="launchEyebrow"><i></i> 01 &nbsp; / &nbsp; Brand onboarding</div>
 <h1>Onboard a client</h1>
 <p>Enter the client’s website and the country you’re writing for. The studio does the reading.</p>
 <label>Company website<div class="launchInput">${icon('Globe',18)}<input name="domain" required placeholder="example.com" autocomplete="url" inputmode="url" autocapitalize="none" spellcheck="false"></div></label>
 <div class="launchPair">
 <label>Target country<div class="launchInput">${icon('Search',16)}<input required name="market" list="markets" placeholder="Search countries" autocomplete="off"></div></label>
 <label>Language<div class="launchInput">${icon('AlignLeft',16)}<input required name="language" list="languages" value="English" autocomplete="off"></div></label></div>
 ${suggestions('markets',typeof Intl.DisplayNames==='function'?markets.map(x=>new Intl.DisplayNames('en',{type:'region'}).of(x)):[])}${suggestions('languages',display(languages,'language'))}
 <div class="onboard"><label for="sheetUrl">Onboarding sheet <span>Optional</span></label>
 <div class="launchInput">${icon('FileText',16)}<input type="text" id="sheetUrl" inputmode="url" placeholder="Paste a Google Sheet or Google Doc link" autocomplete="off" aria-describedby="sheetStatus" ${demo?'disabled':''}></div>
 <small id="sheetStatus" role="status"></small></div>
 <button class="primary" type="submit">${demo?'Preview research':'Start onboarding'} ${icon('ArrowRight',18)}</button>
 <div class="launchNote">${icon('Check',14)}${demo?'This walkthrough uses saved Keka data.':'Runs on your Claude account'}<span id="launchDir"></span></div>
 </form>
 <section class="launchPath">
 <div class="launchRocket" aria-hidden="true"><div class="lrRing"></div><div class="lrRing two"></div><div class="lrCore">${typeof stRk==="function"?stRk(54):""}</div><i></i><i></i><i></i></div>
 <h2>What happens next</h2>
 ${flow.map(([ic,t,d])=>'<div class="flowPoint"><i>0'+(flow.findIndex(f=>f[1]===t)+1)+'</i><div><b>'+t+'</b><p>'+d+'</p></div></div>').join('')}
 <button type="button" id="tour">${demo?'View workflow map':'View walkthrough'} →</button>
 </section></div>`
}

function bindOnboarding(form){
 // The onboarding sheet is an optional Google Sheet or Google Doc link. Nothing is read while typing:
 // the link is fetched when the person presses Start onboarding, then the brand step starts with it.
 const state={ready:true,notes:''},url=$('sheetUrl'),status=$('sheetStatus')
 const say=(t,bad)=>{if(status){status.textContent=t||'';status.classList.toggle('bad',!!bad)}}
 if(url)url.oninput=()=>{state.notes='';state.read='';say('')}
 state.load=async()=>{
  const link=url?url.value.trim():''
  if(!link){state.notes='';return true}
  if(state.read===link&&state.notes)return true
  say('Reading the onboarding sheet…')
  try{
   const response=await fetch('/run',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'onboardingLink',url:link})})
   const result=await response.json()
   if(!response.ok||!result.text)throw Error(result.error||'Could not read this link.')
   state.notes='Client onboarding sheet (private context)\n'+result.text;state.read=link
   say('Read · '+result.source+' · '+result.rows+' rows');return true
  }catch(err){state.notes='';say(err.message+' Fix the link, or clear it to start without a sheet.',true);if(url)url.focus();return false}
 }
 return state
}

const logoMemo=new Map()
function logoFetch(body){
 const key=JSON.stringify(body)
 if(!logoMemo.has(key))logoMemo.set(key,fetch('/run',{method:'POST',headers:{'Content-Type':'application/json'},body:key}).then(r=>r.json()).then(v=>{if(!v.image)logoMemo.delete(key);return v}).catch(()=>{logoMemo.delete(key);return {}}))
 return logoMemo.get(key)
}
function preloadLogos(c){
 if(demo||!c||!c.brand)return
 logoFetch({op:'brandLogo',id:c.id})
 ;(c.brand.competitor_sites||[]).map(v=>(v.split('|')[1]||'').trim()).filter(Boolean).forEach((d,n)=>setTimeout(()=>logoFetch({op:'domainLogo',domain:d}),150*n))
}
async function loadBrandMark(id,tile,company){
 if(!tile||demo)return
 try{
 const logo=await logoFetch({op:'brandLogo',id})
 if(!logo.image)return
 const img=new Image()
 img.src=logo.image
 img.alt=company+' logo'
 await img.decode()
 if(!tile.isConnected||img.naturalWidth<12||img.naturalHeight<12)return
 tile.removeAttribute('aria-hidden')
 tile.classList.add('hasMark');if(img.naturalWidth/img.naturalHeight>1.6)tile.classList.add('wide')
 tile.replaceChildren(img)
 }catch{/* Keep the initial for sites that do not expose a usable mark. */}
}

async function loadCardLogos(){
 const tiles=[...document.querySelectorAll('.brandList .lg[data-domain]')]
 let next=0
 const worker=async()=>{
 while(next<tiles.length){
 const tile=tiles[next++]
 try{
 const logo=await logoFetch({op:'domainLogo',domain:tile.dataset.domain})
 if(!logo.image)continue
 const img=new Image();img.src=logo.image;await img.decode()
 if(!tile.isConnected||img.naturalWidth<12)continue
 img.alt='';tile.classList.add('hasImg');tile.replaceChildren(img)
 }catch{}
 }}
 await Promise.all([worker(),worker(),worker()])
}

function pricingView(text){
 const AMT=/((?:₹|\$|€|£|Rs\.?\s?|USD\s?|INR\s?|AED\s?)\d[\d,.]*(?:\s?[–-]\s?(?:₹|\$|€|£)?\d[\d,.]*)?(?:\s?(?:k|K|lakh|crore|million))?(?:\/[A-Za-z-]+)*)/g
 const rich=t=>esc(t).replace(/\(?(https?:\/\/[^\s)]+)\)?/g,'<a href="$1" target="_blank" rel="noopener">source ↗</a>').replace(AMT,'<b class="amt">$1</b>')
 const parts=String(text||'').split(/(?<=[.!?])\s+(?=[A-Z0-9])/).map(v=>v.trim()).filter(Boolean)
 const plans=[],groups=[],notes=[]
 for(const p of parts){
  const m=p.match(/^([A-Z][\w+ -]{1,28}?) (?:is|costs|starts at|plan is) (.+)$/),g=p.match(/^([A-Z][\w -]{1,28})(?::| include| includes| are)\s+(.+)$/)
  if(m&&(AMT.test(m[2])||/custom|quote|free|contact/i.test(m[2]))){AMT.lastIndex=0;const first=(m[2].match(AMT)||[])[0];plans.push([m[1],first||(/free/i.test(m[2])?'Free':'Custom'),first?m[2].replace(first,'').replace(/^[\s,]+/,''):m[2]])}
  else if(g&&g[2].includes(',')&&AMT.test(g[2])){AMT.lastIndex=0;groups.push([g[1],g[2].replace(/\.$/,'').split(/,\s*(?:and\s+)?(?=[A-Z])|\s+and\s+(?=[A-Z])/)])}
  else notes.push(p)
  AMT.lastIndex=0
 }
 if(!plans.length&&!groups.length&&notes.length<2)return '<div class="priceView"><p class="priceNote">'+rich(text)+'</p></div>'
 return '<div class="priceView">'+(plans.length?'<div class="pricePlans">'+plans.map(([n,a,d])=>'<div class="pricePlan"><small>'+esc(n)+'</small><strong>'+esc(a)+'</strong><p>'+rich(d.replace(/\.$/,''))+'</p></div>').join('')+'</div>':'')+
  groups.map(([n,items])=>'<div class="priceGroup"><h4>'+esc(n)+'</h4><div class="priceChips">'+items.map(it=>{AMT.lastIndex=0;const a=(it.match(AMT)||[])[0];return '<span><i>'+esc((a?it.replace(a,''):it).replace(/[()]/g,'').trim())+'</i>'+(a?'<b>'+esc(a)+'</b>':'')+'</span>'}).join('')+'</div></div>').join('')+
  (notes.length?'<ul class="priceNotes">'+notes.map(n=>'<li>'+rich(n)+'</li>').join('')+'</ul>':'')+'</div>'
}

// Estimated time left for a running job: this project's own past runs of the stage, else a typical figure.
async function stopJob(i){
 if(!confirm('Stop this task? Work from the current step is not saved.'))return
 try{const out=await (await fetch('/run',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'stop',id:i})})).json();notify(out.error||'Stopping…');await window.sync(true)}catch{notify('Could not reach the local server.')}
}
function estFor(stage,x){
 const base={brand:150,plan:300,brief:({research:900,discovery:270})[x&&x.job&&x.job.kind]||500,draft:420}
 const past=((x&&x.history)||[]).filter(h=>h.stage===stage&&!h.failed&&h.end>h.start&&(stage!=='brief'||(h.phase||'full')===((x.job&&x.job.kind)||'full'))).map(h=>h.end-h.start).sort((a,b)=>a-b)
 return Math.round(past.length?past[Math.floor(past.length/2)]:base[stage]||300)
}
function etaText(start,est){
 const left=Math.round(est-(Date.now()/1000-start))
 if(left<=0)return 'Almost done'
 return Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+' left'
}

function comparisonPanel(b){
 const legacy=!b.comparison?.length
 const action='<details class="refreshBrief"><summary>Research a new version</summary><p>Checks AI Overview availability and organic results, compares at least seven criteria and creates a separate brief with buyer questions. This uses your connected model for multiple research calls. Your current brief stays saved.</p><button id="rerunBrief" '+(c.job.stage?'disabled':'')+'>Start new research →</button></details>'
 const notes=(b.files||[]).map((file,index)=>file.startsWith('product-')?'<button class="vendorNote" data-note="'+index+'">'+icon('FileText',15)+esc(b.products?.[index-b.files.findIndex(v=>v.startsWith('product-'))]||file)+'</button>':'').join('')
 const intro=legacy?'<p>Earlier findings grouped from saved notes. Only labelled entries appear here. Prices and claims have not been refreshed.</p>':'<p>'+esc(b.decisionQuestion)+'</p>'
 let html='<div class="comparisonPane"><h3>'+(legacy?'Saved vendor research':'Buying decision')+'</h3>'+intro+action
 if(!b.buyerPicks?.length)html+='<p>This version predates buyer questions. Research a new version for picks by team size, use case, budget and industry.</p>'
 if(legacy&&b.files?.length)html+='<div id="priorEvidence">Reading vendor notes…</div>'
 if(!legacy){
 if(b.buyerPicks?.length)html+=buyerPanel(b)
 const rows=b.comparison
 const axes=[['When to choose','fit'],['When to skip','avoid'],...b.criteria.map((t,n)=>[t,n]),['Cost scenarios','costs'],['Customer reviews','reviews'],['Evidence gaps','gaps']]
 html+='<h3>Compare '+rows.length+' vendors</h3>'+axes.map(([title,key],i)=>'<details '+(!i?'open':'')+'><summary>'+esc(title)+'</summary>'+rows.map(p=>'<div class="axisRow"><b>'+esc(p.name)+'</b><div>'+briefText(typeof key==='number'?p.checks[key]:p[key])+'</div></div>').join('')+'</details>').join('')
 }
 return html+(b.gaps?'<details><summary>Research limitations</summary>'+briefText(b.gaps)+'</details>':'')+(notes?'<h3>Vendor files</h3>'+notes:'')+'</div>'
}

async function showSavedEvidence(b){
 const host=$('priorEvidence')
 if(!host||host.dataset.started)return
 host.dataset.started='yes'
 const files=b.files.filter(f=>/^product-.*\.md$/.test(f))
 const project=id
 const rows=await Promise.all(files.map(async file=>{
 try{
 const res=await fetch('/run',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'markdown',id:project,item:b.id,file})})
 const doc=await res.json()
 const lines=doc.text.split('\n')
 const fields=lines.flatMap(l=>{
 const m=l.match(/^\s*(?:[-*] )?\*\*([^*]+?)\*\*\s*(.+)/)
 return m?[[m[1].replace(/:$/,''),m[2]]]:[]
 })
 return {name:lines[0].replace(/^#+\s*/,''),fields,file}
 }catch{return null}
 }))
 if(!host.isConnected)return
 host.replaceChildren()
 const groups=[['Buyer fit',/best for|skip if|fair position/i],['Plans and costs',/^(price|starting price|plans|trial|add-ons|setup|pricing)/i],['Product limits',/feature|integration|limit|export|migration|support/i],['Risks and evidence gaps',/conflict|gap|security|compliance|unverified/i]]
 for(const [title,pattern] of groups){
 const picked=rows.filter(Boolean).map(r=>({...r,fields:r.fields.filter(([k])=>pattern.test(k))})).filter(r=>r.fields.length)
 if(!picked.length)continue
 const box=document.createElement('details')
 box.open=!host.children.length
 box.innerHTML='<summary>'+title+' · '+picked.length+'</summary>'+picked.map(r=>'<div class="axisRow"><b>'+esc(r.name)+'</b>'+r.fields.map(([label,v])=>'<div><strong>'+esc(label)+'</strong> · '+briefText(v)+'</div>').join('')+'</div>').join('')
 host.append(box)
 }
 if(!host.children.length)host.textContent='Open the original vendor files below for details.'
}

function buyerPanel(b){
 const groups=['Expert picks','Team size','Use case','Budget','Industry']
 const urls=links=>links.map((u,i)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(u)+'">Source '+(i+1)+' ↗</a>').join(' · ')
 return '<section class="buyerPanel"><h3>Buyer questions</h3><p>'+b.criteria.length+' shared criteria · '+b.buyerPicks.length+' scenarios</p>'+
 '<details><summary>How we chose the brands and criteria</summary>'+briefText(b.selectionBasis)+'<b>Google AI Overview</b>'+briefText(b.aiOverview||'Unavailable for this search. Using organic results.')+urls(b.aiSources)+'</details>'+
 '<div class="buyerSwitch">'+groups.map((g,i)=>'<button type="button" data-buyer="'+i+'" aria-pressed="'+(!i)+'">'+g+'</button>').join('')+'</div>'+
 groups.map((g,i)=>'<div data-scenarios="'+i+'" '+(i?'hidden':'')+'>'+b.buyerPicks.filter(r=>r.group===g).map(r=>'<article><b>'+esc(r.question)+'</b><div>'+ (r.picks.length?r.picks.map(n=>'<strong>'+esc(n)+'</strong>').join(' '):'<small>Evidence gap</small>')+'</div><p>'+briefText(r.reason)+'</p>'+urls(r.sources)+'<details><summary>Search signal</summary>'+briefText(r.signal)+'</details></article>').join('')+'</div>').join('')+'</section>'
}

// Link bubble: clicking a link in the editor shows where it goes, with open, copy, edit and remove.
(function(){
 let bub=null
 const close=()=>{bub?.remove();bub=null}
 document.addEventListener('click',e=>{
  if(bub&&bub.contains(e.target))return
  const a=e.target.closest&&e.target.closest('#body a[href]');close()
  if(!a)return
  e.preventDefault()
  const href=a.getAttribute('href')||'',safe=/^https?:\/\//i.test(href);let host='';try{host=new URL(href).hostname.replace(/^www\./,'')}catch(_){}
  const own=typeof c!=='undefined'&&c&&host&&(host===c.domain||host.endsWith('.'+c.domain))
  bub=document.createElement('div');bub.className='linkBub'
  bub.innerHTML='<div class="lbTop">'+(host?'<img src="https://www.google.com/s2/favicons?sz=32&domain='+esc(host)+'" alt="" width="16" height="16">':'')+'<span class="lbTag '+(own?'own':'')+'">'+(own?'Internal':'External')+'</span>'+(safe?'<a class="lbUrl" href="'+esc(href)+'" target="_blank" rel="noopener noreferrer" title="'+esc(href)+'">'+esc(href.replace(/^https?:\/\/(www\.)?/,''))+'</a>':'<span class="lbUrl">'+esc(href)+'</span>')+'</div>'+
   '<div class="lbAct">'+(safe?'<button data-a="open">Open ↗</button>':'')+'<button data-a="copy">Copy</button><button data-a="edit">Edit</button><button data-a="remove">Remove link</button></div>'
  document.body.appendChild(bub)
  const r=a.getBoundingClientRect(),w=bub.offsetWidth
  bub.style.left=Math.max(12,Math.min(innerWidth-w-12,r.left))+'px';bub.style.top=(r.bottom+8+scrollY)+'px'
  const sel=()=>{try{const pos=ed.view.posAtDOM(a,0);return ed.chain().focus().setTextSelection(pos+1).extendMarkRange('link')}catch(_){return null}}
  bub.onclick=ev=>{const k=ev.target.dataset?.a;if(!k)return
   if(k==='open'){window.open(href,'_blank','noopener');close()}
   else if(k==='copy'){navigator.clipboard?.writeText(href);ev.target.textContent='Copied'}
   else if(k==='remove'){sel()?.unsetLink().run();close()}
   else if(k==='edit'){bub.querySelector('.lbAct').innerHTML='<input class="lbIn" value="'+esc(href)+'" spellcheck="false"><button data-a="save">Save</button>';const i=bub.querySelector('.lbIn');i.focus();i.select();i.onkeydown=x=>{if(x.key==='Enter'){x.preventDefault();bub.querySelector('[data-a=save]').click()}if(x.key==='Escape')close()}}
   else if(k==='save'){const v=bub.querySelector('.lbIn').value.trim();if(!v)sel()?.unsetLink().run();else if(/^https?:\/\//i.test(v))sel()?.setLink({href:v}).run();else{bub.querySelector('.lbIn').classList.add('bad');return}close()}}
 },true)
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close()})
 addEventListener('scroll',e=>{if(bub&&!bub.contains(e.target))close()},true)
})()

// A failed check takes you to the part of the article it is about.
document.addEventListener('click',e=>{const row=e.target.closest&&e.target.closest('.aiRows .cRow.jump');const body=document.getElementById('body');if(!row||!body)return
 const want=norm(row.dataset.jump||''),name=norm(row.querySelector('b')?.textContent||'');let els=[...body.querySelectorAll('h1,h2,h3,h4,p,li,td')],hit=null
 if(want)hit=els.find(el=>/^H/.test(el.tagName)&&norm(el.textContent).includes(want))||els.find(el=>norm(el.textContent).includes(want))
 if(!hit&&/faq/.test(name))hit=els.find(el=>/^H/.test(el.tagName)&&/faq|frequently asked/i.test(el.textContent))
 if(!hit&&/table/.test(name))hit=body.querySelector('table')
 if(!hit&&/neutral/.test(name))hit=els.find(el=>/^H/.test(el.tagName)&&/what (is|are)|features|how to choose/i.test(el.textContent))
 if(!hit&&/editor notes/.test(name))hit=els.find(el=>/(link to|planned page):/i.test(el.textContent))
 if(!hit)hit=body.querySelector('h1')||body.firstElementChild
 if(!hit)return;hit.scrollIntoView({behavior:'smooth',block:'center'});hit.classList.add('jumpHit');setTimeout(()=>hit.classList.remove('jumpHit'),2200)})

// Tokens this article used, step by step, from the studio's own record of each run.
function usageCard(target){
 const u=(typeof c!=='undefined'&&c&&c.usage||{})[target];if(!u||!u.steps||!u.steps.length)return ''
 const k=n=>n>=1e6?(n/1e6).toFixed(2)+'M':n>=1e3?Math.round(n/1e3)+'k':String(n),label={brief:'Brief and outline',vendors:'Brand research',synthesis:'Brief write-up',draft:'Article',verify:'Fact check',opening:'Opening check'}
 return '<details class="scoreSec useCard"><summary><h4>Tokens used</h4><em>'+k(u.total)+(u.cost_usd?' · $'+u.cost_usd.toFixed(2):'')+'</em></summary><div class="useRows">'+u.steps.map(s=>'<div><b>'+esc(label[s.stage]||s.stage)+(s.runs>1?' ×'+s.runs:'')+'</b><span>'+k(s.total)+'</span><small>'+k(s.input+s.cache_write)+' read · '+k(s.cache_read)+' re-read · '+k(s.output)+' written'+(s.seconds?' · '+Math.round(s.seconds/60)+' min':'')+'</small></div>').join('')+'</div><p class="useNote">Counts the studio\'s own runs. Chrome reading done by Claude Code is added only when it reports its count.</p></details>'
}

// Start screen: shown first on a machine that has not passed the full check in the last week.
function sysGate(deep){let g=document.getElementById('sysGate');if(!g){g=document.createElement('div');g.id='sysGate';document.body.appendChild(g)}
 const e=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
 const svg={mac:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',claude:'<path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/>',ads:'<path d="M4 19V9M10 19V5M16 19v-7M21 19H3"/>',chrome:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.2"/><path d="M12 8.8h8.3M9.2 13.6L5 6.5M14.8 13.6L10.6 20.8"/>'}
 const ic=k=>'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+svg[k]+'</svg>'
 const groups=[['mac','Workspace folder','Local access, a projects folder and internet',['python','internet','folder']],['claude','Claude Code','Connected and answering on your account',['claude','claude_login']],['chrome','Chrome','Reads Google AI answers, ChatGPT, Perplexity, G2 and Capterra',['session','chrome']],['ads','Google Ads','Search volumes for the target country',['ads']]]
 const draw=(v,busy)=>{const by={};(v?v.rows:[]).forEach(r=>by[r.key]=r);const done=k=>localStorage.getItem('sysHand_'+k)==='1'
  const ord=['mac','claude','chrome','ads'];let hand='';const tiles=groups.map(([k,name,why,keys])=>{const rows=keys.map(x=>by[x]).filter(Boolean);let st=busy===k?'wait':'idle',note=''
   if(v){const bad=rows.find(r=>r.state==='fail'),unk=rows.find(r=>r.state==='unknown'),man=rows.filter(r=>r.state==='manual')
    if(bad&&bad.need!=='required'){st='opt';note='<p class="stFix"><b>'+e(bad.detail)+'</b>'+(k==='ads'?'':e(bad.fix))+'</p><p class="stLose">Without it: '+(k==='ads'?'no search volumes or traffic projection. ':'briefs cannot read AI answers or reviews. ')+(k==='ads'?'Everything else works.':'Brand onboarding and keyword research still work.')+'</p>'+(k==='ads'?(bad.team_url?'<button type="button" class="stFixBtn" data-u="'+e(bad.team_url)+'" onclick="adsTeam(this)">Use '+e(bad.team_name)+' team connection ↗</button><button type="button" class="stFixAlt" onclick="adsSetup()">Other ways to connect</button>':bad.signin?'<button type="button" class="stFixBtn" onclick="adsSignIn(this)">Sign in with Google ↗</button><button type="button" class="stFixAlt" onclick="adsSetup()">Other ways to connect</button>':'<button type="button" class="stFixBtn" onclick="adsSetup()">Connect Google Ads →</button>'):'')}
    else if(bad){st='fix';note='<p class="stFix"><b>'+e(bad.detail)+'</b>'+e(bad.fix)+'</p>'+(bad.login?'<button type="button" class="stFixBtn" onclick="stSignIn(1)">Sign in to Claude Code ↗</button>':'')}
    else if(unk){st=busy===k?'wait':'idle'}
    else if(man.length){st=man.every(r=>done(r.key))?'ok':'hand';note='<div class="stHand">'+man.map(r=>'<label><input type="checkbox" data-hand="'+r.key+'" '+(done(r.key)?'checked':'')+'><span title="'+e(r.fix)+'"><b>'+e(r.name)+'</b></span></label>').join('')+'</div>'}
    else{st='ok';note='<p class="stOk">'+e(rows.map(r=>r.detail).filter(Boolean).slice(-1)[0]||'').replace(/\s*\((GOOGLE_ADS_\* keys|ads-config\.json)\)/,'')+'</p>'
     if(k==='mac'){const f=(by.folder||{}).detail||'';note='<div class="stPath"><small>Projects are saved in</small><code title="'+e(f)+'">'+e(f)+'</code><button type="button" onclick="pickFolder()">Change folder</button></div>'}}}
   const cur=busy?ord.indexOf(busy):9,ix=ord.indexOf(k);if(ix===cur){st='wait';note=''}else if(ix>cur){st='idle';note=''}
   const was=(g._st=g._st||{})[k];g._st[k]=st;const pop=was&&was!==st?' pop':''
   const lab={ok:'Ready',opt:'Not connected',fix:'Needs a fix',hand:'Confirm',wait:'Checking…',idle:busy?'Waiting':'Not tested'}[st]
   return '<div class="stTile '+st+pop+'"><div class="stTop"><span class="stIc">'+ic(k)+'</span><div><b>'+name+'</b><small>'+why+'</small></div><i>'+lab+'</i></div>'+note+'</div>'}).join('')
  const chromeOk=(v?v.rows:[]).filter(r=>r.state==='manual').every(r=>done(r.key)),core=v&&v.ready&&!v.rows.some(r=>r.state==='unknown')&&chromeOk,ads=v&&(by.ads||{}).state,oks=groups.map(([k,,,keys])=>!!(v&&keys.every(x=>by[x]&&(by[x].state==='ok'||(by[x].state==='manual'&&done(x))))&&(!busy||ord.indexOf(k)<ord.indexOf(busy)))),ready=oks.filter(Boolean).length,lead=oks.indexOf(false)<0?4:oks.indexOf(false),tested=n=>!busy||n<ord.indexOf(busy)
  g.innerHTML='<div class="stStars"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>'+(sessionStorage.getItem('sysOk')?'<button type="button" class="stClose" id="sysClose">Back to the studio ✕</button>':'')+'<div class="stBrand">'+stMark+'<b>PipeRocket</b><span>SEO Studio</span></div><div class="stScene"><div class="stMain"><div class="stHead"><div><div class="launchEyebrow"><span></span>Before you start</div><h1>Get this Mac ready</h1><p class="stLead">SEO Studio runs on your own Claude Code, Google Ads and Chrome. Four things need to be connected once.</p></div><div class="stDial'+(ready===4?' full':'')+'" style="--p:'+(ready*25)+'"><div class="stDialRing"></div><div class="stDialIn">'+stRk(46)+'</div><b>'+ready+'<small>/4</small></b><span>'+(ready===4?'Ready for launch':busy?'Running checks':'Systems ready')+'</span></div></div>'+
   '<div class="stTrack'+(ready===4?' go':'')+'"><div class="stRail"><em></em></div>'+groups.map((x,n)=>'<span class="stStop'+(oks[n]?' on':v&&tested(n)?' miss':'')+'" style="left:'+(n*25+12.5)+'%">'+(oks[n]?'✓':v&&tested(n)?'!':n+1)+'</span>').join('')+'<div class="stShip">'+stRk(34)+'</div></div><div class="stCount">'+(busy?'Checking '+({mac:'the workspace folder',claude:'Claude Code',chrome:'Chrome',ads:'Google Ads'}[busy]||'')+'…':ready===4?'All systems go':ready+' of 4 ready')+'</div><div class="stGrid">'+tiles+'</div>'+hand+
   '<div class="stActs"><button type="button" class="primary" id="sysGo" '+(core?'':'disabled')+'>'+(busy?'Checking…':core?(g._n!==undefined&&g._n<4&&ready===4?'Launching…':ready===4?'Open the studio →':ads!=='ok'&&ready===3?'Open without search volumes →':'Open with what is ready →'):(v&&v.ready&&!chromeOk?'Confirm the Chrome items to continue':'Fix the items above'))+'</button><button type="button" id="sysAgain" '+(busy?'disabled':'')+(!busy&&ready===4?' style="display:none"':'')+'>Check again</button></div></div>'+
   '<div class="stSide"><h2>After launch</h2><ol><li><b>Brand onboarding</b><span>Enter a website and country. The studio reads the site and builds the brand profile.</span></li><li><b>Keyword research</b><span>Buyer keywords by page type, with search volumes and what the site already has.</span></li><li><b>Content writing</b><span>Requirements, brief, outline and draft, each checked before the next.</span></li></ol><p>Checked once a week on each machine. Each client is saved as its own folder in your projects folder. Your keys and client data stay on this Mac.</p></div></div>'
  const pos=lead?lead*25-12.5:0,was=g._pos===undefined?pos:g._pos,ship=g.querySelector('.stShip'),fill=g.querySelector('.stRail em');ship.style.left=fill.style.width=was+'%';g._pos=pos;requestAnimationFrame(()=>requestAnimationFrame(()=>{ship.style.left=fill.style.width=pos+'%'}))
  if(ready===4&&!busy&&core&&g._n!==undefined&&g._n<4&&!g._lift&&!sessionStorage.getItem('sysOk')){g._lift=1;setTimeout(()=>{if(document.getElementById('sysGate'))sysEnter()},2300)}
  g._n=ready
  const cl=document.getElementById('sysClose');if(cl)cl.onclick=()=>g.remove()
  const go=document.getElementById('sysGo');if(go)go.onclick=()=>sessionStorage.getItem('sysOk')?g.remove():sysEnter()
  document.getElementById('sysAgain').onclick=()=>{g._st={};sysGate(1)}
  g.querySelectorAll('[data-hand]').forEach(c=>c.onchange=()=>{localStorage.setItem('sysHand_'+c.dataset.hand,c.checked?'1':'0');draw(v,busy)})}
 const sim=(sessionStorage.getItem('sysSim')==='noads'),get=q=>fetch('/preflight'+q).then(r=>r.json()).then(v=>{if(sim)v.rows.forEach(r=>{if(r.key==='ads'&&q)Object.assign(r,{state:'fail',detail:'No Google Ads keys on this Mac',fix:'Copy ads-config.example.json to ads-config.json in the studio folder and fill in the five values, then press Check again.'})});return v}),nap=ms=>new Promise(r=>setTimeout(r,ms))
 // Inside the studio, Connections shows the last result; only "Check again" runs the checks afresh.
 if(!deep&&sessionStorage.getItem('sysOk')){try{const last=JSON.parse(sessionStorage.getItem('sysLast')||'null');if(last&&last.v){g.classList.add('still');draw(last.v,false);const mins=Math.round((Date.now()-last.at)/60000),c=g.querySelector('.stCount');if(c)c.textContent+=' · checked '+(mins<1?'just now':mins+' min ago');return}}catch(e){}
  // Opened from Connections with nothing remembered in this tab (the studio was entered on an earlier pass): show the
  // cleared cards from the quick check, with no re-run. Only a real problem found by that check shows a card as failed.
  ;(async()=>{try{const v=await fetch('/preflight').then(r=>r.json());if(!v.passed)throw 0;v.rows.forEach(r=>{if(r.state==='unknown'){r.state='ok';r.detail='Cleared earlier on this Mac'}});g.classList.add('still');draw(v,false);try{sessionStorage.setItem('sysLast',JSON.stringify({v,at:Date.now()}))}catch(e){}}catch(e){g._st={};sysGate(1)}})();return}
 ;(async()=>{const STEP=4000;/* each of the four checks stays on screen for 4 seconds, one after the other */try{let v=await get('');draw(v,'mac');g.offsetWidth;setTimeout(()=>g.classList.add('still'),900);await nap(STEP);draw(v,'claude');let t=Date.now();v=await get('?deep=claude');await nap(Math.max(0,STEP-(Date.now()-t)));draw(v,'chrome');await nap(STEP);draw(v,'ads');t=Date.now();v=await get('?deep=ads');await nap(Math.max(0,STEP-(Date.now()-t)));draw(v,false);try{sessionStorage.setItem('sysLast',JSON.stringify({v,at:Date.now()}))}catch(e){};{const a=v.rows.find(x=>x.key==='ads');if(a&&a.state!=='ok'&&a.team_url&&!sessionStorage.getItem('adsAuto')){sessionStorage.setItem('adsAuto','1');adsAuto()}}}catch(e){g.remove()}})()}
// One-click connect from the yellow card: opens Google's own sign-in, then re-runs the checks when it is done.
function adsSignIn(b){window.open('/oauth/start','_blank');b.disabled=true;b.textContent='Waiting for you to finish on Google…';const g=document.getElementById('sysGate');clearInterval(window._adsT);let n=0;window._adsT=setInterval(async()=>{n++;const s=await fetch('/ads/find').then(r=>r.json()).catch(()=>null);if(s&&!s.missing.includes('refresh_token')){clearInterval(window._adsT);if(document.getElementById('sysGate')){g._st={};sysGate(1)}}else if(n>120){clearInterval(window._adsT);b.disabled=false;b.textContent='Sign in with Google ↗'}},2500)}
// Google Ads setup: reuse what is already on this Mac, then Sign in with Google. Key values never reach the page.
function adsSetup(){let m=document.getElementById('adsSetup');if(!m){m=document.createElement('div');m.id='adsSetup';document.body.appendChild(m)}
 const names={developer_token:'Developer token',client_id:'OAuth client ID',client_secret:'OAuth client secret',refresh_token:'Google sign-in',customer_id:'Google Ads account'},esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
 const post=b=>fetch('/run',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>r.json())
 const done=()=>{clearInterval(m._t);m.remove();const g=document.getElementById('sysGate');if(g){g._st={};sysGate(1)}}
 const test=async msg=>{msg.className='adsMsg';msg.textContent='Testing with a live lookup…';const v=await fetch('/preflight?deep=ads').then(r=>r.json()),a=v.rows.find(x=>x.key==='ads');if(a.state==='ok')return done();msg.className='adsMsg bad';msg.textContent=a.detail+' '+a.fix}
 const draw=s=>{const agency=['developer_token','client_id','client_secret'].filter(k=>s.missing.includes(k)),needSign=s.missing.includes('refresh_token'),all=!s.missing.length||(s.missing.length===1&&s.missing[0]==='customer_id'&&!needSign)
  m.innerHTML='<div class="adsCard"><button type="button" class="adsX" aria-label="Close">✕</button><small>Google Ads</small><h2>Connect search volumes</h2><p>The studio looked on this Mac first. Nothing leaves this machine.</p>'+
   '<div class="adsFound">'+Object.keys(names).map(k=>'<div class="'+(s.have[k]?'yes':'no')+'"><i>'+(s.have[k]?'✓':'•')+'</i><b>'+names[k]+'</b><span>'+(s.have[k]?'Found in '+esc(s.have[k]):k==='refresh_token'?'Needs your Google sign-in':k==='customer_id'?'Read automatically after sign-in':'Not found on this Mac')+'</span></div>').join('')+'</div>'+
   (agency.length?'<form class="adsAgency"><h3>From your agency lead</h3><p>These are shared by the whole team. Ask whoever set up Google Ads API for the agency, or drop their <code>google-ads.yaml</code> into your home folder and press Look again.</p>'+agency.map(k=>'<label>'+names[k]+'<input name="'+k+'" type="password" autocomplete="off" spellcheck="false" placeholder="Paste here"></label>').join('')+'<div class="adsActs"><button type="button" class="adsAgain">Look again</button><button type="submit" class="primary">Save</button></div></form>':
    needSign?'<div class="adsSign"><h3>One step left: sign in with Google</h3><p>Use the Gmail that can open the Google Ads account. Google asks you to allow access; the studio then connects on its own.</p><input id="adsMail" type="email" placeholder="you@company.com (optional)" autocomplete="email"><button type="button" class="primary" id="adsGo">Sign in with Google ↗</button></div>':
    '<div class="adsSign"><h3>Everything is on this Mac</h3><p>The studio can use what it found.</p><button type="button" class="primary" id="adsUse">Use these and test</button></div>')+
   '<div class="adsMsg" role="status"></div><details class="adsWhere"><summary>Where the studio looks</summary><ul>'+s.places.map(p=>'<li>'+esc(p)+'</li>').join('')+'</ul></details></div>'
  const msg=m.querySelector('.adsMsg');m.querySelector('.adsX').onclick=()=>{clearInterval(m._t);m.remove()}
  const ag=m.querySelector('.adsAgain');if(ag)ag.onclick=load
  const f=m.querySelector('form');if(f)f.onsubmit=async ev=>{ev.preventDefault();const r=await post({op:'adsConfig',partial:true,values:Object.fromEntries(new FormData(f))});r.error?(msg.className='adsMsg bad',msg.textContent=r.error):draw(r)}
  const go=m.querySelector('#adsGo');if(go)go.onclick=()=>{window.open('/oauth/start?email='+encodeURIComponent(m.querySelector('#adsMail').value.trim()),'_blank');msg.textContent='Waiting for you to finish on Google…';clearInterval(m._t);m._t=setInterval(async()=>{const n=await fetch('/ads/find').then(r=>r.json());if(!n.missing.includes('refresh_token')){clearInterval(m._t);draw(n);test(m.querySelector('.adsMsg'))}},2500)}
  const use=m.querySelector('#adsUse');if(use)use.onclick=async()=>{sessionStorage.removeItem('sysSim');await post({op:'adsUse'});test(msg)}}
 const load=()=>fetch('/ads/find').then(r=>r.json()).then(draw);load()}
document.addEventListener('DOMContentLoaded',()=>new MutationObserver(()=>{document.querySelectorAll('.brandRoom .sumCard>p:not([data-c])').forEach(p=>{p.dataset.c=1;if(p.id==='companyBody')return;requestAnimationFrame(()=>{if(p.scrollHeight>p.clientHeight+2){const b=document.createElement('button');b.type='button';b.className='sumMore';b.textContent='Read more';b.onclick=()=>{const o=p.parentElement.classList.toggle('open');b.textContent=o?'Show less':'Read more'};p.after(b)}})});const x=document.getElementById('launchDir');if(x&&!x.dataset.done){x.dataset.done=1;fetch('/preflight').then(r=>r.json()).then(v=>{const f=(v.rows.find(r=>r.key==='folder')||{}).detail;if(f&&f[0]==='/')x.textContent=' · Saved in '+f.replace(/^\/Users\/[^/]+/,'~')})}}).observe(document.body,{childList:true,subtree:true}))
// An in-app "are you sure" pop-up. Resolves true only when the person presses the confirm button; Esc, Cancel or a
// click outside all mean no.
function sure(title,text,yes){
 return new Promise(done=>{
  const d=document.createElement('dialog');d.className='sureBox'
  d.innerHTML='<h3>'+esc(title)+'</h3><p>'+esc(text)+'</p><div class="sureActs"><button type="button" class="sureNo">Cancel</button><button type="button" class="primary sureYes">'+esc(yes)+'</button></div>'
  document.body.append(d)
  const end=v=>{d.close();d.remove();done(v)}
  d.querySelector('.sureNo').onclick=()=>end(false);d.querySelector('.sureYes').onclick=()=>end(true)
  d.addEventListener('cancel',e=>{e.preventDefault();end(false)});d.onclick=e=>{if(e.target===d)end(false)}
  d.showModal();d.querySelector('.sureNo').focus()
 })
}
async function redoPlan(){
 if(c.job.stage)return
 const n=c.plan?.pages?.length||0
 if(!await sure('Re-run keyword research?','This researches '+(c.brand?.company||c.domain)+' again and replaces the current plan'+(n?' of '+n+' pages':'')+'. It takes several minutes. The current plan is kept as the previous plan, and briefs and drafts stay.','Yes, re-run'))return
 run('plan',{guidance:c.guidance||'',redo:true})
}
async function pickFolder(){const post=b=>fetch('/run',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>r.json())
 const c=await post({op:'chooseFolder'});if(!c.path)return
 const r=await post({op:'projectsDir',path:c.path});if(r.error)return alert(r.error)
 const g=document.getElementById('sysGate');if(g){g._st={};sysGate(1)}}
// The opening: hero with the PipeRocket mark, then the pre-checks, then an entry animation into the studio.
const stMark='<svg class="stMark" viewBox="-6 200 380 360" aria-hidden="true"><path class="mB" d="M168 210 L5 390 Q-4 404 12 404 H170 Z" fill="#00AEEF"/><path class="mR" d="M170 208 H350 Q364 208 364 222 V375 L188 548 Q172 558 170 540 Z" fill="#FF0A2B"/></svg>'
const stRk=n=>'<svg class="rocket" viewBox="0 0 24 24" width="'+n+'" height="'+n+'" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path class="flame" d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path class="body" d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path class="fin" d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path class="fin" d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>'
function sysHero(passed){document.documentElement.classList.add('stLock');const h=document.createElement('div');h.id='stHero'
 h.innerHTML='<div class="stStars"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="stFlyby">'+stRk(46)+'</div><div class="stHeroIn"><div class="stLogo">'+stMark+'<b>'+'PipeRocket'.split('').map((c,n)=>'<em style="animation-delay:'+(1.3+n*0.045)+'s">'+c+'</em>').join('')+'</b></div><span class="stTag">SEO Studio</span><h1>From a website to a publish-ready page.</h1><p>Brand onboarding, keyword research and content writing, run on your own Claude Code.</p>'+(passed?'<div class="stWait"><i></i>Opening your studio…</div>':'<button type="button" id="stStart">'+stRk(18)+'Get started</button><small>First, a quick check that this Mac is connected.</small>')+'</div>'
 document.body.appendChild(h)
 if(passed)setTimeout(()=>sysEnter(),2600);else{fetch('/claude/status').then(r=>r.json()).then(t=>{const b=h.querySelector('#stStart');if(b&&t&&!t.signedIn&&t.found!==false){window._stNeed=true;b.lastChild.textContent='Sign in with Claude';const m=h.querySelector('#stStart+small');if(m)m.textContent='One-time sign-in with your own Claude account, then a quick check of this Mac.'}}).catch(()=>{});h.querySelector('#stStart').onclick=e=>{e.currentTarget.classList.add('go');setTimeout(()=>{h.classList.add('out');stSignIn()},520);setTimeout(()=>h.remove(),1120)}}}
function sysEnter(){sessionStorage.setItem('sysOk','1');const l=document.createElement('div');l.id='stLaunch';l.innerHTML='<div class="stTrail"></div><div class="stRing"></div><div class="stRocket">'+stRk(96)+'</div><b>Entering the studio</b>';document.body.appendChild(l)
 setTimeout(()=>{document.documentElement.classList.remove('stLock');['sysGate','stHero','stSign'].forEach(k=>{const x=document.getElementById(k);if(x)x.remove()});l.classList.add('lift')},1250);setTimeout(()=>l.remove(),2000)}
fetch('/preflight').then(r=>r.json()).then(v=>{if((sessionStorage.getItem('sysSim')==='noads'))v.passed=false;if(v.skip||sessionStorage.getItem('sysOk')||/[?&]demo/.test(location.search))return;sysHero(!!v.passed)}).catch(()=>{})

// A step is paused for a Chrome reading: tell the person exactly what to do.
const NEED_PROMPT='SEO Studio is waiting for a Chrome reading. In the seo-studio folder, run: python3 handoff.py   Then do what it prints, using the Claude in Chrome extension.'
function needBanner(rows){
 let el=document.getElementById('needBar');const p=rows.find(x=>x.job&&x.job.needs&&x.job.needs.kind&&!x.job.needs.skip)
 if(!p){if(el)el.remove();return}
 const n=p.job.needs,left=Math.max(0,Math.round(n.since+n.wait-Date.now()/1000)),what=n.kind==='aio'?'Google AI Overview, ChatGPT and Perplexity answers':'G2 and Capterra reviews'
 if(!el){el=document.createElement('div');el.id='needBar';document.body.appendChild(el)}
 if(el.dataset.k!==p.id+n.kind){el.dataset.k=p.id+n.kind
  el.innerHTML='<div class="nbText"><b>Waiting for your Claude chat</b><span>This step reads the '+what+' in your Chrome. Paste this into the Claude Code chat that opened the studio:</span><code>'+NEED_PROMPT.replace(/</g,'&lt;')+'</code><small></small></div><div class="nbBtns"><button type="button" class="nbCopy">Copy prompt</button><button type="button" class="nbSkip">Skip this step</button></div>'
  el.querySelector('.nbCopy').onclick=e=>{navigator.clipboard.writeText(NEED_PROMPT);e.target.textContent='Copied. Paste it in the chat'}
  el.querySelector('.nbSkip').onclick=e=>{e.target.disabled=true;fetch('/run',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'evidence',id:p.id,kind:n.kind,skip:true})})}}
 el.querySelector('small').textContent='If nothing is handed back, the studio carries on without it in '+Math.floor(left/60)+' min '+(left%60)+' s.'
}

// One click on the yellow card: downloads the team's connection file with the person's own Google account, then re-runs the checks once the tool sees it.
function adsTeam(b){window.open(b.dataset.u,'_blank');b.disabled=true;b.textContent='Waiting for the download…';const g=document.getElementById('sysGate');clearInterval(window._adsT);let n=0
 window._adsT=setInterval(async()=>{n++;const s=await fetch('/ads/find').then(r=>r.json()).catch(()=>null)
  if(s&&!s.missing.length){clearInterval(window._adsT);if(document.getElementById('sysGate')){g._st={};sysGate(1)}}
  else{if(n===6||(n===1&&s&&s.blocked))adsPickUI(b,s&&s.blocked);if(n>90){clearInterval(window._adsT);b.disabled=false;b.textContent='Try again ↗'}}},2000)}

// No click needed: when Google Ads is not connected and the team has a shared connection, fetch it straight away.
// The button stays on the card as the fallback (for example when the browser is signed in with a personal Google account).
async function adsAuto(){const b=document.querySelector('#sysGate .stFixBtn[data-u]');if(!b)return
 const r=await fetch('/run',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'adsTeamFetch'})}).then(r=>r.json()).catch(()=>({error:1}));if(r.error)return
 const label=b.textContent;b.disabled=true;b.textContent='Connecting with the team connection…';const g=document.getElementById('sysGate');clearInterval(window._adsT);let n=0
 window._adsT=setInterval(async()=>{n++;const s=await fetch('/ads/find').then(r=>r.json()).catch(()=>null)
  if(s&&!s.missing.length){clearInterval(window._adsT);if(document.getElementById('sysGate')){g._st={};sysGate(1)}}
  else{if(n===6||(n===1&&s&&s.blocked))adsPickUI(b,s&&s.blocked);if(n>20){clearInterval(window._adsT);b.disabled=false;b.textContent=label}}},2000)}

// The file was downloaded but the studio cannot see it (a different download folder, or macOS is not letting it look in Downloads):
// let the person hand it over themselves so the card never hangs.
function adsPickUI(b,blocked){if(document.getElementById('adsPick'))return
 const w=document.createElement('div');w.id='adsPick';w.className='stPick'
 w.innerHTML='<p>'+(blocked?'This Mac is not letting the studio look in Downloads.':'Downloaded but still waiting?')+' Choose the downloaded file <b>team-ads.json</b> here:</p><label class="stFixAlt">Choose the file<input type="file" accept=".json,application/json" hidden></label><small></small>'
 b.insertAdjacentElement('afterend',w);const inp=w.querySelector('input'),msg=w.querySelector('small')
 inp.onchange=async()=>{const f=inp.files[0];if(!f)return;msg.textContent='Reading…'
  const r=await fetch('/run',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'adsTeamFile',content:await f.text()})}).then(r=>r.json()).catch(()=>({error:'Could not read the file.'}))
  if(r.error){msg.textContent=r.error;inp.value='';return}
  clearInterval(window._adsT);const g=document.getElementById('sysGate');if(g){g._st={};sysGate(1)}}}

// One-time Claude sign-in, before the checks. On the first screen the button reads "Sign in with Claude" when this Mac
// has no saved sign-in; pressing it starts the sign-in at once. Claude Code opens its own sign-in page in the browser.
async function stSignIn(force){
 const again=()=>{const g=document.getElementById('sysGate');if(g&&force){g._st={};sysGate(1)}else sysGate(0)}
 if(document.getElementById('stSign'))return
 // Cover the page at once, so the studio never shows through while the sign-in state is being read.
 const d=document.createElement('div');d.id='stSign';document.body.appendChild(d)
 const s=await fetch('/claude/status').then(r=>r.json()).catch(()=>null)
 if(!s||s.signedIn||s.found===false){again();return setTimeout(()=>d.remove(),350)}
 d.innerHTML='<div class="stSignIn"><span class="stSignTag">One-time setup</span><h1>Sign in to Claude</h1><p>SEO Studio writes with your own Claude account. Approve the sign-in in the Claude page that opens in your browser. You can use <b>Continue with Google</b> with your work mail.</p><button type="button" id="stSignGo">Sign in with Claude ↗</button><div class="stSignWait" hidden><i></i><span id="stSignMsg"></span></div><div id="stSignStep" hidden><p class="stSignHint">Claude page did not open? <a id="stSignUrl" target="_blank" rel="noopener">Open it here</a>, approve, then paste the code it shows:</p><div class="stSignCode"><input id="stSignCode" placeholder="Paste the code" autocomplete="off" spellcheck="false"><button type="button" id="stSignSend">Continue</button></div></div><a href="#" id="stSignSkip">Skip for now</a></div>'
 const q=x=>d.querySelector(x),msg=q('#stSignMsg'),say=t=>{q('.stSignWait').hidden=!t;msg.textContent=t||''}
 // Signed in: back to the first screen, which now reads "Get started"; the checks run when the person presses it.
 const done=()=>{clearInterval(window._ssT);if(force)again();else sysHero(false);setTimeout(()=>d.remove(),350)}
 const ok=()=>{clearInterval(window._ssT);say('Signed in.');setTimeout(done,900)}
 const go=async()=>{const b=q('#stSignGo');b.hidden=true;say('Opening Claude in your browser…')
  const r=await fetch('/run',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'claudeSignStart'})}).then(r=>r.json()).catch(()=>({error:'Could not start the sign-in. Try again.'}))
  if(r.error){b.hidden=false;return say(r.error)}
  q('#stSignUrl').href=r.url;q('#stSignStep').hidden=false;say('Waiting for you to approve in the Claude page…')
  clearInterval(window._ssT);window._ssT=setInterval(async()=>{const t=await fetch('/claude/status').then(r=>r.json()).catch(()=>null);if(t&&t.signedIn)ok()},3000)}
 q('#stSignGo').onclick=go
 const send=async()=>{const c=q('#stSignCode').value.trim();if(!c)return q('#stSignCode').focus();say('Checking the code…')
  const r=await fetch('/run',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'claudeSignCode',code:c})}).then(r=>r.json()).catch(()=>({error:'Could not check the code. Try again.'}))
  if(r.signedIn)ok();else say(r.error||'That code did not work.')}
 q('#stSignSend').onclick=send;q('#stSignCode').onkeydown=e=>{if(e.key==='Enter')send()}
 q('#stSignSkip').onclick=e=>{e.preventDefault();clearInterval(window._ssT);if(!force)sysGate(0);setTimeout(()=>d.remove(),350)}
 // The person already pressed "Sign in with Claude" on the first screen: start straight away.
 if(window._stNeed){window._stNeed=false;go()}}
