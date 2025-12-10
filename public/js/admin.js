const API_BASE = '/api/admin';
let categories = [];
let allCategories = [];

const headers = {
  'Content-Type': 'application/json'
};

function showNotification(message, type = 'info') {
  const alertDiv = document.createElement('div');
  alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
  alertDiv.innerHTML = `
    ${escapeHtml(message)}
    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
  `;

  const container = document.querySelector('.container-fluid');
  container.insertBefore(alertDiv, container.firstChild);

  setTimeout(() => {
    alertDiv.remove();
  }, 4000);
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Menu Navigation
document.querySelectorAll('.menu-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const section = btn.dataset.section;
    document.querySelectorAll('.menu-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(section).classList.add('active');

    if (section === 'results') {
      loadResults();
    } else if (section === 'security') {
      loadSecurityData();
    }
  });
});

// Load Categories
async function loadCategories() {
  try {
    const response = await fetch('/api/categories');
    const data = await response.json();
    allCategories = data;
    renderCategoriesList();
    populateCategorySelect();
  } catch (error) {
    console.error('Error loading categories:', error);
    showNotification('Error al cargar categorías', 'danger');
  }
}

function renderCategoriesList() {
  const container = document.getElementById('categoriesList');
  container.innerHTML = '';

  allCategories.forEach(category => {
    const div = document.createElement('div');
    div.className = 'category-item';
    div.innerHTML = `
      <div class="category-info">
        <div class="category-name">${escapeHtml(category.nombre)}</div>
        ${category.descripcion ? `<div class="category-desc">${escapeHtml(category.descripcion)}</div>` : ''}
        <div class="category-desc">${category.candidatos.length} candidatos</div>
      </div>
    `;
    container.appendChild(div);
  });

  if (allCategories.length === 0) {
    container.innerHTML = '<div class="text-center text-muted">Sin categorías creadas</div>';
  }
}

function populateCategorySelect() {
  const select = document.getElementById('candCategory');
  select.innerHTML = '<option value="">Seleccionar categoría...</option>';
  allCategories.forEach(cat => {
    const option = document.createElement('option');
    option.value = cat.id;
    option.textContent = cat.nombre;
    select.appendChild(option);
  });
}

// Create Category
document.getElementById('categoryForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const nombre = document.getElementById('catName').value.trim();
  const descripcion = document.getElementById('catDesc').value.trim();

  if (!nombre) {
    showNotification('El nombre es requerido', 'danger');
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/categories`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ nombre, descripcion })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear categoría');
    }

    showNotification('Categoría creada exitosamente', 'success');
    document.getElementById('categoryForm').reset();
    loadCategories();
  } catch (error) {
    console.error(error);
    showNotification(error.message, 'danger');
  }
});

// Load Candidates
async function loadCandidates() {
  try {
    const response = await fetch('/api/categories');
    const data = await response.json();
    renderCandidatesList(data);
  } catch (error) {
    console.error('Error loading candidates:', error);
    showNotification('Error al cargar candidatos', 'danger');
  }
}

function renderCandidatesList(categories) {
  const container = document.getElementById('candidatesList');
  container.innerHTML = '';

  categories.forEach(category => {
    if (category.candidatos.length === 0) return;

    const categoryTitle = document.createElement('h4');
    categoryTitle.className = 'mt-4 mb-3';
    categoryTitle.innerHTML = `<strong>${escapeHtml(category.nombre)}</strong>`;
    container.appendChild(categoryTitle);

    category.candidatos.forEach(candidate => {
      const div = document.createElement('div');
      div.className = 'candidate-item';
      div.innerHTML = `
        <div class="candidate-info">
          <div class="candidate-name">${escapeHtml(candidate.nombre)}</div>
          ${candidate.descripcion ? `<div class="candidate-desc">${escapeHtml(candidate.descripcion)}</div>` : ''}
          ${candidate.foto_url ? `<div class="candidate-desc">Foto: ${escapeHtml(candidate.foto_url)}</div>` : ''}
        </div>
        <div class="action-buttons">
          <button class="btn btn-sm btn-warning" onclick="editCandidate(${candidate.id})">Editar</button>
          <button class="btn btn-sm btn-danger" onclick="deleteCandidate(${candidate.id})">Eliminar</button>
        </div>
      `;
      container.appendChild(div);
    });
  });

  if (container.innerHTML === '') {
    container.innerHTML = '<div class="text-center text-muted">Sin candidatos creados</div>';
  }
}

// Create Candidate
document.getElementById('candidateForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const categoria_id = parseInt(document.getElementById('candCategory').value);
  const nombre = document.getElementById('candName').value.trim();
  const descripcion = document.getElementById('candDesc').value.trim();
  const foto_url = document.getElementById('candPhoto').value.trim();
  const orden = parseInt(document.getElementById('candOrder').value) || 0;

  if (!categoria_id || !nombre) {
    showNotification('Categoría y nombre son requeridos', 'danger');
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/candidates`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        categoria_id,
        nombre,
        descripcion: descripcion || null,
        foto_url: foto_url || null,
        orden
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear candidato');
    }

    showNotification('Candidato creado exitosamente', 'success');
    document.getElementById('candidateForm').reset();
    loadCandidates();
    loadCategories();
  } catch (error) {
    console.error(error);
    showNotification(error.message, 'danger');
  }
});

function deleteCandidate(candidateId) {
  if (!confirm('¿Estás seguro de que quieres eliminar este candidato?')) return;

  fetch(`${API_BASE}/candidates/${candidateId}`, {
    method: 'DELETE',
    headers
  })
    .then(response => {
      if (!response.ok) throw new Error('Error al eliminar');
      showNotification('Candidato eliminado', 'success');
      loadCandidates();
      loadCategories();
    })
    .catch(error => {
      console.error(error);
      showNotification('Error al eliminar candidato', 'danger');
    });
}

// Load Results
async function loadResults() {
  try {
    const response = await fetch(`${API_BASE}/results`, { headers });
    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error || 'Error al obtener resultados');
    }
    const data = await response.json();
    renderResults(data);
  } catch (error) {
    console.error('Error loading results:', error);
    showNotification('Error al cargar resultados', 'danger');
  }
}

function renderResults(results) {
  const container = document.getElementById('resultsList');
  container.innerHTML = '';

  results.forEach(category => {
    const div = document.createElement('div');
    div.className = 'result-item';

    let resultsHtml = `
      <div class="result-header">${escapeHtml(category.nombre)}</div>
      <div class="result-badge">Total de votos: ${category.total_votos}</div>
    `;

    if (category.resultados.length === 0) {
      resultsHtml += '<div class="text-muted">Sin votos aún</div>';
    } else {
      category.resultados.forEach((result, index) => {
        const maxVotes = Math.max(...category.resultados.map(r => r.votos));
        const barWidth = maxVotes > 0 ? (result.votos / maxVotes) * 100 : 0;

        resultsHtml += `
          <div class="candidate-result">
            <div class="candidate-result-info" style="flex: 1;">
              <div class="candidate-result-name">${index + 1}. ${escapeHtml(result.nombre)}</div>
              <div class="progress" style="height: 20px; margin-top: 0.5rem;">
                <div class="progress-bar" role="progressbar" style="width: ${barWidth}%"></div>
              </div>
            </div>
            <div class="candidate-result-count">${result.votos} (${result.porcentaje}%)</div>
          </div>
        `;
      });
    }

    div.innerHTML = resultsHtml;
    container.appendChild(div);
  });
}

// Load Security Data
async function loadSecurityData() {
  loadVotesByIP();
  loadBlockedIPs();
}

async function loadVotesByIP() {
  try {
    const response = await fetch(`${API_BASE}/votes-by-ip`, { headers });
    const data = await response.json();
    renderVotesByIP(data);
  } catch (error) {
    console.error('Error loading votes by IP:', error);
    showNotification('Error al cargar datos de votación', 'danger');
  }
}

function renderVotesByIP(votes) {
  const table = document.getElementById('votesByIpTable');
  table.innerHTML = '';

  votes.forEach(vote => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${escapeHtml(vote.ip)}</td>
      <td><strong>${vote.total_votos}</strong></td>
      <td>${vote.categorias_votadas}</td>
      <td>${vote.dias_activos}</td>
      <td>
        <button class="btn btn-sm btn-danger" onclick="blockIP('${escapeHtml(vote.ip)}')">Bloquear</button>
      </td>
    `;
    table.appendChild(tr);
  });
}

async function loadBlockedIPs() {
  try {
    const response = await fetch(`${API_BASE}/blocked-ips`, { headers });
    const data = await response.json();
    renderBlockedIPs(data);
  } catch (error) {
    console.error('Error loading blocked IPs:', error);
    showNotification('Error al cargar IPs bloqueadas', 'danger');
  }
}

function renderBlockedIPs(ips) {
  const container = document.getElementById('blockedIpsList');
  container.innerHTML = '';

  if (ips.length === 0) {
    container.innerHTML = '<div class="text-muted">No hay IPs bloqueadas</div>';
    return;
  }

  ips.forEach(ip => {
    const div = document.createElement('div');
    div.className = 'blocked-ip-item';
    const date = new Date(ip.created_at).toLocaleString('es-ES');
    div.innerHTML = `
      <div class="blocked-ip-info">
        <div class="blocked-ip-address">${escapeHtml(ip.ip)}</div>
        ${ip.razon ? `<div class="blocked-ip-reason">Razón: ${escapeHtml(ip.razon)}</div>` : ''}
        <div class="blocked-ip-date">${date}</div>
      </div>
      <button class="btn btn-sm btn-success" onclick="unblockIP('${escapeHtml(ip.ip)}')">Desbloquear</button>
    `;
    container.appendChild(div);
  });
}

function blockIP(ip) {
  const reason = prompt('¿Razón del bloqueo? (opcional)', 'Comportamiento sospechoso');
  if (reason === null) return;

  fetch(`${API_BASE}/block-ip`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ ip, razon: reason || null })
  })
    .then(response => {
      if (!response.ok) throw new Error('Error al bloquear');
      showNotification('IP bloqueada', 'success');
      loadBlockedIPs();
    })
    .catch(error => {
      console.error(error);
      showNotification('Error al bloquear IP', 'danger');
    });
}

function unblockIP(ip) {
  if (!confirm('¿Desbloquear esta IP?')) return;

  fetch(`${API_BASE}/block-ip/${ip}`, {
    method: 'DELETE',
    headers
  })
    .then(response => {
      if (!response.ok) throw new Error('Error al desbloquear');
      showNotification('IP desbloqueada', 'success');
      loadBlockedIPs();
    })
    .catch(error => {
      console.error(error);
      showNotification('Error al desbloquear IP', 'danger');
    });
}

document.getElementById('blockBtn').addEventListener('click', () => {
  const ip = document.getElementById('blockIpInput').value.trim();
  const reason = document.getElementById('blockReason').value.trim();

  if (!ip) {
    showNotification('Ingresa una IP para bloquear', 'danger');
    return;
  }

  blockIP(ip);
  document.getElementById('blockIpInput').value = '';
  document.getElementById('blockReason').value = '';
});


loadCategories();
loadCandidates();
