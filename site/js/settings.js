// SETTINGS: the choices of the player, kept for the next visit. The rows are in index.html: data-set is the name, the value of each button is the choice.
export const opt = { music: 'on', memes: 'on', graphics: 'auto', steer: 'thumb', lock: '22', buzz: 'on' }
const box = document.querySelector('#set'); if (!navigator.vibrate) box.querySelector('[data-set=buzz]').remove()          // iPhones cannot vibrate from a page
const rows = [...box.querySelectorAll('[data-set]')]
const choices = (row) => [...row.querySelectorAll('button')]
for (const row of rows) try { const v = localStorage.getItem(row.dataset.set); if (choices(row).some((b) => b.value === v)) opt[row.dataset.set] = v } catch { /* private window: start values */ }

export function show() {
  for (const row of rows) for (const b of choices(row)) b.setAttribute('aria-pressed', String(opt[row.dataset.set] === b.value))
  document.body.classList.toggle('tilt', opt.steer === 'tilt')
}
export const note = (text) => { box.querySelector('#setNote').textContent = text }
// changed(name): the game does what the new choice needs
export function settings(changed) {
  const set = (name, value) => { opt[name] = value; try { localStorage.setItem(name, value) } catch { /* not kept */ } note(''); show(); changed(name) }
  for (const row of rows) row.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && opt[row.dataset.set] !== b.value) set(row.dataset.set, b.value) })
  document.querySelector('#settings').addEventListener('click', () => { note(''); box.showModal() })
  box.querySelector('#setDone').addEventListener('click', () => box.close())
  show(); return set
}
export const buzz = (pattern) => { if (opt.buzz === 'on') navigator.vibrate?.(pattern) }
