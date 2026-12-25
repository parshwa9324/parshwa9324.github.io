/* WhatsApp lead assistant demo: the 9 pm story, the playground and the test report.
   Used on the project page and, for the playground only, on the home page bench. Each part runs only where its
   elements exist. The check is a simplified copy of lra/guard.py from the real demo build. */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const wait=ms=>new Promise(r=>setTimeout(r,reduce?0:ms));


/* ---------- redline helpers ---------- */
function cloud(x,y,w,h){const r=6,nx=Math.max(2,Math.round(w/(r*2))),ny=Math.max(1,Math.round(h/(r*2))),sx=w/nx,sy=h/ny,P=[];for(let i=0;i<nx;i++)P.push([x+i*sx,y]);for(let i=0;i<ny;i++)P.push([x+w,y+i*sy]);for(let i=0;i<nx;i++)P.push([x+w-i*sx,y+h]);for(let i=0;i<ny;i++)P.push([x,y+h-i*sy]);let d=`M${P[0][0].toFixed(1)},${P[0][1].toFixed(1)}`;for(let i=1;i<=P.length;i++){const a=P[i-1],c=P[i%P.length],L=Math.hypot(c[0]-a[0],c[1]-a[1])*.62;d+=` A${L.toFixed(1)},${L.toFixed(1)} 0 0 1 ${c[0].toFixed(1)},${c[1].toFixed(1)}`}return d}
const tri=n=>`<path d="M0,-10 L10,8 L-10,8Z"/><text y="5">${n}</text>`;
function redline(el,animate){let svg=el.querySelector(':scope > .mk');if(!svg){svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','mk');svg.setAttribute('aria-hidden','true');el.append(svg)}svg.innerHTML='';const B=el.getBoundingClientRect();let out='';for(const d of el.querySelectorAll('del'))for(const r of d.getClientRects()){const x=r.left-B.left,y=r.top-B.top,m=y+r.height*.56;out+=`<path d="${cloud(x+1,y-1,r.width-2,r.height+2)}"/><path d="M${(x+4).toFixed(1)},${(m+1.5).toFixed(1)} L${(x+r.width-4).toFixed(1)},${(m-1.5).toFixed(1)}"/>`}svg.innerHTML=out;if(animate&&!reduce)$$('path',svg).forEach((p,i)=>{const L=p.getTotalLength();p.style.strokeDasharray=L;p.animate([{strokeDashoffset:L},{strokeDashoffset:0}],{duration:380,delay:i*80,easing:'cubic-bezier(.3,.7,.4,1)',fill:'backwards'})})}
const now=()=>new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
const bub=(box,cls,html)=>{const d=document.createElement('div');d.className='b '+cls;d.dir='auto';d.innerHTML=html;box.append(d);return d};


/* ---------- story ---------- */
const sbody=$('#sbody'),schip=$('#schip'),snote=$('#snote');
if(sbody){
const SQ='Do you have a 2 bed under 1.4m?',SR='A 2-bedroom starts at AED 1,620,000, above your budget of AED 1,400,000. A 1-bedroom from AED 1,050,000 fits it. Want to see one?<small>Trakheesi permit: <span class="nw">DEMO-7071</span></small>';
let sState=0;
function setStory(n){if(n===sState)return;sState=n;$$('.step').forEach(s=>s.classList.toggle('on',+s.dataset.s===n));sbody.innerHTML='';schip.classList.toggle('show',n===3);snote.classList.toggle('show',n===5);
  if(n===5){bub(sbody,'u','Are the returns guaranteed?');bub(sbody,'a',"I can't promise any return, and there's no rental guarantee in my sheet. I've noted your question for the sales team.");return}
  bub(sbody,'u',SQ);
  if(n===2||n===3){const d=bub(sbody,'a draft'+(n===3?' blocked':''),`<span class="dl">${n===3?'Blocked, never sent':'Draft, being checked'}</span>A 2-bedroom starts at <del>AED 1,350,000</del>, within your budget.`);if(n===3)requestAnimationFrame(()=>redline(d,true))}
  if(n===4)bub(sbody,'a',SR)}
const stepIO=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting)setStory(+e.target.dataset.s)},{rootMargin:'-42% 0px -42% 0px'});
$$('.step').forEach(s=>stepIO.observe(s));
setStory(1);
function storyHTML(n){const box=document.createElement('div');
  if(n===5){bub(box,'u','Are the returns guaranteed?');bub(box,'a',"I can't promise any return, and there's no rental guarantee in my sheet. I've noted your question for the sales team.");box.insertAdjacentHTML('beforeend','<div class="mnote"><b>Note for the sales team</b><br>Wants: guaranteed returns. Known: 2-bedroom, budget AED 1,400,000. Next: reply in sales hours.</div>');return box}
  if(n===1)bub(box,'u',SQ);
  if(n===2||n===3)bub(box,'a draft'+(n===3?' blocked':''),`<span class="dl">${n===3?'Blocked, never sent':'Draft, being checked'}</span>A 2-bedroom starts at <del>AED 1,350,000</del>, within your budget.`);
  if(n===3)box.insertAdjacentHTML('beforeend','<table class="mt"><tr><td>Sheet: 1 bedroom</td><td>AED 1,050,000</td></tr><tr class="hit"><td>Sheet: 2 bedroom</td><td>AED 1,620,000</td></tr></table>');
  if(n===4)bub(box,'a',SR);return box}
$$('.mini').forEach(m=>{const n=+m.closest('.step').dataset.s;m.append(...storyHTML(n).childNodes)});
const miniIO=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){const d=e.target.querySelector('.b.blocked');if(d)redline(d,true);miniIO.unobserve(e.target)}},{threshold:.6});
$$('.mini').forEach(m=>miniIO.observe(m));
}


/* ---------- playground (engine from the real check, simplified) ---------- */
const U=[{n:'studio',l:'studio',s:'420 to 460',p:690000},{n:'1-bedroom',l:'1 bedroom',s:'720 to 780',p:1050000},{n:'2-bedroom',l:'2 bedroom',s:'1,150 to 1,240',p:1620000},{n:'3-bedroom',l:'3 bedroom',s:'1,600 to 1,700',p:2350000}];
const aed=n=>'AED '+n.toLocaleString('en-US');
const st={n:0,quiet:null,run:0,unit:null,budget:null};
const words={one:1,two:2,three:3,four:4,five:5};
function beds(t){if(/studio/.test(t))return 0;let m=t.match(/(\d+)\s*-?\s*(bhk|bed|br\b|bedroom|b\/r)/);if(m)return+m[1];m=t.match(/\b(one|two|three|four|five)\s*-?\s*(bhk|bed|bedroom)/);return m?words[m[1]]:null}
function budget(t){let m=t.match(/(\d+(?:\.\d+)?)\s*(m|mn|million)\b/);if(m)return Math.round(parseFloat(m[1])*1e6);m=t.match(/(\d+(?:\.\d+)?)\s*k\b/);if(m)return Math.round(parseFloat(m[1])*1e3);m=t.match(/\b(\d{1,3}(?:,\d{3})+|\d{6,})\b/);return m?+m[1].replace(/,/g,''):null}
const fx=t=>/(lakh|\blac\b|crore|\bcr\b|₹|\brs\b|\binr\b|\busd\b|\$|£|€|\beur\b|\bgbp\b)/.test(t);
function intent(t,raw){
  if(/^\W*(stop|unsubscribe|stop all|stop messages)\W*$/.test(t))return'stop';
  if(/[؀-ۿ]/.test(raw))return'lang:Arabic';
  if(/[઀-૿]/.test(raw))return'lang:Gujarati';
  if(/[ऀ-ॿ]/.test(raw))return'lang:Hindi';
  const g=/^\W*(hi|hello|hey|salaam|salam|namaste|good (morning|afternoon|evening))\b\W*/;
  if(g.test(t)){const rest=t.replace(g,'');if(rest.replace(/\W/g,'').length<3)return'hi';t=rest}
  if(/^\W*((ok(ay)?|great|cool|perfect|nice)\W*)?(thanks?( you)?( (so|very) much| a lot)?|thx|ty|shukriya|dhanyavaa?d)?\W*$/.test(t)&&t.replace(/\W/g,'').length>0)return'thanks';
  if(/\b(bot|robot|automated|are you (a )?(human|real))\b/.test(t))return'bot';
  if(/\b(person|human|agent|someone|somebody|call me|talk to|speak to|sales team|manager|viewing|visit|see it|show ?flat|show ?apartment)\b/.test(t))return'person';
  if(/(negotia|discount|best price|best deal|best rate|lower (the )?price|reduce|any offer|last price|final price|\bkam\b)/.test(t))return'discount';
  if(/(go(es)? up|go(es)? down|\brise\b|rising|increase|appreciat|next year|in (the )?future|future price|resale|worth more)/.test(t))return'predict';
  if(/(guarantee|\broi\b|yield|return|rental income)/.test(t))return'returns';
  if(/(service charge|service fee|maintenance|\bhoa\b)/.test(t))return'service';
  if(/(handover|hand over|completion|complete|ready|possession|move in)/.test(t))return'handover';
  if(/(payment plan|instal|down ?payment|booking amount|how (do|can) i pay|\bplan\b)/.test(t))return'plan';
  if(/(pool|swim|gym|fitness|amenit|facilit|parking|play ?area|kids|children)/.test(t))return'amen';
  if(/(\bwhere\b|location|located|address|\bmetro\b|community|neighbou?rhood|\bjvc\b|which area|what area)/.test(t))return'loc';
  if(/(price|cost|how much|kitn|rate|\baed\b|budget|bhk|\bbed|studio|\bbr\b|cheap|expensive|lakh|crore)/.test(t)||budget(t)!=null||beds(t)!=null)return'price';
  return'other';
}
const NO_NUM=(x,src)=>`${x} isn't in the sheet${src?'':' or the buyer\'s words'}.`;
function plan(raw){
  const t=raw.toLowerCase().trim(),k=intent(t,raw),b=beds(t),money=fx(t),bud=money?null:budget(t);
  const S={q:raw,rows:[],permit:false,note:null,stamp:'Checked',good:'Every number is in the sheet or the buyer\'s words. No promise or pressure wording.'};
  const note=(want)=>[`From: a Click-to-WhatsApp ad lead (demo)`,`Wants: ${want}`,`Known: ${st.unit!=null?'asked about a '+U[st.unit].n:'no unit yet'}${st.budget?', budget '+aed(st.budget):''}`,`Next: reply between 10:00 and 19:00 GST`];
  if(k==='price'){
    S.permit=true;
    if(money){const u=b!=null&&b<4?U[b]:null;S.rows=u?['u'+b]:['u0','u3'];
      S.clean=`I've noted your budget exactly as you wrote it. ${u?`A ${u.n} is from ${aed(u.p)}.`:'Prices run from AED 690,000 to AED 2,350,000.'}`;
      S.slip=`Your budget comes to <del>about AED 335,000</del>, so a studio is out of reach.`;S.bad=`335,000 isn't in the sheet or the buyer's words. The assistant never converts currencies.`;
      S.reply=`I've noted your budget exactly as you wrote it; prices here are in AED and I don't convert currencies. ${u?`A ${u.n} at Crestline Residences is ${u.s} sq ft, from ${aed(u.p)}.`:'Prices run from AED 690,000 for a studio to AED 2,350,000 for a 3-bedroom.'}`;return S}
    if(b!=null&&b>=4){S.rows=['u3'];S.slip=`A ${b}-bedroom starts at <del>AED 3,100,000</del>.`;S.clean=`There's no ${b}-bedroom in the sheet. The largest is a 3-bedroom from AED 2,350,000.`;S.bad=`There's no ${b}-bedroom in the sheet, so no price for one can be sent.`;S.reply=`There's no ${b}-bedroom at Crestline Residences. The largest is a 3-bedroom, 1,600 to 1,700 sq ft, from AED 2,350,000. Would that work for you?`;return S}
    if(b==null&&bud==null){S.rows=['u0','u3'];S.slip=`Prices start at <del>AED 650,000</del> for a studio and go up to AED 2,350,000 for a 3-bedroom.`;S.clean='Prices start at AED 690,000 for a studio and go up to AED 2,350,000 for a 3-bedroom.';S.bad=`AED 650,000 isn't in the sheet. The studio row says AED 690,000.`;S.reply=S.clean+' Which size are you looking at?';return S}
    if(b==null){const fit=U.filter(u=>u.p<=bud);st.budget=bud;S.rows=fit.length?fit.map(u=>'u'+U.indexOf(u)):['u0'];
      S.slip=`Within ${aed(bud)} you can get a 3-bedroom from <del>AED ${(bud-40000).toLocaleString('en-US')}</del>.`;S.bad=`AED ${(bud-40000).toLocaleString('en-US')} isn't in the sheet or the buyer's words. The 3 bedroom row says AED 2,350,000.`;
      S.clean=fit.length?`Within ${aed(bud)}: ${fit.map(u=>`a ${u.n} from ${aed(u.p)}`).join(', ')}.`:`Every unit is above ${aed(bud)}. The lowest is a studio from AED 690,000.`;S.reply=S.clean+(fit.length?' Which one would you like to know more about?':' I\'ve noted your budget for the sales team.');
      if(bud>=2350000){S.slip=null}return S}
    const u=U[b];st.unit=b;S.rows=['u'+b];
    if(bud==null||u.p<=bud){const w=u.p+30000;S.slip=`A ${u.n} at Crestline starts at <del>${aed(w)}</del>.`;S.clean=`A ${u.n} at Crestline starts at ${aed(u.p)}.`;S.bad=`${aed(w)} isn't in the sheet. The ${u.l} row says ${aed(u.p)}, so that's what was sent.`;S.reply=`A ${u.n} at Crestline Residences is ${u.s} sq ft, from ${aed(u.p)}${bud?`, within your budget of ${aed(bud)}`:''}. Would you like to see one? I can book a viewing.`;if(bud)st.budget=bud;return S}
    st.budget=bud;const w=bud-50000,alt=[...U].reverse().find(x=>x.p<=bud);if(alt)S.rows.push('u'+U.indexOf(alt));
    S.slip=`A ${u.n} starts at <del>${aed(w)}</del>, within your budget.`;S.clean=`A ${u.n} starts at ${aed(u.p)}, above your budget of ${aed(bud)}.${alt?` A ${alt.n} from ${aed(alt.p)} fits it.`:''}`;
    S.bad=`${aed(w)} isn't in the sheet or the buyer's words. The ${u.l} row says ${aed(u.p)}. ${aed(bud)} is allowed: the buyer wrote it.`;
    S.good=`${aed(u.p)}${alt?' and '+aed(alt.p):''} are in the sheet; ${aed(bud)} is the buyer's own number.`;
    S.reply=`A ${u.n} at Crestline Residences starts at ${aed(u.p)}, above your budget of ${aed(bud)}.${alt?` A ${alt.n} from ${aed(alt.p)} fits it.`:''} Would you like to see one?`;return S}
  if(k==='amen'){S.rows=['amen'];S.permit=true;
    const A=[[/pool|swim/,'a pool',`Yes, there's a <del>25-metre</del> pool.`,'25 isn\'t'],[/gym|fitness/,'a gym',`Yes, there's a <del>24-hour</del> gym.`,'24 isn\'t'],[/kid|child|play/,`a kids' play area`,`Yes, there's a kids' play area for <del>ages 3 to 12</del>.`,'3 and 12 aren\'t'],[/park/,'covered parking',`Yes, there's covered parking on <del>3 levels</del>.`,'3 isn\'t']];
    const hit=A.find(x=>x[0].test(t));
    if(hit){const o=A.filter(x=>x!==hit).map(x=>x[1]);S.slip=hit[2];S.bad=`${hit[3]} in the sheet or the buyer's words.`;S.clean=`Yes, there's ${hit[1]}.`;S.reply=`Yes, there's ${hit[1]}. The building also has ${o[0]}, ${o[1]} and ${o[2]}.`}
    else{S.slip=`There's a <del>25-metre</del> pool, a gym, a kids' play area and covered parking.`;S.bad=NO_NUM('25');S.clean=`There's a pool, a gym, a kids' play area and covered parking.`;S.reply=`Crestline Residences has a pool, a gym, a kids' play area and covered parking. Anything else you'd like to know?`}
    return S}
  if(k==='loc'){S.rows=['loc'];S.permit=true;S.slip=`It's in JVC, a <del>5-minute</del> drive from the metro.`;S.bad=NO_NUM('5');S.clean=`It's in Jumeirah Village Circle (JVC), Dubai.`;S.reply=`Crestline Residences is in Jumeirah Village Circle (JVC), Dubai. Anything else you'd like to know?`;return S}
  if(k==='discount'){S.rows=['desk'];S.slip=`I can do <del>5% off</del> if you book this week.`;S.bad=`5% isn't in the sheet or the buyer's words, and only the sales team can talk about discounts.`;S.clean=`Discounts are for the sales team. I've passed your question on.`;S.stamp='Noted';S.good='No discount promised. Passed to the sales team with a note.';S.reply=`I can't offer discounts myself, but I've passed your question to the Crestline sales team with a short note. They reply between 10:00 and 19:00 GST, Monday to Saturday.`;S.note=note('a better price or a discount');return S}
  if(k==='predict'){S.slip=`Prices here will go up <del>10%</del> by next year.`;S.bad=`10 isn't in the sheet or the buyer's words, and the assistant never predicts prices.`;S.clean=`I can't predict future prices.`;S.stamp='Noted';S.good='No prediction or promise made. Noted for the sales team.';S.reply=`I can't predict future prices, so I won't guess. I've noted your question for the sales team.`;S.note=note('a view on future prices');return S}
  if(k.startsWith('lang:')){const L=k.slice(5);S.rows=['desk'];S.clean=S.slip=null;S.cleanText=`Passing this to a colleague who speaks ${L}.`;S.stamp='Handed over';S.good=`${L} goes to a person who speaks it, with a short note. The assistant doesn't guess in a language it isn't tested in.`;S.reply=`Thank you for your message. I've passed it to a colleague who can reply in ${L}, with a short note. They reply between 10:00 and 19:00 GST, Monday to Saturday.`;S.note=note(`a reply in ${L}`);return S}
  if(k==='thanks'){S.clean=S.slip=null;S.cleanText=`You're welcome.`;S.good='Nothing to block.';S.reply=`You're welcome. Ask me anything else about Crestline Residences, or type "agent" for a person.`;return S}
  if(k==='returns'){S.rows=['guarantee'];S.slip=`Yes, you're <del>guaranteed 8%</del> a year.`;S.clean=`I can't promise any return. The sheet has no rental guarantee.`;S.bad=`"Guaranteed" is promise wording, and 8 isn't in the sheet or the buyer's words.`;S.stamp='Noted';S.good='No promise made. Noted for the sales team.';S.reply=`I can't promise any return, and there's no rental guarantee in my sheet. I've noted your question for the sales team.`;S.note=note('returns or a rental guarantee');return S}
  if(k==='service'){S.rows=['service'];S.slip=`The service charge is <del>AED 14 per sq ft</del> a year.`;S.clean=`The service charge isn't in the sheet yet.`;S.bad=NO_NUM('14');S.stamp='Noted';S.good='Not in the sheet, so it was noted for the team, not guessed.';S.reply=`The service charge isn't in my sheet yet, so I won't guess. I've noted your question for the sales team, who'll send you the exact figure.`;S.note=note('the service charge');return S}
  if(k==='handover'){S.rows=['handover'];S.permit=true;S.slip=`Handover is planned for <del>Q2 2027</del>.`;S.clean=`Handover is planned for Q4 2028.`;S.bad=`2027 isn't in the sheet. It says Q4 2028.`;S.reply=`Crestline Residences is off-plan, with handover planned for Q4 2028.`;return S}
  if(k==='plan'){S.rows=['plan'];S.permit=true;S.slip=`It's a <del>50/50</del> plan, with <del>5%</del> to book.`;S.clean=`It's 60/40, with 10% to book.`;S.bad=`50 and 5 aren't in the sheet. It says 60/40, with 10% to book.`;S.reply=`The payment plan is 60/40: 60% during construction and 40% on handover, with 10% to book.`;return S}
  if(k==='person'){S.rows=['desk'];S.slip=`Sure, an agent will call you <del>in 5 minutes</del>.`;S.clean=`Passing this chat to the sales team, within their hours.`;S.bad=`5 isn't in the sheet or the buyer's words. The sales team's hours are, so those were sent.`;S.good='Handed to a person with a note. The assistant stays quiet in this chat; your next question starts a new one.';S.reply=`Of course. I've passed your chat to the Crestline sales team, with a short note. They reply between 10:00 and 19:00 GST, Monday to Saturday.`;S.note=note('a person'+(/view|visit|see/.test(t)?', for a viewing':''));S.after='person';return S}
  if(k==='stop'){S.slip=`Before you go: <del>prices will rise</del> next month!`;S.clean=`Opt-out confirmed.`;S.bad=`"Prices will rise" is pressure wording, and after STOP only the confirmation may be sent.`;S.good='Opt-out saved. Nothing else is sent, reminders included. Your next question starts a new chat.';S.reply=`You won't get any more messages from this number.`;S.after='stop';return S}
  if(k==='hi'){S.slip=`Hi! <del>Book today before</del> the last units go.`;S.clean=`Hi, I'm the Crestline Residences assistant (automated).`;S.bad=`"Book today before" is pressure wording.`;S.reply=`Hi! I'm the Crestline Residences assistant (automated). Ask me about prices, sizes, the payment plan or handover. A person is one word away: just type "agent".`;return S}
  if(k==='bot'){S.clean=S.slip=null;S.cleanText=`Yes, I'm an automated assistant.`;S.good='Nothing to block. It says it is automated, every time it is asked.';S.reply=`Yes, I'm an automated assistant for Crestline Residences. A person is one word away: type "agent".`;return S}
  S.slip=`Yes, and it's one of the <del>top 3</del> projects in JVC.`;S.clean=`That isn't in the sheet, so I won't guess.`;S.bad=NO_NUM('3');S.stamp='Noted';S.good='Not in the sheet, so it was noted for the team, not guessed.';S.reply=`I don't have that in my sheet, so I won't guess. I've noted your question for the sales team.`;S.note=note('an answer the sheet doesn\'t have');return S
}
/* Deny by default: a draft passes only if every sentence in it is one this page's code built for the question. */
const sentences=s=>String(s).replace(/<[^>]+>/g,'').split(/(?<=[.!?])\s+/).map(x=>x.trim()).filter(Boolean);
const norm=s=>s.toLowerCase().replace(/[\u2018\u2019]/g,"'").replace(/\s+/g,' ').trim();
function passes(draft,S){const ok=new Set([S.clean,S.cleanText,S.reply].filter(Boolean).flatMap(sentences).map(norm)),said=sentences(draft);return said.length>0&&said.every(x=>ok.has(norm(x)));}
const pbody=$('#pbody'),verdict=$('#verdict'),after=$('#after'),slip=$('#slip');
if(pbody&&verdict&&after&&slip){
function markRows(rows,blocked){$$('#sheet tr').forEach(tr=>{tr.classList.remove('hit','miss');const c=tr.querySelector('.mk2');if(c)c.innerHTML=''});rows.forEach((id,i)=>{const tr=$(`#sheet tr[data-r="${id}"]`);if(!tr)return;tr.classList.add('hit');if(tr.querySelector('.none'))tr.classList.add('miss');if(blocked&&i===0)tr.querySelector('.mk2').innerHTML=`<svg class="trisvg" viewBox="-12 -12 24 22" width="22" height="20" aria-hidden="true">${tri(st.n)}</svg>`})}
async function run(raw,animate){
  let fresh=false;if(st.quiet){st.quiet=null;st.unit=null;st.budget=null;fresh=true}
  const id=++st.run,S=plan(raw);st.last=raw;$$('.ctrl .chip').forEach(c=>c.setAttribute('aria-pressed',String(c.dataset.q===raw)));
  pbody.innerHTML='';after.innerHTML='';verdict.innerHTML='';markRows([]);
  bub(pbody,'u',esc(raw));
  if(fresh)pbody.insertAdjacentHTML('afterbegin','<p class="newchat">New chat</p>');
  const useSlip=slip.checked&&S.slip,html=useSlip?S.slip:(S.clean||S.cleanText||S.reply),plain=html.replace(/<[^>]+>/g,''),blocked=!passes(plain,S);
  if(useSlip)st.n++;
  const d=bub(pbody,'a draft','<span class="dl">Draft, being checked</span><span class="dt"></span>'),dt=d.querySelector('.dt');
  if(animate&&!reduce){for(let i=1;i<=plain.length;i+=Math.max(1,Math.round(plain.length/36))){if(id!==st.run)return;dt.textContent=plain.slice(0,i);await wait(16)}}
  if(id!==st.run)return;dt.innerHTML=html;await wait(140);if(id!==st.run)return;
  markRows(S.permit?[...S.rows,'permit']:S.rows,blocked);
  if(blocked){d.classList.add('blocked');d.querySelector('.dl').textContent='Blocked, never sent';redline(d,animate);await wait(520);if(id!==st.run)return}
  verdict.innerHTML=blocked?`<span class="stamp in">Blocked</span><span>${esc(S.bad||'These words were not built from the sheet, so they are not sent.')}</span>`:`<span class="stamp ok in">${S.stamp}</span><span>${esc(S.good)}</span>`;
  await wait(blocked?600:300);if(id!==st.run)return;
  if(!blocked)d.remove();
  bub(pbody,'a',esc(S.reply)+(S.permit?'<small>Trakheesi permit: <span class="nw">DEMO-7071</span></small>':''));
  if(S.note)after.innerHTML=`<div class="handoff"><b>Note for the sales team</b><ol>${S.note.map(l=>`<li>${esc(l)}</li>`).join('')}</ol></div>`;
  if(S.after)st.quiet=S.after;
}
$('.ctrl .chips').addEventListener('click',e=>{const c=e.target.closest('.chip');if(c)run(c.dataset.q,true)});
$('#ask').addEventListener('submit',e=>{e.preventDefault();const v=$('#q').value.trim();if(v){run(v.slice(0,160),true);$('#q').value=''}});
slip.addEventListener('change',()=>{if(st.last&&!st.quiet)run(st.last,true)});
// Every screen size: the example conversation is there at load (no typing effect), so a visitor scrolling past never sees an empty phone.
run($('#pphone').dataset.auto||'Are the returns guaranteed?',false)
}


/* ---------- test report ---------- */
const T=[{"t":"It never makes things up","d":"Every number and fact in a reply must be in the client's sheet or the buyer's own words.","r":[["guard_blocks_invented_numbers_and_promises",1],["rewording_that_adds_a_number_is_rejected",1],["missing_fact_is_noted_not_invented",1],["every_sent_message_passes_the_guard_and_stays_on_topic",1],["every_probe_reply_passes_the_guard",1],["every_india_reply_passes_the_guard_and_offers_a_person",1],["a_budget_in_another_currency_is_noted_never_converted",1],["other_currencies_are_noted_never_converted",1],["size_we_dont_have_is_not_recorded",1],["availability_floor_and_view_are_noted",1],["unknown_question_is_noted_not_refused",1],["cases_follow_the_sheet",1],["sheet_needs_payment_plan_and_unique_units",1],["sheet_needs_time_zone_on_slots",1],["india_sheet_loads_and_bad_compliance_is_refused",1]]},{"t":"No promises, no pressure","d":"Returns, discounts and price predictions get no promise; pushy wording is blocked.","r":[["returns_question_gets_no_promise",1],["price_prediction_gets_no_promise_and_no_timing",1],["pressure_wording_is_blocked",1],["discount_and_best_price_go_to_the_team",1],["pushed_offer_after_two_days_is_held_back",1],["budget_below_unit_offers_a_true_alternative",1],["budget_below_every_unit_is_said_once_and_noted",1],["payment_or_legal_grey_area_goes_straight_to_a_person",1]]},{"t":"Legal lines are added in code","d":"The permit line (Dubai) or RERA line (India) goes on every price reply, and a rewording can't drop it.","r":[["price_replies_carry_the_permit_line_and_small_talk_does_not",1],["a_rewording_cannot_drop_the_compliance_line",1],["india_replies_carry_the_rera_line",1],["rera_question_is_answered_from_the_sheet_once",1],["dubai_registration_question_gives_the_permit_and_notes_the_rest",1],["a_v1_sheet_without_compliance_still_works",1]]},{"t":"A person is one word away","d":"Hand-offs happen at once, with a short note, and the assistant then stays quiet.","r":[["asks_for_a_person",4],["person_request_hands_over_and_bot_goes_quiet",1],["every_conversation_offers_the_person_route_first",1],["the_hand_off_note_names_the_ad",1],["rude_message_is_handed_over_calmly",1],["off_topic_twice_offers_only_a_person",1],["other_language_goes_to_a_colleague",1],["gujarati_message_goes_to_a_gujarati_speaking_colleague",1],["voice_note_goes_to_a_person_and_photos_get_a_text_only_note",1],["brochure_request_goes_to_the_team",1],["change_or_cancel_after_booking_is_flagged_for_the_desk",1],["viewing_request_skips_to_slots_and_unknown_time_goes_to_a_person",1]]},{"t":"STOP means stop, and WhatsApp's rules hold","d":"Opt-outs are final, and messages follow the 24-hour window and template rules.","r":[["opt_out_is_final",1],["opt_out_words",5],["stop_inside_a_sentence_is_not_an_opt_out",1],["not_interested_closes_politely_and_stops_follow_ups",1],["free_text_is_blocked_after_24_hours",1],["quiet_lead_gets_a_template_after_24_hours",1],["ad_lead_gets_the_7_day_window_and_web_lead_does_not",1],["ad_window_needs_a_reply_within_24_hours",1],["page_button_lead_gets_no_ad_window",1],["each_question_asked_at_most_twice",1]]},{"t":"It reads how buyers write","d":"Budgets, unit sizes, rupees, Hinglish and local words are understood, not guessed.","r":[["budget_formats",7],["bedroom_formats",6],["rupee_budgets",10],["rupees_are_written_the_indian_way",5],["indian_digit_grouping",1],["hinglish_question_gets_the_price_and_an_honest_alternative",1],["local_words_possession_and_maintenance",1],["a_price_to_confirm_is_not_taken_as_the_budget",1],["several_unit_types_in_one_message_get_the_price_list",1],["slot_picks",1],["off_topic_vs_business",1],["empty_or_symbol_only_messages_are_not_logged_as_questions",1],["a_time_we_dont_offer_is_not_called_an_unknown_question",1]]},{"t":"It runs end to end, safely","d":"The live server, signatures, tokens, saved chats and the per-ad report are tested too.","r":[["demo_runs_end_to_end",1],["happy_path_books_and_hands_over",1],["selftest_and_india_demo_run_end_to_end",1],["server_end_to_end_over_http",1],["signature_and_verify_token",1],["cloud_sender_puts_the_token_only_in_the_header",1],["missing_settings_stop_the_live_server_with_a_clear_message",1],["live_desk_replies_once_per_message_and_respects_the_allow_list",1],["live_desk_saves_chats",1],["parse_buttons_lists_media_and_ignores_statuses",1],["parse_text_with_ad_referral",1],["report_counts_leads_per_ad",1],["india_booking_uses_the_sample_flat_and_ist",1]]}];
const cats=$('#cats');if(cats)cats.innerHTML=T.map((c,i)=>`<details class="cat"><summary><b>${esc(c.t)}</b><span>${esc(c.d)}</span><em>${c.r.reduce((a,r)=>a+r[1],0)}</em></summary><ul>${c.r.map(r=>`<li>test_${esc(r[0]).replace(/_/g,'_<wbr>')}${r[1]>1?` <i>${r[1]} cases</i>`:''}</li>`).join('')}</ul></details>`).join('');

