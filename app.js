const icons={
 pin:'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 house:'M2 11 12 2l10 9M5 9v12h5v-7h4v7h5V9',
 wallet:'M21 8H5a2 2 0 0 1 0-4h13v4M3 6v12q0 2 2 2h16V8m0 4h-6v4h6',
 bookmark:'M5 3h14v18l-7-5-7 5z',
 arrow:'M3 12h18m-7-7 7 7-7 7',
 sliders:'M3 6h4m4 0h10M3 18h10m4 0h4M7 3h4v6H7zM13 15h4v6h-4z',
 search:'M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
 people:'M2 21v-3q0-5 7-5t7 5v3M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 4q6 3 0 7m1 3q4 1 4 7'
}
document.querySelectorAll('i').forEach(i=>i.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[i.dataset.i]+'"/></svg>')
const $=id=>document.getElementById(id), quick=$('quick'), form=$('builder'), dialog=form.parentElement
const feed=window.rentals
const homes=feed ? feed.rows : [
 ['Jacksonville','Single-family',315000,2350,3,'Move-in ready'],
 ['Palm Coast','Single-family',289000,2100,3,'Light rehab'],
 ['St. Augustine','Townhouse',369000,2550,3,'Move-in ready'],
 ['Gainesville','Condo',195000,1650,2,'Move-in ready'],
 ['Jacksonville','Duplex',399000,3400,4,'Light rehab'],
 ['St. Augustine','Single-family',425000,2900,4,'Move-in ready'],
 ['Palm Coast','Duplex',450000,3600,4,'Move-in ready'],
 ['Gainesville','Single-family',220000,1950,3,'Major rehab']
 ,['St. Augustine','Condotel',240000,0,1,'Move-in ready']
]
// Demo records have no source listing. Keep their original positions for existing shortlists.
if(!feed){
 for(const [id,days,low,high] of [[0,12,2130,2540],[2,36,2230,2750],[3,8,1500,1770],[6,55,3250,3860],[8,29,null,null]]){
  homes[id][8]=days
  homes[id][9]={channel:'sale',rentLow:low,rentHigh:high}
 }
}
const isSale=h=>h.meta?.channel==='sale'
const channelName=h=>isSale(h)?'For sale':'Rental lead'
const sourceNames={'':'All properties',sale:'For sale',rental:'Rental leads'}
function priceText(h){
 return (isSale(h)?'List price ':feed?'AVM ':'Est. value ')+cash(h.price)
}
function rentText(h){
 if(!h.rent)return 'Operator income scenario'
 return (isSale(h)?'Est. long-term rent ':'Asking rent ')+cash(h.rent)+'/mo'
}
const types=['Single-family','Townhouse','Condo','Duplex','Condotel']
const cashField=quick.elements.capital
cashField.oninput=()=>{
 const val=cashField.value.replace(/[$, ]/g,'')
 cashField.setCustomValidity(cashField.value&&!/^[1-9][0-9]{0,8}$/.test(val)?'Enter whole dollars, up to $999,999,999.':'')
}
cashField.onblur=()=>{if(cashField.value&&cashField.checkValidity())cashField.value=cash(+cashField.value.replace(/[$, ]/g,''))}
function input(parent,name,label,min=0,max=9999999,optional=false){
 const el=document.createElement('label')
 el.textContent=label
 el.append(Object.assign(document.createElement('input'),{name,type:'number',inputMode:'decimal',required:!optional,min,max,step:'0.01',placeholder:optional?'Optional':'',defaultValue:defaults[name]??''}))
 parent.append(el)
}
function options(el,values){for(const value of values)el.add(new Option(value,value))}
for(const f of [quick,form]){
 f.elements.market.add(new Option('All markets',''))
 options(f.elements.market,new Set(homes.map(h=>h[0])))
 options(f.elements.strategy,modes)
}
form.elements.type.add(new Option('All types',''))
options(form.elements.type,new Set([...types,...homes.map(h=>h[1])]))
input($('finance'),'capital','Cash to invest ($)',1,999999999,true)
input($('finance'),'goal','Min cash flow ($/mo)',-9999999,9999999,true)
const presets=[20,25,30,100]
const strategy= form.elements.strategy
const picker=document.createElement('div')
picker.className='presets'
$('finance').after(picker)
function planName(n){return +n===100?'All cash':n+'% down'}
for(const d of presets){
 const button=document.createElement('button')
 button.type='button'
 button.textContent=planName(d)
 button.onclick=()=>{form.elements.down.value=d;update()}
 picker.append(button)
}
const params=[['down','Down payment (%)',1,100],['rate','Loan rate (%)',0,100],['years','Loan term (years)',1,40],['closing','Closing costs (%)',0,100],['reserve','Reserve kept ($)'],['repairs','Repairs & setup ($)'],['expenses','Expenses ($/mo)'],['vacancy','Vacancy (%)',0,100]]
for(const field of params)input($('assumptions'),...field)
for(const field of [['night','Nightly rate ($)'],['occupancy','Occupancy (%)',0,100],['fees','Booking & operator (%)',0,100],['furnished','Furnished rent ($/mo)']])input($('stay'),...field)
if(feed){
 $('resultsTitle').textContent='Florida property snapshot'
 $('source').textContent='RentCast · Retrieved '+feed.date+'. Availability may change. Confirm current status before pursuing a home. Alternative rental income is hypothetical.'
 form.elements.condition.disabled=true
 form.elements.condition.parentElement.hidden=true
}
const values=f=>Object.fromEntries(Array.from(f.elements).filter(el=>el.name&&(!el.disabled||el.name==='rate'||el.name==='years')).map(el=>[el.name,el.value]))
const key='ifn-box-v1',favKey='ifn-list-'+(feed?(feed.batch||feed.date):'demo')
let box={},saved=new Set(),only=false,storage=true
try{
 box=JSON.parse(localStorage.getItem(key))||{}
 saved=new Set(JSON.parse(localStorage.getItem(favKey))||[])
}catch{storage=false}
function fill(f,data){
 for(const el of f.elements)if(el.name)el.value=data[el.name]??defaults[el.name]??''
}
function controls(f,b){
 for(const name of ['night','occupancy','fees','vacancy','furnished','rate','years']){
  const el=f.elements[name]
  if(!el)continue
  const hide=name==='furnished'?b.strategy!==modes[1]:name==='vacancy'?nightly(b):['rate','years'].includes(name)?+b.down===100:!nightly(b)
  el.parentElement.hidden=hide
  el.disabled=hide
 }
}
const compare=data=>matchProperties(data,homes,!!feed)
function selected(h,b){
 return !b.channel||(isSale(h)?'sale':'rental')===b.channel
}
function summary(b){
 const pool=compare(b).filter(h=>selected(h,b))
 return pool.filter(h=>!h.reasons.length).length+' of '+pool.length+(feed?' properties fit':' samples fit')
}
for(const button of $('channels').children)button.onclick=()=>{
 box.channel=button.dataset.source
 only=false
 persist()
 render()
}
function update(){
 const b={...defaults,...values(form)}
 controls(form,b)
 Array.from(picker.children).forEach((el,i)=>el.setAttribute('aria-pressed',presets[i]===+b.down))
 $('count').textContent=form.checkValidity()?(b.capital?cash(ceiling(b))+' cash-based price limit · ':'')+summary(b)+' · '+planName(b.down)+' · '+cash(b.reserve)+' reserved':'Check your inputs'
}
function openBox(data){
 fill(form,data)
 update()
 dialog.showModal()
 dialog.scrollTop=0
}
quick.onsubmit=e=>{
 e.preventDefault()
 const q=values(quick)
 q.capital=q.capital.replace(/[$, ]/g,'')
 if(q.strategy!==(box.strategy||modes[0])){q.stay=duration(q.strategy);q.type=q.strategy===modes[4]?'Condotel':(box.type==='Condotel'?'':box.type)}
 openBox({...box,...q})
}
$('edit').onclick=$('mine').onclick=()=>openBox(box)
$('close').onclick=()=>dialog.close()
form.oninput=e=>{if(e.target===strategy){form.elements.stay.value=duration(strategy.value);if(strategy.value===modes[4])form.elements.type.value='Condotel';else if(form.elements.type.value==='Condotel')form.elements.type.value=''}update()}
form.addEventListener('invalid',e=>{const d=e.target.closest('details');if(d)d.open=true},true)
function persist(){
 try{
  localStorage.setItem(key,JSON.stringify(box))
  localStorage.setItem(favKey,JSON.stringify([...saved]))
 }catch{storage=false}
}
function save(data){
 box=data
 only=false
 persist()
 render()
 dialog.close()
 location.hash='examples'
 $('examples').scrollIntoView()
}
form.onsubmit=e=>{e.preventDefault();save(values(form))}
$('clear').onclick=()=>{saved.clear();try{localStorage.removeItem(reviewKey)}catch{};reviewForm.reset();document.getElementById('brief').textContent='Request a review ↗︎';save({})}
$('menu').onclick=()=>$('menu').setAttribute('aria-expanded',$('nav').classList.toggle('open'))
$('nav').onclick=()=>{if($('nav').classList.contains('open'))$('menu').click()}
function duration(mode){return [365,90,3,7,3][modes.indexOf(mode)]}
form.elements.type.onchange=()=>{
 if(form.elements.type.value==='Condotel'){strategy.value=modes[4];form.elements.stay.value=3}
 else if(strategy.value===modes[4]&&form.elements.type.value){strategy.value=modes[0];form.elements.stay.value=365}
 update()
}
function node(tag,text,cls){
 const el=document.createElement(tag)
 if(text!=null)el.textContent=text
 if(cls)el.className=cls
 return el
}
function metric(label,value){
 const el=node('div')
 el.append(node('small',label),node('strong',value))
 return el
}
function imageFor(h){
 const el=node('div',null,'photo')
 if(!feed){
  const asset=['f0','80','f0','f0','f0','80','80','80'][h.id]
  const pos=[0,0,1,2,3,1,2,3][h.id]
  el.style.backgroundImage='url('+(asset?'homes-'+asset:'condotel')+'.webp)'
  if(asset){
   el.style.backgroundSize='202% auto'
   el.style.backgroundPosition=(pos%2?'100%':'0%')+' '+(pos<2?'15%':'85%')
  }
  el.append(node('small','AI illustration'))
 }else if(h.meta?.photoApproved===true&&/^photos\/[a-z0-9_-]+\.webp$/.test(h.meta.photo)){
  el.style.backgroundImage='url('+h.meta.photo+')'
  el.append(node('small','Listing photo'))
 }else el.append(node('small','Photo unavailable'))
 return el
}
function useText(h){
 if(h.review?.status==='restricted')return 'Restricted use'
 if(h.review?.minimumStay>+(box.stay||365))return 'Stay below minimum'
 return h.verified?'Reviewed use':'Use unverified'
}
function render(){
 const b={...defaults,...box}
 fill(quick,b)
 cashField.setCustomValidity('')
 if(b.capital)cashField.value=cash(+b.capital)
 $('nights').value=b.stay
 $('flags').replaceChildren()
 $('status').textContent=summary(b)+(storage?'':' · Changes only in this tab')
 const plan=$('plan')
 plan.replaceChildren()
 const desc=node('div')
 desc.append(node('small',b.strategy+' · '+b.stay+' nights'),node('h3',b.capital?cash(+b.capital)+' to invest':'Compare buying power'))
 desc.append(node('p',cash(+b.reserve)+' reserved · '+b.closing+'% closing costs · '+cash(+b.repairs)+' setup · '+b.rate+'% fixed for '+b.years+' years on loans'))
 desc.append(node('p',cash(+b.expenses)+'/mo expenses · '+(nightly(b)?cash(+b.night)+'/night · '+b.occupancy+'% occupancy · '+b.fees+'% fees':b.vacancy+'% vacancy')+' · Editable assumptions'))
 plan.append(desc)
 const buttons=node('div',null,'plans')
 for(const d of new Set([...presets,+b.down])){
  const option={...b,down:d}
  const btn=node('button')
  btn.append(node('small',planName(d)),node('strong',b.capital?cash(ceiling(option)):'Set cash'),node('small',b.capital?'price limit':'to compare'))
  btn.setAttribute('aria-pressed',d===+b.down)
  btn.onclick=()=>{if(!b.capital)return openBox(option);box.down=d;persist();render()}
  buttons.append(btn)
 }
 plan.append(buttons)
 if(!b.capital)plan.querySelectorAll('button').forEach(el=>el.lastChild.textContent='to compare')
 $('savedOnly').textContent=only?'Show all homes':'Saved homes ('+saved.size+')'
 const list=$('list')
 list.replaceChildren()
 $('brief').textContent='Request a review ↗︎'
 
 for(const el of $('channels').children)el.setAttribute('aria-pressed',!only&&el.dataset.source===(b.channel||''))
 $('guide').textContent=only?'Your saved homes across all sources.':b.channel==='sale'?'The list price sets your budget test. Long-term rent is estimated.':b.channel==='rental'?'These homes are advertised for rent. The estimated value is for planning only. Owner interest is unknown.':'For sale uses list price. Rental leads use estimated value and may have no seller interest.'
 const result=compare(b).filter(h=>only?saved.has(h.id):selected(h,b)&&(!b.verify||(h.verified&&h.review.minimumStay<=+b.stay))&&((h.type==='Condotel')===(b.strategy===modes[4])))
 if(only)$('status').textContent='All saved homes · '+result.length
 if(!result.length)list.append(node('p',b.verify?'No documented matches for this strategy. Change Use verification to include unverified homes.':only?'No saved homes.':'No properties for this source and strategy. Try another filter.','empty'))
 for(const h of result){
  const item=node('article',null,'home')
  const photo=imageFor(h)
  photo.append(node('span',(feed?'':'Sample · ')+channelName(h),'kind '+(isSale(h)?'sale':'rental')))
  const star=node('button',saved.has(h.id)?'♥':'♡','favorite')
  star.setAttribute('aria-label','Save '+h.city+' '+h.type)
  star.setAttribute('aria-pressed',saved.has(h.id))
  star.onclick=()=>{if(saved.has(h.id))saved.delete(h.id);else saved.add(h.id);persist();render()}
  photo.append(star)
  const body=node('div',null,'body')
  body.append(node('small',h.type+' · '+h.beds+' bed · '+h.hoa),node('h3',h.city+', FL'))
  body.append(node('p',priceText(h)+(Number.isInteger(h.days)?' · '+h.days+' days listed':'')+(feed?'':' · '+h.condition)))
  body.append(node('small',rentText(h)))
  if(isSale(h)&&h.meta.rentLow&&h.meta.rentHigh)body.append(node('small','Rent range '+cash(h.meta.rentLow)+' to '+cash(h.meta.rentHigh)+'/mo'))
  if(h.meta?.hoaFee)body.append(node('small','Reported dues '+cash(h.meta.hoaFee)+'/mo · Check expense assumptions'))
  if(feed&&!isSale(h))body.append(node('small','Value range '+cash(h.low)+' to '+cash(h.high)))
  const metrics=node('div',null,'metrics')
  metrics.append(metric('Cash incl. reserve',cash(h.p.required)),metric('Cash flow / mo',cash(h.p.flow)),metric('Gross / mo',cash(h.p.gross)),metric('Cap rate',(1200*h.p.noi/h.price).toFixed(1)+'%'))
  body.append(metrics)
  const flags=[...h.reasons]
  if(h.p.flow<0&&!flags.includes('Below cash flow goal'))flags.push('Negative monthly cash flow')
  const status=node('div',flags.length?flags.join(' · '):'Fits financial filters',flags.length?'reason':'reason good')
  body.append(status)
  const details=node('details')
  details.append(node('summary',useText(h)+' · '+(h.review?.zone||'Zoning unknown')))
  details.append(node('p',(h.review?.jurisdiction||'Confirm city or county jurisdiction')+'. '+(h.review?.minimumStay?'Minimum '+h.review.minimumStay+' nights. ':'Minimum stay unknown. ')+(h.hoa==='No HOA'?'Check recorded deed restrictions.':'Check governing documents, amendments and rental caps.')))
  if(h.verified){
   const link=node('a','Review source · '+h.review.date)
   link.href=h.review.source
   link.target='_blank'
   link.rel='noopener noreferrer'
   details.append(link)
  }
  const check=node('a','Check restriction text ↗︎')
  check.href='#rules'
  details.append(check)
  const run=node('button','Run numbers ↗︎','outline')
  if((h.type==='Condotel')!==(b.strategy===modes[4])){
   run.textContent='Change strategy'
   run.onclick=()=>openBox({...b,type:h.type,strategy:h.type==='Condotel'?modes[4]:modes[0],stay:h.type==='Condotel'?3:365})
  }else run.onclick=()=>model(h)
  body.append(details,run)
  item.append(photo,body)
  list.append(item)
 }
}
$('savedOnly').onclick=()=>{only=!only;render()}
const reviewForm=$('review')
const reviewKey='ifn-review'
for(const area of ['Property sourcing & owner interest','Zoning & association review','Financing comparison','Title & closing coordination','Local property management']){
 const label=node('label')
 label.append(Object.assign(node('input'),{type:'checkbox',name:'needs',value:area}),area)
 $('needs').append(label)
}
$('brief').onclick=()=>{
 const b={...defaults,...box}
 const picks=compare(b).filter(h=>saved.has(h.id))
 const summary=$('reviewSummary')
 summary.replaceChildren(node('p',(b.market||'Florida')+' · '+b.strategy+' · '+planName(b.down)+(b.capital?' · '+cash(+b.capital)+' available':'')))
 for(const h of picks)summary.append(node('p',channelName(h)+' · '+h.city+' · '+h.type+' · '+priceText(h)+' · '+useText(h)))
 if(!picks.length)summary.append(node('p','Use the heart on a property to include it here.'))
 $('confirmation').textContent=''
 try{
  const data=JSON.parse(localStorage.getItem(reviewKey))
  if(data){reviewForm.elements.timeline.value=data.timeline;for(const el of reviewForm.querySelectorAll('input'))el.checked=data.needs.includes(el.value)}
 }catch{}
 $('share').checked=false
 $('shareLabel').hidden=!b.capital
 preview()
 reviewForm.parentElement.showModal()
 reviewForm.parentElement.scrollTop=0
}
$('exitReview').onclick=()=>reviewForm.parentElement.close()
function preview(){
 const b={...defaults,...box},data=new FormData(reviewForm)
 const lines=['Hello InvestFloridaNow,','','I’d like help reviewing my Florida investment criteria.','',
 'Timeline: '+data.get('timeline'),
 'Source: '+sourceNames[b.channel||''],
 'Market: '+(b.market||'Open to suggestions'),
 'Property: '+(b.type||'Any type')+' · '+(b.beds||'Any')+' bedrooms · '+(b.condition||'Any condition'),
 'Use: '+b.strategy+' · '+b.stay+' nights · '+(b.hoa||'Any association')+' · '+(b.verify||'Verify rental rules'),
 'Financing scenario: '+planName(b.down)]
 if(b.capital&&$('share').checked)lines.push('Available cash: '+cash(+b.capital))
 if(b.price)lines.push('Maximum price: '+cash(+b.price))
 if(b.goal!=='')lines.push('Monthly cash flow goal: '+cash(+b.goal))
 if(b.rent)lines.push('Minimum monthly gross: '+cash(+b.rent))
 lines.push('Support: '+(data.getAll('needs').join(', ')||'General review'))
 const picks=compare(b).filter(h=>saved.has(h.id))
 if(picks.length)lines.push('',feed?'RentCast snapshot '+feed.date:'Fictional examples I liked, for reference only:')
 for(const h of picks)lines.push('#'+(h.meta?.ref||h.id+1)+' '+channelName(h)+' · '+h.city+' '+h.type+' · '+h.beds+' bed · '+priceText(h))
 lines.push('','Please reply to this email to discuss next steps.')
 $('preview').textContent=lines.join('\n')
}
reviewForm.oninput=preview
$('store').onclick=()=>{
 const data=new FormData(reviewForm)
 try{
  localStorage.setItem(reviewKey,JSON.stringify({timeline:data.get('timeline'),needs:data.getAll('needs')}))
  $('confirmation').textContent='Saved on this device. Nothing was sent.'
 }catch{$('confirmation').textContent='Browser storage unavailable. Nothing was sent.'}
}
reviewForm.onsubmit=e=>{
 e.preventDefault()
 preview()
 $('confirmation').textContent='Send from your email app to finish. If it did not open, use Preview request and email info.ifnus@gmail.com directly.'
 location.href='mailto:info.ifnus@gmail.com?subject='+encodeURIComponent('Florida investment review | '+(box.market||'All markets'))+'&body='+encodeURIComponent($('preview').textContent)
}
const calc=$('model')
let current
for(const field of [['price','Assumed price ($)',1,999999999],['rent','Monthly rent ($)'],['night','Nightly rate ($)'],['occupancy','Occupancy (%)',0,100],['fees','Operator fees (%)',0,100],['furnished','Furnished rent ($/mo)'],...params,['capital','Cash available ($)',1,999999999,true],['target','Target cap rate (%)',0.01,100]])input(calc.querySelector('.inputs'),...field)
function model(h){
 current=h
 fill(calc,{...box,price:h.price,rent:h.rent,target:6})
 $('scenario').textContent=h.city+' · '+h.type+' · '+(box.strategy||modes[0])+' · '+(feed?'':'Fictional example · ')+channelName(h)+' · '+priceText(h)+' · '+rentText(h)
 calculate()
 calc.parentElement.showModal()
 calc.parentElement.scrollTop=0
}
function calculate(){
 const out=$('estimate'), choices=$('choices')
 const b={...defaults,...values(calc),strategy:box.strategy||modes[0]}
 controls(calc,b)
 calc.elements.rent.parentElement.hidden=b.strategy!==modes[0]
 choices.replaceChildren()
 out.replaceChildren()
 if(!calc.checkValidity()){out.textContent='Check the assumptions above.';return}
 const p=project(b,+b.price,+b.rent)
 choices.append(node('strong','Compare financing'),node('p','Select a scenario to update the breakdown. These are examples, not lender quotes.'))
 for(const d of new Set([...presets,+b.down])){
  const v=project(b,+b.price,+b.rent,d)
  const btn=node('button')
  btn.type='button'
  btn.append(node('strong',planName(d)),node('span',cash(v.required)+' needed'),node('span',cash(v.flow)+'/mo'))
  if(b.capital)btn.append(node('small',cash(Math.abs(v.gap))+(v.gap>0?' short':' left')))
  btn.setAttribute('aria-pressed',d===+b.down)
  btn.onclick=()=>{calc.elements.down.value=d;calculate();$('choices').scrollIntoView({block:'nearest'})}
  choices.append(btn)
 }
 const rows=[['Down payment',cash(p.deposit)],['Loan amount',cash(p.loan)],['Closing costs',cash(p.closing)],['Setup & repairs',cash(+b.repairs)],['Reserve held',cash(+b.reserve)],['Total cash needed',cash(p.required)],['Monthly principal & interest',cash(p.payment)],['Annual net operating income',cash(p.noi*12)],['Monthly cash flow before tax',cash(p.flow)],['Cap rate',(p.noi*1200/b.price).toFixed(2)+'%'],['Cash-on-cash excl. reserves',(p.flow*1200/p.upfront).toFixed(2)+'%'],['NOI / debt service',p.payment?(p.noi/p.payment).toFixed(2)+'×':'No loan'],['Price at target cap rate',p.noi>0?cash(1200*p.noi/b.target):'No positive price']]
 for(const [label,text] of rows){
  const row=node('div',label,'row')
  row.append(node('strong',text))
  out.append(row)
 }
 const fits=presets.filter(d=>!b.capital||project(b,+b.price,+b.rent,d).gap<=0)
 const positive=fits.filter(d=>project(b,+b.price,+b.rent,d).flow>=0)
 out.append(node('p',!b.capital?'Enter available cash to check each financing option.':!fits.length?'None of the preset options fits. Try a lower price or a different property.':positive.length?'Within budget with nonnegative monthly cash flow: '+positive.map(planName).join(', ')+'.':'A preset fits your cash budget, but all affordable presets have negative monthly cash flow.'))
 if(current.type==='Condotel')out.append(node('p','Verify project eligibility and operator fees before relying on any loan scenario.'))
}
calc.oninput=calculate
calc.onsubmit=e=>e.preventDefault()
$('dismiss').onclick=()=>calc.parentElement.close()
$('erase').onclick=()=>{$('doc').value='';$('flags').replaceChildren()}
$('scan').onclick=()=>{
 if(!$('nights').reportValidity())return
 const out=$('flags')
 out.replaceChildren()
 const patterns=[
 ['Possible prohibition',/prohibit|forbid|may not|shall not|no (?:short.term |vacation )?(?:rent|leas)|not (?:allowed|permitted)/i],
 ['Lease duration',/minimum|at least|no less|shorter than|fewer than|less than|duration|consecutive/i],
 ['Frequency or cap',/per (?:calendar |rolling )?(?:year|month)|times? (?:in|within)|rental cap|percent|%|quota|once (?:every|in)|maximum/i],
 ['Waiting period',/waiting|after (?:purchas|clos|acqui)|ownership|taking title|first year/i],
 ['Approval or license',/approv|consent|permit|licen[cs]|registr|screening|application/i],
 ['Exception or other rule',/exempt|except|grandfather|amendment|transient|hotel|airbnb|vrbo|subleas/i]]
 const excerpt=$('doc').value
 let count=0
 for(const line of excerpt.split(/[.!?;\n]+/).map(x=>x.trim())){
  const tags=patterns.filter(([,pattern])=>pattern.test(line)).map(([label])=>label)
  if(!tags.length||!/rent|leas|tenan|occup|stay|lodging|guest|vacation|hotel|transient|vrbo|airbnb|title|ownership|permit/i.test(line))continue
  const minimum=line.match(/(?:minimum(?:\s+(?:lease|rental|stay|of|period|term|duration|is|shall|be))*(?:\s*:)?|at least|not less than|no less than)\s+(\d+)\s*(days?|nights?|weeks?)\b/i)
  if(minimum&&+minimum[1]*(/week/i.test(minimum[2])?7:1)>+$('nights').value)tags.unshift('Possible stay conflict')
  const card=node('article')
  card.append(node('strong',tags.join(' · ')),node('p',line))
  out.append(card)
  if(++count>=30)break
 }
 out.prepend(node('p',count?'Review these excerpts in context. Showing up to 30.':'No relevant phrases detected. Permission remains unverified.'))
}
render()
if(location.hash==='#builder')openBox(box)
