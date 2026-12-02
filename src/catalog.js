import { DEFAULT_INPUT, DESIGN, LESSONS, sampleSpider } from './spider/kin.js';
import { descriptor as v8 } from './mechanisms/v8/index.js';
import { descriptor as strandbeest } from './mechanisms/strandbeest/index.js';
import { descriptor as landingGear } from './mechanisms/landing-gear/index.js';
import { descriptor as scorpion } from './mechanisms/scorpion/index.js';
import { descriptor as dragonfly } from './mechanisms/dragonfly/index.js';
import { descriptor as mantis } from './mechanisms/mantis/index.js';
import { descriptor as octopus } from './mechanisms/octopus/index.js';
import { descriptor as robotFish } from './mechanisms/robot-fish/index.js';
import { descriptor as crab } from './mechanisms/crab/index.js';
import { descriptor as centipede } from './mechanisms/centipede/index.js';
import { descriptor as cobra } from './mechanisms/cobra/index.js';
import { descriptor as tortoise } from './mechanisms/tortoise/index.js';
import { descriptor as hummingbird } from './mechanisms/hummingbird/index.js';
import { descriptor as robotHand } from './mechanisms/robot-hand/index.js';
import { descriptor as radialEngine } from './mechanisms/radial-engine/index.js';
import { descriptor as planetary } from './mechanisms/planetary/index.js';
import { descriptor as steamLocomotive } from './mechanisms/steam-locomotive/index.js';
import { descriptor as tourbillon } from './mechanisms/tourbillon/index.js';
import { descriptor as sentinel } from './mechanisms/sentinel/index.js';
import { descriptor as mammut } from './mechanisms/mammut/index.js';
import { descriptor as abyss } from './mechanisms/abyss/index.js';
import { descriptor as cervus } from './mechanisms/cervus/index.js';
import { descriptor as astrarium } from './mechanisms/astrarium/index.js';
import { descriptor as excavator } from './mechanisms/excavator/index.js';
import { descriptor as observatory } from './mechanisms/observatory/index.js';
import { descriptor as piano } from './mechanisms/piano/index.js';
import { descriptor as robotCell } from './mechanisms/robot-cell/index.js';
import { descriptor as dragon } from './mechanisms/dragon/index.js';
import { descriptor as horse } from './mechanisms/horse/index.js';
import { descriptor as eurypterid } from './mechanisms/eurypterid/index.js';
import { descriptor as nautilus } from './mechanisms/nautilus/index.js';
import { descriptor as grasshopper } from './mechanisms/grasshopper/index.js';
import { descriptor as pangolin } from './mechanisms/pangolin/index.js';
import { descriptor as tiltrotor } from './mechanisms/tiltrotor/index.js';
import { descriptor as peacock } from './mechanisms/peacock/index.js';
import { descriptor as helios } from './mechanisms/helios/index.js';
import { descriptor as atlas } from './mechanisms/atlas/index.js';

export const MECHANISMS = Object.freeze([
  {
    id: 'arachne-sc08',
    title: 'ARACHNE SC–08',
    family: 'Mechanical Spider',
    collection: '001',
    description: 'Eight articulated legs. A complete mechanical anatomy study.',
    design: DESIGN,
    defaultInputs: DEFAULT_INPUT,
    controls: [
      { key: 'cadence', label: 'Cadence', min: .25, max: 1.1, step: .05, unit: 'Hz', precision: 2 },
      { key: 'stride', label: 'Stride', min: .10, max: .34, step: .01, unit: 'm', precision: 2 },
      { key: 'clearance', label: 'Foot lift', min: .06, max: .22, step: .01, unit: 'm', precision: 2 },
      { key: 'height', label: 'Body height', min: .72, max: .90, step: .01, unit: 'm', precision: 2 },
    ],
    specs: [{ value: '08', label: 'LEGS' }, { value: '24', label: 'JOINT AXES' }],
    cycleLabel: 'GAIT CYCLE',
    cycleHz: input => input.cadence,
    lessons: LESSONS,
    sample: sampleSpider,
    capabilities: ['anatomy', 'exploded', 'section', 'xray', 'gait', 'supportPolygon'],
    async createModel() { return (await import('./spider/model.js')).createSpider(); },
  },
  v8,
  strandbeest,
  landingGear,
  scorpion,
  dragonfly,
  mantis,
  octopus,
  robotFish,
  crab,
  centipede,
  cobra,
  tortoise,
  hummingbird,
  robotHand,
  radialEngine,
  planetary,
  steamLocomotive,
  tourbillon,
  sentinel,
  mammut,
  abyss,
  cervus,
  astrarium,
  excavator,
  observatory,
  piano,
  robotCell,
  dragon,
  horse,
  eurypterid,
  nautilus,
  grasshopper,
  pangolin,
  tiltrotor,
  peacock,
  helios,
  atlas,
]);
