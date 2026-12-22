# Карта учебных заведений Ижевска

Минималистичный веб-сайт с интерактивной картой вузов и колледжей Ижевска.

## Возможности

- Интерактивная карта (Leaflet + OpenStreetMap)
- Кликабельные маркеры с попапами: название, адрес, специальности, ссылка на сайт
- Боковая панель со списком + поиск по названию/специальности
- Фильтры: Все / Вузы / Колледжи
- REST API с валидацией и корректными HTTP-статусами
- Дизайн: Monochromatic SaaS (bg `#fafafa`, text `#111827`, accent `#2563EB`, Inter, 8px grid, radius ≤ 4px)

## Структура

```
izhevsk-edu-map/
├── app.py                 # Flask-приложение + API
├── data/
│   └── institutions.json  # Данные учреждений
├── static/
│   ├── style.css
│   └── app.js
├── templates/
│   └── index.html
├── requirements.txt
├── Procfile               # для Render
├── Dockerfile
└── README.md
```

## Локальный запуск

```bash
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Откройте http://localhost:5000

## Деплой на Render

1. Создайте новый **Web Service** на [render.com](https://render.com)
2. Подключите репозиторий (или загрузите ZIP)
3. Настройки:
   - **Runtime**: Python 3
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `gunicorn app:app --bind 0.0.0.0:$PORT`
4. Deploy

Либо используйте Docker:

```bash
docker build -t izhevsk-edu-map .
docker run -p 10000:10000 izhevsk-edu-map
```

## API

| Метод | Путь | Описание |
|-------|------|----------|
| GET | `/api/institutions` | Список всех учреждений |
| GET | `/api/institutions?type=university` | Только вузы |
| GET | `/api/institutions?type=college` | Только колледжи |
| GET | `/api/institutions?q=информатика` | Поиск |
| GET | `/api/institutions/<id>` | Одно учреждение |
| GET | `/api/health` | Health-check |

### Коды ответов

- `200` — успех
- `400` — некорректный параметр (пустой/неверный type, невалидный id)
- `404` — учреждение не найдено
- `405` — метод не разрешён
- `500` — внутренняя ошибка

### Примеры ошибок

```json
// GET /api/institutions?type=school
{ "error": "Invalid type. Allowed values: university, college" }

// GET /api/institutions/abc
{ "error": "Invalid id. Must be a positive integer." }

// GET /api/institutions/999
{ "error": "Institution with id=999 not found." }
```

## Добавление данных

Отредактируйте `data/institutions.json`. Формат:

```json
{
  "id": 11,
  "name": "Название",
  "type": "university | college",
  "address": "ул. Примерная, 1",
  "lat": 56.85,
  "lon": 53.20,
  "website": "https://example.ru",
  "specialties": ["Специальность 1", "Специальность 2"]
}
```

После изменения данных перезапустите приложение.

## Граничные случаи

- Пустой файл / битый JSON → пустой список, сайт работает
- Некорректный `type` → 400
- Невалидный `id` (строка, 0, отрицательный) → 400
- Несуществующий `id` → 404
- Отсутствующие координаты → маркер не создаётся

## Технологии

- Backend: Python 3.12 + Flask
- Frontend: vanilla JS + Leaflet
- Карта: OpenStreetMap (без API-ключа)
- Шрифт: Inter (Google Fonts)
