// Sanskar’s Concept Lab content catalogue — the single source of truth for subjects and learning items.
// status: 'ready' = implemented and interactive; 'planned' = scheduled for a later build phase.
// module: path relative to /js/labs/ of the experiment module (ES module with a default export).

export const SUBJECTS = [
  { id: 'physics', name: 'Physics Lab', short: 'Physics', icon: 'atom', color: '#22d3ee', route: '#/lab/physics', blurb: 'Motion, forces, energy, waves, optics and electricity — with live simulations and graphs.' },
  { id: 'chemistry', name: 'Chemistry Lab', short: 'Chemistry', icon: 'flask', color: '#a78bfa', route: '#/lab/chemistry', blurb: 'Periodic table, atom builder, bonding and an algorithmic equation balancer.', phase: 6 },
  { id: 'biology', name: 'Biology Lab', short: 'Biology', icon: 'cell', color: '#34d399', route: '#/lab/biology', blurb: 'Clickable cells, organelles, organ systems, photosynthesis and ecosystems.', phase: 7 },
  { id: 'mathematics', name: 'Mathematics Lab', short: 'Maths', icon: 'sigma', color: '#fbbf24', route: '#/lab/mathematics', blurb: 'Graph plotter, draggable geometry, quadrilaterals, statistics and probability.' },
  { id: 'space', name: 'Space Lab', short: 'Space', icon: 'planet', color: '#60a5fa', route: '#/lab/space', blurb: 'Solar system, moon phases, gravity comparisons and orbits.', phase: 8 },
  { id: 'engineering', name: 'Engineering Lab', short: 'Engineering', icon: 'gear', color: '#f472b6', route: '#/lab/engineering', blurb: 'Levers, pulleys, inclined planes, gears and bridge structures.', phase: 8 },
];

const P = 'physics';
const M = 'mathematics';
const ready = (o) => ({ status: 'ready', level: 9, ...o });
const planned = (o) => ({ status: 'planned', level: 9, ...o });

export const ITEMS = [
  // ---------------- Physics: mechanics ----------------
  ready({ id: 'phy-motion', subject: P, category: 'Mechanics', title: 'Motion Laboratory', icon: 'motion', module: 'motion.js',
    summary: 'Set initial velocity and acceleration, then watch displacement, velocity, x–t and v–t graphs build in real time.',
    keywords: 'distance displacement speed velocity acceleration motion graphs kinematics equations of motion uniform', covers: ['Distance and displacement', 'Speed and velocity', 'Acceleration', 'Motion graphs'] }),
  ready({ id: 'phy-newton2', subject: P, category: 'Mechanics', title: "Newton's Second Law", icon: 'force', module: 'newton2.js',
    summary: 'Push a block with an adjustable force. Change mass and friction and measure the acceleration — F = ma.',
    keywords: 'force mass acceleration newton second law f=ma friction net force inertia first law', covers: ["Newton's first law", "Newton's second law", 'Friction'] }),
  ready({ id: 'phy-energy', subject: P, category: 'Mechanics', title: 'Energy Pendulum', icon: 'pendulum', module: 'energy.js',
    summary: 'A real pendulum model showing potential, kinetic and total mechanical energy — and what air resistance does to it.',
    keywords: 'energy kinetic potential conservation of energy pendulum mechanical energy work gravity', covers: ['Energy', 'Conservation of energy', 'Work'] }),
  planned({ id: 'phy-newton3', subject: P, category: 'Mechanics', title: "Newton's Third Law & Momentum", icon: 'force', phase: 4, summary: 'Collisions on an air track — action–reaction pairs and conservation of momentum.', keywords: 'momentum collision third law action reaction impulse' }),
  planned({ id: 'phy-gravitation', subject: P, category: 'Mechanics', title: 'Gravitation & Free Fall', icon: 'planet', phase: 4, summary: "Universal law of gravitation, free fall and weight on different planets.", keywords: 'gravitation gravity free fall weight g universal law' }),
  planned({ id: 'phy-circular', subject: P, category: 'Mechanics', title: 'Circular Motion', icon: 'target', phase: 4, summary: 'Uniform circular motion, centripetal acceleration and changing direction of velocity.', keywords: 'circular motion centripetal' }),
  planned({ id: 'phy-power', subject: P, category: 'Mechanics', title: 'Work & Power', icon: 'zap', phase: 4, summary: 'Lift loads at different rates to compare work done and power.', keywords: 'work power watt joule' }),
  planned({ id: 'phy-machines', subject: P, category: 'Mechanics', title: 'Simple Machines & Mechanical Advantage', icon: 'gear', phase: 8, summary: 'Levers, pulleys and inclined planes (shared with the Engineering Lab).', keywords: 'simple machines mechanical advantage lever pulley inclined plane' }),

  // ---------------- Physics: waves & optics ----------------
  ready({ id: 'phy-waves', subject: P, category: 'Waves & Optics', title: 'Wave Properties', icon: 'wave', module: 'waves.js',
    summary: 'Adjust amplitude, frequency and wave speed; measure wavelength and period on a live transverse or longitudinal wave.',
    keywords: 'wave amplitude frequency wavelength period speed transverse longitudinal sound propagation compression rarefaction', covers: ['Wave properties', 'Frequency and wavelength', 'Sound propagation'] }),
  ready({ id: 'phy-refraction', subject: P, category: 'Waves & Optics', title: 'Refraction & Snell’s Law', icon: 'prism', module: 'refraction.js',
    summary: 'Shine a ray between media, change the angle of incidence and refractive indices, and discover total internal reflection.',
    keywords: 'refraction snell law refractive index critical angle total internal reflection light ray glass water reflection', covers: ['Reflection', 'Refraction'] }),
  planned({ id: 'phy-mirrors', subject: P, category: 'Waves & Optics', title: 'Mirrors & Ray Diagrams', icon: 'eye', phase: 4, summary: 'Plane, concave and convex mirrors with draggable objects and live ray diagrams.', keywords: 'mirror concave convex plane ray diagram image focal length' }),
  planned({ id: 'phy-lenses', subject: P, category: 'Waves & Optics', title: 'Lenses & Image Formation', icon: 'eye', phase: 4, summary: 'Convex and concave lenses — lens formula, magnification and ray diagrams.', keywords: 'lens convex concave lens formula magnification image' }),

  // ---------------- Physics: electricity ----------------
  ready({ id: 'phy-ohm', subject: P, category: 'Electricity', title: "Ohm's Law Bench", icon: 'zap', module: 'ohm.js',
    summary: 'Vary voltage and resistance, read the ammeter and voltmeter, and plot your own V–I graph from recorded readings.',
    keywords: 'ohm law current voltage potential difference resistance ammeter voltmeter electric power charge', covers: ['Current', 'Potential difference', 'Resistance', "Ohm's law", 'Electrical power'], level: 10 }),
  ready({ id: 'phy-series-parallel', subject: P, category: 'Electricity', title: 'Series & Parallel Circuits', icon: 'circuit', module: 'series-parallel.js',
    summary: 'Compare bulbs in series and parallel. Switch bulbs off, change resistances and see currents and brightness change.',
    keywords: 'series parallel circuit equivalent resistance bulb brightness current divider voltage', covers: ['Series circuits', 'Parallel circuits'], level: 10 }),
  planned({ id: 'phy-circuit-builder', subject: P, category: 'Electricity', title: 'Circuit Builder Board', icon: 'circuit', phase: 4, summary: 'Place and wire batteries, bulbs, resistors and switches on a grid; the solver checks the circuit.', keywords: 'circuit builder board wire battery switch bulb resistor' }),
  planned({ id: 'phy-charge', subject: P, category: 'Electricity', title: 'Electric Charge & Fields', icon: 'atom', phase: 4, summary: 'Like and unlike charges, Coulomb’s law and field lines.', keywords: 'electric charge coulomb field static' }),

  // ---------------- Mathematics ----------------
  ready({ id: 'mat-quadratic', subject: M, category: 'Algebra & Graphs', title: 'Quadratic Graph Explorer', icon: 'chart', module: 'quadratic.js', level: 10,
    summary: 'Change a, b and c in y = ax² + bx + c and see the parabola, its roots, vertex and discriminant respond.',
    keywords: 'quadratic parabola roots discriminant vertex graph plotter polynomial equation algebra zeroes', covers: ['Quadratic polynomials', 'Roots and discriminant', 'Graph of a parabola'] }),
  ready({ id: 'mat-quadrilateral', subject: M, category: 'Geometry', title: 'Quadrilateral Explorer', icon: 'grid', module: 'quadrilateral.js', level: 9,
    summary: 'Drag the corners of a quadrilateral; sides, angles, diagonals, area and the shape’s name update live.',
    keywords: 'quadrilateral parallelogram rectangle rhombus square kite trapezium angle sum diagonals mid-point theorem area perimeter geometry', covers: ['Angle sum property', 'Types of quadrilaterals', 'Mid-point theorem', 'Area and perimeter'] }),
  ready({ id: 'mat-trig', subject: M, category: 'Trigonometry', title: 'Trigonometry on the Unit Circle', icon: 'target', module: 'trigonometry.js', level: 10,
    summary: 'Drag a point round the unit circle to see sin, cos and tan as lengths, and use them to find the sides of a right triangle.',
    keywords: 'trigonometry sine cosine tangent unit circle angle ratio identity right triangle sin cos tan', covers: ['Trigonometric ratios', 'Standard angles', 'sin² + cos² = 1'] }),
  ready({ id: 'mat-statistics', subject: M, category: 'Statistics & Probability', title: 'Statistics Lab', icon: 'chart', module: 'statistics.js', level: 9,
    summary: 'Enter or click in data and see the mean, median, mode, quartiles, standard deviation, box plot and frequency table.',
    keywords: 'statistics mean median mode range quartile standard deviation outlier box plot dot plot frequency data', covers: ['Mean, median and mode', 'Measures of spread', 'Frequency tables', 'Outliers'] }),
  ready({ id: 'mat-probability', subject: M, category: 'Statistics & Probability', title: 'Probability Lab', icon: 'dice', module: 'probability.js', level: 9,
    summary: 'Toss coins and roll dice thousands of times and watch relative frequency settle towards the theoretical probability.',
    keywords: 'probability coin die dice relative frequency experimental theoretical law of large numbers chance event outcome', covers: ['Theoretical probability', 'Experimental probability', 'Law of large numbers'] }),
  planned({ id: 'mat-pythagoras', subject: M, category: 'Geometry', title: 'Pythagoras Explorer', icon: 'grid', phase: 5, summary: 'Squares on the sides of a right triangle, with a dynamic proof that a² + b² = c².', keywords: 'pythagoras theorem right triangle hypotenuse' }),
  planned({ id: 'mat-triangles', subject: M, category: 'Geometry', title: 'Triangle Explorer', icon: 'target', phase: 5, summary: 'Draggable triangles with angle sum, congruence and centres.', keywords: 'triangle congruence angle sum centroid circumcentre' }),
  planned({ id: 'mat-linear', subject: M, category: 'Algebra & Graphs', title: 'Linear Equations & Coordinate Geometry', icon: 'chart', phase: 5, summary: 'Lines, slopes and the intersection of two linear equations on a coordinate board.', keywords: 'linear equation slope gradient coordinate geometry intersection simultaneous' }),
  planned({ id: 'mat-circles', subject: M, category: 'Geometry', title: 'Circles & Angles', icon: 'target', phase: 5, summary: 'Chords, tangents and the angle-in-a-semicircle theorem with draggable points.', keywords: 'circle chord tangent arc angle semicircle' }),
];

export const ROUTES_EXTRA = [
  { id: 'page-studio', title: 'Experiment Studio', route: '#/studio', icon: 'beaker', kind: 'page', keywords: 'experiment studio runs observations report compare' },
  { id: 'page-formulas', title: 'Formula Library', route: '#/formulas', icon: 'book', kind: 'page', keywords: 'formula equations library' },
  { id: 'page-tools', title: 'Scientific Tools', route: '#/tools', icon: 'wrench', kind: 'tool', keywords: 'calculator unit converter scientific notation significant figures density speed percentage ratio' },
  { id: 'page-quizzes', title: 'Quizzes', route: '#/quizzes', icon: 'quiz', kind: 'page', keywords: 'quiz test practice mcq' },
  { id: 'page-notes', title: 'Notes', route: '#/notes', icon: 'note', kind: 'page', keywords: 'notes write notebook' },
  { id: 'page-bookmarks', title: 'Bookmarks', route: '#/bookmarks', icon: 'bookmark', kind: 'page', keywords: 'bookmarks saved favourites' },
  { id: 'page-learning', title: 'My Learning', route: '#/learning', icon: 'chart', kind: 'page', keywords: 'progress learning statistics streak history revision' },
  { id: 'page-achievements', title: 'Achievements', route: '#/achievements', icon: 'trophy', kind: 'page', keywords: 'achievements badges' },
  { id: 'page-settings', title: 'Settings', route: '#/settings', icon: 'settings', kind: 'page', keywords: 'settings theme dark light accent backup export import reset install' },
  { id: 'page-about', title: 'About Sanskar’s Concept Lab', route: '#/about', icon: 'info', kind: 'page', keywords: 'about creator sanskar anand sonawane version' },
];

export const itemById = (id) => ITEMS.find((i) => i.id === id);
export const subjectById = (id) => SUBJECTS.find((s) => s.id === id);
export const readyItems = () => ITEMS.filter((i) => i.status === 'ready');
export const itemRoute = (item) => `#/lab/${item.subject}/${item.id}`;
