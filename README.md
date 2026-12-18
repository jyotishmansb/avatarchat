# STRANGER ROOM

**Two strangers. One room. Zero identities.**

An anonymous, lightweight 2D multiplayer social playground built with HTML5 Canvas, Vanilla ES Modules, Node.js, Express, and Socket.IO. Designed for ultra-low server cost: **the browser does the rendering and physics; the server only coordinates.**

---

## Project Structure

```
stranger-room/
├── backend/
│   ├── package.json        # Dependencies and start scripts
│   ├── server.js           # Express + Socket.IO server & /health endpoint
│   ├── matchmaking.js      # In-memory random matchmaking queue (Set)
│   ├── rooms.js            # Ephemeral 2-player room & session state (Map)
│   ├── socketHandlers.js   # Socket.IO event handlers & cooldowns
│   └── validation.js       # Bounds, whitelists, rate limits & chat filter
├── frontend/
│   ├── index.html          # Landing, waiting, and room UI
│   ├── style.css           # Responsive desktop & mobile styles
│   └── js/
│       ├── main.js         # 60 FPS loop & event orchestration
│       ├── canvas.js       # Responsive 16:9 DPI-aware Canvas wrapper
│       ├── room.js         # Cozy pastel 2D room background & furniture
│       ├── avatar.js       # Gender-neutral blob character & local physics
│       ├── animations.js   # Idle, walk, jump, social, combat, shoot, throw
│       ├── controls.js     # Desktop keyboard & mobile touch controls
│       ├── projectiles.js  # Local projectile & throwable object simulation
│       ├── speechBubbles.js# Auto-wrapping, non-overlapping Canvas chat bubbles
│       ├── chat.js         # Chat bar with 150-char limit & rate limiting
│       ├── multiplayer.js  # Socket.IO client wrapper
│       ├── matchmaking.js  # Meet a Stranger / Cancel / Next Stranger / Leave
│       └── ui.js           # View switching and modal/banner helpers
└── README.md
```

---

## Installation & Local Development

### Prerequisites
- Node.js 20+ (tested on Node 24)
- npm

### Setup
```bash
cd backend
npm install
```

### Run locally
```bash
cd backend

# Production start
npm start

# Development with auto-reload
npm run dev
```

Open `http://localhost:3000` in **two separate browser tabs or windows** and click **MEET A STRANGER** in both to test real-time multiplayer.

### Environment Variables
| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3000` | HTTP & WebSocket server port |
| `MAX_CONNECTIONS` | `2000` | Maximum concurrent Socket.IO connections per instance |

---

## How Matchmaking & Multiplayer Synchronization Work

1. **Zero-Database Ephemeral State**:
   - `waitingPlayers` (`Set`) holds socket IDs waiting for a partner.
   - `activeRooms` (`Map`) holds 2-player rooms (`roomId -> { id, players, createdAt }`).
   - `playerSessions` (`Map`) holds transient position, facing, color, Peace Mode, and rate-limit state.
   - When a player leaves, clicks **Next Stranger**, or disconnects, the room is immediately deleted and the partner is notified.

2. **Ultra-Low Bandwidth Sync**:
   - **Movement**: Sent only while moving/jumping, capped at ~14 updates/sec (`{ x, y, facing }`), and stops completely when idle. Remote avatars interpolate smoothly at 60 FPS locally.
   - **Interactions**: Only the action name (`hug`, `wave`, `punch`, etc.) is sent; animations run locally on each client.
   - **Projectiles & Throwables**: Server validates cooldowns and Peace Mode, then broadcasts initial spawn parameters (`x, y, vx, vy, item/color`). Both browsers simulate flight, rotation, and impact locally.
   - **Speech Bubbles**: Chat messages (max 150 chars, profanity-filtered, rate-limited) are relayed in memory and rendered above the sender's avatar for 6 seconds without any database storage.

---

## Low-Cost VPS Deployment (e.g. $4–$6/mo Ubuntu VPS)

1. Install Node.js 20+ and PM2 (or systemd) on your VPS:
   ```bash
   npm install --omit=dev
   ```
2. Start with PM2:
   ```bash
   PORT=3000 pm2 start backend/server.js --name stranger-room
   pm2 save
   ```
3. Put **Nginx** or **Caddy** in front with TLS (HTTPS) and WebSocket upgrade headers:
   ```nginx
   location / {
       proxy_pass http://127.0.0.1:3000;
       proxy_http_version 1.1;
       proxy_set_header Upgrade $http_upgrade;
       proxy_set_header Connection "upgrade";
       proxy_set_header Host $host;
   }
   ```
4. Monitor server health via `GET /health`, which returns `{ ok, online, waiting, rooms, uptimeSec }`.

