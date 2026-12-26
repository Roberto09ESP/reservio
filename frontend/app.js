const authBox = document.getElementById('auth-box');
const loginPanel = document.getElementById('login-panel');
const appPanel = document.getElementById('app-panel');
const claseSelect = document.getElementById('clase-select');
const reservaForm = document.getElementById('reserva-form');
const reservasList = document.getElementById('reservas-list');
const refreshBtn = document.getElementById('refresh-btn');
const feedback = document.getElementById('feedback');

// Dirección del back-end (la web está en el puerto 5500 y la API en el 3000)
const API_URL = 'http://localhost:3000';

function setFeedback(msg, isError = false) {
  feedback.textContent = msg;
  feedback.className = `feedback ${isError ? 'err' : 'ok'}`;
}

async function apiFetch(url, options = {}) {
  const res = await fetch(API_URL + url, {
    credentials: 'include', // Envía la cookie de sesión aunque el puerto sea distinto
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

// Convierte "2026-12-31" y "10:00:00" en "31/12/2026 a las 10:00"
function formatearFecha(fecha, hora) {
  return `${fecha.split('-').reverse().join('/')} a las ${hora.slice(0, 5)}`;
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
  authBox.innerHTML = `<span>${user.email || user.nombre || `ID ${user.id_usuario || user.id}`}</span> <button id="logout-btn" type="button" class="btn secondary">Salir</button>`;
  document.getElementById('logout-btn').addEventListener('click', logout);
  loginPanel.classList.add('hidden');
  appPanel.classList.remove('hidden');
  return user;
}

// Cierra la sesión. Tiene que ser POST, por eso es un botón y no un enlace.
async function logout() {
  await apiFetch('/api/auth/logout', { method: 'POST' });
  await checkSession();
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
    .map((c) => `<option value="${c.id_clase}">${c.actividad} — ${formatearFecha(c.fecha, c.hora_inicio)}</option>`)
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
      return `
        <li class="item" data-estado="${estado}">
          <div>
            <strong>${r.actividad}</strong>
            <div>${formatearFecha(r.fecha, r.hora_inicio)}</div>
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
  // Solo enviamos la clase: cada clase ya tiene su propia fecha y hora
  const payload = { id_clase: Number(claseSelect.value) };
  // Bloqueamos el botón mientras responde el servidor, para evitar el doble clic
  const boton = reservaForm.querySelector('button');
  boton.disabled = true;
  const { res, data } = await apiFetch('/api/reservas', {
    method: 'POST',
    body: JSON.stringify(payload),
  }).finally(() => { boton.disabled = false; });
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

