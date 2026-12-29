import test from 'node:test'
import assert from 'node:assert/strict'
import {summarize} from '../extension/core.js'

function area() {
  let data={}
  return {
    async get(keys) {
      if(!keys) return structuredClone(data)
      return structuredClone(Object.fromEntries([keys].flat().filter(k=>k in data).map(k=>[k,data[k]])))
    },
    async set(update){Object.assign(data,structuredClone(update))},
    async clear(){data={}}
  }
}

test('worker tracks focus, idle, lock, pause, restart and erase',async t=>{
  let now=+new Date(2026,6,1,10), state='active', listener
  t.mock.method(Date,'now',()=>now)
  const event={addListener(){}}
  const tab={active:true,url:'https://one.org/private'}
  const win={focused:true,tabs:[tab]}
  globalThis.chrome={
    storage:{local:area(),session:area()},
    runtime:{id:'test',onInstalled:event,onStartup:event,onMessage:{addListener(fn){listener=fn}}},
    alarms:{get:async()=>null,create:async()=>{},onAlarm:event},
    tabs:{onActivated:event,onRemoved:event,onReplaced:event,onUpdated:event},
    windows:{getLastFocused:async()=>win,onFocusChanged:event,onRemoved:event},
    idle:{setDetectionInterval:n=>assert.equal(n,120),queryState:async()=>state,onStateChanged:event},
    action:{onClicked:event}
  }
  await import('../extension/worker.js')
  function step(seconds,cmd='read') {
    now+=seconds*1000
    return new Promise(resolve=>listener(cmd,{id:'test'},resolve))
  }
  await step(0)
  for(let i=0;i<3;i++) await step(30)
  state='idle'
  await step(30)
  state='active'
  tab.url='https://two.org'
  await step(45)
  win.focused=false
  await step(10)
  win.focused=true
  state='locked'
  await step(20)
  state='active'
  await step(30)
  await step(5,'toggle')
  await step(40,'toggle')
  await chrome.storage.session.clear()
  const result=await step(20)
  const stats=summarize(result.days,'2026','2027')
  assert.deepEqual(stats.sites,[{name:'one.org',active:120000,idle:45000},{name:'two.org',active:15000,idle:0}])
  assert.deepEqual((await step(3,'clear')).days,{})
})
