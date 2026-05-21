async function apiGet(url, errorMessage) {
  let response;

  try {
    response = await fetch(url);
  } catch (error) {
    if (error instanceof TypeError) {
      throw error;
    }

    throw new Error(`Error al obtener el recurso: ${error.message}`);
  }

  if (!response.ok) {
    throw new Error(errorMessage);
  }

  return response.json();
}

export async function getPokemonById(id) {
  const url = `https://pokeapi.co/api/v2/pokemon/${id}`;
  const data = await apiGet(url, 'Pokémon no encontrado');

  return {
    name: data.name,
    types: data.types.map((item) => item.type.name),
    stats: data.stats.map((item) => ({
      name: item.stat.name,
      value: item.base_stat,
    })),
  };
}

export async function getEvolutionChain(id) {
  const speciesUrl = `https://pokeapi.co/api/v2/pokemon-species/${id}`;
  const speciesData = await apiGet(speciesUrl, 'Especie no encontrada');
  const chainUrl = speciesData.evolution_chain?.url;

  if (!chainUrl) {
    throw new Error('Cadena de evolución no disponible');
  }

  const chainData = await apiGet(chainUrl, 'Cadena de evolución no encontrada');
  const result = [];

  function traverse(node) {
    if (!node) {
      return;
    }

    if (node.species?.name) {
      result.push(node.species.name);
    }

    if (Array.isArray(node.evolves_to) && node.evolves_to.length > 0) {
      node.evolves_to.forEach(traverse);
    }
  }

  traverse(chainData.chain);
  return result;
}

export function formatStats(stats) {
  return stats.map((stat) => {
    const rawName = stat.name || stat.stat?.name || '';
    const label = rawName
      .split('-')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');

    return {
      label,
      value: stat.value,
      max: 255,
    };
  });
}
