'use client'
import { useEffect, useRef, useState } from 'react'
import { Pause, Play, Zap } from 'lucide-react'
import { apiFetch } from '@/lib/api'
import { formatXP, growth, rank, type Rewards } from './rank'
const names = [
  'Искорка',
  'Ученик',
  'Лакомка',
  'Чародей',
  'Левитатор',
  'Искатель',
  'Путешественник',
  'Архимаг',
  'Хранитель',
  'Легенда',
]
const phrases = [
  [
    'Ещё один урок вместе?',
    'Смотри, искорки!',
    'Кажется, я подрос!',
    'Скоро что-то случится…',
  ],
  [
    'Ready? Начнём?',
    'Look! Искорки!',
    'I’m growing! Видишь?',
    'Almost there! Ещё чуть-чуть!',
  ],
  [
    'Let’s learn together!',
    'Look at those sparks!',
    'I feel stronger today!',
    'Something is about to happen…',
  ],
  [
    'What shall we explore today?',
    'We’re making sparks fly!',
    'I can feel the magic growing.',
    'I’m on the verge of transforming!',
  ],
]
export function Meter({ xp }: { xp: number }) {
  const { n, hi, percent, left } = growth(xp)
  return (
    <div className="petMeter">
      <div className="xpLine">
        <b>
          <Zap size={19} fill="#ffce3f" />
          {formatXP(xp)} XP
        </b>
        <strong>{hi ? percent + '%' : 'MAX'}</strong>
      </div>
      <div
        role="progressbar"
        aria-label="Прогресс Тигрокота"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="growthTrack"
      >
        <div style={{ width: percent + '%' }} />
        {[25, 50, 75].map((x) => (
          <i key={x} style={{ left: x + '%' }} />
        ))}
      </div>
      <p>
        {hi ? (
          <>
            До уровня {n + 1} ещё <b>{formatXP(left)} XP</b>
          </>
        ) : (
          'Тигрокот достиг максимального уровня'
        )}
      </p>
    </div>
  )
}
export function Buddy({ xp }: { xp: number }) {
  const { n, stage, hi } = growth(xp)
  const video = useRef<HTMLVideoElement>(null)
  const [playing, set] = useState(false),
    [fallback, fail] = useState(false)
  useEffect(() => {
    let url = '',
      alive = true
    const el = video.current!
    apiFetch('/mascot')
      .then(async (res) => {
        if (!res.ok) throw Error()
        const blob = await res.blob()
        if (!alive) return
        el.src = url = URL.createObjectURL(blob)
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
          el.play().catch(() => {})
      })
      .catch(() => {
        if (alive) fail(true)
      })
    return () => {
      alive = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [n])
  return (
    <section className="panel buddy">
      <div className="between petHeader">
        <div className="rank">
          <div className="rankNum">{n}</div>
          <div>
            <span>Уровень Тигрокота</span>
            <h2>{names[n - 1]}</h2>
          </div>
        </div>
        {!fallback && (
          <button
            className="player circle"
            onClick={() =>
              playing ? video.current?.pause() : video.current?.play()
            }
            aria-label={playing ? 'Пауза' : 'Воспроизвести'}
          >
            {playing ? <Pause size={18} /> : <Play size={18} />}
          </button>
        )}
      </div>
      <div className="sparkScene" data-stage={stage} data-playing={playing}>
        {fallback ? (
          <img className="film" alt="Тигрокот" src="/linger/cat1.svg" />
        ) : (
          <video
            muted
            playsInline
            loop
            className="film"
            aria-label="Тигрокот"
            ref={video}
            onPlay={() => set(true)}
            onPause={() => set(false)}
            onError={() => fail(true)}
          />
        )}
        <div className="magic" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
      </div>
      <div className="petWords">
        {hi
          ? phrases[Math.min(3, Math.floor(xp / 12000))][stage]
          : 'We did it together!'}
      </div>
      <div className="petFoot">
        <Meter xp={xp} />
      </div>
    </section>
  )
}
export function RewardCard({
  result,
  initial,
}: {
  result: Rewards
  initial: number
}) {
  const [show, toggle] = useState(rank(result.total) > rank(initial))
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (show && !dialog.current?.open) dialog.current?.showModal()
  }, [show])
  return (
    <div className="rewardCard">
      <div className="rewardStars" aria-label={result.stars + ' из 3 звёзд'}>
        {[1, 2, 3].map((i) => (
          <span
            key={i}
            style={{ color: i <= result.stars ? '#ffd24a' : '#f3ded6' }}
          >
            ★
          </span>
        ))}
      </div>
      <div className="xpLine">
        Задания <b>+{result.exercises} XP</b>
      </div>
      <div className="xpLine">
        Завершение урока <b>+{result.lesson} XP</b>
      </div>
      {result.bonus > 0 && (
        <div className="xpLine">
          Бонус за юнит <b>+{result.bonus} XP</b>
        </div>
      )}
      <div className="xpLine rewardTotal">
        Итого за урок{' '}
        <b>+{result.exercises + result.lesson + result.bonus} XP</b>
      </div>
      <strong>Тигрокот · Уровень {rank(result.total)}</strong>
      <Meter xp={result.total} />
      {show && (
        <dialog
          className="rise"
          ref={dialog}
          onClose={() => toggle(false)}
          aria-label="Новый уровень"
        >
          <div className="cabinet">
            <h2>Тигрокот стал сильнее!</h2>
            <Buddy xp={result.total} />
            <button className="btn" onClick={() => dialog.current?.close()}>
              Продолжить
            </button>
          </div>
        </dialog>
      )}
    </div>
  )
}
