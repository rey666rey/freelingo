'use client'
import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'

export function Greeting() {
  const video = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    const player = video.current
    if (!player || !window.matchMedia) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => {
      if (motion.matches) player.pause()
      else void player.play().catch(() => {})
    }
    update()
    motion.addEventListener('change', update)
    return () => motion.removeEventListener('change', update)
  }, [])
  return (
    <>
      <svg
        width="0"
        height="0"
        style={{ position: 'absolute' }}
        aria-hidden="true"
      >
        <defs>
          <filter id="hello-white" colorInterpolationFilters="sRGB">
            <feComponentTransfer>
              <feFuncR type="linear" slope="1.01" />
              <feFuncG type="linear" slope="1.09" />
              <feFuncB type="linear" slope="1.18" />
            </feComponentTransfer>
          </filter>
        </defs>
      </svg>
      <button
        type="button"
        className="helloFrame"
        aria-label={
          playing ? 'Приостановить приветствие' : 'Воспроизвести приветствие'
        }
        onClick={() => {
          const player = video.current
          if (player?.paused) void player.play().catch(() => {})
          else player?.pause()
        }}
      >
        <video
          className="hello"
          ref={video}
          muted
          loop
          playsInline
          preload="metadata"
          poster="/downloads/hello.jpg"
          src="/downloads/Hello.mp4"
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        />
        <span aria-hidden="true">
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </span>
      </button>
    </>
  )
}
export function ExtensionBanner() {
  const help = useRef<HTMLDialogElement>(null)
  return (
    <>
      <section id="extension" className="wrap ext-promo">
        <div className="ext-art" aria-hidden="true">
          <div className="ext-window">
            <div className="ext-dots">
              <i></i>
              <i></i>
              <i></i>
            </div>
            <div className="ext-article">
              <em></em>
              <em></em>How <mark>lovely</mark>!<em></em>
              <em></em>
            </div>
          </div>
          <div className="ext-word">
            <img src="/linger/logo.png" alt="" />
            <strong>lovely</strong>милый, чудесный<div>✓ &nbsp;В словаре</div>
          </div>
          <svg className="ext-pointer" viewBox="0 0 42 48">
            <path
              d="M4 3L38 23L24 25L32 39L23 44L15 29L5 39Z"
              stroke="#662039"
              strokeWidth="4"
              strokeLinejoin="round"
              fill="white"
            />
          </svg>
          <svg className="ext-spark" viewBox="0 0 50 60">
            <path
              d="M25 3Q27 26 47 30Q28 33 25 57Q21 34 3 30Q22 26 25 3Z"
              stroke="#662039"
              strokeWidth="4"
              strokeLinejoin="round"
              fill="#ffda60"
            />
          </svg>
        </div>
        <div className="ext-pitch">
          <b>
            <span className="ext-chrome"></span>Linger для Chrome
          </b>
          <h2>Лови слова на лету!</h2>
          <p>
            Выдели слово на странице и добавь его в словарь Linger. А Тигрокот
            напомнит, когда пора заниматься.
          </p>
          <small className="desktopHint">
            Для установки открой эту страницу в Chrome на компьютере.
          </small>
          <div className="ext-cta">
            <a
              className="btn primary"
              download="Linger-Chrome.zip"
              href="/downloads/Linger-Chrome.zip"
            >
              <svg
                width="23"
                height="23"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 3v12m-5-5 5 5 5-5M3 16v4h18v-4" />
              </svg>
              Скачать расширение
            </a>
            <button
              id="help"
              type="button"
              aria-haspopup="dialog"
              onClick={() => help.current?.showModal()}
            >
              Как установить?
            </button>
          </div>
        </div>
      </section>
      <dialog ref={help} aria-labelledby="install-title">
        <form method="dialog">
          <button aria-label="Закрыть">×</button>
        </form>
        <h3 id="install-title">Установка в Chrome на компьютере</h3>
        <ol>
          <li>Скачай ZIP и распакуй его в постоянную папку.</li>
          <li>
            Открой <code>chrome://extensions</code> и включи «Режим
            разработчика».
          </li>
          <li>
            Нажми «Загрузить распакованное расширение» и выбери папку с
            manifest.json.
          </li>
          <li>
            Войди в <a href="https://lang.reyrey.space/login">Linger</a> в том
            же профиле Chrome и закрепи расширение на панели.
          </li>
        </ol>
      </dialog>
    </>
  )
}
