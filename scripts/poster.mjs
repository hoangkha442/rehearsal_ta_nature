// Chụp ảnh tĩnh từ cảnh 3D: ảnh hiện ngay khi mở trang (cũng là bản dự phòng khi không có WebGL)
// và ảnh chai Sả Java trong bộ sưu tập. Chạy lại sau khi sửa src/scene: node scripts/poster.mjs
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import sharp from 'sharp'
import { existsSync } from 'node:fs'

for (const f of ['poster', 'sa-java']) if (!existsSync(`src/assets/${f}.webp`)) await sharp({ create: { width: 1, height: 1, channels: 4, background: '#0000' } }).webp().toFile(`src/assets/${f}.webp`)
const server = await createServer({ server: { host: '127.0.0.1', port: 5194, hmr: false }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const shoot = async (name, options, finish) => {
  const page = await browser.newPage({ viewport: { width: options.w, height: options.h } })
  page.on('pageerror', (e) => { throw e })
  await page.goto(server.resolvedUrls.local[0] + 'studio/')
  await page.waitForFunction(() => window.ready)
  await page.evaluate((o) => window.shoot(o), options)
  const png = Buffer.from((await page.evaluate(() => window.png)).split(',')[1], 'base64')
  await finish(sharp(png)).webp({ quality: 88, alphaQuality: 92 }).toFile(`src/assets/${name}.webp`)
}
try {
  const H = 650
  await Promise.all([
    // Khung 1,6 × 1,4 chiều cao chai; đỉnh chai cách mép trên 6 %. Khớp với .poster trong style.css.
    shoot('poster', { w: Math.round(H * 1.6), h: Math.round(H * 1.4), size: H, y: H * 0.56, ratio: 2, layers: { wall: false } }, (i) => i),
    shoot('sa-java', { w: 460, h: 1160, size: 1060, ratio: 1, layers: { wall: false, plants: false, plinth: false, shadow: false } }, (i) => i.trim({ threshold: 1 })),
  ])
  for (const f of ['poster', 'sa-java']) { const m = await sharp(`src/assets/${f}.webp`).metadata(); console.log(f, m.width, m.height, m.size) }
} finally { await browser.close(); await server.close() }
