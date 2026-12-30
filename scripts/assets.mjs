// Cắt sản phẩm khỏi ảnh gian hàng và ghép nhãn chai 3D từ ảnh bao bì thật.
// Chạy lại khi thay ảnh gốc: node scripts/assets.mjs
import sharp from 'sharp'
import { chromium } from 'playwright-core'
import { readFile, writeFile } from 'node:fs/promises'

const out = 'src/assets/'

async function cutout(file, box, path, name) {
  const [left, top, width, height] = box
  const mask = await sharp(Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000"><path fill="#fff" d="${path}"/></svg>`,
  )).extract({ left, top, width, height }).blur(0.6).extractChannel(3).raw().toBuffer()
  const rgb = await sharp(file).extract({ left, top, width, height }).removeAlpha().linear(1.1, -6).raw().toBuffer()
  await sharp(rgb, { raw: { width, height, channels: 3 } })
    .joinChannel(mask, { raw: { width, height, channels: 1 } })
    .webp({ quality: 92, alphaQuality: 95 }).toFile(out + name)
}

const url = async (file) => 'data:image/webp;base64,' + (await readFile(file, 'base64'))

async function label() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage()
    const font = async (w) => `@font-face{font-family:Viet;font-weight:${w};src:url(data:font/woff2;base64,${await readFile(`node_modules/@fontsource/be-vietnam-pro/files/be-vietnam-pro-vietnamese-${w}-normal.woff2`, 'base64')});unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB}
      @font-face{font-family:Viet;font-weight:${w};src:url(data:font/woff2;base64,${await readFile(`node_modules/@fontsource/be-vietnam-pro/files/be-vietnam-pro-latin-${w}-normal.woff2`, 'base64')})}`
    await page.setContent(`<style>${await font(500)}${await font(600)}</style><p style="font:500 9px Viet">Ổẵ a</p><p style="font:600 9px Viet">Ổẵ a</p>`)
    const data = await page.evaluate(async (src) => {
      await document.fonts.ready
      const photo = new Image()
      photo.src = src
      await photo.decode()
      const W = 2640, H = 1040, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d')
      g.fillStyle = '#fdfdfa'
      g.fillRect(0, 0, W, H)
      const mid = W / 2, green = '#0d8a3c'
      // Dải xanh nhạt phía sau bó sả, như trên nhãn thật
      g.fillStyle = '#d5ead2'
      g.beginPath(); g.moveTo(mid - 760, 330); g.quadraticCurveTo(mid - 330, 640, mid + 620, 716); g.lineTo(mid - 760, 716); g.fill()
      g.fillStyle = green
      g.fillRect(0, 716, W, H)
      // Mặt hộp trong ảnh hơi nghiêng: kéo thẳng lại, đẩy nền giấy về trắng rồi nhân màu lên nhãn.
      const art = ([sx, sy, sw, sh], x, y, w, clip) => {
        const k = 4, a = Object.assign(document.createElement('canvas'), { width: sw * k, height: sh * k }), p = a.getContext('2d')
        p.fillStyle = '#fff'; p.fillRect(0, 0, a.width, a.height)
        p.scale(k, k)
        if (clip) { p.beginPath(); clip.forEach(([u, v]) => p.lineTo(u - sx, v - sy)); p.clip() }
        p.imageSmoothingQuality = 'high'
        p.drawImage(photo, -sx, -sy)
        const px = p.getImageData(0, 0, a.width, a.height), d = px.data
        for (let i = 0; i < d.length; i += 4) {
          const low = Math.min(d[i], d[i + 1], d[i + 2])
          const t = Math.min(1, Math.max(0, (low - 178) / 38))
          for (let j = 0; j < 3; j++) d[i + j] = d[i + j] * 1.06 * (1 - t) + 255 * t
        }
        p.putImageData(px, 0, 0)
        g.save()
        g.globalCompositeOperation = 'multiply'
        g.translate(x, y); g.transform(1, 0.082, 0, 1, 0, -0.041 * w)
        g.imageSmoothingQuality = 'high'
        g.drawImage(a, 0, 0, w, (w * sh) / sw)
        g.restore()
      }
      art([484, 192, 126, 106], mid - 350, 40, 340)
      art([448, 534, 196, 98], mid + 20, 104, 330, [[448, 534], [644, 534], [644, 606], [606, 612], [606, 632], [448, 632]])
      art([414, 650, 266, 106], mid - 330, 398, 690, [[414, 664], [500, 650], [540, 652], [584, 676], [600, 684], [662, 684], [680, 696], [680, 756], [414, 756]])
      g.textAlign = 'center'; g.textBaseline = 'middle'
      g.fillStyle = '#e8f1dc'
      g.beginPath(); g.roundRect(mid + 182, 650, 196, 82, 41); g.fill()
      g.fillStyle = '#123f2c'; g.font = '600 58px Viet'; g.fillText('10 ml', mid + 280, 693)
      g.fillStyle = '#fff'
      g.font = '600 41px Viet'; g.fillText('HỢP TÁC XÃ NÔNG NGHIỆP', mid, 800)
      g.fillText('XANH GÒ NỔI', mid, 852)
      g.font = '500 33px Viet'; g.fillText('Thôn Bảo An, Xã Gò Nổi', mid, 914)
      g.fillText('TP. Đà Nẵng', mid, 958)
      return c.toDataURL('image/webp', 0.95).split(',')[1]
    }, await url('references/spray2.webp'))
    await writeFile(out + 'label.webp', Buffer.from(data, 'base64'))
  } finally { await browser.close() }
}

await Promise.all([
  cutout('references/tree.jpg', [236, 236, 526, 622],
    'M273 299Q290 293 357 293Q424 293 441 299L443 308L448 320L451 412L456 418V474Q455 477 440 478Q466 494 470 528L471 838Q469 854 357 854Q245 854 245 838L243 552L246 528Q250 494 276 478Q260 477 260 474V418L265 412L268 320L272 308Z' +
    'M476 252L483 241H752L756 252V840L748 849H708L704 843H528L524 849H484L481 842L476 838Z', 'tram-tra.webp'),
  cutout('references/mint.jpg', [286, 156, 420, 746],
    'M293 172L297 164H518L521 172V880L518 890H484L480 885H338L332 890H300L296 880L293 876Z' +
    'M545 218Q545 206 562 205H676Q693 206 693 218V414L690 418Q697 424 697 440V872Q695 895 619 895Q541 895 541 872V440Q541 424 548 418L545 414Z', 'bac-ha.webp'),
  sharp('references/citronella.png').extract({ left: 0, top: 0, width: 1774, height: 700 }).extractChannel(3).resize(384, 192, { fit: 'fill' }).blur(3).toBuffer()
    .then((a) => sharp({ create: { width: 384, height: 192, channels: 3, background: '#000' } }).joinChannel(a).webp({ quality: 60, alphaQuality: 70 }).toFile(out + 'shade.webp')),
  sharp('references/farm.webp').webp({ quality: 80 }).toFile(out + 'vuon.webp'),
  label(),
])
