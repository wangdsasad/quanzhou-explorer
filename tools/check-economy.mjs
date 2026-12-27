// The three marked tables in 经济规则.md are the source for design calculations.
import {readFileSync} from 'node:fs'

const rules = readFileSync(new URL('../经济规则.md', import.meta.url), 'utf8')
// Keep the original whole-unit rounding when converting to coins.
const coinsPerUnit = 10
const roundCoins = amount => Math.round(amount / coinsPerUnit) * coinsPerUnit
const lines = rules.split(/\r?\n/).map(line => line.trim())

function check(ok, message) {
  if (!ok) throw new Error(message)
}

function positive(text, label, integer = false) {
  const n = Number(text)
  check(/^\d+(?:\.\d+)?$/.test(text) && n > 0 && n <= Number.MAX_SAFE_INTEGER &&
    (!integer || Number.isSafeInteger(n)), label + (integer ? '须为正整数' : '须为正数'))
  return n
}

function table(name, columns) {
  const marker = '<!-- economy:' + name + ' -->'
  let i = lines.indexOf(marker)
  check(i >= 0 && i === lines.lastIndexOf(marker), '找不到唯一表格标记 ' + marker)
  while (lines[++i] === '') { /* optional blank lines */ }
  const rows = []
  while (lines[i]?.startsWith('|')) {
    const cells = lines[i].slice(1, -1).split('|').map(v => v.trim())
    check(lines[i].endsWith('|') && cells.length === columns && cells.every(Boolean),
      '经济规则.md 第 ' + (i + 1) + ' 行应有 ' + columns + ' 列')
    rows.push(cells)
    i++
  }
  check(rows.length >= 3 && rows[1].every(v => /^:?-+:?$/.test(v)), name + ' 表头或数据缺失')
  check(!lines[i], name + ' 表后应保留空行，请检查是否遗漏了行首的竖线')
  return rows.slice(2)
}

function verify() {
  const rates = new Map()
  const multipliers = new Map()
  for (const [tier, factor, half, minute, five, ten] of table('rates', 7)) {
    const rate = positive(minute, tier + '每分钟收入', true)
    check(!rates.has(tier), '重复难度 ' + tier)
    rates.set(tier, rate)
    multipliers.set(tier, positive(factor, tier + '倍率'))
    for (const [minutes, amount] of [[0.5, half], [5, five], [10, ten]]) {
      check(positive(amount, tier + '收入') === rate * minutes,
        tier + '档 ' + minutes + ' 分钟应为 ' + rate * minutes + ' 金币')
    }
  }
  const base = rates.get('普通')
  let previous = 0
  for (const tier of ['轻松', '普通', '进阶', '挑战']) {
    check(rates.get(tier) > previous, '难度缺失或收益倒挂 ' + tier)
    previous = rates.get(tier)
  }
  for (const [tier, rate] of rates) {
    check(Math.abs(base * multipliers.get(tier) - rate) < 1e-9, tier + '档与普通档的倍率不符')
  }
  const reward = (tier, seconds) => {
    check(rates.has(tier), '未知难度 ' + tier + '，可选 ' + [...rates.keys()].join('、'))
    return roundCoins(rates.get(tier) * seconds / 60)
  }
  const price = minutes => roundCoins(base * minutes)
  const tasks = table('tasks', 5)
  for (const [name, tier, seconds, net] of tasks) {
    const expected = reward(tier, positive(seconds, name + '时间'))
    check(positive(net, name + '净收入', true) === expected, name + ' 应为 ' + expected + ' 金币')
  }
  const goods = table('prices', 4)
  for (const [name, minutes, amount] of goods) {
    const expected = price(positive(minutes, name + '储蓄时间'))
    check(positive(amount, name + '价格', true) === expected, name + ' 应为 ' + expected + ' 金币')
  }
  return {rates, reward, price, tasks, goods}
}

function run([mode, ...args]) {
  const {rates, reward, price, tasks, goods} = verify()
  if (!mode) {
    console.log('经济规则换算通过，共 ' + rates.size + ' 档难度、' + tasks.length + ' 项任务、' + goods.length + ' 档价格。')
    for (const [tier, rate] of rates) console.log(tier + '档每分钟净赚 ' + rate + ' 金币')
  } else if (mode === '收入' && args.length === 2) {
    const [tier, seconds] = args
    const amount = reward(tier, positive(seconds, '标准秒数'))
    console.log(tier + '档 ' + seconds + ' 秒，' + (amount ? '目标净收入 ' + amount + ' 金币' : '取整后为 0 金币，请合并动作结算'))
  } else if (mode === '定价' && args.length === 1) {
    const amount = price(positive(args[0], '普通档分钟数'))
    console.log('普通档储蓄 ' + args[0] + ' 分钟，参考售价 ' + amount + ' 金币')
  } else if (mode === '攒钱' && args.length === 3) {
    const cost = positive(args[0], '售价', true)
    const net = positive(args[1], '每单净收入', true)
    const seconds = positive(args[2], '每单秒数', true)
    for (const keep of [100, 80]) {
      const count = Math.ceil(cost * 100 / (net * keep))
      const time = count * seconds
      check(Number.isSafeInteger(time), '总时长过大')
      const duration = (time >= 60 ? Math.floor(time / 60) + (time % 60 ? ' 分 ' : ' 分钟') : '') +
        (time % 60 ? time % 60 + ' 秒' : '')
      console.log((keep === 100 ? '全存' : '预留 20%') + '需 ' + count + ' 单，用时 ' + duration)
    }
  } else {
    throw new Error('请核对参数。可用「收入 进阶 135」「定价 7.5」或「攒钱 1200 120 45」')
  }
}

try {
  run(process.argv.slice(2))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
