# Notes App with MCP

A small full-stack notes application built with Node.js, Express, and an external Model Context Protocol filesystem server.

The project demonstrates how a regular web application can connect to an MCP server, discover its tools, and use them as the storage layer for application data.

## Why MCP Is Used

The backend does not directly create, read, or move note files.

Instead, it connects to:

```text
@modelcontextprotocol/server-filesystem
```

through the MCP SDK and calls the server’s tools.

This separates:

* Application and business logic
* Transport and tool discovery
* Filesystem access
* Data storage operations

## Architecture

```mermaid
flowchart TD
    A["Browser interface"] --> B["Express REST API"]
    B --> C["Notes service"]
    C --> D["MCP client"]
    D --> E["Filesystem MCP server"]
    E --> F["Note files"]
```

The MCP connection uses a standard-input/output transport.

## Key Features

* Create text notes
* List saved notes
* Search notes by text
* Mark notes as completed or active
* Delete notes through a recoverable move operation
* Validate required MCP tools during initialization
* Check MCP connectivity through a health endpoint
* Serve the frontend and API from one Express application

## MCP Tools

The application requires the following tools:

| MCP tool           | Application purpose                         |
| ------------------ | ------------------------------------------- |
| `write_file`       | Create a note or update its completed state |
| `read_file`        | Read a stored note                          |
| `list_directory`   | Find available note files                   |
| `create_directory` | Create the deleted-notes directory          |
| `move_file`        | Move a deleted note into `.deleted_notes`   |

The backend checks that all required tools are available before executing note operations.

## Data Model

Each note is stored as a separate text file:

```text
note-<uuid>.txt
```

The file contains JSON:

```json
{
  "text": "Example note",
  "done": false
}
```

Deleted notes are moved to:

```text
.deleted_notes/
```

This makes deletion recoverable at the storage level instead of immediately destroying the file.

## REST API

| Method   | Endpoint            | Purpose                                  |
| -------- | ------------------- | ---------------------------------------- |
| `POST`   | `/api/notes`        | Create a note                            |
| `GET`    | `/api/notes`        | List notes                               |
| `GET`    | `/api/search?q=...` | Search notes                             |
| `PATCH`  | `/api/notes/:id`    | Update the completed state               |
| `DELETE` | `/api/notes/:id`    | Move a note to deleted storage           |
| `GET`    | `/api/health`       | Check MCP connection and available tools |

## Example Requests

Create a note:

```http
POST /api/notes
Content-Type: application/json

{
  "text": "Review the MCP documentation"
}
```

Update its state:

```http
PATCH /api/notes/:id
Content-Type: application/json

{
  "done": true
}
```

## Tech Stack

* Node.js
* JavaScript
* Express
* Model Context Protocol SDK
* Filesystem MCP Server
* MCP stdio transport
* HTML
* CSS
* Browser Fetch API

## Project Structure

```text
NotesApp_MCP/
├── public/
│   ├── index.html        # Browser interface
│   ├── app.js            # Frontend API calls and rendering
│   └── styles.css
├── src/
│   ├── services/
│   │   ├── mcpClient.js  # MCP connection and tool calls
│   │   └── notesService.js
│   └── server.js         # Express server and REST endpoints
├── .env.example
├── package.json
└── README.md
```

## Getting Started

### Requirements

* Node.js 20 or newer
* npm
* `npx` available in the environment

### Installation

```bash
git clone https://github.com/TatsianaU/NotesApp_MCP.git
cd NotesApp_MCP
npm install
```

Create `.env` from `.env.example`.

Example configuration:

```env
PORT=3000
MCP_SERVER_COMMAND=npx
MCP_SERVER_ARGS=["-y","@modelcontextprotocol/server-filesystem","."]
MCP_NOTES_DIR=.
```

Start the application:

```bash
npm start
```

Open:

```text
http://localhost:3000
```

## Development Mode

```bash
npm run dev
```

The development command runs the Node.js server in watch mode.

## Health Check

After starting the application, open:

```text
http://localhost:3000/api/health
```

A successful response includes the MCP tools discovered by the client:

```json
{
  "ok": true,
  "tools": [
    "read_file",
    "write_file",
    "list_directory"
  ]
}
```

The exact list can contain additional tools provided by the filesystem server.

## Security Note

The final argument in `MCP_SERVER_ARGS` defines the directory that the filesystem MCP server is allowed to access.

Use the smallest appropriate directory and do not expose sensitive folders.

For production use, note storage should be isolated from the source-code directory.

## Current Status

This is a functional educational MVP focused on MCP client integration, external tool discovery, REST API design, and tool-based filesystem operations.

It does not require a language model: the purpose of the project is to demonstrate how an application can use MCP tools as part of its architecture.
