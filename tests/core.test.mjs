import test from 'node:test'
import assert from 'node:assert/strict'
import {accrue,domain,range,summarize} from '../extension/core.js'

test('store hostnames only and exclude private and internal tabs',()=>{
  assert.equal(domain({url:'https://www.example.org/a?q=b'}),'example.org')
  for(const tab of [null,{url:'chrome://settings'},{url:'file:///tmp/a'},{url:'https://example.org',incognito:true}])
    assert.equal(domain(tab),null)
})
test('split midnight and separate idle time',()=>{
  const days={}, at=+new Date(2026,11,29,23,59,45)
  accrue(days,{site:'one',at},at+30000)
  accrue(days,{site:'two',at:at+30000,idle:true},at+50000)
  accrue(days,{site:'two',at:at+50000},at+500000)
  const stats=summarize(days,'2026-12-30','2026-12-30')
  assert.equal(stats.active,15000)
  assert.equal(stats.idle,20000)
  assert.equal(stats.hours[0],15000)
  assert.equal(stats.sites[0].name,'one')
  assert.equal(days['2026-12-29'].hours[23][0],15000)
})
test('rolling windows and prior calendar periods',()=>{
  const now=new Date(2024,2,1)
  assert.deepEqual(range('7',now),['2024-02-24','2024-03-01'])
  assert.deepEqual(range('prevMonth',now),['2024-02-01','2024-02-29'])
  assert.deepEqual(range('prevYear',now),['2023-01-01','2023-12-31'])
  assert.deepEqual(range('1',now),['2024-03-01','2024-03-01'])
})
