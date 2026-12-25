# CollabIDE - Real-time Code Collaboration

CollabIDE is a web-based code editor where several people can join a room, write code together in real time and run it in the browser.

**Live demo:** https://collab-ide-livid.vercel.app/

> The server is hosted on Render and may be asleep after a period of inactivity. The first connection can take up to a minute.

## Features

- Create a room with a unique ID, or join one using its ID
- Real-time code sync between everyone in the room
- Live member list with join and leave notifications
- Copy Room ID and Leave Room buttons
- Run code in 16 languages, with output shown in a panel
- Syntax highlighting that follows the selected language
- Automatic reconnection after a network drop
- Code runs are limited to 10 per minute per IP address
- Browser access to the server is restricted to allowed sites
- Room code is kept in server memory for 24 hours after everyone leaves, with a copy saved in each member's browser

## Supported Languages

Python 3, Java, C, C++, C#, Node.js, Ruby, Go, Scala, Bash, SQL, Pascal, PHP, Swift, Rust and R

## Tech Stack

| Part | Technologies |
|---|---|
| Frontend | React, React Router, CodeMirror 5, Bootstrap |
| Backend | Node.js, Express |
| Real-time communication | Socket.IO |
| Code execution | JDoodle Compiler API |
| Hosting | Vercel (frontend), Render (backend) |

## Project Structure

```
CollabIDE/
├── client/              # React frontend
│   ├── public/
│   └── src/
│       ├── components/  # Home, EditorPage, Editor, Client
│       ├── Actions.js   # Socket event names
│       └── Socket.js    # Socket connection setup
└── server/              # Express and Socket.IO backend
    ├── Actions.js
    └── index.js
```

## Getting Started

### Prerequisites

- Node.js 18 or later
- A Client ID and Client Secret from the [JDoodle Compiler API](https://www.jdoodle.com/compiler-api)

### 1. Clone the repository

```bash
git clone https://github.com/Ashubegum-11/CollabIDE.git
cd CollabIDE
```

### 2. Start the server

Create `server/.env`:

```
jDoodle_clientId=your_client_id
jDoodle_clientSecret=your_client_secret
PORT=5000
```

`CLIENT_ORIGIN` is optional. It is a comma-separated list of sites allowed to call the server, and defaults to the live demo and `http://localhost:3000`.

Then run:

```bash
cd server
npm install
npm start
```

### 3. Start the client

Create `client/.env`:

```
REACT_APP_BACKEND_URL=http://localhost:5000
```

Then, in a second terminal:

```bash
cd client
npm install
npm start
```

Open http://localhost:3000.

## Running Tests

```bash
cd client
npm test
```

## How to Use

1. Click **New Room** to generate a room ID, or paste an existing one.
2. Enter a username and click **JOIN**.
3. Share the room ID with your teammates using **Copy Room ID**.
4. Choose a language, write your code and click **Run Code**.

## Known Limitations

- If two people type at exactly the same moment, one edit can overwrite the other.
- Room code is not stored in a database, so it is lost from the server when it restarts or sleeps.
- The selected language is not synced between members.
- Programs that need keyboard input are not supported.

## Future Improvements

- Conflict-free editing with Yjs
- Permanent room storage with a database
- Shared language selection and custom program input

## Author

**Ashu Begum** - [GitHub](https://github.com/Ashubegum-11)
