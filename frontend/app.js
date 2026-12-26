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

// Clases recibidas de la API. Las guardamos para usarlas también en las fichas
let clasesCargadas = [];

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
  clasesCargadas = clases;
  if (!clases.length) {
    claseSelect.innerHTML = '<option value="">Sin clases disponibles</option>';
    return;
  }
  const elegida = claseSelect.value; // Para no perder la clase elegida al actualizar la lista
  claseSelect.innerHTML = clases
    .map((c) => `<option value="${c.id_clase}">${c.actividad} — ${formatearFecha(c.fecha, c.hora_inicio)}</option>`)
    .join('');
  if (elegida) claseSelect.value = elegida;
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
  await Promise.all([loadReservas(), loadClases()]); // loadClases actualiza las plazas libres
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
  await Promise.all([loadReservas(), loadClases()]);
});

refreshBtn.addEventListener('click', loadReservas);

// ---------- Ficha de cada actividad ----------

const ficha = document.getElementById('ficha');
const fichaClases = document.getElementById('ficha-clases');

// Textos orientativos de cada actividad
const INFO_ACTIVIDADES = {
  Boxeo: {
    descripcion: 'Aprende los golpes básicos, a moverte y a defenderte, sin combates ni contacto entre compañeros. La clase combina calentamiento, técnica y trabajo de saco. Es una buena forma de ganar resistencia y descargar tensión.',
    nivel: 'Apto para empezar desde cero. Es una clase intensa, pero puedes ir a tu ritmo.',
    llevar: 'Guantes y vendas si tienes, zapatillas deportivas, toalla y agua.',
  },
  Pilates: {
    descripcion: 'Ejercicios lentos y controlados para fortalecer el abdomen y la espalda, mejorar la postura y ganar movilidad. Se trabaja sobre esterilla, prestando mucha atención a la respiración y a hacer bien cada movimiento.',
    nivel: 'Apto para todos los niveles. Intensidad suave o media, sin saltos ni impacto.',
    llevar: 'Ropa cómoda, calcetines antideslizantes, toalla y agua.',
  },
  Aquagym: {
    descripcion: 'Ejercicio en la piscina al ritmo de la música. El agua ofrece resistencia para trabajar todo el cuerpo y, a la vez, reduce el impacto en las articulaciones. Es una clase amena para mantenerse en forma.',
    nivel: 'Apto para todos los niveles. Intensidad media, que puedes adaptar a tu ritmo.',
    llevar: 'Bañador, gorro, chanclas, toalla y agua para beber.',
  },
  Gimnasio: {
    descripcion: 'Entrenamiento en la sala de musculación y cardio, con máquinas, pesas y zona para calentar y estirar. Puedes centrarte en ganar fuerza, mejorar la resistencia o combinar las dos cosas en la misma sesión.',
    nivel: 'Apto para todos los niveles. Tú eliges los ejercicios, el peso y la intensidad.',
    llevar: 'Ropa y zapatillas deportivas, toalla para las máquinas y agua.',
  },
};

// Devuelve las clases de una actividad que están programadas y aún no han empezado
function clasesFuturas(actividad) {
  return clasesCargadas.filter((c) =>
    c.actividad === actividad &&
    c.estado === 'programada' &&
    new Date(`${c.fecha}T${c.hora_inicio}`) > new Date()
  );
}

function pintarClasesFicha(actividad) {
  // Sin sesión, el panel de reservas está oculto y no se puede reservar
  if (appPanel.classList.contains('hidden')) {
    fichaClases.innerHTML = '<li class="ficha-aviso">Inicia sesión para ver las clases y reservar.</li>';
    return;
  }
  const clases = clasesFuturas(actividad);
  if (!clases.length) {
    fichaClases.innerHTML = '<li class="ficha-aviso">Ahora mismo no hay clases programadas.</li>';
    return;
  }
  fichaClases.innerHTML = clases
    .map((c) => {
      const completa = c.plazas_libres <= 0;
      return `
        <li>
          <div>
            <strong>${formatearFecha(c.fecha, c.hora_inicio)}</strong>
            <div>${completa ? 'Sin plazas libres' : `Plazas libres: ${c.plazas_libres} de ${c.plazas_totales}`}</div>
          </div>
          <button type="button" class="btn" data-clase="${c.id_clase}" ${completa ? 'disabled' : ''}>${completa ? 'Completa' : 'Elegir'}</button>
        </li>`;
    })
    .join('');
}

function abrirFicha(tarjeta) {
  const actividad = tarjeta.dataset.actividad;
  const info = INFO_ACTIVIDADES[actividad];
  document.getElementById('ficha-cabecera').className = tarjeta.className; // Mismo color que la tarjeta
  document.getElementById('ficha-icono').innerHTML = tarjeta.querySelector('svg').outerHTML;
  document.getElementById('ficha-titulo').textContent = actividad;
  document.getElementById('ficha-descripcion').textContent = info.descripcion;
  document.getElementById('ficha-nivel').textContent = info.nivel;
  document.getElementById('ficha-llevar').textContent = info.llevar;
  pintarClasesFicha(actividad);
  ficha.showModal(); // El navegador se encarga de cerrarla con ESC
  ficha.querySelector('.ficha-cuerpo').scrollTop = 0; // Cada ficha empieza desde arriba
}

document.querySelectorAll('.actividades button').forEach((tarjeta) => {
  tarjeta.addEventListener('click', () => abrirFicha(tarjeta));
});

document.getElementById('ficha-cerrar').addEventListener('click', () => ficha.close());

// El contenido ocupa toda la ficha: si el clic es en el propio <dialog>, ha sido fuera
ficha.addEventListener('click', (e) => {
  if (e.target === ficha) ficha.close();
});

// "Elegir" solo marca la clase en el formulario. Se reserva con el botón de siempre
fichaClases.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-clase]');
  if (!btn) return;
  claseSelect.value = btn.dataset.clase;
  setFeedback('');
  ficha.close();
  reservaForm.scrollIntoView({ block: 'center' });
  reservaForm.querySelector('button').focus();
});

(async function init() {
  const user = await checkSession();
  if (!user) return;
  await Promise.all([loadClases(), loadReservas()]);
})();

