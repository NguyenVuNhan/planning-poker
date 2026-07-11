export function createPlayerSeat(player, isRevealed) {
  const seat = document.createElement('div');
  seat.className = 'player-seat';
  seat.id = `player-${player.id}`;

  const avatar = document.createElement('div');
  avatar.className = 'player-avatar';
  avatar.style.backgroundColor = player.color;
  avatar.textContent = player.initials;

  const name = document.createElement('div');
  name.className = 'player-name';
  name.textContent = player.name;

  seat.appendChild(avatar);
  seat.appendChild(name);

  // If spectator, show badge instead of card
  if (player.isSpectator) {
    const spectatorBadge = document.createElement('div');
    spectatorBadge.style.fontSize = '0.7rem';
    spectatorBadge.style.color = 'var(--color-text-subtle)';
    spectatorBadge.textContent = 'Spectator';
    seat.appendChild(spectatorBadge);
    return seat;
  }

  // Show vote status
  if (player.vote !== null) {
    const voteStatus = document.createElement('div');
    voteStatus.className = 'player-vote-status';
    
    if (isRevealed) {
      voteStatus.classList.add('revealed');
      voteStatus.textContent = player.vote;
    } else {
      voteStatus.classList.add('voted');
      // For current player, they can see their own vote
      if (player.vote !== true) {
        voteStatus.textContent = player.vote;
      }
    }
    
    avatar.appendChild(voteStatus);
  }

  return seat;
}
