class Player {
  constructor(id, name) {
    this.id = id;
    this.name = name;
    this.vote = null;
    this.isSpectator = false;
    this.color = this.generateColor(name);
    this.initials = this.getInitials(name);
    this.connected = true;
  }

  generateColor(name) {
    const colors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEEAD',
      '#D4A5A5', '#9B59B6', '#3498DB', '#E67E22', '#1ABC9C'
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  }

  getInitials(name) {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  setVote(vote) {
    this.vote = vote;
  }

  clearVote() {
    this.vote = null;
  }

  setSpectator(isSpectator) {
    this.isSpectator = isSpectator;
    if (isSpectator) {
      this.vote = null;
    }
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      vote: this.vote, // Only true value if revealed, or just a boolean if hidden? Room handles this.
      isSpectator: this.isSpectator,
      color: this.color,
      initials: this.initials,
      connected: this.connected
    };
  }
}

module.exports = Player;
