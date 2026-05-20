const app = document.querySelector("#app");

async function loadPokemon() {
  try {
    const response = await fetch("https://pokeapi.co/api/v2/pokemon?limit=20");
    const data = await response.json();

    const cards = await Promise.all(
      data.results.map(async (pokemon) => {
        const detailResponse = await fetch(pokemon.url);
        const detailData = await detailResponse.json();
        return {
          name: pokemon.name,
          image: detailData.sprites.front_default,
        };
      }),
    );

    app.innerHTML = cards
      .map(
        (card) => `
      <div class="pokemon-card">
        <img src="${card.image}" alt="${card.name}" />
        <h3>${card.name.charAt(0).toUpperCase() + card.name.slice(1)}</h3>
      </div>
    `,
      )
      .join("");
  } catch (error) {
    app.innerHTML = `<p>Error cargando Pokémon: ${error.message}</p>`;
  }
}

loadPokemon();
