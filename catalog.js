// Sanskar’s Concept Lab content catalogue — the single source of truth for subjects and learning items.
// status: 'ready' = implemented and interactive; 'planned' = scheduled for a later build phase.
// module: path relative to /js/labs/ of the experiment module (ES module with a default export).

export const SUBJECTS = [
  { id: 'physics', name: 'Physics Lab', short: 'Physics', icon: 'atom', color: '#22d3ee', route: '#/lab/physics', blurb: 'Motion, forces, energy, waves, optics and electricity — with live simulations and graphs.' },
  { id: 'chemistry', name: 'Chemistry Lab', short: 'Chemistry', icon: 'flask', color: '#a78bfa', route: '#/lab/chemistry', blurb: 'Titration and pH, gas laws, reaction rates, atomic structure and an algorithmic equation balancer.' },
  { id: 'biology', name: 'Biology Lab', short: 'Biology', icon: 'cell', color: '#34d399', route: '#/lab/biology', blurb: 'Punnett squares, photosynthesis, population growth, osmosis and enzymes.' },
  { id: 'mathematics', name: 'Mathematics Lab', short: 'Maths', icon: 'sigma', color: '#fbbf24', route: '#/lab/mathematics', blurb: 'Graph plotter, draggable geometry, quadrilaterals, statistics and probability.' },
  { id: 'space', name: 'Space Lab', short: 'Space', icon: 'planet', color: '#60a5fa', route: '#/lab/space', blurb: 'Kepler’s laws of orbits and the rocket equation, with more space activities planned.' },
  { id: 'engineering', name: 'Engineering Lab', short: 'Engineering', icon: 'gear', color: '#f472b6', route: '#/lab/engineering', blurb: 'Levers and pulleys, gear trains, beams and bridges, and logic gates.' },
];

const P = 'physics';
const M = 'mathematics';
const C = 'chemistry';
const B = 'biology';
const S = 'space';
const E = 'engineering';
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
  ready({ id: 'phy-newton3', subject: P, category: 'Mechanics', title: 'Newton’s Third Law & Momentum', icon: 'force', module: 'momentum.js', level: 9,
    summary: 'Collide two carts on an air track: change masses, velocities and elasticity and check that total momentum is conserved and the forces are equal and opposite.',
    keywords: 'momentum collision third law action reaction impulse elastic inelastic conservation air track cart', covers: ['Newton’s third law', 'Momentum', 'Conservation of momentum', 'Elastic and inelastic collisions'] }),
  ready({ id: 'phy-gravitation', subject: P, category: 'Mechanics', title: 'Gravitation & Free Fall', icon: 'planet', module: 'gravitation.js', level: 9,
    summary: 'Drop a ball on Mercury, the Moon, Mars, Earth or Jupiter and race it against Earth; g is calculated from the planet’s mass and radius.',
    keywords: 'gravitation gravity free fall weight g universal law newton planets moon mars jupiter inverse square', covers: ['Universal law of gravitation', 'Free fall', 'Mass and weight', 'g on other planets'] }),
  ready({ id: 'phy-circular', subject: P, category: 'Mechanics', title: 'Circular Motion', icon: 'target', module: 'circular.js', level: 9,
    summary: 'A ball on a string: centripetal acceleration and force, period and angular speed, and what happens when the string is cut.',
    keywords: 'circular motion centripetal acceleration force period frequency angular speed tangent string', covers: ['Uniform circular motion', 'Centripetal force', 'Period and frequency', 'Newton’s first law'] }),
  ready({ id: 'phy-power', subject: P, category: 'Mechanics', title: 'Work & Power', icon: 'zap', module: 'work-power.js', level: 9,
    summary: 'Pull a box at an angle over rough ground and compare the work you do, the work lost to friction, the energy gained and the power.',
    keywords: 'work power joule watt energy friction angle force distance kinetic', covers: ['Work done by a force', 'Work–energy', 'Power', 'Friction'] }),

  // ---------------- Physics: waves & optics ----------------
  ready({ id: 'phy-waves', subject: P, category: 'Waves & Optics', title: 'Wave Properties', icon: 'wave', module: 'waves.js',
    summary: 'Adjust amplitude, frequency and wave speed; measure wavelength and period on a live transverse or longitudinal wave.',
    keywords: 'wave amplitude frequency wavelength period speed transverse longitudinal sound propagation compression rarefaction', covers: ['Wave properties', 'Frequency and wavelength', 'Sound propagation'] }),
  ready({ id: 'phy-refraction', subject: P, category: 'Waves & Optics', title: 'Refraction & Snell’s Law', icon: 'prism', module: 'refraction.js',
    summary: 'Shine a ray between media, change the angle of incidence and refractive indices, and discover total internal reflection.',
    keywords: 'refraction snell law refractive index critical angle total internal reflection light ray glass water reflection', covers: ['Reflection', 'Refraction'] }),
  ready({ id: 'phy-mirrors', subject: P, category: 'Waves & Optics', title: 'Mirrors & Ray Diagrams', icon: 'eye', module: 'mirrors.js', level: 10,
    summary: 'Plane, concave and convex mirrors: ray diagrams, the mirror formula, magnification and the nature of the image.',
    keywords: 'mirror concave convex plane ray diagram focal length image magnification reflection real virtual', covers: ['Reflection', 'Mirror formula', 'Magnification', 'Image formation'] }),
  ready({ id: 'phy-lenses', subject: P, category: 'Waves & Optics', title: 'Lenses & Image Formation', icon: 'eye', module: 'lenses.js', level: 10,
    summary: 'Convex and concave lenses: ray diagrams, the lens formula, magnification, power and the magnifying glass.',
    keywords: 'lens convex concave ray diagram focal length image magnification power dioptre magnifying glass', covers: ['Lens formula', 'Magnification', 'Power of a lens', 'Image formation'] }),

  // ---------------- Physics: electricity ----------------
  ready({ id: 'phy-ohm', subject: P, category: 'Electricity', title: "Ohm's Law Bench", icon: 'zap', module: 'ohm.js',
    summary: 'Vary voltage and resistance, read the ammeter and voltmeter, and plot your own V–I graph from recorded readings.',
    keywords: 'ohm law current voltage potential difference resistance ammeter voltmeter electric power charge', covers: ['Current', 'Potential difference', 'Resistance', "Ohm's law", 'Electrical power'], level: 10 }),
  ready({ id: 'phy-series-parallel', subject: P, category: 'Electricity', title: 'Series & Parallel Circuits', icon: 'circuit', module: 'series-parallel.js',
    summary: 'Compare bulbs in series and parallel. Switch bulbs off, change resistances and see currents and brightness change.',
    keywords: 'series parallel circuit equivalent resistance bulb brightness current divider voltage', covers: ['Series circuits', 'Parallel circuits'], level: 10 }),
  ready({ id: 'phy-circuit-builder', subject: P, category: 'Electricity', title: 'Circuit Builder Board', icon: 'circuit', module: 'circuit-builder.js', level: 10,
    summary: 'Connect three resistors in series, parallel or a mixture, switch them on and off, and check Kirchhoff’s rules and the power balance.',
    keywords: 'circuit builder resistor series parallel mixed kirchhoff voltage current power switch battery', covers: ['Series and parallel', 'Ohm’s law', 'Kirchhoff’s rules', 'Power'] }),
  ready({ id: 'phy-charge', subject: P, category: 'Electricity', title: 'Electric Charge & Fields', icon: 'atom', module: 'electrostatics.js', level: 10,
    summary: 'Two point charges: Coulomb force, electric field lines, and a release test of attraction and repulsion.',
    keywords: 'electric charge coulomb law field lines attraction repulsion electrostatics inverse square force', covers: ['Like and unlike charges', 'Coulomb’s law', 'Field lines', 'F = qE'] }),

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
  ready({ id: 'mat-pythagoras', subject: M, category: 'Geometry', title: 'Pythagoras Explorer', icon: 'grid', module: 'pythagoras.js', level: 9,
    summary: 'Draw squares on the sides of a triangle, find a hypotenuse or a missing leg, and test whether three lengths make a right angle.',
    keywords: 'pythagoras theorem right triangle hypotenuse legs squares area converse pythagorean triple acute obtuse', covers: ['Pythagoras’ theorem', 'Missing sides', 'Converse of the theorem', 'Pythagorean triples'] }),
  planned({ id: 'mat-triangles', subject: M, category: 'Geometry', title: 'Triangle Explorer', icon: 'target', phase: 5, summary: 'Draggable triangles with angle sum, congruence and centres.', keywords: 'triangle congruence angle sum centroid circumcentre' }),
  planned({ id: 'mat-linear', subject: M, category: 'Algebra & Graphs', title: 'Linear Equations & Coordinate Geometry', icon: 'chart', phase: 5, summary: 'Lines, slopes and the intersection of two linear equations on a coordinate board.', keywords: 'linear equation slope gradient coordinate geometry intersection simultaneous' }),
  planned({ id: 'mat-circles', subject: M, category: 'Geometry', title: 'Circles & Angles', icon: 'target', phase: 5, summary: 'Chords, tangents and the angle-in-a-semicircle theorem with draggable points.', keywords: 'circle chord tangent arc angle semicircle' }),

  // ---------------- Chemistry ----------------
  ready({ id: 'chem-atom', subject: C, category: 'Atoms & the Periodic Table', title: 'Atomic Structure and the Periodic Table', icon: 'atom', module: 'atomic-structure.js', level: 9,
    summary: 'Build any of the first 20 elements; see protons, neutrons, electron shells, valency, isotopes and ions.',
    keywords: 'atom structure proton neutron electron shell bohr model valency isotope ion periodic table configuration atomic number mass number', covers: ['Subatomic particles', 'Electronic configuration', 'Valency', 'Isotopes and ions'] }),
  ready({ id: 'chem-balance', subject: C, category: 'Reactions & Equations', title: 'Balancing Chemical Equations', icon: 'flask', module: 'balancing.js', level: 9,
    summary: 'Set coefficients and watch atom counts and mass on a balance scale; an algorithm can also solve it.',
    keywords: 'balancing chemical equation coefficient conservation of mass atoms reaction reactants products law lavoisier', covers: ['Law of conservation of mass', 'Balanced equations', 'Molar mass'] }),
  ready({ id: 'chem-titration', subject: C, category: 'Acids, Bases & Salts', title: 'Acid–Base Titration and pH', icon: 'flask', module: 'titration.js', level: 10,
    summary: 'Titrate an acid with a base: indicator colour, pH meter and the titration curve, for strong and weak acids.',
    keywords: 'titration ph acid base neutralisation indicator burette equivalence point phenolphthalein methyl orange strong weak buffer', covers: ['pH scale', 'Neutralisation', 'Indicators', 'Titration curves'] }),
  ready({ id: 'chem-gas', subject: C, category: 'States of Matter', title: 'Gas Laws: Pressure, Volume and Temperature', icon: 'chart', module: 'gas-laws.js', level: 11,
    summary: 'A cylinder with a piston: solve PV = nRT for any variable and see Boyle’s and Charles’s laws.',
    keywords: 'gas laws boyle charles ideal gas pressure volume temperature kelvin piston molecules kinetic pv nrt', covers: ['Boyle’s law', 'Charles’s law', 'Ideal gas equation', 'Kelvin scale'] }),
  ready({ id: 'chem-rate', subject: C, category: 'Reactions & Equations', title: 'Rate of Reaction: Temperature and Catalysts', icon: 'target', module: 'reaction-rate.js', level: 11,
    summary: 'Particles react at a rate set by temperature, activation energy and a catalyst; compare with theory.',
    keywords: 'rate of reaction kinetics temperature catalyst activation energy arrhenius half life collision theory first order', covers: ['Collision theory', 'Catalysts', 'Arrhenius equation', 'Half-life'] }),
  planned({ id: 'chem-mole', subject: C, category: 'Atoms & the Periodic Table', title: 'Mole Concept Calculator', icon: 'flask', phase: 6, summary: 'Moles, mass, particles and gas volume conversions.', keywords: 'mole avogadro molar mass stoichiometry' }),
  planned({ id: 'chem-bonding', subject: C, category: 'Bonding', title: 'Chemical Bonding Builder', icon: 'atom', phase: 6, summary: 'Ionic and covalent bonds from electron transfer and sharing.', keywords: 'ionic covalent bond electron dot lewis' }),
  planned({ id: 'chem-electrolysis', subject: C, category: 'Reactions & Equations', title: 'Electrolysis', icon: 'flask', phase: 6, summary: 'Electrodes, ions and products of electrolysis.', keywords: 'electrolysis electrode anode cathode electroplating' }),
  ready({ id: 'bio-genetics', subject: B, category: 'Heredity', title: 'Genetics: Punnett Squares and Inheritance', icon: 'dice', module: 'genetics.js', level: 10,
    summary: 'Cross pea plants for one or two traits, fill the Punnett square and breed simulated offspring to compare with the expected ratios.',
    keywords: 'genetics punnett square mendel allele genotype phenotype dominant recessive dihybrid monohybrid cross heredity test cross ratio', covers: ['Dominant and recessive', 'Genotype and phenotype', '3:1 and 9:3:3:1 ratios', 'Test cross'] }),
  ready({ id: 'bio-photo', subject: B, category: 'Plants', title: 'Photosynthesis and Limiting Factors', icon: 'leaf', module: 'photosynthesis.js', level: 9,
    summary: 'Change light, carbon dioxide and temperature and see which factor limits the rate of photosynthesis.',
    keywords: 'photosynthesis light carbon dioxide temperature limiting factor blackman chlorophyll oxygen bubbles pondweed rate plant', covers: ['Photosynthesis equation', 'Limiting factors', 'Effect of temperature', 'Reading rate graphs'] }),
  ready({ id: 'bio-population', subject: B, category: 'Ecology', title: 'Population Growth: Exponential and Logistic', icon: 'chart', module: 'population.js', level: 11,
    summary: 'Compare unlimited exponential growth with logistic growth that levels off at the carrying capacity.',
    keywords: 'population growth exponential logistic carrying capacity doubling time ecology habitat bacteria rabbits', covers: ['Exponential growth', 'Carrying capacity', 'Fastest growth at K/2', 'Limiting factors'] }),
  ready({ id: 'bio-osmosis', subject: B, category: 'Cells', title: 'Osmosis in Animal and Plant Cells', icon: 'cell', module: 'osmosis.js', level: 9,
    summary: 'Put an animal or plant cell in solutions of different strength; watch water move, the cell swell, shrink, burst or turn turgid.',
    keywords: 'osmosis cell membrane hypotonic hypertonic isotonic turgid plasmolysis crenation burst red blood cell plant cell water potato', covers: ['Direction of water movement', 'Hypotonic, isotonic, hypertonic', 'Turgor and plasmolysis', 'Animal vs plant cells'] }),
  ready({ id: 'bio-enzyme', subject: B, category: 'Cells', title: 'Enzymes: Temperature, pH and Substrate', icon: 'flask', module: 'enzymes.js', level: 10,
    summary: 'See how temperature, pH and substrate concentration change the rate of four enzymes, and watch the active site distort when denatured.',
    keywords: 'enzyme active site substrate denature temperature ph optimum michaelis menten amylase pepsin trypsin taq lock and key rate', covers: ['Lock and key model', 'Optimum temperature and pH', 'Denaturation', 'Substrate saturation'] }),
  planned({ id: 'bio-cell', subject: B, category: 'Cells', title: 'Cell Structure Explorer', icon: 'cell', phase: 7, summary: 'Click organelles in animal and plant cells and compare them.', keywords: 'cell organelle nucleus mitochondria chloroplast membrane wall' }),
  planned({ id: 'bio-organs', subject: B, category: 'Human body', title: 'Organ Systems', icon: 'cell', phase: 7, summary: 'Digestive, circulatory and respiratory systems with labelled organs.', keywords: 'organ system digestive circulatory respiratory heart lungs' }),
  planned({ id: 'bio-heart', subject: B, category: 'Human body', title: 'Heart Rate and Exercise', icon: 'chart', phase: 7, summary: 'How exercise changes pulse and breathing.', keywords: 'heart rate pulse exercise breathing' }),

  // ---------------- Space ----------------
  ready({ id: 'space-orbits', subject: S, category: 'Orbits', title: 'Orbits and Kepler’s Laws', icon: 'planet', module: 'orbits.js', level: 11,
    summary: 'Planets and a comet on real elliptical orbits: see equal areas in equal times, the speed changing, and T² = a³ with your own star mass.',
    keywords: 'kepler orbit ellipse eccentricity perihelion aphelion period semi-major axis planet comet halley equal areas gravity vis-viva', covers: ['Elliptical orbits', 'Equal areas in equal times', 'T² = a³', 'Orbital speed'] }),
  ready({ id: 'space-rocket', subject: S, category: 'Spaceflight', title: 'Rocket Launch and the Rocket Equation', icon: 'zap', module: 'rocket.js', level: 11,
    summary: 'Design a rocket (mass, fuel, exhaust speed, burn rate), launch it and compare its real speed with the rocket equation to see the gravity loss.',
    keywords: 'rocket thrust tsiolkovsky delta v exhaust velocity fuel mass ratio escape velocity orbit launch gravity loss newton third law', covers: ['Thrust and Newton’s third law', 'Thrust-to-weight ratio', 'Rocket equation', 'Escape and orbital speed'] }),
  ready({ id: 'space-solar', subject: S, category: 'Solar system', title: 'Solar System Explorer', icon: 'planet', module: 'solar.js', level: 9,
    summary: 'Pick a planet to see its size, distance, year and gravity, and find your own weight, age and light travel time on it.',
    keywords: 'solar system planets sun mercury venus earth mars jupiter saturn uranus neptune distance year gravity weight astronomical unit light travel kepler', covers: ['Planet data', 'Astronomical units', 'Year and distance (Kepler)', 'Mass and weight'] }),
  ready({ id: 'space-moon', subject: S, category: 'Earth and Moon', title: 'Moon Phases and Eclipses', icon: 'sun', module: 'moon.js', level: 9,
    summary: 'Move the Moon round its orbit to see each phase, then tilt the orbit to find out when solar and lunar eclipses are possible.',
    keywords: 'moon phases eclipse solar lunar new moon full moon crescent gibbous quarter orbit tilt node synodic month', covers: ['Phases of the Moon', 'Lunar month', 'Solar and lunar eclipses', 'Tilt of the Moon’s orbit'] }),

  // ---------------- Engineering ----------------
  ready({ id: 'eng-machines', subject: E, category: 'Machines', title: 'Levers and Pulleys', icon: 'gear', module: 'machines.js', level: 9,
    summary: 'Move the fulcrum, load and effort on a lever, or add strands to a pulley system, and see the effort, mechanical advantage and work change.',
    keywords: 'lever pulley mechanical advantage fulcrum effort load moments class first second third work simple machine efficiency', covers: ['Mechanical advantage', 'Classes of lever', 'Principle of moments', 'Work in = work out'] }),
  ready({ id: 'eng-gears', subject: E, category: 'Machines', title: 'Gear Trains', icon: 'gear', module: 'gears.js', level: 10,
    summary: 'Choose the teeth on one or two pairs of gears and see the output speed, torque and direction on turning gears.',
    keywords: 'gear ratio teeth torque speed rpm compound gear train direction bicycle transmission', covers: ['Gear ratio', 'Speed and torque trade-off', 'Direction of rotation', 'Compound trains'] }),
  ready({ id: 'eng-beam', subject: E, category: 'Structures', title: 'Beams and Bridges', icon: 'layers', module: 'beam.js', level: 11,
    summary: 'Load a simply supported beam and see the bending moment, stress, deflection and safety factor for different materials and sizes.',
    keywords: 'beam bridge bending moment stress deflection young modulus yield safety factor steel wood structure load second moment of area', covers: ['Bending moment', 'Stress and strain', 'Young’s modulus', 'Safety factor'] }),
  ready({ id: 'eng-logic', subject: E, category: 'Electronics', title: 'Logic Gates and a Half Adder', icon: 'circuit', module: 'logic-gates.js', level: 10,
    summary: 'Switch the inputs of AND, OR, NOT, NAND, NOR and XOR gates, read the truth table and see a half adder add two bits.',
    keywords: 'logic gates and or not nand nor xor truth table binary half adder boolean digital electronics', covers: ['Logic gates', 'Truth tables', 'Binary addition'] }),
  ready({ id: 'eng-incline', subject: E, category: 'Machines', title: 'Inclined Plane', icon: 'force', module: 'incline.js', level: 9,
    summary: 'Push a load up a ramp and see the effort, friction, mechanical advantage, work and efficiency change with the angle.',
    keywords: 'inclined plane ramp slope friction effort mechanical advantage work efficiency wedge screw normal force component weight', covers: ['Components of weight', 'Friction on a slope', 'Mechanical advantage', 'Work and efficiency'] }),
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
