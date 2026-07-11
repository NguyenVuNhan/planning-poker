import { RoomClient } from './utils/supabase.js';
import { decks } from './utils/decks.js';
import { createCard } from './components/Card.js';
import { createPlayerSeat } from './components/PlayerSeat.js';
import { createResultsChart } from './components/ResultsChart.js';
import { generateColor, getInitials } from './utils/avatars.js';

document.addEventListener('DOMContentLoaded', () => {
  // --- DOM Elements ---
  const joinOverlay = document.getElementById('join-overlay');
  const joinForm = document.getElementById('join-form');
  const joinName = document.getElementById('join-name');
  const joinSpectator = document.getElementById('join-spectator');
  
  const gameContainer = document.getElementById('game-container');
  const deckContainer = document.getElementById('deck-container');
  const topicInput = document.getElementById('topic-input');
  const revealBtn = document.getElementById('reveal-btn');
  const resetBtn = document.getElementById('reset-btn');
  const resultsContainer = document.getElementById('results-container');
  const inviteBtn = document.getElementById('invite-btn');
  
  // Players layout elements
  const topRow = document.getElementById('players-top');
  const bottomRow = document.getElementById('players-bottom');
  const leftColumn = document.getElementById('players-left');
  const rightColumn = document.getElementById('players-right');

  // --- State ---
  let roomClient = null;
  let myId = localStorage.getItem('playerId');
  if (!myId) {
    myId = Math.random().toString(36).substring(2, 10);
    localStorage.setItem('playerId', myId);
  }
  
  let currentDeck = [];
  let myVote = null;
  let isRevealed = false;
  let amISpectator = false;

  // Get Room ID from URL
  const urlParams = new URLSearchParams(window.location.search);
  const roomId = urlParams.get('room');
  const basePath = import.meta.env.BASE_URL || '/';

  if (!roomId) {
    window.location.href = basePath;
    return;
  }

  // --- Initialization ---
  
  // Theme management
  const savedTheme = localStorage.getItem('theme') || 
    (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.setAttribute('data-theme', savedTheme);
  
  document.getElementById('theme-toggle').addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
  });

  // Pre-fill name if available
  const savedName = localStorage.getItem('playerName');
  if (savedName) {
    joinName.value = savedName;
  }

  // --- Event Listeners ---
  
  joinForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = joinName.value.trim();
    if (!name) return;
    
    localStorage.setItem('playerName', name);
    amISpectator = joinSpectator.checked;
    
    joinOverlay.classList.add('hidden');
    gameContainer.classList.remove('hidden');
    
    connectSupabase(name, amISpectator);
  });

  topicInput.addEventListener('change', (e) => {
    if (roomClient) {
      roomClient.updateTopic(e.target.value);
    }
  });

  revealBtn.addEventListener('click', () => {
    if (roomClient) {
      roomClient.reveal();
    }
  });

  resetBtn.addEventListener('click', () => {
    if (roomClient) {
      roomClient.reset();
    }
  });

  inviteBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(window.location.href)
      .then(() => {
        const originalText = inviteBtn.textContent;
        inviteBtn.textContent = 'Copied!';
        setTimeout(() => inviteBtn.textContent = originalText, 2000);
      });
  });

  // --- Supabase Logic ---

  function connectSupabase(name, isSpectator) {
    const playerInfo = {
      id: myId,
      name: name,
      vote: null,
      isSpectator: isSpectator,
      color: generateColor(name),
      initials: getInitials(name),
      connected: true
    };
    
    roomClient = new RoomClient(roomId, playerInfo);
    
    roomClient.on('open', () => {
      // If we are the creator (have deck type in storage), broadcast it
      const savedDeckType = localStorage.getItem(`room_deck_${roomId}`);
      if (savedDeckType) {
        roomClient.changeDeck(savedDeckType);
        localStorage.removeItem(`room_deck_${roomId}`);
      }
    });

    roomClient.on('state', (state) => {
      renderState(state);
    });

    roomClient.connect();
  }

  // --- Rendering ---

  function renderState(state) {
    isRevealed = state.revealed;
    
    // Update Topic
    if (document.activeElement !== topicInput) {
      topicInput.value = state.currentTopic;
    }

    // Determine Moderator (for showing controls) - just pick first player for now
    const firstPlayer = state.players[0];
    isModerator = firstPlayer && firstPlayer.id === myId;

    // Determine my vote
    const me = state.players.find(p => p.id === myId);
    if (me) {
      myVote = me.vote;
    }

    renderDeck(state.deckType);
    renderPlayers(state.players);
    renderControls(state.players);
  }

  function renderDeck(deckType) {
    if (amISpectator) {
      deckContainer.innerHTML = '<div class="text-center" style="color:var(--color-text-subtle);width:100%;padding:1rem;">You are a spectator</div>';
      return;
    }

    const deckDef = decks[deckType] || decks.fibonacci;
    const cards = deckDef.cards;
    
    // Check if deck changed
    if (JSON.stringify(currentDeck) !== JSON.stringify(cards)) {
      currentDeck = cards;
      deckContainer.innerHTML = '';
      
      cards.forEach(val => {
        const card = createCard(val, handleVote, myVote === val);
        deckContainer.appendChild(card);
      });
    } else {
      // Just update selections
      Array.from(deckContainer.children).forEach(cardWrapper => {
        const val = cardWrapper.querySelector('.card-back').textContent;
        if (val === myVote) {
          cardWrapper.classList.add('selected');
        } else {
          cardWrapper.classList.remove('selected');
        }
      });
    }
  }

  function handleVote(value) {
    if (isRevealed || amISpectator) return;
    
    // Toggle vote off if clicking same card
    const voteVal = value === myVote ? null : value;
    
    wsClient.send({
      type: 'vote',
      roomId,
      payload: { vote: voteVal }
    });
  }

  function renderPlayers(players) {
    topRow.innerHTML = '';
    bottomRow.innerHTML = '';
    leftColumn.innerHTML = '';
    rightColumn.innerHTML = '';

    // Distribute players around the table
    // Simplistic distribution: alternate rows/cols
    players.forEach((p, index) => {
      const seat = createPlayerSeat(p, isRevealed);
      
      if (index === 0) {
        bottomRow.appendChild(seat); // Put me (or first player) at bottom center usually
      } else if (index % 4 === 1) {
        topRow.appendChild(seat);
      } else if (index % 4 === 2) {
        leftColumn.appendChild(seat);
      } else {
        rightColumn.appendChild(seat);
      }
    });
  }

  function renderControls(players) {
    const activeVoters = players.filter(p => !p.isSpectator);
    const votesCount = activeVoters.filter(p => p.vote !== null).length;
    const allVoted = activeVoters.length > 0 && votesCount === activeVoters.length;

    // Show/hide Reveal and Reset buttons
    if (isRevealed) {
      revealBtn.classList.add('hidden');
      resetBtn.classList.remove('hidden');
      
      resultsContainer.innerHTML = '';
      resultsContainer.appendChild(createResultsChart(players));
      resultsContainer.classList.remove('hidden');
    } else {
      resetBtn.classList.add('hidden');
      resultsContainer.classList.add('hidden');
      
      if (votesCount > 0) {
        revealBtn.classList.remove('hidden');
        if (allVoted) {
          // Highlight that everyone voted
          revealBtn.classList.add('btn-primary');
          revealBtn.classList.remove('btn-outline');
        } else {
          revealBtn.classList.add('btn-outline');
          revealBtn.classList.remove('btn-primary');
        }
        revealBtn.textContent = `Reveal Cards (${votesCount}/${activeVoters.length})`;
      } else {
        revealBtn.classList.add('hidden');
      }
    }
    
    // In a real app we might only show controls to moderator, but clone allows anyone to reveal
  }
});
