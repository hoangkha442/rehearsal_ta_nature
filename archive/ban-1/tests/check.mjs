import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'

const url = pathToFileURL('dist/index.html').href
const browser = await chromium.launch({channel:'chrome', args:['--enable-unsafe-swiftshader']})
const errors = []
await mkdir('preview', {recursive:true})
await mkdir('references', {recursive:true})
async function load(width, height, options = {}) {
  const page = await browser.newPage({offline:true, viewport:{width, height}, ...options})
  page.on('pageerror', e => errors.push(String(e)))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  page.on('request', r => { if (/^https?:/.test(r.url())) errors.push(r.url()) })
  await page.goto(url)
  await page.evaluate(() => document.fonts.ready)
  return page
}

async function capture(page, name, fullPage = false) {
  await page.waitForTimeout(500)
  const file = 'preview/' + name + '.png'
  await page.screenshot({path:file, fullPage, animations:'disabled'})
  if (page.viewportSize().width > 800) await sharp(file).resize(960).toFile('references/'+name+'.jpg')
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
    Array.from(document.images).every(i => i.complete && i.naturalWidth)))
}

async function verifyCanvas(page) {
  // Dark pixels outside the bottle must never obscure the sky.
  const {width, height} = page.viewportSize()
  const sky = await page.screenshot({clip:{x:Math.floor(width*.35),y:Math.floor(height*.29),width:16,height:16}})
  const {channels} = await sharp(sky).stats()
  assert(channels[0].mean > 100, 'WebGL is obscuring the scene')
}

async function bottleAtRest(page) {
  return page.locator('.flask').evaluate(el => {
    const value = getComputedStyle(el).transform
    return value === 'none' || new DOMMatrix(value).isIdentity
  })
}

try {
  const arrival = await load(1280,720)
  await arrival.waitForSelector('.loader')
  await arrival.screenshot({path:'preview/loading.png'})
  await arrival.locator('.tap').click()
  await arrival.waitForSelector('.beat-1:not(.loading)')
  await arrival.reload()
  await arrival.locator('.skip').click()
  await arrival.waitForSelector('.opened:not(.loading)')
  await arrival.close()
  console.log('Tap and skip during loading passed')

  const compact = await load(320, 568)
  await compact.waitForSelector('.hero:not(.loading)')
  for (const [width,height] of [[320,568],[667,375],[768,1024],[1024,768]]) {
    await compact.setViewportSize({width,height})
    await compact.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    const progress = await compact.locator('.progress').boundingBox()
    const button = await compact.locator('.prompt button').boundingBox()
    const bottle = await compact.locator('.flask').boundingBox()
    assert(progress.y + progress.height < height, 'Progress clipped at ' + width)
    assert(bottle.y + bottle.height <= button.y, 'Button overlaps bottle at ' + width)
    await compact.screenshot({path:'references/intro-'+width+'.jpg',animations:'disabled'})
  }
  await compact.close()
  console.log('Small screens and tablet passed')
  for (const [width,height,name] of [[1440,900,'desktop'],[390,844,'mobile']]) {
    const page = await load(width,height,{hasTouch: width<500,isMobile:width<500})
    await page.waitForSelector('.hero:not(.loading)')
    await capture(page, name+'-intro')
    await verifyCanvas(page)
    const tap = page.locator('.tap')
    const replay = page.locator('footer button')
    const press = locator => width<500 ? locator.tap() : locator.click()
    assert.equal(await page.locator('canvas').evaluate(el => el.hidden), false)
    for (let i=0; i<3; i++) {
      assert.equal(await page.locator('.filled').count(),0)
      await press(tap)
      assert.equal(await page.locator('.filled').count(),1)
      assert.equal(await page.locator('#guidance').textContent(), 'Thêm 2 lần nữa')
      await page.waitForTimeout(750)
      assert.equal(await page.locator('.lid').evaluate(el => getComputedStyle(el).opacity), '0')
      await press(page.locator('.prompt button'))
      assert.equal(await page.locator('.filled').count(),2)
      assert.equal(await page.locator('#guidance').textContent(), 'Chạm lần cuối')
      assert(await page.locator('canvas').isVisible())
      if (i===0) await verifyCanvas(page)
      if (i===1) await press(page.locator('.skip'))
      else {
        await page.waitForTimeout(350)
        await press(tap)
        if (i===0) {
          assert.equal(await page.locator('#guidance').textContent(), 'Đã mở hương')
          await page.waitForTimeout(160)
          await page.screenshot({path:'references/'+name+'-burst.jpg'})
        }
      }
      await page.waitForSelector('.opened')
      await page.waitForTimeout(460)
      if (i===0) {
        assert.equal(await bottleAtRest(page), false)
        await page.waitForTimeout(950)
        assert(await page.locator('canvas').isHidden())
        assert.equal(await bottleAtRest(page), true)
        await capture(page, name+'-page', true)
        await press(page.locator('.message button'))
        await page.waitForTimeout(900)
        assert(Math.abs((await page.locator('#tinh-dau').boundingBox()).y)<2)
        for (const card of await page.locator('.cards button').all()) {
          await press(card)
          await page.waitForTimeout(650)
          assert.equal(await page.locator('.details:visible').count(),1)
          assert.equal(await card.getAttribute('aria-expanded'),'true')
        }
        await capture(page,name+'-detail',true)
      }
      if (i===1) {
        await press(page.locator('nav button').last())
        await page.waitForTimeout(900)
        assert((await page.locator('#nguon-goc').boundingBox()).y < height)
      }
      if (i===2) {
        await press(page.locator('nav button').first())
        await page.waitForTimeout(900)
        assert(Math.abs((await page.locator('#tinh-dau').boundingBox()).y)<2)
      }
      await press(replay)
      assert.equal(await page.evaluate(() => scrollY), 0)
      assert.equal(await page.locator('.lid').evaluate(el => getComputedStyle(el).opacity), '1')
    }
    await tap.evaluate(el => { for (let i=0;i<6;i++) el.click() })
    await page.waitForSelector('.opened')
    await page.reload()
    await page.waitForSelector('.beat-0')
    await page.close()
    console.log(name, 'passed')
  }
  const reduced = await load(390,844,{reducedMotion:'reduce'})
  await reduced.waitForSelector('.opened')
  await reduced.locator('footer button').click()
  await reduced.locator('.tap').click({clickCount:3})
  await reduced.waitForSelector('.opened')
  assert.equal(await reduced.evaluate(() => document.getAnimations().length), 0)
  await reduced.close()
  const fallback = await load(1280,720)
  await fallback.addInitScript(() => {HTMLCanvasElement.prototype.getContext = () => null})
  await fallback.reload()
  await fallback.waitForSelector('canvas[hidden]', {state:'attached'})
  await fallback.locator('.tap').click()
  await fallback.reload()
  await fallback.waitForSelector('.beat-0')
  await fallback.locator('.tap').click({clickCount:3})
  await fallback.waitForSelector('.opened')
  await fallback.close()
  assert.deepEqual(errors,[])
  console.log('Offline, reduced motion and WebGL fallback passed')
} finally { await browser.close() }
