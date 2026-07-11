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
      
      const backendUrl = import.meta.env.VITE_BACKEND_URL || '';
      const response = await fetch(`${backendUrl}/api/rooms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deckType })
      });
      
      if (response.ok) {
        const data = await response.json();
        // Include base path dynamically for github pages
        const basePath = import.meta.env.BASE_URL || '/';
        window.location.href = `${basePath}game.html?room=${data.roomId}`;
      } else {
        throw new Error('Failed to create room');
      }
    } catch (err) {
      console.error(err);
      alert('Error creating room. Please try again.');
      btn.textContent = originalText;
      btn.disabled = false;
    }
  });
});
