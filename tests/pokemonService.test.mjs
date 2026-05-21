import { getPokemonById, getEvolutionChain, formatStats } from '../src/pokeapi.mjs';

const originalFetch = globalThis.fetch;
let fetchCalls = [];
let fetchQueue = [];

function createFetchMock() {
  return async (url) => {
    fetchCalls.push(url);

    if (fetchQueue.length === 0) {
      throw new Error('No mock response configured');
    }

    const next = fetchQueue.shift();

    if (next.type === 'reject') {
      throw next.error;
    }

    return next.value;
  };
}

function mockResolvedFetchOnce(response) {
  fetchQueue.push({ type: 'resolve', value: response });
}

function mockRejectedFetchOnce(error) {
  fetchQueue.push({ type: 'reject', error });
}

beforeEach(() => {
  fetchCalls = [];
  fetchQueue = [];
  globalThis.fetch = createFetchMock();
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe('pokemonService', () => {
  it('getPokemonById devuelve nombre, tipos y estadísticas', async () => {
    mockResolvedFetchOnce({
      ok: true,
      json: async () => ({
        name: 'pikachu',
        types: [
          { type: { name: 'eléctrico' } },
          { type: { name: 'normal' } },
        ],
        stats: [
          { stat: { name: 'speed' }, base_stat: 90 },
          { stat: { name: 'attack' }, base_stat: 55 },
        ],
      }),
    });

    const result = await getPokemonById(25);

    expect(result).toEqual({
      name: 'pikachu',
      types: ['eléctrico', 'normal'],
      stats: [
        { name: 'speed', value: 90 },
        { name: 'attack', value: 55 },
      ],
    });
    expect(fetchCalls).toHaveLength(1);
    expect(fetchCalls).toEqual(['https://pokeapi.co/api/v2/pokemon/25']);
  });

  it('getPokemonById rechaza con error cuando el id no existe (404)', async () => {
    mockResolvedFetchOnce({ ok: false });

    await expect(getPokemonById(999999)).rejects.toThrow('Pokémon no encontrado');
    expect(fetchCalls).toEqual(['https://pokeapi.co/api/v2/pokemon/999999']);
  });

  it('getPokemonById rechaza error de red', async () => {
    mockRejectedFetchOnce(new TypeError('Failed to fetch'));

    await expect(getPokemonById(1)).rejects.toThrow('Failed to fetch');
  });

  it('getEvolutionChain devuelve la cadena de nombres en orden', async () => {
    mockResolvedFetchOnce({
      ok: true,
      json: async () => ({
        evolution_chain: { url: 'https://pokeapi.co/api/v2/evolution-chain/10/' },
      }),
    });
    mockResolvedFetchOnce({
      ok: true,
      json: async () => ({
        chain: {
          species: { name: 'bulbasaur' },
          evolves_to: [
            {
              species: { name: 'ivysaur' },
              evolves_to: [
                { species: { name: 'venusaur' }, evolves_to: [] },
              ],
            },
          ],
        },
      }),
    });

    const result = await getEvolutionChain(1);

    expect(result).toEqual(['bulbasaur', 'ivysaur', 'venusaur']);
    expect(fetchCalls).toHaveLength(2);
    expect(fetchCalls).toEqual([
      'https://pokeapi.co/api/v2/pokemon-species/1',
      'https://pokeapi.co/api/v2/evolution-chain/10/',
    ]);
  });

  it('getEvolutionChain rechaza con error cuando el id no existe (404)', async () => {
    mockResolvedFetchOnce({ ok: false });

    await expect(getEvolutionChain(999999)).rejects.toThrow('Especie no encontrada');
    expect(fetchCalls).toEqual(['https://pokeapi.co/api/v2/pokemon-species/999999']);
  });

  it('getEvolutionChain rechaza error de red', async () => {
    mockRejectedFetchOnce(new TypeError('NetworkError when attempting to fetch resource'));

    await expect(getEvolutionChain(1)).rejects.toThrow('NetworkError when attempting to fetch resource');
  });

  it('formatStats formatea correctamente el arreglo de estadísticas', () => {
    const input = [
      { name: 'special-attack', value: 65 },
      { name: 'hp', value: 45 },
    ];

    const result = formatStats(input);

    expect(result).toEqual([
      { label: 'Special Attack', value: 65, max: 255 },
      { label: 'Hp', value: 45, max: 255 },
    ]);
  });
});
