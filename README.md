<p align="center">
  <img src="frontend/public/linger/logo.png" width="228" alt="Linger">
</p>

<h1 align="center">Linger · Английский с огоньком</h1>

<p align="center">
  Британский английский для русскоязычных учеников.<br>
  Проходи уроки Empower, разбирай ошибки с Lingu и расти вместе с Тигрокотом.
</p>

<p align="center">
  <a href="https://lang.reyrey.space"><strong>Открыть Linger</strong></a> ·
  <a href="https://lang.reyrey.space/plan">Мой план</a> ·
  <a href="https://lang.reyrey.space/downloads/Linger-Chrome.zip">Расширение для Chrome ↓</a>
</p>

---

**Сейчас доступен Empower A1 Starter** — 12 юнитов, 109 уроков и 1 168 заданий в опубликованной версии курса. Система опыта рассчитана на путь от A1 до B2. Курсы A2, B1 и B2 пока не опубликованы.

[Возможности](#features) · [С чего начать анализ](#start) · [Карта кода](#code) · [Локальный запуск](#local) · [Выкладка](#release)

<a id="features"></a>
## Как устроено обучение

<img align="right" src="frontend/public/linger/cat1.svg" alt="Тигрокот" width="128">

1. **Главная** показывает текущий урок, уровень Тигрокота и сколько XP осталось до следующего уровня.
2. **Мой план** объединяет уроки по юнитам. Можно продолжить с первого незавершённого блока или вернуться к пройденному.
3. **Урок** сочетает грамматику, чтение, аудио, видео и письменную практику. В уроках с правилами они открываются справа, на телефоне — по кнопке «Правила».
4. **Разбор ошибки** показывает ответ ученика и, где применимо, верный вариант и правило. Нажатие на Lingu запускает персональный разбор. Можно задать уточняющий вопрос и решить задание заново.
5. **Прогресс** показывает результаты и рост Тигрокота. У него 10 уровней и промежуточные стадии. В кабинете видна анимация текущего уровня.

### От выделенного слова до своей карточки

Выдели в уроке слово или предложение, чтобы получить русский перевод. Для слова важен контекст. Например, в *open a bank account* слово **bank** означает «банк», а в *sit on the river bank* — «берег».

| Раздел | Что в нём хранится |
| --- | --- |
| [Лексика](https://lang.reyrey.space/vocabulary) | Тематические наборы курса. Можно повторять карточки и вводить ответы с клавиатуры. Прогресс тренировок сохраняется в браузере. |
| [Мой словарь](https://lang.reyrey.space/dictionary) | Личные слова и фразы активного учебного плана. Сюда попадают слова из уроков и расширения. |
| [Linger для Chrome](https://lang.reyrey.space/#extension) | Позволяет добавить выделение с сайта, указать или запросить перевод и настроить напоминания о занятиях. |

<a id="start"></a>
## С чего начать анализ проекта

> **Для нового чата с Codex.** Продукт называется **Linger**. Имя `freelingo` сохранилось в адресе репозитория и инфраструктуре. В продакшене включён `EMPOWER_ONLY=true`. В коде есть и другие языки, генераторы и режимы исходного проекта. Проверяй, доступны ли они из текущего интерфейса.

1. Прочитай [AGENTS.md](AGENTS.md) и [DEVELOPMENT.md](DEVELOPMENT.md). Проверь ветку, последний коммит и локальные изменения через `git status -sb` и `git log -1 --oneline`.
2. Найди экран в таблице ниже. Проследи действие от компонента через [клиент API](frontend/src/lib/api.ts) до обработчика FastAPI и источника данных.
3. Для ошибки в уроке уточни юнит, название, тип задания и текст вопроса. `/lesson/42` указывает на запись конкретного плана. У другого ученика тот же урок может иметь другой ID.
4. Сверь [спецификацию уроков](specs/study-plan.instructions.md) и [учебных ресурсов](specs/learning-resources.instructions.md) с текущим кодом и конфигурацией. Отдельно проверь наличие материалов, которые не входят в Git.

<a id="code"></a>
## Карта кода

Фронтенд — Next.js 16 App Router, React и TypeScript. Бэкенд — FastAPI на Python 3.14. PostgreSQL 16 хранит планы, ответы и карточки. Redis 7 используется для кеша и временных данных. Доступ к внешним провайдерам проходит через бэкенд.

| Что меняем | С чего начать |
| --- | --- |
| Лендинг, приветствие, баннер расширения | [Главная страница](frontend/src/app/page.tsx) · [LandingExtras](frontend/src/linger/LandingExtras.tsx) |
| Навигация, кабинет, карта, прогресс | [Экраны приложения](frontend/src/app/%28app%29) · [Board](frontend/src/linger/Board.tsx) · [Данные курса](frontend/src/linger/course.ts) |
| Стиль Linger и мобильная вёрстка | [theme.css](frontend/src/linger/theme.css) · [mobile.css](frontend/src/linger/mobile.css) · [Брендовые материалы](frontend/public/linger) |
| Подключение Empower, загрузка медиа | [empower.py](backend/app/routers/empower.py) · [План](frontend/src/app/%28app%29/plan) |
| Навигация по уроку, повторные попытки, проверка | [Страница урока](frontend/src/app/%28app%29/lesson/%5Bid%5D/page.tsx) · [Группы вопросов](frontend/src/components/lesson/LessonQuestionGroup.tsx) · [lessons.py](backend/app/routers/lessons.py) |
| Правила и разбор ошибок | [Панель правил](frontend/src/components/lesson/AuthoredGrammar.tsx) · [Правила для ответов](backend/app/data/en_GB/empower_answer_rules.py) · [Диалог с Lingu](frontend/src/components/lesson/ExerciseAnswerReview.tsx) |
| Перевод выделения | [Всплывающее окно](frontend/src/components/lesson/LessonSelectionTranslation.tsx) · [DeepL](backend/app/services/deepl.py) · [Адаптер LLM](backend/app/services/llm_adapter.py) |
| Словарь и лексика | [Карточки](backend/app/routers/flashcards.py) · [Наборы курса](backend/app/routers/vocabulary.py) · [Прогресс тренировок](frontend/src/linger/vocabularyProgress.ts) |
| XP, уровни и эффекты | [Расчёт наград](backend/app/services/empower_xp.py) · [Пороги уровней](frontend/src/linger/rank.ts) · [Тигрокот](frontend/src/linger/Growth.tsx) |
| Русские тексты | [messages/ru.json](messages/ru.json) и сами [компоненты Linger](frontend/src/linger) |

### Что важно сохранить при изменениях

- **Опыт.** На каждый уровень английского заложено 12 000 XP. Примерно половина приходится на задания, 30% на завершение уроков, остаток на закрытие юнитов. Повтор обновляет ответ и оценку, сохраняя дату первой попытки. Дополнительный XP за тот же вопрос не начисляется.
- **Проверка.** Если сервис не смог оценить письменный ответ, ученик может отправить его снова. При повторном решении прежний результат сохраняется до успешной проверки.
- **Перевод.** Сайт и Chrome используют `POST /api/lessons/{lesson_id}/selection-translation`. Для английского DeepL получает выделение и контекст отдельно. Если ключа нет, сервис недоступен или пропуски в упражнении изменились, запрос обрабатывает LLM. Создание словарной карточки через `/api/flashcards/from-word` — отдельная операция.
- **Материалы.** Порядок вопросов влияет на выбор темы в панели правил. При изменении курса проверь соответствия в `AuthoredGrammar.tsx`, привязки аудио и видео и уже созданные учебные планы.

<a id="local"></a>
## Локальный запуск

> [docker-compose.yml](docker-compose.yml) использует опубликованные образы исходного проекта. Для работы с кодом **Linger** используй [docker-compose.dev.yml](docker-compose.dev.yml).

На macOS установи Docker с Compose, настрой ключи в Keychain по [инструкции разработки](DEVELOPMENT.md) и выполни в корне репозитория следующую команду.

```bash
./run-dev.sh
```

Открой [localhost:3000](http://localhost:3000). Скрипт читает настройки из `.env.dev` и подключает корневой `.env`, если он есть. Имена переменных приведены в [.env.example](.env.example). Для DeepL используется `DEEPL_API_KEY`, для модели Lingu через OpenAI-совместимый API — `OPENAI_LLM_BASE_URL`, `OPENAI_API_KEY`, `OPENAI_MODEL` и необязательный список `OPENAI_FALLBACK_MODELS` через запятую.

### Что отсутствует в чистом клоне

| Материалы | Где их ожидает продакшен |
| --- | --- |
| Экспорт курса и медиа | `server-data/empower/` → `/data/empower` в бэкенде. Точка входа — `course.json`. |
| Анимации Тигрокота | `server-data/mascot/` → `/app/assets/MP4` во фронтенде |
| Приветствие и ZIP расширения | `server-data/landing/` → `/app/frontend/public/downloads` во фронтенде |

Локальный Compose по умолчанию не подключает эти каталоги. Для полного воспроизведения урока нужны доступные тебе материалы и соответствующие подключения томов по образцу [серверной конфигурации](docker-compose.server.yml). Рабочие каталоги `empower/` и `chrome-extension/` также исключены из Git. Обновление архива расширения выполняется отдельно от сборки приложения.

Ключи, данные учеников и материалы издателя хранятся вне репозитория. Подробности — в [описании Docker-окружения](specs/docker.instructions.md).

<a id="release"></a>
## Проверки и выкладка

[Тесты бэкенда](backend/tests) запускаются через `pytest` из `backend/`. Для [фронтенда](frontend/tests) из `frontend/` используются `npm run lint`, `npx tsc --noEmit` и `npm run test:run`. Версии инструментов и подготовка окружения описаны в [руководстве по тестированию](specs/testing.instructions.md).

Изменения приложения в `main` запускают [GitHub Actions](.github/workflows/ci-deploy.yml). После проверок собираются образы с меткой коммита, а [скрипт деплоя](deploy/github-actions-deploy.sh) загружает их из GHCR и проверяет доступность обоих сервисов. **Изменения только в Markdown или `specs/` пропускают этот процесс.**

## Происхождение и лицензия

Linger — независимая модификация [FreeLingo](https://github.com/artcc/freelingo). Автор исходного проекта — [Arturo Carretero Calvo](https://github.com/artcc). Разработка Linger ведётся отдельно, без официальной связи с авторами исходного проекта.

Код распространяется под [GNU AGPL v3.0](LICENSE). При распространении и сетевом использовании изменённой версии сохраняйте авторство, уведомления о правах и доступ к соответствующему исходному коду согласно лицензии.
