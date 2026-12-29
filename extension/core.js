export const IDLE_SECONDS = 120
const pad = n => String(n).padStart(2, '0')
export const dayKey = d => [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')

export function domain(tab) {
  if (!tab || tab.incognito || !/^https?:\/\//i.test(tab.url)) return null
  try { return new URL(tab.url).hostname.replace(/^www\./, '') || null }
  catch { return null }
}

// Split foreground intervals at local hour and date boundaries.
export function accrue(days, previous, end) {
  if (!previous?.site || end - previous.at > 90000) return
  for (let t = previous.at; t < end;) {
    const date = new Date(t)
    const next = Math.min(end, t + 3600000 - (date.getMinutes()*60000 + date.getSeconds()*1000 + date.getMilliseconds()))
    const day = days[dayKey(date)] ??= {sites:{}, hours:{}}
    for (const [group,key] of [[day.sites,'@'+previous.site],[day.hours,date.getHours()]]) {
      const pair = group[key] ??= [0,0]
      pair[previous.idle ? 1 : 0] += next-t
    }
    t = next
  }
}

export function range(mode, now = new Date()) {
  const end = new Date(now)
  const start = new Date(now)
  start.setHours(0,0,0,0)
  if (mode === 'yesterday') {
    start.setDate(start.getDate()-1)
    end.setDate(end.getDate()-1)
  } else if (mode.startsWith('prev')) {
    start.setDate(1)
    if (mode === 'prevYear') start.setMonth(0)
    end.setTime(start-1)
    start.setMonth(start.getMonth()-(mode === 'prevYear' ? 12 : 1))
  } else start.setDate(start.getDate()-Number(mode)+1)
  return [dayKey(start), dayKey(end)]
}

export function summarize(days, from, to) {
  const sites = new Map(), hours = Array(24).fill(0)
  let active = 0, idle = 0
  for (const [date,day] of Object.entries(days)) {
    if (date < from || date > to) continue
    for (const [key,[a,i]] of Object.entries(day.sites)) {
      const name = key.slice(1)
      const row = sites.get(name) ?? {name, active:0, idle:0}
      row.active += a
      row.idle += i
      active += a
      idle += i
      sites.set(name,row)
    }
    for (const [hour,[a]] of Object.entries(day.hours)) hours[hour] += a
  }
  return {active,idle,hours,sites:[...sites.values()].sort((a,b)=> b.active-a.active || b.idle-a.idle)}
}
