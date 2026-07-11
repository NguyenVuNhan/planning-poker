export function createResultsChart(players) {
  const container = document.createElement('div');
  container.className = 'chart-container';

  // Count votes
  const votes = {};
  let totalVotes = 0;
  const numericVotes = [];

  players.forEach(p => {
    if (p.vote !== null && p.vote !== '?' && p.vote !== '☕' && !p.isSpectator) {
      votes[p.vote] = (votes[p.vote] || 0) + 1;
      totalVotes++;
      
      const num = parseFloat(p.vote);
      if (!isNaN(num)) numericVotes.push(num);
    }
  });

  if (totalVotes === 0) {
    container.innerHTML = '<div class="text-center mt-4">No valid votes to display</div>';
    return container;
  }

  // Sort by count descending
  const sortedVotes = Object.entries(votes).sort((a, b) => b[1] - a[1]);
  const maxCount = sortedVotes[0][1];

  sortedVotes.forEach(([val, count]) => {
    const row = document.createElement('div');
    row.className = 'chart-bar-row';

    const label = document.createElement('div');
    label.className = 'chart-label';
    label.textContent = val;

    const barWrapper = document.createElement('div');
    barWrapper.className = 'chart-bar-wrapper';

    const bar = document.createElement('div');
    bar.className = 'chart-bar';
    bar.style.width = '0%'; // Start at 0 for animation
    
    // Animate to actual width
    setTimeout(() => {
      bar.style.width = `${(count / totalVotes) * 100}%`;
    }, 50);

    barWrapper.appendChild(bar);

    const value = document.createElement('div');
    value.className = 'chart-value';
    value.textContent = count;

    row.appendChild(label);
    row.appendChild(barWrapper);
    row.appendChild(value);
    
    container.appendChild(row);
  });

  // Calculate Average and Median if there are numeric votes
  if (numericVotes.length > 0) {
    const sum = numericVotes.reduce((a, b) => a + b, 0);
    const avg = (sum / numericVotes.length).toFixed(1);
    
    numericVotes.sort((a, b) => a - b);
    const mid = Math.floor(numericVotes.length / 2);
    const median = numericVotes.length % 2 !== 0 
      ? numericVotes[mid] 
      : ((numericVotes[mid - 1] + numericVotes[mid]) / 2).toFixed(1);

    const statsRow = document.createElement('div');
    statsRow.className = 'stats-row';

    const avgStat = document.createElement('div');
    avgStat.className = 'stat-item';
    avgStat.innerHTML = `<span class="stat-value">${avg}</span><span class="stat-label">Average</span>`;

    const medStat = document.createElement('div');
    medStat.className = 'stat-item';
    medStat.innerHTML = `<span class="stat-value">${median}</span><span class="stat-label">Median</span>`;

    const agreement = Math.round((maxCount / totalVotes) * 100);
    const agreeStat = document.createElement('div');
    agreeStat.className = 'stat-item';
    agreeStat.innerHTML = `<span class="stat-value">${agreement}%</span><span class="stat-label">Agreement</span>`;

    statsRow.appendChild(avgStat);
    statsRow.appendChild(medStat);
    statsRow.appendChild(agreeStat);

    container.appendChild(statsRow);
  }

  return container;
}
