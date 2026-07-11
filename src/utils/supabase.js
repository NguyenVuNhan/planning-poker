import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder';

export const supabase = createClient(supabaseUrl, supabaseKey);

export class RoomClient {
  constructor(roomId, playerInfo) {
    this.roomId = roomId;
    this.playerInfo = playerInfo;
    this.channel = null;
    this.listeners = new Map();
    
    // Local state
    this.state = {
      id: roomId,
      deckType: 'fibonacci', // Default
      currentTopic: '',
      revealed: false,
      players: []
    };
  }

  connect() {
    this.channel = supabase.channel(`room:${this.roomId}`, {
      config: {
        presence: {
          key: this.playerInfo.id,
        },
      },
    });

    this.channel
      .on('presence', { event: 'sync' }, () => {
        const newState = this.channel.presenceState();
        this.updatePlayersFromPresence(newState);
      })
      .on('broadcast', { event: 'state_update' }, (payload) => {
        // Only update if not revealed locally or if the payload is a full sync
        this.state.deckType = payload.payload.deckType;
        this.state.currentTopic = payload.payload.topic;
        this.state.revealed = payload.payload.revealed;
        this.emit('state', this.getStateForMe());
      })
      .on('broadcast', { event: 'request_state' }, () => {
        // If I am the oldest player (or just a player who has state), broadcast it back
        // To avoid storms, maybe just everyone broadcasts it, or we just let it overwrite with identical data
        this.broadcastStateUpdate();
      })
      .on('broadcast', { event: 'vote' }, (payload) => {
        // Handled by presence updates actually, but maybe we need immediate broadcast?
        // Let's rely entirely on presence for votes to ensure late-joiners get them.
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          // Send my initial presence
          await this.channel.track(this.playerInfo);
          // Ask for current global state from anyone already in the room
          this.channel.send({
            type: 'broadcast',
            event: 'request_state',
            payload: {}
          });
          this.emit('open');
        }
      });
  }

  updatePlayersFromPresence(presenceState) {
    const players = [];
    for (const key in presenceState) {
      // presenceState[key] is an array of presences for that key (usually 1 if no multiple tabs)
      const p = presenceState[key][0];
      players.push(p);
    }
    
    // Sort players so order is somewhat deterministic
    this.state.players = players.sort((a, b) => a.id.localeCompare(b.id));
    this.emit('state', this.getStateForMe());
  }

  broadcastStateUpdate() {
    if (this.channel) {
      this.channel.send({
        type: 'broadcast',
        event: 'state_update',
        payload: {
          deckType: this.state.deckType,
          topic: this.state.currentTopic,
          revealed: this.state.revealed
        }
      });
    }
  }

  // Actions
  async vote(voteValue) {
    this.playerInfo.vote = voteValue;
    if (this.channel) {
      await this.channel.track(this.playerInfo);
    }
  }

  async updateTopic(topic) {
    this.state.currentTopic = topic;
    this.broadcastStateUpdate();
    this.emit('state', this.getStateForMe());
  }

  async reveal() {
    this.state.revealed = true;
    this.broadcastStateUpdate();
    this.emit('state', this.getStateForMe());
  }

  async reset() {
    this.state.revealed = false;
    this.playerInfo.vote = null;
    if (this.channel) {
      await this.channel.track(this.playerInfo);
    }
    this.broadcastStateUpdate();
    this.emit('state', this.getStateForMe());
  }

  async changeDeck(deckType) {
    this.state.deckType = deckType;
    this.state.revealed = false;
    this.playerInfo.vote = null;
    if (this.channel) {
      await this.channel.track(this.playerInfo);
    }
    this.broadcastStateUpdate();
    this.emit('state', this.getStateForMe());
  }

  getStateForMe() {
    // We need to return a copy of the state, obscuring votes if not revealed
    const stateCopy = JSON.parse(JSON.stringify(this.state));
    
    stateCopy.players = stateCopy.players.map(p => {
      if (!stateCopy.revealed && p.vote !== null) {
        // If it's me, I can see my own vote
        if (p.id !== this.playerInfo.id) {
          p.vote = true; // Just a boolean indicator
        }
      }
      return p;
    });

    return stateCopy;
  }

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
  }

  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(cb => cb(data));
    }
  }
}
