const $=s=>document.querySelector(s)
const start=$('#start'),end=$('#end'),place=$('#place')
const today=()=>new Date(Date.now()+10800000).toISOString().slice(0,10)
const plus=(date,n)=>new Date(Date.parse(date)+86400000*n).toISOString().slice(0,10)
function dates(){
 start.min=today()
 end.min=plus(start.value||today(),1)
}
start.value=plus(today(),1)
end.value=plus(today(),4)
dates()
const rub=n=>n.toLocaleString('ru-RU')+' ₽'
const form=$('#search'),menu=$('.mobile'),burger=$('#burger'),modal=$('dialog')
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&menu.open){menu.open=false;burger.focus()}
})
function go(){
 if(modal.open)modal.close()
 location.hash='search'
 form.scrollIntoView({block:'center'})
 start.focus({preventScroll:true})
}
document.addEventListener('click',e=>{
 if(!burger.contains(e.target))menu.open=false
 if(e.target.closest('a[href="#search"]')){e.preventDefault();go()}
 const button=e.target.closest('[data-place]')
 if(button){
  place.selectedIndex=+button.dataset.place
  clearTrip()
  go()
 }
})

const filters=$('#filters')
const cars=Array.from(document.querySelectorAll('#cars article'))
const empty=document.createElement('div')
empty.className='empty'
empty.innerHTML='Для получения по адресу выберите кроссовер или бизнес-класс.<br><button id="reset">Сбросить фильтр</button>'
$('#cars').append(empty)
const fmt=d=>d.split('-').reverse().join('.')
const duration=n=>n+' '+(n%10===1&&n%100!==11?'сутки':'суток')
const model=c=>c.querySelector('h3').textContent
const rate=c=>Number(c.dataset.price)
const eligible=c=>place.selectedIndex!==2||['Бизнес','Кроссоверы'].includes(c.dataset.type)
let days=3
function render(){
 dates()
 const filter=$('#filters :checked').value
 const validStart=start.value>=today()
 days=validStart&&end.value>start.value?(end.valueAsNumber-start.valueAsNumber)/86400000:0
 const msg=days?'':!validStart?'Укажите дату получения не раньше сегодняшнего дня.':'Выберите дату возврата позже даты получения.'
 $('#error').textContent=msg
 for(const field of [start,end])field.removeAttribute('aria-invalid')
 if(!days)(validStart?end:start).setAttribute('aria-invalid','true')
 const min=Math.min(...cars.filter(eligible).map(rate))
 $('#estimate').textContent=days?duration(days)+' · от '+rub(days*min)+' за весь срок':''
 $('#trip').textContent=days?place.value+' · '+fmt(start.value)+' — '+fmt(end.value)+' · '+duration(days):msg
 for(const car of cars){
  car.hidden=(filter!=='Все'&&filter!==car.dataset.type)||!eligible(car)
  const price=rate(car)
  car.querySelector('.price span').innerHTML=days?
   '<small>'+rub(price)+' × '+duration(days)+'</small><b>'+rub(price*days)+'</b>':rub(price)+' / сутки'
  const btn=car.querySelector('summary')
  btn.textContent=days?'Забронировать':'Выбрать даты'
  btn.setAttribute('aria-label',btn.textContent+' · '+model(car))
 }
 empty.hidden=cars.some(c=>!c.hidden)
}
function clearTrip(){render()}
filters.onchange=render
form.oninput=e=>{
 if(e.target===start&&start.value&&end.value<=start.value)end.value=plus(start.value,days||1)
 render()
}
form.onchange=render
form.onsubmit=e=>{
 e.preventDefault()
 $('#filters input').checked=true
 render()
 if(!days)return $('[aria-invalid]').focus()
 $('#fleet').focus({preventScroll:true})
 $('#fleet').scrollIntoView()
}
$('#reset').onclick=()=>{const all=$('#filters input');all.click();all.focus()}
const key='riva-rent-demo-v1'
let saved=[]
try{
 const data=JSON.parse(localStorage.getItem(key))
 if(Array.isArray(data))saved=data.filter(x=>x&&cars[x.car]&&typeof x.text==='string')
}catch{}
function showSaved(){
 const box=$('#saved')
 box.hidden=!saved.length
 box.innerHTML='<h3>Мои демо-брони</h3>'
 saved.forEach((item,i)=>{
  const row=document.createElement('div')
  const description=document.createElement('p')
  description.textContent=model(cars[item.car])+' · '+item.text
  const cancel=document.createElement('button')
  cancel.textContent='Отменить демо-бронь'
  cancel.onclick=()=>{saved.splice(i,1);persist()}
  row.append(description,cancel)
  box.append(row)
 })
}
function persist(){
 showSaved()
 try{localStorage.setItem(key,JSON.stringify(saved));return true}catch{return false}
}
showSaved()
$('#cars').onclick=e=>{
 const btn=e.target.closest('[data-car]')
 if(!btn||!modal.showModal)return
 e.preventDefault()
 render()
 if(!days)return go()
 const car=btn.closest('article')
 const price=rate(car)
 const total=rub(days*price)
 const period=fmt(start.value)+' — '+fmt(end.value)
 const text=place.value+' · '+period+' · '+duration(days)+' · '+total
 const item={car:cars.indexOf(car),text}
 const info=$('#info')
 info.innerHTML='<small>Демонстрационное бронирование</small>'+car.querySelector('img').outerHTML+
 '<h2 id="model">'+model(car)+'</h2>'+car.querySelector('.spec').outerHTML+
 '<p>'+place.value+'<br>'+period+'</p><div class="bill">'+rub(price)+' × '+duration(days)+'<strong>Итого '+total+'</strong></div>'+
 car.querySelector('.more p').outerHTML+
 '<p>Пробная бронь останется в этом браузере. Без оплаты и отправки заявки.</p><button class="btn" id="confirm">Подтвердить демо-бронь</button>'
 const edit=$('dialog a')
 edit.hidden=false
 edit.textContent='Изменить даты'
 $('#confirm').onclick=()=>{
  if(!saved.some(x=>x.car===item.car&&x.text===text))saved.push(item)
  const stored=persist()
  info.innerHTML='<h2 id="model" tabindex="-1">Демо-бронь оформлена</h2><p>'+model(car)+'</p><div class="bill">'+text+'</div><p>'+(stored?'Сохранено в этом браузере.':'Сохранено до перезагрузки страницы.')+' Реальная заявка не отправлена.</p><button class="btn" id="view">Мои демо-брони</button>'
  edit.hidden=true
  $('#view').onclick=()=>{modal.close();$('#saved').scrollIntoView({block:'center'})}
  $('#model').focus()
 }
 modal.showModal()
 modal.scrollTop=0
}
$('.close').onclick=()=>modal.close()
render()
form.noValidate=true
$('.fallback').hidden=true
$('form button').hidden=false
