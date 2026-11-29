import { countAltGkits, countAltRanks } from '../../features/alts';
import type { ServerAltInfo } from '../../store/types';

describe('Alt Overview helpers', () => {
  it('correctly counts ranks and gkits across gamemodes', () => {
    const data: ServerAltInfo = {
      password: 'secretPassword',
      ranks: {
        skyblock: 'Hero',
        factions: 'Overlord',
        survival: '',
      },
      gkits: {
        skyblock: ['Viking', 'Paladin'],
        factions: ['Warlord'],
        survival: [],
      },
    };

    expect(countAltRanks(data)).toBe(2);
    expect(countAltGkits(data)).toBe(3);
  });

  it('handles empty or undefined alt data gracefully', () => {
    expect(countAltRanks(undefined)).toBe(0);
    expect(countAltGkits(undefined)).toBe(0);

    const emptyData: ServerAltInfo = {
      ranks: {},
      gkits: {},
    };
    expect(countAltRanks(emptyData)).toBe(0);
    expect(countAltGkits(emptyData)).toBe(0);
  });
});
