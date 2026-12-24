const authBox = document.getElementById('auth-box');
const loginPanel = document.getElementById('login-panel');
const appPanel = document.getElementById('app-panel');
const claseSelect = document.getElementById('clase-select');
const fechaInput = document.getElementById('fecha-input');
const reservaForm = document.getElementById('reserva-form');
const reservasList = document.getElementById('reservas-list');
const refreshBtn = document.getElementById('refresh-btn');
const feedback = document.getElementById('feedback');

function setFeedback(msg, isError = false) {
  feedback.textContent = msg;
  feedback.className = `feedback ${isError ? 'err' : 'ok'}`;
}

async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

function extractList(data, key) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (key && Array.isArray(data?.[key])) return data[key];
  return [];
}

async function checkSession() {
  const { res, data } = await apiFetch('/api/auth/me');
  const user = data?.data || data?.user;
  if (!res.ok || !user) {
    authBox.textContent = 'Sin sesión';
    loginPanel.classList.remove('hidden');
    appPanel.classList.add('hidden');
    return null;
  }
  authBox.innerHTML = `<span>${user.email || user.nombre || `ID ${user.id_usuario || user.id}`}</span> <a class="btn secondary" href="/api/auth/logout">Salir</a>`;
  loginPanel.classList.add('hidden');
  appPanel.classList.remove('hidden');
  return user;
}

async function loadClases() {
  const { res, data } = await apiFetch('/api/clases');
  if (!res.ok) {
    setFeedback(data.error || `No se pudieron cargar las clases (${res.status}).`, true);
    return;
  }
  const clases = extractList(data, 'clases');
  if (!clases.length) {
    claseSelect.innerHTML = '<option value="">Sin clases disponibles</option>';
    return;
  }
  claseSelect.innerHTML = clases
    .map((c) => {
      const id = c.id_clase ?? c.id;
      const nombre = c.nombre || c.titulo || `Clase #${id}`;
      const extra = c.hora_inicio ? ` (${c.hora_inicio})` : '';
      return `<option value="${id}">${nombre}${extra}</option>`;
    })
    .join('');
}

async function loadReservas() {
  const { res, data } = await apiFetch('/api/reservas');
  if (res.status === 401) {
    await checkSession();
    return;
  }
  if (!res.ok) {
    setFeedback(data.error || 'No se pudieron cargar las reservas.', true);
    return;
  }
  const reservas = extractList(data, 'reservas');
  if (!reservas.length) {
    reservasList.innerHTML = '<li class="item">No tienes reservas todavía.</li>';
    return;
  }
  reservasList.innerHTML = reservas
    .map((r) => {
      const id = r.id_reserva ?? r.id;
      const estado = r.estado || 'activa';
      const puedeCancelar = estado !== 'cancelada';
      const fecha = r.fecha ? String(r.fecha).slice(0, 10) : '';
      return `
        <li class="item">
          <div>
            <strong>${r.clase_nombre || r.nombre || `Clase #${r.clase_id ?? r.id_clase}`}</strong>
            <div>${fecha} ${r.hora_inicio || ''}</div>
          </div>
          <div class="row">
            <span class="badge">${estado}</span>
            ${puedeCancelar ? `<button class="btn danger" data-id="${id}">Cancelar</button>` : ''}
          </div>
        </li>`;
    })
    .join('');
}

reservaForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  setFeedback('');
  const payload = {
    id_clase: Number(claseSelect.value),
    fecha: fechaInput.value,
  };
  const { res, data } = await apiFetch('/api/reservas', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (res.status === 401) {
    await checkSession();
    return;
  }
  if (res.status === 409) {
    setFeedback(data.error || 'Conflicto: fecha pasada o reserva duplicada.', true);
    return;
  }
  if (!res.ok) {
    setFeedback(data.error || 'No se pudo crear la reserva.', true);
    return;
  }
  setFeedback('Reserva creada correctamente.');
  await loadReservas();
});

reservasList.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-id]');
  if (!btn) return;
  const id = btn.dataset.id;
  const { res, data } = await apiFetch(`/api/reservas/${id}`, { method: 'DELETE' });
  if (res.status === 404) {
    setFeedback(data.error || 'Reserva no encontrada o no pertenece a tu cuenta.', true);
    return;
  }
  if (!res.ok) {
    setFeedback(data.error || 'No se pudo cancelar la reserva.', true);
    return;
  }
  setFeedback('Reserva cancelada.');
  await loadReservas();
});

refreshBtn.addEventListener('click', loadReservas);

(async function init() {
  const user = await checkSession();
  if (!user) return;
  await Promise.all([loadClases(), loadReservas()]);
})();

