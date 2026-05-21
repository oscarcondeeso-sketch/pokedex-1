const app = document.querySelector("#app");

async function getFirstPokemon(limit) {
  const response = await fetch(
    `https://pokeapi.co/api/v2/pokemon?limit=${limit}`,
  );
  const data = await response.json();

  return Promise.all(
    data.results.map(async (pokemon) => {
      const detailResponse = await fetch(pokemon.url);
      const detailData = await detailResponse.json();
      return {
        name: pokemon.name,
        image: detailData.sprites.front_default,
      };
    }),
  );
  const selectTipo = document.getElementById("filtro-tipo");

  selectTipo.addEventListener("change", (event) => {
    const tipoSeleccionado = event.target.value;

    let pokemonsFiltrados = pokemons;

    if (tipoSeleccionado !== "") {
      pokemonsFiltrados = pokemons.filter((pokemon) =>
        pokemon.types.includes(tipoSeleccionado),
      );
    }

    pintarPokemons(pokemonsFiltrados);
  });
}

function renderCard(pokemon) {
  return `
    <div class="pokemon-card">
      <img src="${pokemon.image}" alt="${pokemon.name}" />
      <h3>${pokemon.name.charAt(0).toUpperCase() + pokemon.name.slice(1)}</h3>
    </div>
  `;
}

function showLoader() {
  app.innerHTML = '<div class="loader"></div>';
}

function showError(message) {
  app.innerHTML = `
    <div class="error-message">
      <h2>⚠️ Error</h2>
      <p>${message}</p>
      <button onclick="loadPokemon()">Reintentar</button>
    </div>
  `;
}

async function loadPokemon() {
  try {
    showLoader();
    const pokemon = await getFirstPokemon(20);
    app.innerHTML = pokemon.map(renderCard).join("");
  } catch (error) {
    showError(
      `No pudimos cargar los Pokémon. ${error instanceof TypeError ? "Verifica tu conexión a internet." : error.message}`,
    );
  }
}

loadPokemon();
