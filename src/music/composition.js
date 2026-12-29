import { STEPS } from '../components/Sequencer/pattern.js';

export const sections = [
  {
    title: 'Зарождение',
    numeral: 'I',
    text: 'Тянется первая нить баса. В паузах тихо отзываются листья.',
  },
  {
    title: 'Бутоны',
    numeral: 'II',
    text: 'Стебли крепнут. Над мерным пульсом раскрывается первая мелодия.',
  },
  {
    title: 'Цветение',
    numeral: 'III',
    text: 'Мелодия взлетает выше. Листья подхватывают её ритм.',
  },
  {
    title: 'Выдох',
    numeral: 'IV',
    text: 'Фразы становятся короче. Последняя нота растворяется в тишине.',
  },
];

export const voices = ['stems', 'leaves', 'flowers'];
export const rows = {
  stems: ['D3', 'C3', 'B2', 'A2', 'G2', 'F2', 'E2', 'D2'],
  leaves: ['A4', 'G4', 'F4', 'E4', 'D4', 'C4', 'B3', 'A3'],
  flowers: ['C6', 'B5', 'A5', 'G5', 'F5', 'E5', 'D5', 'C5'],
};
export const barsPerSection = 8;
export const sectionSteps = barsPerSection * STEPS;
export const totalSteps = sectionSteps * sections.length;

// Each line is a bar in 4/4. The three columns are stems, leaves and flowers.
// Pitch:start:length, in sixteenths from zero. A missing length is one step.
const score = [
  // I · A low D pedal. The two-note answer gradually grows into a rising pickup.
  ['D2:0:12', 'A3:10:4', ''],
  ['D2:0:7 A2:10:4', 'F4:4:3 E4:12:2', ''],
  ['F2:0:10 C3:12:3', 'A3:2:5 C4:6:5 E4:12:3', ''],
  ['G2:0:7 D3:8:5', 'B3:4:4 D4:10:3 A4:14:2', ''],
  ['D2:0:6 A2:8:3 D3:12:2', 'F4:2:4 A3:6:2 D4:10:4 E4:14:2', ''],
  ['C3:0:6 G2:8:5', 'E4:2:4 G4:5:4 C4:10:4 G4:14', ''],
  ['G2:0:7 B2:8:3 D3:12:3', 'D4:2:4 B3:6:4 A4:10:2 G4:13:2', ''],
  ['A2:0:8 E2:10:2 A2:12:2', 'A3:0:6 C4:6:3 E4:9:2 G4:11:2 A4:14:2', ''],

  // II · A three-note question over D minor, answered a step lower.
  [
    'D2:0:5 A2:6:2 D3:8:3 A2:13:2',
    'F4:2:4 A3:2:4 E4:7:2 D4:10:4 A4:14',
    'D5:0:5 F5:6:2 E5:10:4',
  ],
  [
    'C3:0:5 G2:6:2 C3:8:5',
    'E4:2:4 G4:2:4 C4:8:3 G4:13:2',
    'C5:0:3 E5:4:2 D5:8:5',
  ],
  [
    'F2:0:5 C3:6:2 A2:8:3 C3:12:2',
    'A3:2:4 C4:2:4 F4:6:3 A4:10:4',
    'F5:2:3 A5:6:5 G5:13:2',
  ],
  [
    'G2:0:6 D3:8:4 B2:14:2',
    'B3:2:4 D4:2:4 G4:7:3 D4:12:2',
    'E5:0:6 D5:8:3 B5:14:2',
  ],
  [
    'D2:0:5 D3:6:2 A2:8:4 F2:14:2',
    'D4:2:4 F4:2:4 A4:6:2 E4:10:4',
    'A5:0:3 F5:4:2 E5:7:2 D5:10:4',
  ],
  [
    'E2:0:6 B2:7:3 G2:12:3',
    'B3:2:3 G4:3:3 D4:7:3 E4:11:4',
    'E5:0:3 G5:5:2 B5:8:4 A5:13:2',
  ],
  [
    'F2:0:5 A2:6:2 C3:8:4 A2:14',
    'C4:2:4 A3:2:4 F4:7:3 A4:11:3',
    'G5:0:2 F5:3:3 E5:8:2 C5:11:3',
  ],
  [
    'G2:0:4 D3:6:2 A2:8:3 C3:12:2',
    'B3:1:3 D4:4:3 G4:6:2 C4:10:2 E4:12:2',
    'D5:0:4 E5:6:2 F5:9 G5:10:2 A5:12:2 B5:15',
  ],

  // III · Higher register, interlocking offbeats and a crest on C6.
  [
    'F2:0:3 C3:4:2 F2:7:2 A2:10:2 C3:12:3',
    'A3:0:3 C4:2:3 A4:5:2 F4:8:3 C4:10:2 A4:14:2',
    'C6:0:3 A5:3:2 F5:6:2 A5:8:3 G5:12:2 E5:14:2',
  ],
  [
    'G2:0:4 D3:5:2 G2:8:3 B2:12:2 D3:15',
    'B3:0:4 D4:2:3 G4:6:2 D4:9:3 B3:11:3 G4:14:2',
    'D5:0:2 G5:2:3 B5:6:2 A5:9:2 G5:11:2 D5:14:2',
  ],
  [
    'A2:0:3 E2:4:2 A2:6:3 C3:10:2 A2:13:2',
    'C4:0:4 E4:2:3 A4:5:2 E4:8:3 C4:11:2 A3:14:2',
    'E5:0:3 A5:4:2 C6:6:4 B5:11 A5:12:2 E5:14:2',
  ],
  [
    'D2:0:4 A2:5:2 D3:8:3 A2:12:2 F2:14:2',
    'F4:0:3 D4:2:4 A3:6:2 F4:9:2 A4:11:2 E4:14:2',
    'F5:0:2 E5:2 D5:3:3 A5:7:2 F5:10:3 E5:14:2',
  ],
  [
    'F2:0:3 A2:4:2 C3:7:2 F2:10:3 C3:14:2',
    'A3:0:4 C4:2:4 F4:5:2 E4:7:2 A4:10:3 F4:14:2',
    'C5:0:2 F5:2:2 A5:5:2 C6:7:4 A5:12:2 G5:14:2',
  ],
  [
    'C3:0:4 G2:6:2 E2:8:3 G2:12:2 C3:15',
    'E4:0:3 G4:2:3 C4:5:2 E4:8:2 G4:10:3 C4:14:2',
    'E5:0:3 G5:4:2 C6:6:3 B5:10:2 G5:12:2 E5:15',
  ],
  [
    'G2:0:3 B2:4:3 D3:8:2 B2:11:2 G2:14:2',
    'B3:0:3 D4:2:3 G4:5:3 A4:8:2 D4:10:2 G4:13:3',
    'D5:0:2 G5:3:2 A5:5 B5:6:4 A5:11:2 G5:14:2',
  ],
  [
    'A2:0:6 E2:7:2 A2:10:3',
    'C4:0:4 E4:2:3 A4:6:4 E4:10:2',
    'C6:0:4 B5:5:2 A5:8:2 E5:10:2',
  ],

  // IV · Bring the opening question back in longer values and leave space to decay.
  ['D2:0:8 A2:10:4', 'A3:0:6 F4:2:6 E4:10:4', 'F5:0:5 E5:6:2 D5:10:5'],
  ['F2:0:9 C3:12:3', 'C4:2:4 A3:5:5 E4:12:3', 'A5:2:4 G5:8:2 F5:12:3'],
  ['C3:0:6 G2:8:6', 'E4:0:5 G4:4:4 C4:10:4', 'E5:0:7 C5:10:4'],
  ['G2:0:10 D3:12:2', 'D4:2:5 B3:8:4 G4:13:2', 'D5:2:5 G5:10:3'],
  ['F2:0:9 A2:11:3', 'A3:0:6 C4:4:5 F4:12:2', 'F5:0:6 E5:10:3'],
  ['A2:0:7 E2:10:4', 'C4:1:5 E4:7:4 A3:12:3', 'C5:0:4 E5:6:6'],
  ['D2:0:12', 'F4:0:6 A3:2:7 D4:10:4', 'D5:0:10'],
  ['D2:0:6', 'A3:0:4 D4:2:4', ''],
];

function parse(line) {
  if (!line) return [];
  return line.split(' ').map((event) => {
    const [pitch, start, length = 1] = event.split(':');
    return { pitch, start: Number(start), length: Number(length) };
  });
}

export function createScore() {
  return score.map(([stems, leaves, flowers]) => ({
    stems: parse(stems),
    leaves: parse(leaves),
    flowers: parse(flowers),
  }));
}

export function locate(step) {
  const local = step % totalSteps;
  return {
    bar: Math.floor(local / STEPS),
    step: Math.floor(local % STEPS),
    section: Math.floor(local / sectionSteps),
    progress: local / totalSteps,
  };
}
