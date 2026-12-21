const cash=n=>Math.round(n).toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})
const modes=['Long-term','Mid-term furnished','Short-term','Vacation rental','Condotel program']
const defaults={stay:365,capital:'',down:25,closing:3,reserve:10000,repairs:0,rate:6.5,years:30,expenses:850,vacancy:5,goal:'',strategy:modes[0],night:185,occupancy:60,fees:22,furnished:2600}
function nightly(b){return modes.indexOf(b.strategy)>=2}
function ceiling(b){
 return Math.max(0,Math.floor(((+b.capital-b.reserve-b.repairs)*100)/(+b.down + +b.closing)+1e-8))
}
function project(b,price,rent,down=+b.down){
 const deposit=price*down/100,loan=price-deposit,closing=price*b.closing/100
 const upfront=deposit+closing+ +b.repairs,required=upfront+ +b.reserve
 const r=b.rate/1200,n=b.years*12
 const payment=!loan?0:loan*(r?r/(1-(1+r)**-n):1/n)
 const gross=nightly(b)?b.night*365/12*b.occupancy/100:b.strategy===modes[1]?+b.furnished:+rent
 const noi=gross*(1-(nightly(b)?b.fees:b.vacancy)/100)-b.expenses
 const flow=noi-payment
 return {deposit,loan,closing,upfront,required,payment,gross,noi,flow,gap:required-b.capital}
}
function matchProperties(data,homes,feed=false){
 const b={...defaults,...data}
 return homes.map(([city,type,price,rent,beds,condition,low,high,days,meta={}],id)=>{
  const reasons=[],p=project(b,price,rent)
  const hoa=feed?(meta?.hoa||'Unknown'):['No HOA','HOA','HOA','Condo association','Unknown','HOA','No HOA','No HOA','Condo association'][id]
  const review=meta?.uses?.[b.strategy]
  const verified=hoa!=='Unknown'&&review?.status==='allowed'&&review.zone&&review.jurisdiction&&Number.isInteger(review.minimumStay)&&review.minimumStay>0&&Date.now()-Date.parse(review.date)>=0&&Date.now()-Date.parse(review.date)<90*86400000&&/^https:\/\//.test(review.source)&&review.associationChecked===true&&review.licensingChecked===true
  if((b.strategy===modes[4])!==(type==='Condotel'))reasons.push(type==='Condotel'?'Select condotel program':'Outside condotel program')
  if(b.hoa&&b.hoa!==hoa)reasons.push('Association mismatch')
  if(review?.minimumStay>+b.stay)reasons.push('Stay below minimum')
  if(b.market&&b.market!==city)reasons.push('Different market')
  if(b.type&&b.type!==type)reasons.push('Different type')
  if(b.price&&price>+b.price)reasons.push(cash(price-b.price)+' over price limit')
  if(p.gross<+b.rent)reasons.push('Below rent target')
  if(beds<+b.beds)reasons.push('Too few bedrooms')
  if(b.condition&&condition!==b.condition)reasons.push('Different condition')
  if(b.capital&&p.gap>0.001)reasons.push(cash(Math.ceil(p.gap-1e-6))+' more cash needed')
  if(b.goal!==''&&p.flow<+b.goal)reasons.push('Below cash flow goal')
  if(review?.status==='restricted')reasons.push('Use restricted')
  else if(b.verify&&!verified)reasons.push('Use unverified')
  return {hoa,city,type,price,rent,beds,condition,low,high,days,meta,id,p,reasons,verified,review}
 }).sort((a,c)=>a.reasons.length-c.reasons.length||(b.capital?c.p.flow-a.p.flow:0))
}

if(typeof module!=='undefined')module.exports={project,ceiling,matchProperties,modes,defaults}
