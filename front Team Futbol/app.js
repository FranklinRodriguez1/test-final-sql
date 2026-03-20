const sections = {
  equipos: document.getElementById('equipos'),
  jugadores: document.getElementById('jugadores'),
  partidos: document.getElementById('partidos'),
};

const navBtns = {
  equipos: document.getElementById('btnEquipos'),
  jugadores: document.getElementById('btnJugadores'),
  partidos: document.getElementById('btnPartidos'),
};

function activateSection(name) {
  if (!sections[name]) return;
  Object.keys(sections).forEach((key) => {
    sections[key].classList.toggle('active', key === name);
    navBtns[key].classList.toggle('active', key === name);
  });
  // Update URL hash without triggering hashchange
  window.history.replaceState(null, null, `#${name}`);
  if (name === 'equipos') return loadEquipos();
  if (name === 'jugadores') return loadJugadores();
  if (name === 'partidos') return loadPartidos();
}

// Handle hash change for SPA navigation
window.addEventListener('hashchange', () => {
  const hash = window.location.hash.substring(1); // remove #
  if (hash && sections[hash]) {
    activateSection(hash);
  }
});

// Initial load based on hash or default to equipos
const initialHash = window.location.hash.substring(1) || 'equipos';
activateSection(initialHash);

navBtns.equipos.addEventListener('click', () => activateSection('equipos'));
navBtns.jugadores.addEventListener('click', () => activateSection('jugadores'));
navBtns.partidos.addEventListener('click', () => activateSection('partidos'));

const status = {
  equipo: document.getElementById('statusEquipo'),
  jugador: document.getElementById('statusJugador'),
  partido: document.getElementById('statusPartido'),
};

const showMessage = (where, text, isError = false) => {
  status[where].innerText = text;
  status[where].style.color = isError ? 'red' : 'green';
  if (!text) return;
  setTimeout(() => { status[where].innerText = ''; }, 3000);
};

async function api(endpoint, method = 'GET', data = null) {
  const opts = { method, headers: {} };
  if (data) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(data);
  }
  const res = await fetch(endpoint, opts);
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(payload.error || 'Error de API');
  return payload;
}

// ======== Equipos ========
async function loadEquipos() {
  try {
    const equipos = await api('/equipos');
    const tbody = document.querySelector('#tablaEquipos tbody');
    tbody.innerHTML = '';
    equipos.forEach((eq) => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${eq.id_equipo}</td>
        <td>${eq.nombre}</td>
        <td>${eq.ciudad}</td>
        <td>${eq.director_tecnico}</td>
        <td>
          <button class="btn btn-warning" onclick="editarEquipo(${eq.id_equipo})">Editar</button>
          <button class="btn btn-danger" onclick="borrarEquipo(${eq.id_equipo})">Borrar</button>
        </td>
      `;
      tbody.appendChild(row);
    });
    updateSelects();
  } catch (error) {
    showMessage('equipo', error.message || 'No se pudo cargar equipos', true);
  }
}

async function crearEquipo() {
  const nombre = document.getElementById('equipoNombre').value.trim();
  const ciudad = document.getElementById('equipoCiudad').value.trim();
  const dt = document.getElementById('equipoDT').value.trim();
  if (!nombre || !ciudad || !dt) return showMessage('equipo', 'Completa todos los campos', true);

  try {
    await api('/equipos', 'POST', { nombre, ciudad, director_tecnico: dt });
    showMessage('equipo', 'Equipo creado');
    document.getElementById('equipoNombre').value = '';
    document.getElementById('equipoCiudad').value = '';
    document.getElementById('equipoDT').value = '';
    loadEquipos();
  } catch (error) {
    showMessage('equipo', error.message, true);
  }
}

async function editarEquipo(id) {
  const nombre = prompt('Nuevo nombre');
  const ciudad = prompt('Nueva ciudad');
  const dt = prompt('Nuevo director técnico');
  if (!nombre || !ciudad || !dt) return;
  try {
    await api(`/equipos/${id}`, 'PUT', { nombre, ciudad, director_tecnico: dt });
    showMessage('equipo', 'Equipo actualizado');
    loadEquipos();
  } catch (error) {
    showMessage('equipo', error.message, true);
  }
}

async function borrarEquipo(id) {
  if (!confirm('¿Seguro que quieres borrar este equipo?')) return;
  try {
    await api(`/equipos/${id}`, 'DELETE');
    showMessage('equipo', 'Equipo eliminado');
    loadEquipos();
  } catch (error) {
    showMessage('equipo', error.message, true);
  }
}

document.getElementById('btnCrearEquipo').addEventListener('click', crearEquipo);

// ======== Jugadores ========
const jugadorEquipoSelect = document.getElementById('jugadorEquipo');

async function updateSelects() {
  const equipos = await api('/equipos');
  const options = equipos.map((e) => `<option value="${e.id_equipo}">${e.nombre}</option>`).join('');
  jugadorEquipoSelect.innerHTML = '<option value="">Equipo</option>' + options;
  document.getElementById('partidoLocal').innerHTML = '<option value="">Local</option>' + options;
  document.getElementById('partidoVisitante').innerHTML = '<option value="">Visitante</option>' + options;
}

async function loadJugadores() {
  try {
    await updateSelects();
    const jugadores = await api('/jugadores');
    const tbody = document.querySelector('#tablaJugadores tbody');
    tbody.innerHTML = '';
    jugadores.forEach((j) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${j.id_jugador}</td>
        <td>${j.jugador}</td>
        <td>${j.dorsal}</td>
        <td>${j.posicion}</td>
        <td>${j.equipo}</td>
        <td>
          <button class="btn btn-warning" onclick="editarJugador(${j.id_jugador}, ${j.id_equipo})">Editar</button>
          <button class="btn btn-danger" onclick="borrarJugador(${j.id_jugador})">Borrar</button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  } catch (error) {
    showMessage('jugador', error.message || 'No se pudo cargar jugadores', true);
  }
}

async function crearJugador() {
  const nombre = document.getElementById('jugadorNombre').value.trim();
  const dorsal = parseInt(document.getElementById('jugadorDorsal').value, 10);
  const posicion = document.getElementById('jugadorPosicion').value;
  const id_equipo = parseInt(document.getElementById('jugadorEquipo').value, 10);

  if (!nombre || !dorsal || !posicion || !id_equipo) {
    return showMessage('jugador', 'Llena todos los campos de jugador', true);
  }

  try {
    await api('/jugadores', 'POST', { nombre, dorsal, posicion, id_equipo });
    showMessage('jugador', 'Jugador creado');
    document.getElementById('jugadorNombre').value = '';
    document.getElementById('jugadorDorsal').value = '';
    document.getElementById('jugadorPosicion').value = '';
    document.getElementById('jugadorEquipo').value = '';
    loadJugadores();
  } catch (error) {
    showMessage('jugador', error.message, true);
  }
}

async function editarJugador(id) {
  const nombre = prompt('Nuevo nombre');
  const dorsal = prompt('Nuevo dorsal');
  const posicion = prompt('Nueva posición (Portero, Defensa, Centrocampista, Delantero)');
  const id_equipo = prompt('Nuevo id_equipo');

  const payload = {};
  if (nombre) payload.nombre = nombre;
  if (dorsal) payload.dorsal = Number(dorsal);
  if (posicion) payload.posicion = posicion;
  if (id_equipo) payload.id_equipo = Number(id_equipo);

  if (Object.keys(payload).length === 0) return;

  try {
    await api(`/jugadores/${id}`, 'PUT', payload);
    showMessage('jugador', 'Jugador actualizado');
    loadJugadores();
  } catch (error) {
    showMessage('jugador', error.message, true);
  }
}

async function borrarJugador(id) {
  if (!confirm('¿Eliminar este jugador?')) return;
  try {
    await api(`/jugadores/${id}`, 'DELETE');
    showMessage('jugador', 'Jugador eliminado');
    loadJugadores();
  } catch (error) {
    showMessage('jugador', error.message, true);
  }
}

document.getElementById('btnCrearJugador').addEventListener('click', crearJugador);

// ======== Partidos ========
async function loadPartidos() {
  try {
    await updateSelects();
    const partidos = await api('/partidos');
    const tbody = document.querySelector('#tablaPartidos tbody');
    tbody.innerHTML = '';
    partidos.forEach((p) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${p.id_partido}</td>
        <td>${p.local}</td>
        <td>${p.visitante}</td>
        <td>${p.fecha}</td>
        <td>${p.hora}</td>
        <td>${p.goles_local} - ${p.goles_visitante}</td>
        <td>
          <button class="btn btn-warning" onclick="editarPartido(${p.id_partido})">Editar</button>
          <button class="btn btn-danger" onclick="borrarPartido(${p.id_partido})">Borrar</button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  } catch (error) {
    showMessage('partido', error.message || 'No se pudieron cargar partidos', true);
  }
}

async function crearPartido() {
  const id_equipo_local = Number(document.getElementById('partidoLocal').value);
  const id_equipo_visitante = Number(document.getElementById('partidoVisitante').value);
  const fecha = document.getElementById('partidoFecha').value;
  const hora = document.getElementById('partidoHora').value;
  const goles_local = Number(document.getElementById('partidoGolesLocal').value || 0);
  const goles_visitante = Number(document.getElementById('partidoGolesVisitante').value || 0);

  if (!id_equipo_local || !id_equipo_visitante || !fecha || !hora) {
    return showMessage('partido', 'Completa los datos de partido', true);
  }

  if (id_equipo_local === id_equipo_visitante) {
    return showMessage('partido', 'Local y visitante deben ser distintos', true);
  }

  try {
    await api('/partidos', 'POST', { id_equipo_local, id_equipo_visitante, fecha, hora, goles_local, goles_visitante });
    showMessage('partido', 'Partido creado');
    loadPartidos();
  } catch (error) {
    showMessage('partido', error.message, true);
  }
}

document.getElementById('btnCrearPartido').addEventListener('click', crearPartido);

async function editarPartido(id) {
  const fecha = prompt('Nueva fecha (YYYY-MM-DD)');
  const hora = prompt('Nueva hora (HH:MM)');
  const goles_local = prompt('Nuevos goles local');
  const goles_visitante = prompt('Nuevos goles visitante');

  const payload = {};
  if (fecha) payload.fecha = fecha;
  if (hora) payload.hora = hora;
  if (goles_local !== null && goles_local !== '') payload.goles_local = Number(goles_local);
  if (goles_visitante !== null && goles_visitante !== '') payload.goles_visitante = Number(goles_visitante);

  if (Object.keys(payload).length === 0) return;

  try {
    await api(`/partidos/${id}`, 'PUT', payload);
    showMessage('partido', 'Partido actualizado');
    loadPartidos();
  } catch (error) {
    showMessage('partido', error.message, true);
  }
}

async function borrarPartido(id) {
  if (!confirm('¿Eliminar este partido?')) return;
  try {
    await api(`/partidos/${id}`, 'DELETE');
    showMessage('partido', 'Partido eliminado');
    loadPartidos();
  } catch (error) {
    showMessage('partido', error.message, true);
  }
}

activateSection('equipos');

window.editarEquipo = editarEquipo;
window.borrarEquipo = borrarEquipo;
window.editarJugador = editarJugador;
window.borrarJugador = borrarJugador;
window.editarPartido = editarPartido;
window.borrarPartido = borrarPartido;
