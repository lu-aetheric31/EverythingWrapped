import {dayKey,range,summarize} from './core.js'
const $ = id => document.getElementById(id)
const put = (id,value) => $(id).textContent = value
const make = (tag,value='') => {
  const el = document.createElement(tag)
  el.textContent = value
  return el
}
const date = key => new Date(key+'T12:00').toLocaleDateString(undefined,{dateStyle:'medium'})
function time(ms) {
  if (ms<1000) return ms ? '<1s' : '0m'
  if (ms<60000) return Math.floor(ms/1000)+'s'
  const minutes = Math.floor(ms/60000)
  return (minutes>=60 ? Math.floor(minutes/60)+'h ' : '')+minutes%60+'m'
}
let data, stats, expanded=false, slides, index
async function refresh(command='read') {
  const result = await chrome.runtime.sendMessage(command).catch(()=>null)
  if (!result) return put('notice','Could not read tracking data. Reload this page to try again.')
  data=result
  render()
}
function render() {
  if (!data) return
  const mode=$('period').value
  $('custom').hidden=mode!=='custom'
  if (mode!=='custom') [ $('from').value, $('to').value ]=range(mode)
  const start=$('from').value, end=$('to').value
  const invalid=!start || !end || start>end || end>dayKey(new Date())
  put('notice',invalid?'Choose a valid date range ending today or earlier.':data.paused?'Tracking is paused. Resume in tracking settings.':'')
  put('toggle',data.paused?'Resume tracking':'Pause tracking')
  put('privacy','Stored only on this device · Tracking history starts '+date(dayKey(new Date(data.since))))
  stats=summarize(invalid?{}:data.days,start,end)
  const {active,idle,sites}=stats, total=active+idle
  put('dates',invalid?'Select dates':start===end?date(start):date(start)+' – '+date(end))
  put('total',total?time(total):'No time yet')
  put('summary',total?'Total time across '+sites.length+(sites.length===1?' website':' websites'):
    invalid?'':end<dayKey(new Date())?'No browsing recorded for these dates.':'Browse a website, then come back for your story.')
  $('play').disabled=!total
  for (const key of ['active','idle']) put(key,time(stats[key]))
  $('portion').style.width=(total?100*active/total:0)+'%'
  $('portion').parentElement.style.background=total?'':'#39393e'
  list()
}
function list() {
  if (!stats) return
  const key=$('sort').value
  const rows=stats.sites.filter(s=>s[key]).sort((a,b)=>b[key]-a[key])
  $('sites').replaceChildren()
  if (!rows.length) $('sites').append(make('p','No '+key+' time recorded.'))
  rows.slice(0,expanded?rows.length:5).forEach((s,i)=>{
    const row=make('div'), label=make('span')
    row.className='line'
    label.append(make('i',String(i+1).padStart(2,'0')),s.name)
    label.title=s.name
    row.append(label,make('strong',time(s[key])))
    $('sites').append(row)
  })
  $('more').hidden=rows.length<=5
  put('more',expanded?'Show less':'Show all '+rows.length+' sites')
}
function play() {
  const {active,idle,sites,hours}=stats
  const top=sites[0], peak=hours.indexOf(Math.max(...hours))
  const percent=(a,b)=>Math.round(100*a/b)+'%'
  const hour=h=>(h%12||12)+(h%24<12?' am':' pm')
  slides=[
    [$('dates').textContent,time(active+idle),'Your time on the web, across '+sites.length+(sites.length===1?' site.':' sites.')],
    ['At the keyboard',time(active),percent(active,active+idle)+' of your web time was active. You spent '+time(idle)+' idle.']
  ]
  if (active) slides.push(
    ['Your number one',top.name,time(top.active)+' of active time. That’s '+percent(top.active,active)+' of all your active browsing.'],
    ['Your busiest hour',hour(peak)+' – '+hour(peak+1),time(hours[peak])+' of active browsing fell in this hour across the selected dates.']
  )
  const away=[...sites].sort((a,b)=>b.idle-a.idle)[0]
  if (idle) slides.push(['While you were away',away.name,'Your longest total idle time was here, at '+time(away.idle)+'.'])
  slides.push(['That’s a wrap',time(active)+' active',time(idle)+' idle · '+$('dates').textContent])
  index=0
  show()
  $('story').showModal()
}
function show() {
  const [caption,title,body]=slides[index]
  $('story').style.background=['#bba2ff','#d1ff58','#ff98be','#91d9ff','#ffbd87'][index%5]
  $('progress').replaceChildren(...slides.map((_,n)=>{
    const bar=make('i')
    if (n<=index) bar.className='seen'
    return bar
  }))
  const heading=make('h2',title)
  if (title.length>14) heading.className='long'
  const slide=$('slide')
  slide.replaceChildren(make('b',caption),heading,make('p',body))
  if (!index || index===slides.length-1) {
    const art=make('img')
    art.src='orbit.svg'
    art.alt=''
    slide.prepend(art)
  }
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    slide.animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:340,easing:'ease-out'})
  $('back').disabled=!index
  put('counter',index+1+' / '+slides.length)
  put('next',index===slides.length-1?'✓':'→')
  $('next').ariaLabel=index===slides.length-1?'Finish story':'Next slide'
}
$('play').onclick=play
$('next').onclick=()=>++index===slides.length?$('story').close():show()
$('back').onclick=()=>{ if(index>0){index--;show()} }
$('close').onclick=()=>$('story').close()
$('story').onkeydown=e=>{
  if (e.key==='ArrowRight') $('next').click()
  if (e.key==='ArrowLeft') $('back').click()
}
$('settings').onclick=()=>$('prefs').showModal()
$('toggle').onclick=()=>refresh('toggle')
$('clear').onclick=()=>{
  if (confirm('Permanently erase all recorded website times?')) refresh('clear')
}
$('more').onclick=()=>{expanded=!expanded;list()}
$('sort').onchange=list
for (const id of ['period','from','to']) $(id).onchange=()=>{expanded=false;render()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden) refresh()})
window.addEventListener('focus',()=>refresh())
refresh()
