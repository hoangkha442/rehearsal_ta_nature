// Chạy thử tệp dist/index.html khi ngắt mạng, theo mục "Điều kiện sẵn sàng diễn tập".
// Các nhóm độc lập nên chạy song song. Ảnh duyệt được lưu vào preview/.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const url = pathToFileURL('dist/index.html').href
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
await mkdir('preview', { recursive: true })
const errors = []

async function load(width, height, { init, ...options } = {}) {
  const page = await browser.newPage({ offline: true, viewport: { width, height }, ...options })
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => { if (m.type() === 'error' && !(init && /creating WebGL context/.test(m.text()))) errors.push(m.text()) })
  page.on('request', (r) => { if (/^https?:/.test(r.url())) errors.push('gọi mạng: ' + r.url()) })
  if (init) await page.addInitScript(init)
  await page.goto(url)
  return page
}
const shot = (page, name, options = {}) => page.screenshot({ path: `preview/${name}.png`, ...options })
const filled = (page) => page.locator('.dots .filled').count()
const settled = async (page) => { // cuộn mượt xong
  let last = -1
  for (let i = 0; i < 60; i++) {
    const y = await page.evaluate(() => scrollY)
    if (y === last) return y
    last = y
    await page.waitForTimeout(90)
  }
}
const sound = async (page, where) => {
  const bad = await page.evaluate(() => ({
    wide: document.documentElement.scrollWidth - innerWidth,
    images: [...document.images].filter((i) => !i.complete || !i.naturalWidth).length,
    wrapped: [...document.querySelectorAll('nav button, .skip, .pill')].filter((e) => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].filter((b) => b.width > 24).map((b) => Math.round(b.top / 12))).size > 1 }).map((e) => e.textContent),
    cut: [...document.querySelectorAll('h1 span, h2, p, button:not(.tap)')].filter((e) => {
      const r = e.getBoundingClientRect()
      return r.width && (r.left < -1 || r.right > innerWidth + 1)
    }).map((e) => e.textContent),
  }))
  assert.deepEqual(bad, { wide: 0, images: 0, wrapped: [], cut: [] }, where)
}

async function rehearsal(name, width, height, mobile) {
  const page = await load(width, height, { hasTouch: mobile, isMobile: mobile })
  const press = (q) => (mobile ? page.locator(q).tap() : page.locator(q).click())
  // Có chai và lời nhắc ngay, trước khi 3D sẵn sàng
  assert.equal(await page.locator('#guide').innerText(), 'Chạm 3 lần để mở hương')
  assert(await page.locator('.poster').evaluate((i) => i.decode().then(() => i.naturalWidth > 1000)))
  await page.waitForSelector('.live')
  await page.waitForTimeout(500)
  await shot(page, name + '-1-mo-dau')
  for (let round = 1; round <= 3; round++) {
    assert.equal(await filled(page), 0)
    await press('.tap')
    assert.equal(await filled(page), 1)
    assert.equal(await page.locator('#guide').innerText(), 'Thêm 2 lần nữa')
    await page.waitForTimeout(500)
    if (round === 2) await press('.skip') // bỏ qua giữa chừng
    else {
      await press('.tap')
      assert.equal(await page.locator('#guide').innerText(), 'Chạm lần cuối')
      await page.waitForTimeout(1500)
      if (round === 1) await shot(page, name + '-2-cuon-huong')
      await press('.tap')
      assert.equal(await filled(page), 3)
      assert.equal(await page.locator('#guide').innerText(), '')
      if (round === 1) { await page.waitForTimeout(1000); await shot(page, name + '-3-bung-huong') }
    }
    await page.waitForSelector('.opened')
    assert.equal(await page.evaluate(() => getComputedStyle(document.body).overflow), 'visible', 'cuộn chưa khôi phục')
    if (round === 1) {
      await page.waitForTimeout(2600)
      await sound(page, name)
      await shot(page, name + '-4-dau-trang')
      await press('.message .pill')
      await settled(page)
      assert(Math.abs((await page.locator('#tinh-dau').boundingBox()).y) < 2)
      for (const [id, volume] of [['bac-ha', '10 ml'], ['sa-java', '10 ml'], ['tram-tra', '10 ml']]) {
        const before = mobile && (await page.locator(`.${id} button`).evaluate((e) => { e.scrollIntoView({ block: 'center' }); return e.getBoundingClientRect().top }))
        await press(`.${id} button`)
        assert.equal(await page.locator('.detail:visible').count(), 1)
        assert((await page.locator('#' + id).innerText()).includes('Dung tích ' + volume))
        if (mobile) assert(Math.abs((await page.locator(`.${id} button`).boundingBox()).y - before) < 2, 'thẻ nhảy khỏi ngón tay')
        await page.waitForTimeout(700)
        await sound(page, name + ' ' + id)
      }
      await page.waitForTimeout(500)
      await shot(page, name + '-5-tram-tra')
    } else {
      const [q, id] = round === 2 ? ['nav button:last-child', '#nguon-goc'] : ['nav button:first-child', '#tinh-dau']
      await press(q)
      await settled(page)
      assert(Math.abs((await page.locator(id).boundingBox()).y) < 2, 'menu cuộn sai ' + id)
      if (round === 2) await shot(page, name + '-6-nguon-goc')
    }
    assert.equal(page.url(), url)
    await page.locator('footer .pill').scrollIntoViewIfNeeded()
    if (round === 1) { await page.waitForTimeout(200); await shot(page, name + '-7-chan-trang') }
    await press('footer .pill')
    assert.equal(await page.evaluate(() => scrollY), 0)
  }
  await page.reload()
  assert.equal(await filled(page), 0)
  await page.close()
}

async function impatient() {
  // Chạm dồn dập, kể cả trước khi 3D sẵn sàng, vẫn chỉ mở đúng một lần
  const page = await load(1280, 720)
  await page.evaluate(() => {
    window.opens = 0
    new MutationObserver((l) => l.forEach((m) => { if (m.target.classList?.contains('opened') && !m.oldValue.includes('opened')) window.opens++ }))
      .observe(document.querySelector('.hero'), { attributes: true, attributeOldValue: true, attributeFilter: ['class'] })
    for (let i = 0; i < 7; i++) setTimeout(() => document.querySelector('.tap')?.click(), i * 25)
  })
  await page.waitForSelector('.opened')
  await page.waitForTimeout(1200)
  assert.equal(await page.evaluate(() => window.opens), 1)
  // Từ lần chạm 3 đến trang chủ khoảng 1,5 giây
  await page.locator('footer .pill').click()
  await page.waitForSelector('.live')
  const wait = await page.evaluate(() => new Promise((done) => {
    const tap = () => document.querySelector('.tap').click()
    tap(); setTimeout(tap, 300)
    setTimeout(() => {
      const start = performance.now()
      new MutationObserver((_, o) => { if (document.querySelector('.opened')) { o.disconnect(); done(performance.now() - start) } }).observe(document.querySelector('.hero'), { attributes: true })
      tap()
    }, 700)
  }))
  assert(wait > 1400 && wait < 1900, 'chuyển cảnh sau ' + wait + ' ms')
  // Bàn phím
  await page.locator('footer .pill').click()
  for (let i = 0; i < 3; i++) { await page.keyboard.press('Enter'); await page.waitForTimeout(80) }
  await page.waitForSelector('.opened')
  await page.close()
}

async function screens() {
  // Bệ chai không chạm lời nhắc, chữ và nút không tràn ở các cỡ màn hình
  await Promise.all([[320, 568], [390, 664], [768, 1024], [844, 390], [1024, 768], [1366, 768], [1920, 1080]].map(async ([w, h]) => {
    const page = await load(w, h)
    await page.waitForSelector('.live')
    const box = (q) => page.locator(q).boundingBox()
    const where = w + '×' + h
    await sound(page, where)
    const slot = await box('.slot'), prompt = await box('.prompt'), head = await box('header'), dots = await box('.dots')
    assert(slot.y > head.y + head.height - 6, where + ' chai chạm đầu trang')
    assert(slot.y + slot.height * 1.13 < prompt.y + 4, where + ' bệ chạm lời nhắc')
    assert(dots.y + dots.height < h, where + ' mất chấm tiến trình')
    await page.locator('.skip').click()
    await page.waitForTimeout(700)
    await sound(page, where)
    const bottle = await box('.slot'), title = await box('.message h1'), cta = await box('.message .pill')
    assert(cta.y + cta.height <= Math.max(h, (await box('.hero')).height), where + ' mất nút')
    if (w > h) assert(title.x + title.width < bottle.x, where + ' slogan đè chai')
    else assert(bottle.y + bottle.height < title.y, where + ' slogan đè chai')
    await shot(page, 'co-' + w + 'x' + h)
    await page.close()
  }))
}

async function gentle() {
  const page = await load(390, 844, { reducedMotion: 'reduce' })
  await page.waitForSelector('.opened')
  await shot(page, 'giam-chuyen-dong')
  await page.locator('footer .pill').click()
  for (let i = 0; i < 3; i++) await page.locator('.tap').click()
  await page.waitForSelector('.opened')
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0)
  await page.close()
}

async function noWebGL() {
  const page = await load(1440, 900, { init: () => { HTMLCanvasElement.prototype.getContext = () => null } })
  await page.waitForTimeout(400)
  assert.equal(await page.locator('.live').count(), 0)
  assert.equal(await page.locator('.poster').evaluate((e) => getComputedStyle(e).opacity), '1')
  for (let i = 0; i < 3; i++) { await page.locator('.tap').click(); await page.waitForTimeout(250) }
  await shot(page, 'khong-webgl')
  await page.waitForSelector('.opened')
  await page.close()
  // Mất WebGL giữa chừng: ảnh tĩnh thay vào, vẫn mở được
  const lost = await load(1280, 720)
  await lost.waitForSelector('.live')
  await lost.evaluate(() => document.querySelector('.scene canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
  await lost.waitForSelector('.scene:not(.live)')
  for (let i = 0; i < 3; i++) await lost.locator('.tap').click()
  await lost.waitForSelector('.opened')
  await lost.close()
}

const jobs = {
  'Diễn tập trên máy tính 1440×900': () => rehearsal('may-tinh', 1440, 900, false),
  'Diễn tập trên điện thoại 390×844': () => rehearsal('dien-thoai', 390, 844, true),
  'Chạm nhanh, thời lượng, bàn phím': impatient,
  'Bảy cỡ màn hình': screens,
  'Giảm chuyển động': gentle,
  'Không có WebGL': noWebGL,
}
let failed = 0
try {
  await Promise.all(Object.entries(jobs).map(async ([name, job]) => {
    const start = Date.now()
    try { await job(); console.log('ĐẠT  ', name, ((Date.now() - start) / 1000).toFixed(1) + ' s') }
    catch (e) { failed++; console.log('HỎNG ', name, '\n', String(e.stack).split('\n').slice(0, 12).join('\n')) }
  }))
  if (errors.length) { failed++; console.log('Lỗi trong trang:', [...new Set(errors)]) }
  else console.log('ĐẠT   Không có lỗi trang, không gọi mạng')
} finally { await browser.close() }
process.exitCode = failed ? 1 : 0
