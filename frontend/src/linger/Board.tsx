'use client'
import { ArrowRight, ChevronRight, Check, BookOpen } from 'lucide-react'
import { useCourse, type Lesson } from './course'
import { Buddy } from './Growth'
import { levels, formatXP } from './rank'
export function Bar({ rows }: { rows: Lesson[] }) {
  return (
    <div className="meter">
      <div
        style={{
          width:
            (100 * rows.filter((l) => l.is_completed).length) /
              (rows.length || 1) +
            '%',
        }}
      />
    </div>
  )
}
export function LessonLink({
  lesson: l,
  current,
}: {
  lesson: Lesson
  current: Lesson
}) {
  return (
    <a
      className={
        'lesson ' +
        (l.is_completed ? 'done' : l.id === current.id ? 'current' : '')
      }
      href={'/lesson/' + l.id}
    >
      <span
        className="square"
        style={{ background: l.is_completed ? '#b9ebd5' : '#e6d9ff' }}
      >
        {l.is_completed ? <Check size={18} /> : <BookOpen size={18} />}
      </span>
      <span>
        <b>{l.short_title || l.title.split(' · ').pop()}</b>
        <small>
          {l.is_completed
            ? 'Пройдено'
            : l.id === current.id
              ? 'Текущий урок'
              : 'Практика'}{' '}
          · {l.estimated_minutes} мин{' '}
          {l.stars ? (
            <span className="earnedStars" aria-label={l.stars + ' из 3 звёзд'}>
              {'★'.repeat(l.stars)}
            </span>
          ) : null}
        </small>
      </span>
      <span className="circle end">
        <ChevronRight />
      </span>
    </a>
  )
}
export default function Board({ progress = false }: { progress?: boolean }) {
  const { course, message } = useCourse()
  if (!course) return <p>{message}</p>
  const { current: l, day, units, rows, stats: s } = course
  const unit = units.find((u) => u.id === l.unit_id),
    block = unit?.blocks.find((b) => b.id === l.block_id)
  const done = rows.filter((l) => l.is_completed).length
  const accuracy = s.total_exercises
    ? Math.round((s.exercises_correct * 100) / s.total_exercises) + '%'
    : '—'
  return (
    <>
      <div className="board">
        <section className="hero panel">
          <div className="copy">
            <span className="tag">
              {progress
                ? 'Empower A1 Starter'
                : 'Unit ' +
                  (block?.label || (unit?.number ?? '') + ' Review') +
                  ' · ' +
                  l.estimated_minutes +
                  ' мин'}
            </span>
            <h2>
              {progress
                ? done + ' из ' + rows.length + ' уроков'
                : block?.title || unit?.title}
            </h2>
            <p>
              {progress
                ? 'Правильных ответов за курс · ' + accuracy
                : l.short_title}
            </p>
            <a className="btn" href={'/lesson/' + l.id}>
              {done === rows.length
                ? 'Повторить урок'
                : done
                  ? 'Продолжить'
                  : 'Начать урок'}{' '}
              <ArrowRight size={19} />
            </a>
          </div>
          <img
            className="breakfast"
            alt=""
            src={
              unit?.number === 3 ? '/linger/breakfast.svg' : '/linger/fire.svg'
            }
          />
          <img className="cloud" alt="" src="/linger/clouds.svg" />
        </section>
        <Buddy xp={s.total_xp} />
        <section className="panel lessons">
          <div className="between">
            <h2>
              {progress
                ? 'Результаты'
                : day.length
                  ? 'Уроки на сегодня'
                  : 'Повторение'}
            </h2>
            <strong>
              {!progress &&
                day.filter((x) => x.is_completed).length + ' / ' + day.length}
            </strong>
          </div>
          <Bar rows={progress ? rows : day} />
          {progress ? (
            <div className="stats">
              <p>
                Заданий выполнено <b>{s.total_exercises}</b>
              </p>
              <p>
                Верных ответов <b>{s.exercises_correct}</b>
              </p>
              <p>
                Слов освоено <b>{s.vocabulary_mastered}</b>
              </p>
            </div>
          ) : (
            (day.length ? day : [l]).map((x) => (
              <LessonLink key={x.id} lesson={x} current={l} />
            ))
          )}
          <div className="under">
            <a className="link" href="/plan">
              Весь план <ArrowRight size={17} />
            </a>
          </div>
        </section>
        <section className="panel skills">
          <div className="between">
            <h2>Учебный план</h2>
            <b>
              {done} / {rows.length}
            </b>
          </div>
          <Bar rows={rows} />
          <a href="/plan" className="link">
            Unit {unit?.number} · {unit?.title} <ArrowRight size={18} />
          </a>
        </section>
        <section className="panel series">
          <div className="row">
            <img width="45" alt="" src="/linger/fire.svg" />
            <div>
              <h2>{s.current_streak}</h2>Дней подряд
            </div>
          </div>
          <a href={progress ? '/vocabulary' : '/progress'} className="link">
            {progress ? 'Лексика' : 'Мой прогресс'} <ArrowRight size={18} />
          </a>
        </section>
      </div>
      {progress && (
        <section className="panel journey">
          <h2>Путь Тигрокота</h2>
          <p>
            Опыт сохраняется при переходе на следующий курс. За юнит A1 ты
            получишь 500 XP за задания, 300 за уроки и 200 за завершение юнита.
          </p>
          <div className="journeyLevels">
            {levels.map((key) => {
              const value = s.course_xp?.[key]
              return (
                <div key={key}>
                  <b>{key}</b>
                  <small>
                    {value === undefined
                      ? 'Впереди'
                      : formatXP(value) + ' / 12 000 XP'}
                  </small>
                  <div className="meter">
                    <div style={{ width: (value || 0) / 120 + '%' }} />
                  </div>
                </div>
              )
            })}
          </div>
          <small>
            Звёзды за точность · ★ до 60% · ★★ от 60% · ★★★ от 90%. Ошибки не
            уменьшают опыт.
          </small>
        </section>
      )}
      {progress && (
        <div className="units">
          {units.map((u) => {
            const list = rows.filter((x) => x.unit_id === u.id)
            return (
              <a key={u.id} href={'/plan?unit=' + u.number} className="panel">
                <small>
                  Unit {u.number} · {list.filter((x) => x.is_completed).length}{' '}
                  / {list.length}
                </small>
                <h3>{u.title}</h3>
                <small>{formatXP(s.unit_xp?.[u.id] || 0)} / 1 000 XP</small>
                <Bar rows={list} />
              </a>
            )
          })}
        </div>
      )}
    </>
  )
}
