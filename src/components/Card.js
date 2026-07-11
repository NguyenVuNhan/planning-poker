export function createCard(value, onClick, isSelected) {
  const wrapper = document.createElement('div');
  wrapper.className = `card-wrapper ${isSelected ? 'selected' : ''}`;
  
  wrapper.onclick = () => {
    if (!wrapper.classList.contains('disabled')) {
      onClick(value);
    }
  };

  const inner = document.createElement('div');
  inner.className = 'card-inner';

  const front = document.createElement('div');
  front.className = 'front';
  
  const frontContent = document.createElement('div');
  frontContent.className = 'card-front';

  const back = document.createElement('div');
  back.className = 'card-back';
  back.textContent = value;

  inner.appendChild(frontContent);
  inner.appendChild(back);
  wrapper.appendChild(inner);

  // Note: in the deck at the bottom, cards are always face up so we add 'flipped' right away
  wrapper.classList.add('flipped');

  return wrapper;
}
