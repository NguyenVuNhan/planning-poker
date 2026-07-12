const crypto = require('crypto');
const Player = require('./Player');

class Room {
  constructor(deckType = 'fibonacci') {
    this.id = crypto.randomBytes(4).toString('hex');
    this.players = new Map(); // ws -> Player
    this.deckType = deckType;
    this.currentTopic = '';
    this.revealed = false;
    this.createdAt = Date.now();
  }

  addPlayer(ws, playerInfo) {
    const player = new Player(playerInfo.id, playerInfo.name);
    if (playerInfo.isSpectator) player.setSpectator(true);
    this.players.set(ws, player);
    return player;
  }

  removePlayer(ws) {
    this.players.delete(ws);
  }

  getPlayer(ws) {
    return this.players.get(ws);
  }

  getPlayerById(id) {
    for (const player of this.players.values()) {
      if (player.id === id) return player;
    }
    return null;
  }

  updatePlayer(ws, updates) {
    const player = this.players.get(ws);
    if (player) {
      if (updates.name !== undefined) {
        player.name = updates.name;
        player.initials = player.getInitials(updates.name);
        player.color = player.generateColor(updates.name);
      }
      if (updates.isSpectator !== undefined) {
        player.setSpectator(updates.isSpectator);
      }
    }
  }

  submitVote(ws, vote) {
    const player = this.players.get(ws);
    if (player && !player.isSpectator) {
      player.setVote(vote);
    }
  }

  reveal() {
    this.revealed = true;
  }

  reset() {
    this.revealed = false;
    for (const player of this.players.values()) {
      player.clearVote();
    }
  }

  updateTopic(topic) {
    this.currentTopic = topic;
  }

  changeDeck(deckType) {
    this.deckType = deckType;
    this.reset();
  }

  isEmpty() {
    return this.players.size === 0;
  }

  getState() {
    const playersList = Array.from(this.players.values()).map(p => {
      const pData = p.toJSON();
      // If not revealed, obscure the vote for other players (handled by returning true/false)
      if (!this.revealed && pData.vote !== null) {
        pData.vote = true; // Just indicates they have voted
      }
      return pData;
    });

    return {
      id: this.id,
      deckType: this.deckType,
      currentTopic: this.currentTopic,
      revealed: this.revealed,
      players: playersList
    };
  }

  // To send to a specific player so they can see their own vote even if not revealed
  getStateFor(ws) {
    const state = this.getState();
    const myPlayer = this.players.get(ws);
    if (myPlayer && !this.revealed && myPlayer.vote !== null) {
      const p = state.players.find(p => p.id === myPlayer.id);
      if (p) p.vote = myPlayer.vote;
    }
    return state;
  }
}

module.exports = Room;
