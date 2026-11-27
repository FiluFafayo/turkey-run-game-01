// Cranberry Hollow — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const TURKEY = {
  radius: 16,
  walkSpeed: 245,
  dashSpeed: 760,
  dashTime: 0.22,
  dashCooldown: 1.1,
  /** Seconds of mercy after a hit, during which nothing can hurt the turkey again. */
  invulnerable: 1.6,
  /** Pixels the turkey covers per metre of reported distance. */
  pxPerMetre: 50,
};

export const LIVES = 3;

/** Corn is worth this many points a cob. */
export const CORN_POINTS = 10;
/** Clearing a zone (reaching its gate) is worth this much. */
export const ZONE_POINTS = 100;
/** Escaping through the back gate: base bonus, plus this per life left. */
export const ESCAPE_POINTS = 500;
export const ESCAPE_PER_LIFE = 50;

export const FARMER = {
  radius: 18,
  patrolSpeed: 92,
  suspiciousSpeed: 150,
  chaseSpeed: 248,
  searchSpeed: 120,
  /** How far a farmer can see, in pixels. */
  sightRange: 235,
  /** Half the vision cone's angle, in radians. */
  sightHalfAngle: 0.61,
  /** Suspicion gained per second while the turkey is clearly in view. */
  suspicionGain: 1.35,
  /** Suspicion lost per second while the turkey is out of view. */
  suspicionDecay: 0.45,
  /** Suspicion above this means the farmer gives chase. */
  chaseThreshold: 0.6,
  /** Suspicion above this means the farmer is suspicious and investigates. */
  suspiciousThreshold: 0.25,
  /** Seconds a chasing farmer keeps hunting after losing sight. */
  chaseMemory: 2.5,
  /** Seconds a searching farmer pokes around the last seen spot. */
  searchTime: 4,
  /** Catching distance, centre to centre. */
  catchDistance: 30,
  /** A dash is heard this far away. */
  hearRadius: 280,
};

export const KNIFE = {
  radius: 20,
  patrolSpeed: 125,
  /** Patrol speed in the kitchen, where two knives cross the floor. */
  kitchenSpeed: 150,
};

export const OVEN = {
  /** Standing inside this radius of an oven's door builds heat. */
  heatRadius: 95,
  /** Heat gained per second inside the radius. */
  heatGain: 1.25,
  /** Heat lost per second outside the radius. */
  heatLoss: 0.8,
};

export const CORN = { radius: 22 };

export const PALETTE = {
  // Dusk farmyard: warm earth, dry gold, deep cranberry.
  groundFarm: '#7a5a34',
  groundFarmDark: '#6b4e2c',
  grass: '#8a6b3a',
  grassTuft: '#a5854a',
  groundBarn: '#5d4630',
  groundBarnDark: '#513d29',
  plank: '#7d5c38',
  groundKitchen: '#8d6b4a',
  groundKitchenDark: '#7d5d3e',
  tile: '#a3805c',
  fence: '#4a3520',
  fenceTop: '#6b4e2c',
  hay: '#e0aa3e',
  hayDark: '#b9832a',
  hayLight: '#f2c94c',
  corn: '#f2c94c',
  cornHusk: '#7da05c',
  turkeyBody: '#8a5230',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#7a3b1e'],
  turkeyHead: '#e8e0d0',
  turkeyWattle: '#d43d2a',
  turkeyBeak: '#e8a33c',
  turkeyLeg: '#e07b39',
  farmerShirt: '#4a6b8a',
  farmerOveralls: '#3a5a7a',
  farmerSkin: '#e8b98a',
  farmerHat: '#c9a227',
  farmerHatBand: '#5a3a1a',
  lantern: '#f2c94c',
  visionCone: 'rgba(242, 201, 76, 0.15)',
  visionConeAlert: 'rgba(212, 61, 42, 0.20)',
  ovenBrick: '#8a4a3a',
  ovenBrickDark: '#6e3a2e',
  ovenGlow: '#ff7a2a',
  ovenHeat: 'rgba(255, 122, 42, 0.16)',
  knifeBlade: '#d8dde6',
  knifeHandle: '#3a2a1a',
  knifeEdge: '#f2f5fa',
  exitGate: '#c9a227',
  exitGlow: 'rgba(201, 162, 39, 0.25)',
  panel: 'rgba(24, 16, 10, 0.82)',
  panelEdge: '#c9a227',
  text: '#f5ead0',
  textDark: '#2a1a0c',
  muted: '#c9b18a',
  danger: '#e5534b',
  heart: '#e5534b',
  heartEmpty: '#5a3a30',
  dashReady: '#7da05c',
  dashCool: '#8a7a5a',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'cranberry-hollow.best';

/** The game's name, as the title screen and the submission title carry it. */
export const GAME_TITLE = 'CRANBERRY HOLLOW';
export const GAME_SUBTITLE = 'The Last Night Before Thanksgiving';

/** The three zones, in the order the turkey runs through them. */
export const ZONE_NAMES = ['Farmyard', 'Barn', 'Kitchen'];

/** Quantified content, as the title and the HUD carry it. */
export const ZONE_TOTAL_CORN = 12;
export const ZONE_TOTAL_HAYSTACKS = 6;
export const ZONE_TOTAL_FARMERS = 5;
