import {domain, accrue, dayKey, IDLE_SECONDS} from './core.js'

const {local, session} = chrome.storage
chrome.idle.setDetectionInterval(IDLE_SECONDS)
const setup = async () => {
  if (!await chrome.alarms.get('checkpoint'))
    await chrome.alarms.create('checkpoint',{periodInMinutes:0.5})
}
async function sample(command) {
  const at = Date.now()
  const [{last, paused=false, since=at}, {token}, state, win] = await Promise.all([
    local.get(['last','paused','since']), session.get('token'),
    chrome.idle.queryState(IDLE_SECONDS),
    chrome.windows.getLastFocused({populate:true}).catch(()=>null)
  ])
  const id = token || crypto.randomUUID()
  if (!token) await session.set({token:id})
  const stop = command === 'toggle' ? !paused : paused
  const site = !stop && win?.focused && state !== 'locked'
    ? domain(win.tabs?.find(tab=>tab.active)) : null
  const current = {site, idle:state==='idle', at, token:id}
  let days = {}
  if (command === 'clear') await local.clear()
  else if (last?.token === id && last.site && at > last.at && at-last.at <= 90000) {
    days = await local.get([dayKey(new Date(last.at)), dayKey(new Date(at))])
    accrue(days,last,at)
  }
  await local.set({...days, last:current, paused:stop, since:command==='clear'?at:since})
  if (command) {
    const {last, paused, since, ...history} = await local.get(null)
    return {paused,since,days:history}
  }
}

// Serialize concurrent tab, window and idle transitions across worker wake-ups.
let queue = setup().catch(console.error)
function run(command) {
  const result = queue.then(()=>sample(command))
  queue = result.catch(console.error)
  return result
}
const tick = () => { run() }
for (const event of [chrome.runtime.onInstalled, chrome.runtime.onStartup,
  chrome.tabs.onActivated, chrome.tabs.onRemoved, chrome.tabs.onReplaced,
  chrome.windows.onFocusChanged, chrome.windows.onRemoved,
  chrome.idle.onStateChanged, chrome.alarms.onAlarm]) event.addListener(tick)
chrome.tabs.onUpdated.addListener((id, change, tab)=>{
  if (tab.active && change.url) tick()
})
chrome.runtime.onMessage.addListener((cmd,sender,reply)=>{
  if (sender.id !== chrome.runtime.id || !['read','toggle','clear'].includes(cmd)) return
  run(cmd).then(reply,()=>reply(null))
  return true
})
chrome.action.onClicked.addListener(async ()=>{
  const url = chrome.runtime.getURL('index.html')
  const [tab] = await chrome.tabs.query({url})
  if (!tab) return chrome.tabs.create({url})
  await chrome.tabs.update(tab.id,{active:true})
  await chrome.windows.update(tab.windowId,{focused:true})
})
