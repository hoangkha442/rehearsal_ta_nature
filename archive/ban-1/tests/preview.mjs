import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'

const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const frames = []
const delay = []
try {
  await mkdir('preview',{recursive:true})
  const page = await browser.newPage({offline:true,viewport:{width:1056,height:660}})
  await page.clock.install({time:new Date('2026-01-01T09:00:00Z')})
  await page.clock.pauseAt(new Date('2026-01-01T09:00:10Z'))
  await page.goto(pathToFileURL('dist/index.html').href)
  await page.evaluate(() => document.fonts.ready)
  // Drive WebGL and DOM animations from the same clock when capturing on
  // machines where a screenshot may take much longer than one video frame.
  for (let n=0; n<=180; n++) {
    if (n) await page.clock.fastForward(40)
    if ([55,84,121].includes(n)) await page.evaluate(() => document.querySelector('.tap').click())
    await page.evaluate(t => {
      for (const a of document.getAnimations()) {
        a.captureStart ??= t
        const time = t - a.captureStart
        if (time >= a.effect.getComputedTiming().endTime) a.finish()
        else {
          a.pause()
          a.currentTime = time
        }
      }
    },n*40)
    frames.push(await page.screenshot({type:'jpeg',quality:95}))
    delay.push(n===180 ? 1800 : 40)
  }
  await sharp(frames,{join:{animated:true}}).webp({quality:83,effort:3,delay,loop:0}).toFile('preview/mo-huong.webp')
} finally { await browser.close() }
