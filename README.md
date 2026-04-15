# Notes App MVP с внешним MCP (Filesystem)

Простое учебное приложение для заметок.  
Backend работает с заметками только через **внешний MCP server**.

## Какой MCP server используется

Проект зафиксирован на одном варианте:

- `@modelcontextprotocol/server-filesystem`

Одновременно несколько режимов (memory/filesystem) не используются.

## Какие MCP tools используются

- `write_file` — сохранить заметку
- `list_directory` — получить список файлов заметок
- `read_file` — прочитать текст заметки
- `create_directory` + `move_file` — удалить заметку (переместить в `.deleted_notes`)

## Финальный сценарий (для демонстрации)

1. **Save note**
   - Frontend: `POST /api/notes`
   - Backend: вызывает MCP tool `write_file`
2. **List notes**
   - Frontend: `GET /api/notes`
   - Backend: вызывает MCP tools `list_directory` + `read_file`
3. **Search notes**
   - Frontend: `GET /api/search?q=...`
   - Backend: вызывает MCP tools `list_directory` + `read_file`, затем фильтрует результат по `q`

## API

- `POST /api/notes` — сохранить заметку, body: `{ "text": "..." }`
- `GET /api/notes` — список заметок
- `GET /api/search?q=...` — поиск заметок
- `PATCH /api/notes/:id` — отметить заметку как выполненную/неактуальную, body: `{ "done": true|false }`
- `DELETE /api/notes/:id` — удалить заметку

## Как подключить внешний MCP server

В `.env`:

- `MCP_SERVER_COMMAND=npx`
- `MCP_SERVER_ARGS=["-y","@modelcontextprotocol/server-filesystem","."]`
- `MCP_NOTES_DIR=.`

Подключение выполняется в `src/services/mcpClient.js` через MCP client + `stdio` transport.

## Как запустить проект

1. Установить зависимости:
   - `npm install`
2. Создать `.env` (можно на основе `.env.example`)
3. Запустить:
   - `npm start`
4. Открыть:
   - `http://localhost:3000`

## Why this project matches the assignment

- Это собственный отдельный проект Notes App (MVP).
- Он подключается к **внешнему** MCP server (`@modelcontextprotocol/server-filesystem`).
- Backend не хранит данные напрямую в своей логике.
- Весь storage/search идёт через MCP tools (`write_file`, `list_directory`, `read_file`).
