async function getPokemonById(id) {
  const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);

  if (!response.ok) {
    throw new Error(`Pokémon no encontrado`);
  }

  const data = await response.json();

  return {
    name: data.name,
    types: data.types.map((item) => item.type.name),
    stats: data.stats.map((item) => ({
      name: item.stat.name,
      value: item.base_stat,
    })),
  };
}

async function getEvolutionChain(id) {
  const speciesResponse = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${id}`);

  if (!speciesResponse.ok) {
    throw new Error(`Especie no encontrada`);
  }

  const speciesData = await speciesResponse.json();
  const chainResponse = await fetch(speciesData.evolution_chain.url);

  if (!chainResponse.ok) {
    throw new Error(`Cadena de evolución no encontrada`);
  }

  const chainData = await chainResponse.json();

  const result = [];

  function traverse(node) {
    if (!node) return;
    result.push(node.species.name);

    if (node.evolves_to && node.evolves_to.length > 0) {
      node.evolves_to.forEach(traverse);
    }
  }

  traverse(chainData.chain);
  return result;
}

function formatStats(stats) {
  return stats.map((stat) => {
    const name = stat.name || stat.stat?.name || "";
    const label = name
      .replace(/-/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());

    return {
      label,
      value: stat.value,
      max: 255,
    };
  });
}

module.exports = {
  getPokemonById,
  getEvolutionChain,
  formatStats,
};
