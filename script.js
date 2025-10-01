const nombreBuscar = document.getElementById("buscador");
const formulario   = document.getElementById("formBuscador");
const contDetalle  = document.getElementById("contenedorTarjetaUnica");

let modoPanel = "favoritos";

const btnFavs    = document.getElementById("favoritos");
const btnUltimos = document.getElementById("ultimosBuscados");

btnFavs.addEventListener("click", () => {
  modoPanel = "favoritos";
  renderPanelDerecho();
});

btnUltimos.addEventListener("click", () => {
  modoPanel = "ultimos";
  renderPanelDerecho();
});

function renderPanelDerecho() {
  if (modoPanel === "favoritos") 
    renderFavoritos();
  else renderUltimos();
}

function capital(s){ return s ? s.charAt(0).toUpperCase() + s.slice(1) : ""; }

function imgOficial(data){
  return (
    data?.sprites?.other?.["official-artwork"]?.front_default ||
    data?.sprites?.front_default ||
    ""
  );
}

async function obtenerPokemonPorNombre(nombre) {
  const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${encodeURIComponent(nombre.toLowerCase())}`);
  return res.json();
}

function renderPokemon(p) {
  const id          = p.id;
  const name        = capital(p.name);
  const imgUrl      = imgOficial(p);
  const tipos       = p.types.map(t => capital(t.type.name)).join(", ");
  const habilidades = p.abilities.map(a => capital(a.ability.name)).join(", ");
  const alturaM     = (p.height / 10).toFixed(1);
  const pesoKg      = (p.weight / 10).toFixed(1);
  const favActual   = esFavorito(id);

  contDetalle.innerHTML = `
    <article id="pokemonFicha">
      <header class="fila-ficha">
        <h2 id="nombreDelPokemonFicha">#${id} ${name}</h2>
        <button id="btnFavorito" class="star-btn ${favActual ? "is-fav" : ""}">
          ${favActual ? "★" : "☆"}
        </button>
      </header>
      <img id="imagenDelPokemonFicha" src="${imgUrl}" alt="${name}">
      <ul id="pokemonInfo">
        <li><strong>Tipos:</strong> ${tipos}</li>
        <li><strong>Altura:</strong> ${alturaM} m</li>
        <li><strong>Peso:</strong> ${pesoKg} kg</li>
        <li><strong>Habilidades:</strong> ${habilidades}</li>
      </ul>
    </article>
  `;

  const btn = document.getElementById("btnFavorito");
  btn.addEventListener("click", () => {
    alternarFavorito({ id, name: p.name, img: imgUrl });
    const nowFav = esFavorito(id);
    btn.classList.toggle("is-fav", nowFav);
    btn.textContent = nowFav ? "★" : "☆";
    renderFavoritos();
  });
}

formulario.addEventListener("submit", async (e) => {
  e.preventDefault();
  const nombre = nombreBuscar.value.trim();
  if (!nombre) return;

  try {
    const pokemon = await obtenerPokemonPorNombre(nombre);
    renderPokemon(pokemon);
    pushUltimo({ id: pokemon.id, name: pokemon.name, img: imgOficial(pokemon) });
    if (modoPanel === "ultimos") renderUltimos();
  } catch (error) {}

  nombreBuscar.value = "";
  nombreBuscar.focus();
});

const LS_ULT_KEY = "ultimos";

function leerUltimos() {
  return JSON.parse(localStorage.getItem(LS_ULT_KEY) || "[]");
}
function guardarUltimos(arr) {
  localStorage.setItem(LS_ULT_KEY, JSON.stringify(arr));
}
function pushUltimo(poke) {
  let ult = leerUltimos();
  if (ult[0] && String(ult[0].id) === String(poke.id)) return;
  ult = ult.filter(u => String(u.id) !== String(poke.id));
  ult.unshift(poke);
  if (ult.length > 5) ult = ult.slice(0, 5);
  guardarUltimos(ult);
}

function renderUltimos() {
  const ult = leerUltimos();
  contFavoritos.innerHTML = `
    <section class="panel">
      <h3 id="tituloFavorito">Últimos</h3>
      <ul class="lista-favs">
        ${
          ult.length
          ? ult.map(u => `
              <li class="fav-item" data-id="${u.id}">
                <img src="${u.img}" alt="${u.name}" />
                <span>#${u.id} ${capital(u.name)}</span>
              </li>
            `).join("")
          : `<li class="vacio">Aún no hay búsquedas recientes</li>`
        }
      </ul>
    </section>
  `;

  contFavoritos.querySelectorAll(".fav-item").forEach(el => {
    el.addEventListener("click", async () => {
      const id = el.dataset.id;
      try {
        const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);
        const p = await res.json();
        renderPokemon(p);
      } catch {}
    });
  });
}

const LS_FAVS_KEY = "favoritos";

function leerFavoritos() {
  return JSON.parse(localStorage.getItem(LS_FAVS_KEY) || "[]");
}
function guardarFavoritos(arr) {
  localStorage.setItem(LS_FAVS_KEY, JSON.stringify(arr));
}
function esFavorito(id) {
  return leerFavoritos().some(f => String(f.id) === String(id));
}
function alternarFavorito(poke) {
  let favs = leerFavoritos();
  const idx = favs.findIndex(f => String(f.id) === String(poke.id));
  if (idx >= 0) {
    favs.splice(idx, 1);
  } else {
    favs.unshift(poke);
    if (favs.length > 50) favs = favs.slice(0, 50);
  }
  guardarFavoritos(favs);
}
const contFavoritos = document.getElementById("contenedorFavoritoUltimo");

function renderFavoritos() {
  const favs = leerFavoritos();
  contFavoritos.innerHTML = `
    <section class="panel">
      <h3 id="tituloFavorito">Favoritos</h3>
      <ul class="lista-favs">
        ${
          favs.length
          ? favs.map(f => `
              <li class="fav-item" data-id="${f.id}">
                <img src="${f.img}" alt="${f.name}" />
                <span>#${f.id} ${capital(f.name)}</span>
              </li>
            `).join("")
          : `<li class="vacio">Aún no hay favoritos</li>`
        }
      </ul>
    </section>
  `;

  contFavoritos.querySelectorAll(".fav-item").forEach(el => {
    el.addEventListener("click", async () => {
      const id = el.dataset.id;
      try {
        const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);
        const p = await res.json();
        renderPokemon(p);
      } catch {}
    });
  });
}

const contenedorPaginas = document.getElementById("contenedorPaginas");

const paginacion = {
  pagina: 1,
  tamanio: 8,
  total: 0
};

async function obtenerListaPokemones(offset = 0, limit = 8) {
  const res = await fetch(`https://pokeapi.co/api/v2/pokemon?offset=${offset}&limit=${limit}`);
  return res.json();
}

function obtenerIdDesdeUrl(url) {
  const m = url.match(/\/pokemon\/(\d+)\//);
  return m ? m[1] : "";
}

function renderizarControlesPaginacion() {
  const totalPaginas = Math.ceil(paginacion.total / paginacion.tamanio) || 1;
  const deshabAnt = paginacion.pagina <= 1 ? "disabled" : "";
  const deshabSig = paginacion.pagina >= totalPaginas ? "disabled" : "";

  return `
    <div class="paginador">
      <button id="btnAnterior" ${deshabAnt}>‹ Anterior</button>
      <span id="infoPagina">Página ${paginacion.pagina} de ${totalPaginas}</span>
      <button id="btnSiguiente" ${deshabSig}>Siguiente ›</button>
    </div>
  `;
}

async function renderizarPagina(nuevaPagina = 1) {
  paginacion.pagina = nuevaPagina;
  const offset = (paginacion.pagina - 1) * paginacion.tamanio;

  try {
    const data = await obtenerListaPokemones(offset, paginacion.tamanio);
    paginacion.total = data.count ?? 0;

    const tarjetas = data.results.map(({ name, url }) => {
      const id = obtenerIdDesdeUrl(url);
      const img = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
      return `
        <article class="card mini" data-id="${id}" data-name="${name}" tabindex="0">
          <img src="${img}" alt="${name}" loading="lazy">
          <h3>#${id} ${capital(name)}</h3>
        </article>
      `;
    }).join("");

    contenedorPaginas.innerHTML = `
      <div class="grid">${tarjetas}</div>
      ${renderizarControlesPaginacion()}
    `;

    document.getElementById("btnAnterior")?.addEventListener("click", () => renderizarPagina(paginacion.pagina - 1));
    document.getElementById("btnSiguiente")?.addEventListener("click", () => renderizarPagina(paginacion.pagina + 1));

    contenedorPaginas.querySelectorAll(".card.mini").forEach(card => {
      card.addEventListener("click", async () => {
        const id = card.dataset.id || card.dataset.name;
        try {
          const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);
          const p = await res.json();
          renderPokemon(p);
        } catch {}
      });
    });

  } catch (e) {}
}

renderizarPagina(1);
renderPanelDerecho();
