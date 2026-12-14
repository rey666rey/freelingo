'use client'
import { useEffect, useState } from 'react'
import { ChevronRight, Map, List, LocateFixed, ArrowRight } from 'lucide-react'
import { useCourse, type Course } from '@/linger/course'
import { LessonLink, Bar } from '@/linger/Board'
export default function Plan() {
  const { course, message } = useCourse()
  return course ? <Roadmap {...course} /> : <p>{message}</p>
}
function Roadmap({ units, rows, current }: Course) {
  const here = units.findIndex((u) => u.id === current.unit_id)
  const [chosen, set] = useState(here),
    [expanded, expand] = useState(current.block_id)
  const [catalog, mode] = useState(false),
    [search, find] = useState('')
  const unit = units[chosen],
    list = rows.filter((l) => l.unit_id === unit.id)
  const target = list.filter((l) => l.block_id === expanded)
  const next =
    target.find((l) => !l.is_completed) ||
    target[0] ||
    list.find((l) => !l.is_completed) ||
    list[0]
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const i = units.findIndex((u) => u.number === Number(params.get('unit')))
    if (i < 0) return
    const b = params.get('block') || units[i].blocks[0].id
    const l = rows.find((l) => l.unit_id === units[i].id && l.block_id === b)
    if (l && params.has('start')) location.replace('/lesson/' + l.id)
    set(i)
    expand(b)
  }, [units, rows])
  function select(i: number, b?: string) {
    set(i)
    expand(
      b ||
        rows.find((l) => l.unit_id === units[i].id && !l.is_completed)
          ?.block_id ||
        units[i].blocks[0].id
    )
    if (innerWidth < 900)
      document.getElementById('unit')?.scrollIntoView({ behavior: 'smooth' })
  }
  return (
    <>
      <div className="course">
        <div>
          <strong>Empower A1 Starter</strong>
          <small>
            {rows.filter((l) => l.is_completed).length} из {rows.length} уроков
            · {units.length} юнитов
          </small>
        </div>
        <a href="/progress">Мой прогресс →</a>
      </div>
      <div className="between toolbar">
        <div className="modes">
          <button aria-pressed={!catalog} onClick={() => mode(false)}>
            <Map className="icon" />
            Карта
          </button>
          <button aria-pressed={catalog} onClick={() => mode(true)}>
            <List className="icon" />
            Список
          </button>
        </div>
        <button className="link" onClick={() => select(here, current.block_id)}>
          <LocateFixed size={18} />К уроку
        </button>
      </div>
      <div className="layout">
        <div className="left">
          {catalog ? (
            <div id="catalog">
              <input
                id="find"
                placeholder="Найти юнит или урок"
                value={search}
                onChange={(e) => find(e.target.value)}
              />
              <div id="results">
                {units.map((u, i) => {
                  const b = u.blocks.find((b) =>
                    [
                      'unit',
                      u.number,
                      u.title,
                      b.label,
                      b.title,
                      ...rows
                        .filter(
                          (l) => l.unit_id === u.id && l.block_id === b.id
                        )
                        .map((l) => l.title),
                    ]
                      .join(' ')
                      .toLowerCase()
                      .includes(search.trim().toLowerCase())
                  )
                  return b ? (
                    <button
                      key={u.id}
                      className={'item ' + (here === i ? 'active' : '')}
                      aria-pressed={i === chosen}
                      onClick={() => select(i, search ? b.id : undefined)}
                    >
                      <span>
                        {u.number}. {u.title}
                        <small>
                          {u.blocks.map((b) => b.label || 'Review').join(' · ')}
                        </small>
                      </span>
                      <ChevronRight />
                    </button>
                  ) : null
                })}
              </div>
            </div>
          ) : (
            <div id="map">
              <img src="/linger/map.svg" className="land" alt="" />
              <div id="stops">
                {units.map((u, i) => {
                  const r = Math.floor(i / 3),
                    c = r % 2 ? 2 - (i % 3) : i % 3
                  const done = rows
                    .filter((l) => l.unit_id === u.id)
                    .every((l) => l.is_completed)
                  return (
                    <button
                      key={u.id}
                      className={
                        'stop ' +
                        (done ? 'done' : i === here ? 'active' : 'future')
                      }
                      style={{
                        left: [17.5, 50, 82.5][c] + '%',
                        top: [88, 287, 481, 672][r] / 7.88 + '%',
                      }}
                      aria-pressed={i === chosen}
                      onClick={() => select(i)}
                    >
                      {u.number}
                      <span className="name">{u.title}</span>
                      {i === here && !done && (
                        <span className="here">Ты здесь</span>
                      )}
                      {done && <span className="stamp">✓</span>}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
        <div>
          <section id="unit" className="panel detail">
            <div className="between">
              <span className="tag">
                Unit {unit.number} из {units.length}
              </span>
              <small>
                {list.filter((l) => l.is_completed).length} из {list.length}{' '}
                пройдено
              </small>
            </div>
            <h2>{unit.title}</h2>
            <Bar rows={list} />
            {next && (
              <a href={'/lesson/' + next.id} className="btn wide">
                {next.is_completed ? 'Повторить' : 'Начать'}{' '}
                {next.block_id.toUpperCase()} <ArrowRight size={18} />
              </a>
            )}
            {unit.blocks.map((b) => {
              const lessons = list.filter((l) => l.block_id === b.id),
                done = lessons.filter((l) => l.is_completed).length,
                open = b.id === expanded
              return (
                <div key={b.id} className={'group ' + (open ? 'open' : '')}>
                  <button
                    className="fold"
                    aria-expanded={open}
                    onClick={() => expand(open ? '' : b.id)}
                  >
                    <span
                      className={
                        'code ' +
                        (done === lessons.length
                          ? 'past'
                          : here === chosen && current.block_id === b.id
                            ? 'now'
                            : '')
                      }
                    >
                      {b.label || 'Review'}
                    </span>
                    <span>{b.title || 'Повторение'}</span>
                    <span className="score">
                      {done}/{lessons.length}
                    </span>
                    <ChevronRight className="icon" />
                  </button>
                  {open &&
                    lessons.map((l) => (
                      <LessonLink key={l.id} lesson={l} current={current} />
                    ))}
                </div>
              )
            })}
          </section>
        </div>
      </div>
    </>
  )
}
