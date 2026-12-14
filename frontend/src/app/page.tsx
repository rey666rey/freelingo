import { cookies } from 'next/headers'
import { ArrowRight, Map, MessagesSquare, Headphones } from 'lucide-react'
import { Guest } from '@/linger/Auth'
export default async function Landing() {
  const signed = (await cookies()).has('refresh_token')
  const closed = process.env.ALLOW_REGISTRATION === 'false'
  const start = (
    <a className="btn primary" href={signed ? '/dashboard' : closed ? '/login' : '/register'}>
      {signed ? 'Продолжить' : closed ? 'Войти в кабинет' : 'Начать учиться'} <ArrowRight size={21} />
    </a>
  )
  return (
    <div className="welcome" id="top">
      <div className="sky">
        <header className="wrap">
          <a href="#top">
            <img src="/linger/logo.png" alt="Linger" />
          </a>
          <nav>
            <a href="#course">О курсе</a>
            <a href="#practice">Урок в кафе</a>
            <a href="#faq">Вопросы</a>
          </nav>
          <a className="btn compact" href={signed ? '/dashboard' : '/login'}>
            {signed ? 'Мой кабинет' : 'Войти'}
          </a>
        </header>
        <main className="wrap hero">
          <div className="intro">
            <h1>
              Английский
              <br />
              <span>с огоньком!</span>
            </h1>
            <p>
              Пройди 12 юнитов Empower A1 Starter вместе с Тигрокотом. Слушай
              диалоги, тренируй речь и разбирай ошибки с Lingu.
            </p>
            <div className="actions">
              {start}
              {signed ? (
                <a href="/plan">
                  Карта курса <ArrowRight size={18} />
                </a>
              ) : (
                closed ? <span>Доступ по приглашению</span> : <Guest />
              )}
            </div>
          </div>
          <div className="scene">
            <div className="speech">Hello!</div>
            <div className="pet">
              <img src="/linger/cat1.svg" alt="Тигрокот" />
              <span className="stars">✦</span>
            </div>
          </div>
        </main>
        <img src="/linger/clouds.svg" className="clouds" alt="" />
      </div>
      <section className="wrap section" id="course">
        <h2>Как устроен курс?</h2>
        <div className="cards">
          <div className="card">
            <Map size={50} />
            <h3>От Hello! до Plans</h3>
            <p>
              Следуй по карте курса. В каждом юните есть три раздела и
              повторение.
            </p>
          </div>
          <div className="card">
            <Headphones size={50} />
            <h3>Живой английский</h3>
            <p>
              Слушай записи, смотри интервью и учись заказывать еду, знакомиться
              и строить планы.
            </p>
          </div>
          <div className="card">
            <MessagesSquare size={50} />
            <h3>Помощь Lingu</h3>
            <p>
              Разбери ошибку вместе с ИИ-репетитором или сохрани новое слово в
              личный словарь.
            </p>
          </div>
        </div>
      </section>
      <section className="wrap finish" id="practice">
        <div>
          <img src="/linger/breakfast.svg" alt="" />
        </div>
        <div>
          <b>Unit 3 · Food and drink</b>
          <h2>Закажем завтрак?</h2>
          <p>Изучи меню кафе и послушай, что заказали Меган и София.</p>
          <br />
          {signed ? (
            <a href="/plan?unit=3&block=3c" className="btn primary">
              Перейти к уроку 3C
            </a>
          ) : (
            closed ? start : <Guest cafe />
          )}
        </div>
      </section>
      <section className="wrap faq section" id="faq">
        <h2>Частые вопросы</h2>
        {[
          [
            'Можно начать с нуля?',
            'Да, курс начинается со знакомства и первых фраз на английском. В разделе 1A есть объяснение на русском.',
          ],
          [
            'Как вернуться к заданию?',
            'Войди в тот же аккаунт и открой «Мой план». Проверенные ответы сохраняются в твоём профиле.',
          ],
          [
            'Что означают уровни Тигрокота?',
            'Опыт за занятия помогает Тигрокоту расти. Уровень курса при этом остаётся A1.',
          ],
          [
            'Как повторить слова?',
            'Открой набор своего юнита в разделе «Лексика» или вернись к сохранённым словам в словаре.',
          ],
        ].map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
      <footer className="wrap">
        <img src="/linger/logo.png" alt="Linger" />
        {start}
        <a href="#top">Наверх ↑</a>
      </footer>
    </div>
  )
}
