const pokemonListContainer = document.querySelector('#pokemon-list');
const detalleOverlay = document.querySelector('#detalle');
const detallePanel = document.querySelector('.detalle-panel');
const detalleCloseButton = document.querySelector('.detalle-close');
const detalleName = document.querySelector('#detalle-name');
const detalleId = document.querySelector('#detalle-id');
const detalleTypes = document.querySelector('#detalle-types');
const detalleStats = document.querySelector('#detalle-stats');
const detalleEvolution = document.querySelector('#detalle-evolution');
let lastFocusedElement = null;

async function getFirstPokemon(limit) {
  const response = await fetch(`https://pokeapi.co/api/v2/pokemon?limit=${limit}`);

  if (!response.ok) {
    throw new Error('No se pudo cargar la lista de Pokémon.');
  }

  const data = await response.json();

  return Promise.all(
    data.results.map(async (pokemon) => {
      const match = pokemon.url.match(/\/pokemon\/(\d+)\//);
      const id = match ? Number(match[1]) : null;
      const detailResponse = await fetch(pokemon.url);

      if (!detailResponse.ok) {
        throw new Error('No se pudo cargar los detalles del Pokémon.');
      }

      const detailData = await detailResponse.json();
      return {
        id,
        name: pokemon.name,
        image: detailData.sprites.front_default,
      };
    }),
  );
}

function renderCard(pokemon) {
  const label = pokemon.name.charAt(0).toUpperCase() + pokemon.name.slice(1);

  return `
    <button class="pokemon-card" type="button" data-id="${pokemon.id}" aria-label="Ver detalles de ${label}">
      <img src="${pokemon.image}" alt="${label}" />
      <h3>${label}</h3>
    </button>
  `;
}

function showLoader() {
  pokemonListContainer.innerHTML = '<div class="loader" role="status" aria-live="polite"></div>';
}

function showError(message) {
  pokemonListContainer.innerHTML = `
    <div class="error-message">
      <h2>⚠️ Error</h2>
      <p>${message}</p>
      <button type="button" class="retry-button">Reintentar</button>
    </div>
  `;

  const retryButton = pokemonListContainer.querySelector('.retry-button');
  if (retryButton) {
    retryButton.addEventListener('click', loadPokemon);
  }
}

function formatStats(stats) {
  return stats.map((stat) => {
    const rawName = stat.stat?.name || stat.name || '';
    const label = rawName
      .split('-')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');

    return {
      label,
      value: stat.base_stat ?? stat.value ?? 0,
      max: 255,
    };
  });
}

function renderDetailTypes(types) {
  return types.map((type) => `<li>${type}</li>`).join('');
}

function renderDetailStats(stats) {
  return stats
    .map((stat) => `<li><strong>${stat.label}</strong><span>${stat.value}/${stat.max}</span></li>`)
    .join('');
}

function renderEvolutionChain(chain) {
  if (!chain.length) {
    return '<li>No hay evolución disponible</li>';
  }

  return chain.map((name) => `<li>${name}</li>`).join('');
}

function openDetalle() {
  detalleOverlay.classList.remove('hidden');
  detalleOverlay.setAttribute('aria-hidden', 'false');
  detalleCloseButton.focus();
  document.addEventListener('keydown', handleKeyDown);
}

function closeDetalle() {
  detalleOverlay.classList.add('hidden');
  detalleOverlay.setAttribute('aria-hidden', 'true');
  document.removeEventListener('keydown', handleKeyDown);

  if (lastFocusedElement) {
    lastFocusedElement.focus();
  }
}

function handleKeyDown(event) {
  if (event.key === 'Escape') {
    event.preventDefault();
    closeDetalle();
  }

  if (event.key === 'Tab') {
    trapFocus(event);
  }
}

function trapFocus(event) {
  const focusableElements = Array.from(
    detallePanel.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'),
  ).filter((element) => !element.hasAttribute('disabled'));

  if (!focusableElements.length) {
    return;
  }

  const firstElement = focusableElements[0];
  const lastElement = focusableElements[focusableElements.length - 1];

  if (event.shiftKey && document.activeElement === firstElement) {
    event.preventDefault();
    lastElement.focus();
  } else if (!event.shiftKey && document.activeElement === lastElement) {
    event.preventDefault();
    firstElement.focus();
  }
}

async function fetchEvolutionChain(id) {
  const speciesResponse = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${id}`);

  if (!speciesResponse.ok) {
    throw new Error('No se encontró la especie.');
  }

  const speciesData = await speciesResponse.json();
  const chainUrl = speciesData.evolution_chain?.url;

  if (!chainUrl) {
    return [];
  }

  const chainResponse = await fetch(chainUrl);

  if (!chainResponse.ok) {
    throw new Error('No se pudo cargar la cadena de evolución.');
  }

  const chainData = await chainResponse.json();
  const result = [];

  function traverse(node) {
    if (!node || !node.species) {
      return;
    }

    result.push(node.species.name);

    if (Array.isArray(node.evolves_to) && node.evolves_to.length > 0) {
      node.evolves_to.forEach(traverse);
    }
  }

  traverse(chainData.chain);
  return result;
}

async function fetchPokemonDetails(id) {
  const pokemonResponse = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);

  if (!pokemonResponse.ok) {
    throw new Error('No se encontró el Pokémon.');
  }

  const pokemonData = await pokemonResponse.json();
  const types = pokemonData.types.map((item) => item.type.name);
  const stats = formatStats(pokemonData.stats);
  const evolutionChain = await fetchEvolutionChain(id);

  return {
    name: pokemonData.name,
    id: pokemonData.id,
    image: pokemonData.sprites.front_default,
    types,
    stats,
    evolutionChain,
  };
}

async function showPokemonDetail(id) {
  lastFocusedElement = document.activeElement;
  detalleName.textContent = 'Cargando...';
  detalleId.textContent = '';
  detalleTypes.innerHTML = '<li>Cargando tipos...</li>';
  detalleStats.innerHTML = '<li>Cargando estadísticas...</li>';
  detalleEvolution.innerHTML = '<li>Cargando evolución...</li>';
  openDetalle();

  try {
    const details = await fetchPokemonDetails(id);
    detalleName.textContent = details.name.charAt(0).toUpperCase() + details.name.slice(1);
    detalleId.textContent = `#${details.id}`;
    detalleTypes.innerHTML = renderDetailTypes(details.types);
    detalleStats.innerHTML = renderDetailStats(details.stats);
    detalleEvolution.innerHTML = renderEvolutionChain(details.evolutionChain);
  } catch (error) {
    detalleName.textContent = 'Error';
    detalleId.textContent = '';
    detalleTypes.innerHTML = `<li>${error.message}</li>`;
    detalleStats.innerHTML = '<li>No se pudieron cargar las estadísticas.</li>';
    detalleEvolution.innerHTML = '<li>No se pudo cargar la cadena de evolución.</li>';
  }
}

pokemonListContainer.addEventListener('click', (event) => {
  const card = event.target.closest('.pokemon-card');

  if (!card) {
    return;
  }

  const id = card.dataset.id;

  if (!id) {
    return;
  }

  showPokemonDetail(id);
});

detalleOverlay.addEventListener('click', (event) => {
  if (event.target === detalleOverlay) {
    closeDetalle();
  }
});

detalleCloseButton.addEventListener('click', closeDetalle);

async function loadPokemon() {
  try {
    showLoader();
    const pokemon = await getFirstPokemon(20);
    pokemonListContainer.innerHTML = pokemon.map(renderCard).join('');
  } catch (error) {
    showError(
      `No pudimos cargar los Pokémon. ${error instanceof TypeError ? 'Verifica tu conexión a internet.' : error.message}`,
    );
  }
}

loadPokemon();
