import flightStyle from './godFlight.css?inline'

export type FlightEvents = Record<'exit' | 'land' | 'map' | 'shoot' | 'help', () => void>

const compass = ['北', '东北', '东', '东南', '南', '西南', '西', '西北']
const icons = {
  help: '<path d="M2 4h5q5 0 5 3 0-3 5-3h5v15h-5q-5 0-5 2 0-2-5-2H2ZM12 7v14"/>',
  map: '<path d="M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16"/>',
  shoot: '<path d="M3 6.5h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
  land: '<path d="M12 3v13m-6-6 6 6 6-6M3 17v4h18v-4"/>',
  exit: '<path d="M10 4H4v16h6M9 12h12m-5-5 5 5-5 5"/>'
}

export function flightHud(events: FlightEvents, change: (dir: number) => void,
  select: (speed: number) => void, presets: number[]) {
  // The offline viewer embeds the entry script directly. Keep these styles
  // attached to that script even when no extracted CSS file is available.
  const style = document.createElement('style')
  style.textContent = flightStyle
  document.head.append(style)
  const root = document.createElement('section')
  root.id = 'godFlight'
  root.setAttribute('aria-label', '上帝飞行')
  root.hidden = true
  const actions = [
    ['map', '地图', 'M', '打开地图，选择俯瞰目标'],
    ['shoot', '拍照', 'P', '保存当前画面'],
    ['land', '安全降落', 'Enter', '在附近安全位置降落'],
    ['exit', '退出', 'V', '退出飞行，返回起点']
  ] as const
  root.innerHTML = `
    <div class="gf-top">
      <div class="gf-panel gf-instruments">
        <div class="gf-compass">
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <circle cx="20" cy="20" r="18" stroke-dasharray="1 3.71"/>
            <path d="M20 7 29 31 20 26 11 31Z"/>
          </svg>
        </div>
        <div class="gf-info">
          <div class="gf-line"><strong>上帝飞行</strong><span class="gf-state"></span><span class="gf-direction"></span></div>
          <div class="gf-coords"></div>
        </div>
        <div class="gf-reading">高度<br><b class="gf-height"></b> m</div>
        <div class="gf-reading">速度<br><b class="gf-speed"></b> m/s</div>
      </div>
      <div class="gf-actions">${actions.map(([key, label, shortcut, title]) =>
        `<button data-gf="${key}" type="button" title="${title}（${shortcut}）"><svg viewBox="0 0 24 24" aria-hidden="true">${icons[key]}</svg>${label}<kbd>${shortcut}</kbd></button>`
      ).join('')}</div>
      <div class="gf-target" hidden></div>
    </div>
    <div class="gf-dock">
      <button class="gf-panel gf-help" data-gf="help" title="飞行指南 (H)"><svg viewBox="0 0 24 24" aria-hidden="true">${icons.help}</svg>指南 <kbd>H</kbd></button>
      <div class="gf-panel gf-rates" role="group" aria-label="飞行速度">
        ${['精检','巡飞','跨区'].map((label, i) =>
          `<button type="button" data-rate="${presets[i]}" title="${label} · ${presets[i]} m/s">${label}</button>`
        ).join('')}
        <div class="gf-adjust">
          <button type="button" aria-label="降低速度">−</button>
          <span><b class="gf-setting"></b> m/s</span>
          <button type="button" aria-label="提高速度">+</button>
        </div>
      </div>
    </div>
    <div class="gf-touch" role="group" aria-label="按住飞行">
      ${['W','A','S','D','E','Q'].map((key, i) =>
        `<button type="button" data-hold="Key${key}" aria-label="${['前进','向左','后退','向右','升高','降低'][i]}">${['↑','←','↓','→','升','降'][i]}</button>`
      ).join('')}
    </div>
    <footer><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a> · ODbL</footer>`
  document.body.append(root)
  const find = (selector: string) => root.querySelector<HTMLElement>(selector)!
  for (const [key] of actions) find(`[data-gf="${key}"]`).onclick = events[key]
  find('[data-gf="help"]').onclick = events.help
  const rates = root.querySelectorAll<HTMLButtonElement>('[data-rate]')
  for (const button of rates) button.onclick = () => select(Number(button.dataset.rate))
  const [minus, plus] = root.querySelectorAll<HTMLButtonElement>('.gf-adjust button')
  minus.onclick = () => change(-1)
  plus.onclick = () => change(1)
  const touch = root.querySelectorAll<HTMLButtonElement>('[data-hold]')
  const pressed = new Map<string, number>()
  for (const button of touch) {
    const key = button.dataset.hold!
    button.onpointerdown = e => {
      if (pressed.has(key)) return
      button.setPointerCapture(e.pointerId)
      pressed.set(key, e.pointerId)
      button.classList.add('gf-held')
    }
    button.onpointerup = button.onpointercancel = button.onlostpointercapture = (e: PointerEvent) => {
      if (pressed.get(key) !== e.pointerId) return
      pressed.delete(key)
      button.classList.remove('gf-held')
    }
  }
  function release() {
    for (const button of touch) {
      const id = pressed.get(button.dataset.hold!)
      if (id !== undefined && button.hasPointerCapture(id)) button.releasePointerCapture(id)
      button.classList.remove('gf-held')
    }
    pressed.clear()
  }
  const arrow = root.querySelector<SVGPathElement>('.gf-compass path')!
  const direction = find('.gf-direction'), coords = find('.gf-coords'), state = find('.gf-state')
  const altitude = find('.gf-height'), speed = find('.gf-speed'), settingValue = find('.gf-setting')
  const target = find('.gf-target')
  function setting(value: number, low: number, high: number) {
    settingValue.textContent = String(value)
    minus.disabled = value === low
    plus.disabled = value === high
    for (const button of rates) button.setAttribute('aria-pressed', String(Number(button.dataset.rate) === value))
  }
  function write(el: HTMLElement, value: string) {
    if (el.textContent !== value) el.textContent = value
  }
  function update(x: number, y: number, z: number, bearing: number, actual: number, status: string, name?: string) {
    const degrees = `rotate(${bearing} 20 20)`
    if (arrow.getAttribute('transform') !== degrees) arrow.setAttribute('transform', degrees)
    write(direction, compass[Math.round(bearing / 45) % 8] + ' ' + bearing + '°')
    write(coords, `X ${x.toFixed(1)}   Z ${z.toFixed(1)}`)
    write(state, status)
    write(altitude, y.toFixed(1))
    write(speed, actual.toFixed(actual > 0 && actual < 10 ? 1 : 0))
    if (target.hidden === !!name) target.hidden = !name
    write(target, name ? '目标 · ' + name : '')
  }
  return {root, update, setting, release, held: (code: string) => pressed.has(code)}
}
