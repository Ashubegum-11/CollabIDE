const express = require("express");
const app = express();
const http = require("http");
const { Server } = require("socket.io");
const ACTIONS = require("./Actions");
const cors = require("cors");
const { rateLimit } = require("express-rate-limit");
const axios = require("axios");
const server = http.createServer(app);
require("dotenv").config();

const languageConfig = {
  python3: { versionIndex: "3" },
  java: { versionIndex: "3" },
  cpp: { versionIndex: "4" },
  nodejs: { versionIndex: "3" },
  c: { versionIndex: "4" },
  ruby: { versionIndex: "3" },
  go: { versionIndex: "3" },
  scala: { versionIndex: "3" },
  bash: { versionIndex: "3" },
  sql: { versionIndex: "3" },
  pascal: { versionIndex: "2" },
  csharp: { versionIndex: "3" },
  php: { versionIndex: "3" },
  swift: { versionIndex: "3" },
  rust: { versionIndex: "3" },
  r: { versionIndex: "3" },
};

// Only these sites may call the server from a browser
const allowedOrigins = (
  process.env.CLIENT_ORIGIN ||
  "https://collab-ide-livid.vercel.app,http://localhost:3000"
).split(",");

// Render sits behind a proxy; this lets the limiter see each visitor's address
app.set("trust proxy", 1);

// Protect the JDoodle quota
const compileLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many runs. Please wait a minute and try again." },
});

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
  },
});

const userSocketMap = {};
const roomCode = new Map(); // latest code for each room
const expiryTimers = new Map(); // pending cleanup for empty rooms
const EMPTY_ROOM_TTL = 24 * 60 * 60 * 1000; // keep code for 24 hours

function getAllConnectedClients(roomId) {
  return Array.from(io.sockets.adapter.rooms.get(roomId) || []).map(
    (socketId) => {
      return {
        socketId,
        username: userSocketMap[socketId],
      };
    }
  );
}

io.on("connection", (socket) => {
  console.log("Socket connected", socket.id);

  socket.on(ACTIONS.JOIN, ({ roomId, username, code } = {}) => {
    if (!roomId || !username) return;
    userSocketMap[socket.id] = username;
    socket.join(roomId);
    clearTimeout(expiryTimers.get(roomId));
    expiryTimers.delete(roomId);
    
    const clients = getAllConnectedClients(roomId);

    clients.forEach(({ socketId }) => {
      // Notify everyone that someone joined
      io.to(socketId).emit(ACTIONS.JOINED, {
        clients,
        username,
        socketId: socket.id,
      });
    });

    // Send the room's latest code to whoever just joined or reconnected.
    // If the server restarted, restore it from the client's copy.
    if (roomCode.has(roomId)) {
      socket.emit(ACTIONS.CODE_CHANGE, { code: roomCode.get(roomId) });
    } else if (code) {
      roomCode.set(roomId, code);
    }
  });

  // Handle real-time code changes
  socket.on(ACTIONS.CODE_CHANGE, ({ roomId, code } = {}) => {
    if (!socket.rooms.has(roomId) || typeof code !== "string") return;
    roomCode.set(roomId, code);
    // sends to everyone in the room except the sender
    socket.in(roomId).emit(ACTIONS.CODE_CHANGE, { code });
  });

  socket.on("disconnecting", () => {
    const rooms = [...socket.rooms];
    rooms.forEach((roomId) => {
      socket.in(roomId).emit(ACTIONS.DISCONNECTED, {
        socketId: socket.id,
        username: userSocketMap[socket.id],
      });
    });
    rooms.forEach((roomId) => {
      if (io.sockets.adapter.rooms.get(roomId)?.size === 1) {
        const timer = setTimeout(() => {
          roomCode.delete(roomId);
          expiryTimers.delete(roomId);
        }, EMPTY_ROOM_TTL);
        expiryTimers.set(roomId, timer);
      }
    });
    delete userSocketMap[socket.id];
  });
});

app.get("/", (req, res) => res.send("CollabIDE server is running"));

app.post("/compile", compileLimiter, async (req, res) => {
  const { code, language } = req.body;
  try {
    const response = await axios.post("https://api.jdoodle.com/v1/execute", {
      script: code,
      language: language,
      versionIndex: languageConfig[language].versionIndex,
      clientId: process.env.jDoodle_clientId,
      clientSecret:
        process.env.jDoodle_clientSecret || process.env.kDoodle_clientSecret,
    });
    res.json(response.data);
  } catch (error) {
    console.error("Compile failed:", error.response?.data || error.message);
    res.status(500).json({
      error: error.response?.data?.error || "Failed to compile code",
    });
  }
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Listening on port ${PORT}`));
