document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('create-room-form');
  const nameInput = document.getElementById('display-name');
  const deckSelect = document.getElementById('deck-type');
  const themeToggle = document.getElementById('theme-toggle');
  
  // Theme management
  const savedTheme = localStorage.getItem('theme') || 
    (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  
  document.documentElement.setAttribute('data-theme', savedTheme);
  
  themeToggle.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
  });
  
  // Load saved name
  const savedName = localStorage.getItem('playerName');
  if (savedName) {
    nameInput.value = savedName;
  }
  
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const name = nameInput.value.trim();
    if (!name) return;
    
    // Save name for later
    localStorage.setItem('playerName', name);
    
    const deckType = deckSelect.value;
    const btn = document.getElementById('start-btn');
    const originalText = btn.textContent;
    
    try {
      btn.textContent = 'Creating...';
      btn.disabled = true;
      
      // Generate a random room ID (similar to what server did)
      const roomId = Math.random().toString(16).substring(2, 10);
      
      // Store initial deck type in local storage so game.js knows what to set if it's the first one
      localStorage.setItem(`room_deck_${roomId}`, deckType);
      
      const basePath = import.meta.env.BASE_URL || '/';
      window.location.href = `${basePath}game.html?room=${roomId}`;
      
    } catch (err) {
      console.error(err);
      alert('Error creating room. Please try again.');
      btn.textContent = originalText;
      btn.disabled = false;
    }
  });
});
