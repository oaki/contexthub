export type Game = {
  id: 'abacus' | 'saskamath' | 'memory' | 'pinball';
  name: string;
  url: string;
  ageLabel: string;
  /** schema.org typicalAgeRange */
  ageRange: string;
  about: string;
  practises: string;
  tryIt?: string;
  /** Umami event name of the link to the game */
  event: string;
  colour: 'cobalt' | 'coral' | 'mint' | 'sun';
};

export const games: Game[] = [
  {
    id: 'abacus', name: 'Playful Abacus', url: 'https://abakus.contexthub.uk/',
    ageLabel: 'Ages 4 to 8', ageRange: '4-8',
    about: 'A soroban abacus on the screen. Children slide the beads and read the number they have made.',
    practises: 'Reading and making numbers on a soroban',
    tryIt: 'Try it here: tap any bead on the abacus.',
    event: 'open_game_abakus', colour: 'cobalt',
  },
  {
    id: 'saskamath', name: 'SaskaMath', url: 'https://math.contexthub.uk/',
    ageLabel: 'Ages 4 to 8', ageRange: '4-8',
    about: 'Counting and first sums. Three and seven make ten, and children can see why.',
    practises: 'Counting and sums',
    event: 'open_game_saskamath', colour: 'coral',
  },
  {
    id: 'memory', name: 'Memory Puzzle', url: 'https://memory-puzzle-game3.contexthub.uk/',
    ageLabel: 'Ages 4 to 8', ageRange: '4-8',
    about: 'Turn the cards over and find the two pictures that match.',
    practises: 'Remembering and matching pictures',
    tryIt: 'Try it here: tap two cards.',
    event: 'open_game_memory', colour: 'mint',
  },
  {
    id: 'pinball', name: 'Orbit Pinball', url: 'https://contexthub.uk/pinball/',
    ageLabel: 'Ages 10 and up', ageRange: '10-',
    about: 'Six 3D pinball tables set in space, with ramps, spinners, multiball and a robot boss.',
    practises: 'Timing and aim, for older players',
    tryIt: 'Try it here: tap the table to launch the ball.',
    event: 'open_game_pinball', colour: 'sun',
  },
];

/** "4 to 8", "10 and up" */
export const agesShort = (game: Game): string => game.ageLabel.replace(/^Ages /, '');
