const API_BASE = '/api';
let categories = [];
let votes = {};
let currentIndex = 0;

function generateOrGetCookieId() {
  let cookieId = localStorage.getItem('cookie_id');
  if (!cookieId) {
    cookieId = 'cookie_' + Math.random().toString(36).slice(2, 11);
    localStorage.setItem('cookie_id', cookieId);
  }
  return cookieId;
}

function hasAlreadyVoted() {
  return localStorage.getItem('has_voted') === 'true';
}

function markAsVoted() {
  localStorage.setItem('has_voted', 'true');
}

async function loadCategories() {
  try {
    // Check if device has already voted
    if (hasAlreadyVoted()) {
      document.getElementById('loadingSpinner').style.display = 'none';
      document.getElementById('votingSection').style.display = 'none';
      // Show celebration screen permanently
      showCelebration();
      return;
    }

    const response = await fetch(`${API_BASE}/categories`);
    const data = await response.json();
    categories = data;
    document.getElementById('loadingSpinner').style.display = 'none';
    if (!categories || categories.length === 0) {
      showNotification('No hay categorías disponibles', 'info');
      return;
    }
    document.getElementById('votingSection').style.display = 'block';
    renderQuestion(currentIndex);
  } catch (error) {
    console.error('Error loading categories:', error);
    showNotification('Error al cargar categorías', 'danger');
  }
}

function renderQuestion(index) {
  const category = categories[index];
  const titleEl = document.getElementById('questionTitle');
  const descEl = document.getElementById('questionDescription');
  const progressEl = document.getElementById('questionProgress');
  const optionsContainer = document.getElementById('optionsContainer');
  const nextBtn = document.getElementById('nextBtn');

  titleEl.textContent = category.nombre || 'Categoría';
  descEl.textContent = category.descripcion || '';
  progressEl.textContent = `Pregunta ${index + 1} / ${categories.length}`;

  // Clear
  optionsContainer.innerHTML = '';

  if (!category.candidatos || category.candidatos.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'no-candidates';
    empty.textContent = 'Sin candidatos en esta categoría';
    optionsContainer.appendChild(empty);
    nextBtn.disabled = false; // allow skipping
  } else {
    category.candidatos.forEach(candidate => {
      const option = document.createElement('label');
      option.className = 'list-group-item list-group-item-action d-flex align-items-center option-item';

      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'option';
      radio.value = candidate.id;
      radio.className = 'me-3 option-radio';

      const imgHtml = candidate.foto_url ? `<img src="${escapeHtml(candidate.foto_url)}" alt="${escapeHtml(candidate.nombre)}" class="candidate-photo me-3">` : '';

      option.innerHTML = `${imgHtml}<div class="flex-grow-1"><div class="candidate-name">${escapeHtml(candidate.nombre)}</div>${candidate.descripcion ? `<div class="candidate-description small text-muted">${escapeHtml(candidate.descripcion)}</div>` : ''}</div>`;
      option.prepend(radio);

      radio.addEventListener('change', () => {
        votes[category.id] = parseInt(radio.value);
        updateOptionSelection(optionsContainer, radio.value);
      });

      option.addEventListener('click', (e) => {
        if (e.target.tagName !== 'INPUT') {
          radio.checked = true;
          radio.dispatchEvent(new Event('change'));
        }
      });

      // If user already voted for this category, show selection
      if (votes[category.id] && votes[category.id] === candidate.id) {
        radio.checked = true;
        updateOptionSelection(optionsContainer, radio.value);
      }

      optionsContainer.appendChild(option);
    });
  }

  // If already selected, enable next
  if (votes[category.id]) {
    nextBtn.disabled = false;
    nextBtn.classList.add('enabled');
  } else {
    nextBtn.classList.remove('enabled');
  }
}

function updateOptionSelection(container, value) {
  container.querySelectorAll('.option-item').forEach(item => {
    const r = item.querySelector('input[type="radio"]');
    item.classList.toggle('selected', r && r.value === value);
  });

  // Update next button state based on selection
  const nextBtn = document.getElementById('nextBtn');
  nextBtn.disabled = !value;
  if (value) {
    nextBtn.classList.add('enabled');
  } else {
    nextBtn.classList.remove('enabled');
  }
}

async function submitVotes() {
  const nextBtn = document.getElementById('nextBtn');
  nextBtn.disabled = true;
  nextBtn.classList.remove('enabled');
  nextBtn.textContent = 'Enviando...';

  const cookieId = generateOrGetCookieId();

  try {
    for (const [categoryId, candidateId] of Object.entries(votes)) {
      const response = await fetch(`${API_BASE}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categoria_id: parseInt(categoryId), candidato_id: parseInt(candidateId), cookie_id: cookieId })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Error al registrar voto');
      }
    }

    // Mark device as voted
    markAsVoted();
    
    // After send, show celebration
    setTimeout(() => {
      showResults();
    }, 500);
  } catch (error) {
    console.error('Error submitting votes:', error);
    showNotification(error.message || 'Error al registrar votos', 'danger');
  } finally {
    nextBtn.disabled = false;
    nextBtn.textContent = (currentIndex + 1 >= categories.length) ? 'Enviar' : 'Siguiente';
  }
}

async function loadResults() {
  try {
    const response = await fetch(`${API_BASE}/results`);
    const data = await response.json();
    renderResults(data);
  } catch (error) {
    console.error('Error loading results:', error);
    showNotification('Error al cargar resultados', 'danger');
  }
}

function renderResults(results) {
  const container = document.getElementById('resultsContainer');
  container.innerHTML = '';

  results.forEach(category => {
    const categoryDiv = document.createElement('div');
    categoryDiv.className = 'col-12';
    categoryDiv.innerHTML = `
      <div class="results-card">
        <h3 class="results-title">${escapeHtml(category.nombre)}</h3>
        <p class="text-muted">Total de votos: <strong>${category.total_votos}</strong></p>
        <div id="results-${category.id}"></div>
      </div>
    `;
    container.appendChild(categoryDiv);

    const resultsContainer = document.getElementById(`results-${category.id}`);
    if (category.resultados.length === 0) {
      resultsContainer.innerHTML = '<div class="no-candidates">Sin votos aún</div>';
    } else {
      category.resultados.forEach(result => {
        const resultDiv = document.createElement('div');
        resultDiv.className = 'result-item';

        let photoHtml = '';
        if (result.foto_url) {
          photoHtml = `<img src="${escapeHtml(result.foto_url)}" alt="${escapeHtml(result.nombre)}" class="result-photo">`;
        }

        resultDiv.innerHTML = `
          <div class="result-candidate">
            ${photoHtml}
            <div class="result-name">${escapeHtml(result.nombre)}</div>
            <div class="result-votes">${result.votos} voto${result.votos !== 1 ? 's' : ''}</div>
            <div class="result-stats">(${result.porcentaje}%)</div>
          </div>
          <div class="progress" style="height: 24px;">
            <div class="progress-bar progress-bar-result" role="progressbar" style="width: ${result.porcentaje}%"></div>
          </div>
        `;

        resultsContainer.appendChild(resultDiv);
      });
    }
  });
}

function showNotification(message, type = 'info') {
  const alertDiv = document.createElement('div');
  alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
  alertDiv.innerHTML = `${escapeHtml(message)}<button type="button" class="btn-close" data-bs-dismiss="alert"></button>`;
  const container = document.querySelector('.container');
  container.insertBefore(alertDiv, container.firstChild);
  setTimeout(() => alertDiv.remove(), 4000);
}

function showCelebration() {
  document.getElementById('votingSection').style.display = 'none';
  document.getElementById('celebrationSection').style.display = 'flex';
  createConfetti();
}

function showResults() {
  showCelebration();
}

function createConfetti() {
  const container = document.querySelector('.confetti-container');
  // Limpiar confeti anterior si existe
  container.innerHTML = '';
  
  const colors = ['#c41e3a', '#0a6b2e', '#fff', '#ffd700', '#ff1493'];
  
  for (let i = 0; i < 50; i++) {
    const confetti = document.createElement('div');
    confetti.className = 'confetti';
    confetti.style.left = Math.random() * 100 + '%';
    confetti.style.top = -10 + 'px';
    confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    confetti.style.animation = `confetti-fall ${2 + Math.random() * 2}s linear forwards`;
    confetti.style.animationDelay = Math.random() * 0.5 + 's';
    confetti.style.borderRadius = Math.random() > 0.5 ? '50%' : '0%';
    container.appendChild(confetti);
  }
}

function backToVote() {
  document.getElementById('resultsSection').style.display = 'none';
  document.getElementById('votingSection').style.display = 'block';
  renderQuestion(currentIndex);
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Controls

document.getElementById('nextBtn').addEventListener('click', async () => {
  // If not last, go next; if last, submit
  if (currentIndex + 1 < categories.length) {
    currentIndex += 1;
    renderQuestion(currentIndex);
    // update next button text
    const nextBtn = document.getElementById('nextBtn');
    nextBtn.textContent = (currentIndex + 1 >= categories.length) ? 'Enviar' : 'Siguiente';
    nextBtn.disabled = !votes[categories[currentIndex].id];
    if (votes[categories[currentIndex].id]) {
      nextBtn.classList.add('enabled');
    } else {
      nextBtn.classList.remove('enabled');
    }
  } else {
    // last question -> submit votes
    await submitVotes();
  }
});

// Results are admin-only; public page does not expose results controls.

generateOrGetCookieId();
loadCategories();

// Snow effect: generate N snowflakes with random size, position and animation
function createSnowflakes(backCount = 40, frontCount = 10) {
  if (document.querySelector('.snow-back')) return; // already created

  const back = document.createElement('div');
  back.className = 'snow-back';
  document.body.appendChild(back);

  const front = document.createElement('div');
  front.className = 'snow-front';
  document.body.appendChild(front);

  function makeFlake(isFront = false) {
    const flake = document.createElement('div');
    flake.className = 'snowflake';
    flake.textContent = '❆';

    // Larger and brighter for front flakes
    const base = isFront ? 32 : 18;
    const range = isFront ? 42 : 32;
    const size = Math.round(base + Math.random() * range); // front bigger
    flake.style.fontSize = `${size}px`;

    const left = Math.random() * 100;
    flake.style.left = `${left}%`;

    flake.style.opacity = (isFront ? 0.85 : (0.45 + Math.random() * 0.5)).toString();

    const duration = (10 + Math.random() * 18).toFixed(2); // slower, gentler
    const delay = (Math.random() * 6).toFixed(2);
    flake.style.animation = `fall ${duration}s linear ${delay}s infinite`;

    return flake;
  }

  for (let i = 0; i < backCount; i++) {
    back.appendChild(makeFlake(false));
  }
  for (let i = 0; i < frontCount; i++) {
    front.appendChild(makeFlake(true));
  }
}

// Ensure snow is created once DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => createSnowflakes(40, 10));
} else {
  createSnowflakes(40, 10);
}
