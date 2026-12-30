import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/lora'
import '@fontsource-variable/lora/wght-italic.css'
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/500.css'
import { products } from './products'
import { Aroma } from './Aroma'
import logo from './assets/logo.webp'
import bottle from './assets/bottle.webp'
import farm from './assets/farm.webp'
import field from './assets/valley.webp'
import portrait from './assets/mobile.webp'
import grass from './assets/citronella.webp'
import './style.css'
import './responsive.css'

const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
const prompts = ['Chạm 3 lần để mở hương', 'Thêm 2 lần nữa', 'Chạm lần cuối', 'Đã mở hương']
const actions = ['Mở nắp', 'Xịt nhẹ', 'Tỏa hương']
const releaseTime = 920
const travelTime = 1200
const skipTime = 540
const travelCurve = 'cubic-bezier(.36,0,.18,1)'
history.scrollRestoration = 'manual'
window.scrollTo(0, 0)

function Icon({ name }) {
  const paths = {
    right: 'M4 12h16m-6-6 6 6-6 6',
    down: 'M12 4v16m-6-6 6 6 6-6',
    plus: 'M5 12h14M12 5v14',
    check: 'M4 12l5 5L20 6',
    replay: 'M3 4v6h6M3 10a9 9 0 1 1 1 7',
    touch: 'M5.5 10a5.5 5.5 0 1 1 10-3M9 14V6.7a1.6 1.6 0 0 1 3.2 0v5.1-1a1.6 1.6 0 0 1 3.1-.1v1.6a1.55 1.55 0 0 1 3.1-.1v1.2a1.55 1.55 0 0 1 3.1.2v2.6c0 2.2-1.2 4-2.2 5.3H10l-5.6-7a1.7 1.7 0 0 1 2.4-2.3L9 14Z'
  }
  return <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"
    fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>
}

// Load the actual local images and typefaces. The intro never intercepts input.
function useArrival() {
  const [loading, setLoading] = useState(!motion.matches)
  useEffect(() => {
    if (!loading) return
    let live = true
    const assets = [logo, bottle, farm, grass, ...products.map(p => p.image)]
    const images = assets.map(url => {
      const img = new Image()
      img.src = url
      return img.decode()
    })
    const scene = document.querySelector('.landscape img')
    const settle = setTimeout(() => setLoading(false), 4000)
    const ready = Promise.allSettled([...images, scene.decode(), document.fonts.ready])
    // Let the short line animation complete even on a warm cache.
    let finish
    const intro = new Promise(resolve => { finish = setTimeout(resolve, 1050) })
    Promise.all([ready, intro]).then(() => { if (live) setLoading(false) })
    return () => {
      live = false
      clearTimeout(settle)
      clearTimeout(finish)
    }
  }, [loading])
  return [loading, () => setLoading(false)]
}

function Progress({step, loading}) {
  return <div className="progress">
    {loading && <div className="loader" role="status">
      <span>Đang chuẩn bị hương…</span>
      <span className="track" />
    </div>}
    <div className="dots" role="img" aria-label={step + ' trên 3 lần chạm'}>
      {actions.map((action, i) =>
        <span className="milestone" key={action}>
          <i className={step > i ? 'filled' : ''}/>
          {action}
        </span>)}
    </div>
  </div>
}

function Ornament() {
  return <svg className="ornament" viewBox="0 0 160 28" aria-hidden="true" fill="currentColor">
    <path d="M0 15 57 14.5v1ZM160 15l-57-.5v1ZM80 23Q65 24 64 10q13 1 16 13Q80 5 98 3q-1 18-18 20"/>
    <path d="M79 23 69 15m11 8L93 8" fill="none" stroke="var(--cream)" strokeWidth="1.4"/>
  </svg>
}

function goTo(id) {
  const section = document.getElementById(id)
  section.focus({preventScroll: true})
  section.scrollIntoView({behavior: motion.matches ? 'instant' : 'smooth'})
}

function Collection() {
  const [active, setActive] = useState(null)
  useEffect(() => {
    if (!active) return
    // Follow the expanded text only if it would be cut off by the viewport.
    const timer = setTimeout(() => {
      const detail = document.getElementById(active)
      const {top, bottom} = detail.getBoundingClientRect()
      if (top > 0 && bottom > innerHeight - 20) {
        detail.scrollIntoView({block: 'end', behavior: motion.matches ? 'instant' : 'smooth'})
      }
    }, motion.matches ? 0 : 500)
    const stop = () => clearTimeout(timer)
    window.addEventListener('wheel', stop, {once:true})
    window.addEventListener('touchstart', stop, {once:true})
    return () => {
      stop()
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchstart', stop)
    }
  }, [active])
  return <section className="collection wrap" id="tinh-dau" tabIndex="-1" aria-labelledby="collection-title">
    <p className="eyebrow">Bộ sưu tập tinh dầu</p>
    <h2 id="collection-title">Ba hương <em>thảo mộc</em></h2>
    <p className="collection-guide">Chọn một mùi hương để xem mô tả và dung tích.</p>
    <div className="cards">
      {products.map(({id, name, image, scent, detail, volume, spray}) => {
        const expanded = active === id
        return <article key={id} className={id}>
          <button aria-expanded={expanded} aria-controls={id} onClick={() => setActive(expanded ? null : id)}>
            <span className="photo">
              <img src={image} alt="" />
              <span className="leaf leaf-a" />
              <span className="leaf leaf-b" />
            </span>
            <span className="card-heading">{name}<span className="plus"><Icon name="plus"/></span></span>
            <span className="scent">{scent}</span>
          </button>
          <div id={id} className="details" inert={!expanded} aria-hidden={!expanded}><div>
            <p>{detail}</p>
            <strong>Dung tích {volume}{spray ? ' · Chai xịt' : ''}</strong>
          </div></div>
        </article>
      })}
    </div>
  </section>
}

function Page({replay}) {
  useEffect(() => {
    if (motion.matches || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (isIntersecting) {
          target.classList.add('in-view')
          observer.unobserve(target)
        }
      }
    })
    document.querySelectorAll('.cards article, .origin .wrap').forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [])
  return <>
    <Collection />
    <section className="origin" id="nguon-goc" tabIndex="-1" aria-labelledby="origin-title">
      <div className="wrap">
        <img src={farm} alt="Vườn thảo dược của HTX Nông nghiệp xanh Gò Nổi nhìn từ trên cao" />
        <div>
          <p className="eyebrow">Nguồn gốc</p>
          <h2 id="origin-title">Tràm trà <em>Gò Nổi</em></h2>
          <p>Tinh dầu tràm trà 10 ml được sản xuất bởi <strong>HTX Nông nghiệp xanh Gò Nổi.</strong></p>
          <p>TA Nature giới thiệu sản phẩm cùng thông tin về đơn vị sản xuất và mã lô.</p>
        </div>
      </div>
    </section>
    <footer><div className="wrap">
      <img src={logo} className="logo" alt="TA Nature" />
      <p>TA Nature – Từ những vùng trồng Việt.</p>
      <button className="pill" onClick={replay}><Icon name="replay"/>Mở hương lại</button>
    </div></footer>
  </>
}

function App() {
  const [loading, finishLoading] = useArrival()
  const [open, setOpen] = useState(motion.matches)
  const [step, setStep] = useState(0)
  const [reduced, setReduced] = useState(motion.matches)
  const tapTarget = useRef(null)
  const title = useRef(null)
  const firstLoad = useRef(true)
  const stage = useRef(null)
  const startRect = useRef(null)
  function tap() {
    finishLoading()
    setStep(value => Math.min(3, value + 1))
  }
  function enter() {
    finishLoading()
    startRect.current = stage.current.getBoundingClientRect()
    setOpen(true)
  }

  useEffect(() => {
    const change = () => {
      setReduced(motion.matches)
      if (motion.matches) enter()
    }
    motion.addEventListener('change', change)
    return () => motion.removeEventListener('change', change)
  }, [])
  useEffect(() => {
    if (step !== 3 || open) return
    const timer = setTimeout(enter, reduced ? 0 : releaseTime)
    return () => clearTimeout(timer)
  }, [step, open, reduced])
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('locked', !open)
    window.scrollTo({top: 0, behavior: 'instant'})
    // Reframe as one composited move. No per-frame layout or image resizing.
    const node = stage.current
    const from = startRect.current
    node.getAnimations().forEach(animation => animation.cancel())
    if (open && from && !motion.matches) {
      const to = node.getBoundingClientRect()
      const x = from.left - to.left + (from.width - to.width) / 2
      const y = from.bottom - to.bottom
      node.animate([
        { transform: 'translate(' + x + 'px,' + y + 'px) scale(' + from.height / to.height + ')' },
        { transform: 'none' }
      ], {duration: step === 3 ? travelTime : skipTime, easing: travelCurve})
    }
    startRect.current = null
    if (!firstLoad.current) (open ? title : tapTarget).current.focus({preventScroll:true})
    firstLoad.current = false
  }, [open])

  function replay() {
    setStep(0)
    setOpen(false)
  }

  const beat = ' beat-' + step
  return <main>
    <section className={'hero ' + (open ? 'opened' : 'intro') + beat + (loading ? ' loading' : '')}
      style={{
        '--ease': (step === 3 ? travelTime : skipTime) + 'ms ' + travelCurve,
        '--journey': (releaseTime + travelTime) + 'ms',
        '--grass': 'url(' + grass + ')'
      }}>
      <picture className="landscape">
        <source media="(max-aspect-ratio: 1/1)" srcSet={portrait} />
        <img src={field} alt="" fetchPriority="high"/>
      </picture>
      <div className="sunlight" aria-hidden="true"/>
      <header className="wrap">
        <img className="logo" src={logo} alt="TA Nature" />
        {open ? <nav>
          <button onClick={() => goTo('tinh-dau')}>Tinh dầu</button>
          <button onClick={() => goTo('nguon-goc')}>Nguồn gốc</button>
        </nav> : <button className="skip" onClick={enter}>Bỏ qua <Icon name="right"/></button>}
      </header>
      {!open && <div className="intro-title">
        <h1>Tinh dầu <em>TA Nature</em></h1>
        <p className="identity">Sả Java <Ornament /> 10 ml</p>
      </div>}
      <div className="stage" ref={stage}>
        <div className="botanicals" aria-hidden="true" />
        <div className="shadow" />
        <div className="flask" style={{'--bottle': 'url(' + bottle + ')'}}>
          <img className="body" src={bottle} alt="Tinh dầu Sả Java Gò Nổi dạng xịt 10 ml" draggable="false" />
          <span className="collar" />
          <span className="pump" />
          <span className="lid" />
          <span className="label" />
        </div>
        {!open && <button ref={tapTarget} className="tap" onClick={tap} aria-label="Chạm chai Sả Java để mở hương" aria-describedby="guidance" disabled={step === 3} />}
      </div>
      <Aroma step={step} reduced={reduced} />
      {open ? <div className="message wrap">
        <p className="eyebrow">Tinh dầu TA Nature</p>
        <h1 ref={title} tabIndex="-1">Chạm nhẹ,<br/><em>hương Việt</em><br/>lan xa.</h1>
        <button className="pill" onClick={() => goTo('tinh-dau')}>Khám phá tinh dầu <Icon name="down"/></button>
      </div> : <div className="prompt" aria-live="polite" aria-atomic="true">
        <button className="pill" onClick={tap} disabled={step === 3}><Icon name={step === 3 ? 'check' : 'touch'} /><span id="guidance" key={step}>{prompts[step]}</span></button>
        <Progress step={step} loading={loading}/>
      </div>}
    </section>
    {open && <Page replay={replay}/>}
  </main>
}

createRoot(document.getElementById('root')).render(<App />)
