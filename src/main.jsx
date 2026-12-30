import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/lora'
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/500.css'
import { products } from './products'
import { RELEASE } from './scene/index.js'
import { Stage } from './Stage'
import { Wisp } from './Wisp'
import logo from './assets/logo.webp'
import garden from './assets/vuon.webp'
import './style.css'

const calmer = window.matchMedia('(prefers-reduced-motion: reduce)')
const prompts = ['Chạm 3 lần để mở hương', 'Thêm 2 lần nữa', 'Chạm lần cuối', '']
history.scrollRestoration = 'manual'
window.scrollTo(0, 0)

function goTo(id) {
  const section = document.getElementById(id)
  section.focus({ preventScroll: true })
  section.scrollIntoView({ behavior: calmer.matches ? 'instant' : 'smooth' })
}

function Icon({ d }) {
  return <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none"
    stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
}

function useReduced() {
  const [value, set] = useState(calmer.matches)
  useEffect(() => {
    const change = () => set(calmer.matches)
    calmer.addEventListener('change', change)
    return () => calmer.removeEventListener('change', change)
  }, [])
  return value
}

function Collection({ reduced }) {
  const [active, setActive] = useState('sa-java') // cùng chai vừa mở ở đầu trang
  const pressed = useRef(null)
  function choose(id, card) {
    if (id === active) return
    pressed.current = [card, card.getBoundingClientRect().top]
    setActive(id)
  }
  // Trên điện thoại, thẻ phía trên đóng lại sẽ kéo trang lên. Giữ thẻ vừa chạm đứng yên dưới ngón tay.
  useLayoutEffect(() => {
    if (!pressed.current) return
    const [card, top] = pressed.current
    pressed.current = null
    window.scrollBy({ top: card.getBoundingClientRect().top - top, behavior: 'instant' })
  }, [active])
  return <section className="collection wrap" id="tinh-dau" tabIndex="-1" aria-labelledby="collection-title">
    <h2 id="collection-title">Chọn một mùi hương</h2>
    <div className="cards">
      {products.map(({ id, name, image, size, scent, detail, volume, wisp }) => {
        const on = active === id
        return <article key={id} className={'card ' + id + (on ? ' on' : '')}>
          <button aria-expanded={on} aria-controls={id} onClick={(e) => choose(id, e.currentTarget)}>
            <span className="window">
              {on && !reduced && <Wisp {...wisp} />}
              <img src={image} width={size[0]} height={size[1]} alt="" draggable="false" />
            </span>
            <span className="name">{name}</span>
            <span className="scent">{scent}</span>
          </button>
          <div id={id} className="detail" hidden={!on}>
            <p>{detail}</p>
            <p className="volume">Dung tích {volume}</p>
          </div>
        </article>
      })}
    </div>
  </section>
}

function Page({ replay, reduced }) {
  return <>
    <Collection reduced={reduced} />
    <section className="origin" id="nguon-goc" tabIndex="-1" aria-labelledby="origin-title">
      <figure><img src={garden} width="1672" height="941" alt="Vườn thảo dược của HTX Nông nghiệp xanh Gò Nổi nhìn từ trên cao" /></figure>
      <div className="story">
        <img src={products[2].image} width="526" height="622" alt="Chai và hộp tinh dầu Tràm trà Gò Nổi 10 ml" />
        <div>
          <h2 id="origin-title">Nguồn gốc</h2>
          <p className="lead">Tinh dầu tràm trà 10 ml được sản xuất bởi HTX Nông nghiệp xanh Gò Nổi.</p>
          <p>TA Nature giới thiệu sản phẩm cùng thông tin về đơn vị sản xuất và mã lô.</p>
        </div>
      </div>
    </section>
    <footer className="wrap">
      <p className="tagline">TA Nature – Từ những vùng trồng Việt.</p>
      <div>
        <img src={logo} className="logo" width="480" height="144" alt="TA Nature" />
        <button className="pill" onClick={replay}><Icon d="M3 4v6h6M3 10a9 9 0 1 1 1 7" />Mở hương lại</button>
      </div>
    </footer>
  </>
}

function App() {
  const reduced = useReduced()
  const [open, setOpen] = useState(calmer.matches)
  const [step, setStep] = useState(0)
  const [ripples, setRipples] = useState([])
  const target = useRef(null), title = useRef(null), first = useRef(true), count = useRef(0)

  function tap(e) {
    if (step >= 3) return
    setStep((n) => Math.min(3, n + 1))
    const box = e.currentTarget.getBoundingClientRect(), key = ++count.current
    // Bàn phím không có tọa độ: gợn sóng nở từ giữa chai
    const point = e.detail ? [e.clientX - box.left, e.clientY - box.top] : [box.width / 2, box.height / 2]
    setRipples((list) => [...list.slice(-2), [key, ...point]])
  }
  function replay() {
    setStep(0)
    setRipples([])
    setOpen(false)
  }

  useEffect(() => { if (reduced) setOpen(true) }, [reduced])
  useEffect(() => {
    if (step !== 3 || open) return
    const timer = setTimeout(() => setOpen(true), reduced ? 0 : RELEASE)
    return () => clearTimeout(timer)
  }, [step, open, reduced])
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('locked', !open)
    window.scrollTo({ top: 0, behavior: 'instant' })
    if (!first.current) (open ? title : target).current.focus({ preventScroll: true })
    first.current = false
  }, [open])

  return <main>
    <section className={'hero ' + (open ? 'opened' : 'intro') + ' beat-' + step}>
      {!open && <h1 className="flank"><span>Tinh dầu</span> <span>TA Nature</span></h1>}
      <Stage step={step} open={open} reduced={reduced} />
      <header className="wrap">
        <img className="logo" src={logo} width="480" height="144" alt="TA Nature" />
        {open ? <nav aria-label="Các mục trên trang">
          <button onClick={() => goTo('tinh-dau')}>Tinh dầu</button>
          <button onClick={() => goTo('nguon-goc')}>Nguồn gốc</button>
        </nav> : <button className="skip" onClick={() => setOpen(true)}>Bỏ qua</button>}
      </header>
      {open ? <div className="message wrap">
        <h1 ref={title} tabIndex="-1"><span>Chạm nhẹ,</span> <span>hương Việt</span> <span>lan xa.</span></h1>
        <button className="pill" onClick={() => goTo('tinh-dau')}>Khám phá tinh dầu<Icon d="M12 4v16m-6-6 6 6 6-6" /></button>
      </div> : <>
        <button ref={target} className="tap" onClick={tap} disabled={step === 3} aria-label="Chạm chai để mở hương" aria-describedby="guide">
          {ripples.map(([key, x, y]) => <i key={key} className="ripple" style={{ left: x, top: y }} />)}
        </button>
        <div className="prompt">
          <p id="guide" aria-live="polite"><span key={step}>{prompts[step]}</span></p>
          <div className="dots" role="img" aria-label={step + ' trên 3 lần chạm'}>
            {[1, 2, 3].map((n) => <i key={n} className={step >= n ? 'filled' : ''} />)}
          </div>
        </div>
      </>}
    </section>
    {open && <Page replay={replay} reduced={reduced} />}
  </main>
}

createRoot(document.getElementById('root')).render(<App />)
