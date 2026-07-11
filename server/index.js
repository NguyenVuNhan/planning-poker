const http = require('http');
const WebSocket = require('ws');
const Room = require('./Room');

const PORT = process.env.PORT || 3001;
const server = http.createServer();
const wss = new WebSocket.Server({ server, path: '/ws' });

const rooms = new Map(); // roomId -> Room

// API to create a new room
server.on('request', (req, res) => {
  if (req.method === 'POST' && req.url === '/api/rooms') {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    req.on('end', () => {
      let deckType = 'fibonacci';
      try {
        if (body) {
          const parsed = JSON.parse(body);
          if (parsed.deckType) deckType = parsed.deckType;
        }
      } catch (e) {
        // ignore JSON parse error
      }
      
      const room = new Room(deckType);
      rooms.set(room.id, room);
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ roomId: room.id }));
    });
  } else if (req.url.startsWith('/api/rooms/') && req.method === 'GET') {
    const roomId = req.url.split('/')[3];
    if (rooms.has(roomId)) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ exists: true, deckType: rooms.get(roomId).deckType }));
    } else {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ exists: false }));
    }
  }
});

function broadcast(room, excludeWs = null) {
  for (const ws of room.players.keys()) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({
        type: 'state',
        state: room.getStateFor(ws)
      }));
    }
  }
}

wss.on('connection', (ws) => {
  let currentRoomId = null;

  ws.on('message', (message) => {
    let data;
    try {
      data = JSON.parse(message);
    } catch (err) {
      return;
    }

    const { type, roomId, payload } = data;

    if (type === 'join') {
      const room = rooms.get(roomId);
      if (!room) {
        ws.send(JSON.stringify({ type: 'error', message: 'Room not found' }));
        return;
      }
      currentRoomId = roomId;
      room.addPlayer(ws, payload);
      broadcast(room);
    }

    if (!currentRoomId) return;
    const room = rooms.get(currentRoomId);
    if (!room) return;

    switch (type) {
      case 'vote':
        room.submitVote(ws, payload.vote);
        broadcast(room);
        break;
      case 'reveal':
        room.reveal();
        broadcast(room);
        break;
      case 'reset':
        room.reset();
        broadcast(room);
        break;
      case 'update_topic':
        room.updateTopic(payload.topic);
        broadcast(room);
        break;
      case 'change_deck':
        room.changeDeck(payload.deckType);
        broadcast(room);
        break;
      case 'update_player':
        room.updatePlayer(ws, payload);
        broadcast(room);
        break;
    }
  });

  ws.on('close', () => {
    if (currentRoomId) {
      const room = rooms.get(currentRoomId);
      if (room) {
        room.removePlayer(ws);
        if (room.isEmpty()) {
          // Cleanup empty room after a short delay (in case of page refresh)
          setTimeout(() => {
            const r = rooms.get(currentRoomId);
            if (r && r.isEmpty()) {
              rooms.delete(currentRoomId);
            }
          }, 5000);
        } else {
          broadcast(room);
        }
      }
    }
  });
});

server.listen(PORT, () => {
  console.log(`WebSocket server listening on port ${PORT}`);
});
