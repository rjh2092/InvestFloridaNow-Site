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
const cash=n=>Math.round(n).toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})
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
]
if(feed){
 $("resultsTitle").textContent="Rental market snapshot"
 $("source").textContent="RentCast · Retrieved "+feed.date+". Asking rents and estimated values for rental listings. No sale or owner interest implied. Budget uses the AVM point estimate. Expenses and loan terms are editable assumptions."
 document.querySelector("#fields label:last-child").hidden=true
 form.elements.condition.disabled=true
}
for(const f of [quick,form]){
 for(const [key,index,label] of [['market',0,'All markets'],['type',1,'All types']]){
  f.elements[key].add(new Option(label,''))
  for(const val of new Set(homes.map(h=>h[index]))) f.elements[key].add(new Option(val,val))
 }
}
for(const n of [200,250,300,350,400,450,500,600,750,1000]) quick.elements.price.add(new Option(cash(n*1000),n*1000))
const values=f=>Object.fromEntries(new FormData(f))
const key='ifn-box-v1'
let box={},storage=true
try{box=JSON.parse(localStorage.getItem(key))||{}}catch{storage=false}
function fill(f,data){
 for(const el of f.elements) if(el.name) el.value=data[el.name]||''
}
function compare(b){
 return homes.map(([city,type,price,rent,beds,condition,low,high,days])=>{
  const reasons=[]
  if(b.market && b.market!==city) reasons.push('Different market')
  if(b.type && b.type!==type) reasons.push('Different type')
  if(b.price && price>+b.price) reasons.push(cash(price-b.price)+' over budget')
  if(rent<+b.rent) reasons.push(cash(b.rent-rent)+' below rent target')
  if(beds<+b.beds) reasons.push('Too few bedrooms')
  if(!feed && b.condition && condition!==b.condition) reasons.push('Different condition')
  return {city,type,price,rent,beds,condition,low,high,days,reasons}
 }).sort((a,b)=>a.reasons.length-b.reasons.length)
}
const summary=b=>compare(b).filter(h=>!h.reasons.length).length+' of '+homes.length+(feed?' rentals fit':' samples fit')
function render(){
 const price=quick.elements.price
 if(+box.price && !Array.from(price.options).some(o=>o.value===box.price))price.add(new Option(cash(+box.price),box.price))
 fill(quick,box)
 const active=Object.values(box).some(Boolean)
 $('status').textContent=active?summary(box):'All '+homes.length+(feed?' rentals':' examples')
 $('list').replaceChildren()
 for(const h of compare(box)){
  const item=document.createElement('div')
  item.className='home'
  item.innerHTML='<div><strong>'+h.city+'</strong><small>'+h.type+' · '+h.beds+' beds</small><small>'+h.condition+'</small></div><div>'+cash(h.price)+'<small>'+cash(h.rent)+'/mo rent</small><button>Run numbers ↗</button></div><div></div>'
  if(feed){
   item.firstChild.lastChild.textContent=h.days+" days listed"
   item.children[1].firstChild.textContent="AVM "+cash(h.price)
   item.children[1].querySelector("small").textContent=cash(h.low)+" to "+cash(h.high)+" · Asked "+cash(h.rent)+"/mo"
  }
  item.querySelector('button').onclick=()=>model(h)
  const result=item.lastChild
  if(h.reasons.length) result.textContent=h.reasons.join(' · ')
  else if(active){result.className='match';result.textContent='Fits criteria'}
  else result.textContent=(1200*h.rent/h.price).toFixed(1)+'% gross yield'
  $('list').append(item)
 }
}
function update(){ $('count').textContent=summary(values(form)) }
function openBox(data){
 fill(form,data)
 update()
 dialog.showModal()
}
quick.onsubmit=e=>{e.preventDefault();openBox({...box,...values(quick)})}
$('edit').onclick=$('mine').onclick=()=>openBox(box)
$('close').onclick=()=>dialog.close()
form.oninput=update
function save(data){
 box=data
 try{if(Object.keys(box).length)localStorage.setItem(key,JSON.stringify(box));else localStorage.removeItem(key)}catch{storage=false}
 render()
 if(!storage)$('status').textContent+=' · Changes only in this tab'
 dialog.close()
 location.hash='examples'
 $('examples').scrollIntoView()
}
form.onsubmit=e=>{e.preventDefault();save(values(form))}
$('clear').onclick=()=>save({})
$('download').onclick=()=>{
 if(!form.reportValidity())return
 const lines=['InvestFloridaNow | Rental property buy box','']
 for(const el of form.elements)if(el.name&&!el.disabled)lines.push(el.labels[0].firstChild.textContent+': '+(el.value||'Any'))
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain'}))
 link.download='Florida-buy-box.txt'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}
$('menu').onclick=()=>$('menu').setAttribute('aria-expanded',$('nav').classList.toggle('open'))
$('nav').onclick=()=>{if($('nav').classList.contains('open'))$('menu').click()}
render()
if(location.hash==='#builder')openBox(box)

const calc=$('model')
function model(h){
 calc.reset()
 calc.elements.price.value=h.price
 calc.elements.rent.value=h.rent
 $('scenario').textContent=h.city+' · '+h.type+(feed?' · RentCast AVM '+cash(h.price)+' · Asking rent '+cash(h.rent):' · Fictional example')
 calculate()
 calc.parentElement.showModal()
}
function calculate(){
 const out=$('estimate')
 if(!calc.checkValidity()){out.textContent='Check the assumptions above.';return}
 const {price,rent,vacancy,expenses,down,rate,target}=values(calc)
 const noi=rent*(1-vacancy/100)-expenses
 const r=rate/1200
 const payment=price*(1-down/100)*(r?r/(1-(1+r)**-360):1/360)
 out.replaceChildren()
 for(const [label,val] of [['Annual net operating income',cash(noi*12)],['Cap rate',(1200*noi/price).toFixed(2)+'%'],['Monthly principal & interest',cash(payment)],['Monthly cash flow before tax',cash(noi-payment)],['Price at target cap rate',noi>0?cash(1200*noi/target):'No positive price']]){
  const line=document.createElement('div')
  line.className='row'
  line.append(label,document.createElement('strong'))
  line.lastChild.textContent=val
  out.append(line)
 }
}
calc.oninput=calculate
calc.onsubmit=e=>e.preventDefault()
$('dismiss').onclick=()=>calc.parentElement.close()
for(const [name,label,value,min,max] of [
 ['price','Assumed price ($)',315000,1,999999999],['rent','Monthly rent ($)',2350,0,9999999],
 ['vacancy','Vacancy (%)',5,0,100],['expenses','Monthly expenses ($)',850,0,9999999],
 ['down','Down payment (%)',25,0,100],['rate','Loan rate (%)',6.5,0,100],['target','Target cap rate (%)',6,0.01,100]
]){
 const el=document.createElement('label')
 el.textContent=label
 el.append(Object.assign(document.createElement('input'),{type:'number',required:true,name,defaultValue:value,min,max,step:'0.01'}))
 calc.querySelector('.inputs').append(el)
}
