// Quiz question bank. Every question has an explanation. Types: mc (multiple choice), tf (true/false), num (numerical answer, relative tolerance).
// Numerical answers are checked by tolerance (default 1%); learners may type 1/6, 1.5e3 or "3 m/s".
const mc = (id, subject, topic, diff, q, options, answer, why) => ({ id, subject, topic, diff, type: 'mc', q, options, answer, why });
const tf = (id, subject, topic, diff, q, answer, why) => ({ id, subject, topic, diff, type: 'tf', q, answer, why });
const nm = (id, subject, topic, diff, q, answer, unit, why, tol = 0.01) => ({ id, subject, topic, diff, type: 'num', q, answer, unit, why, tol });
const P = 'physics', M = 'mathematics', C = 'chemistry', B = 'biology', S = 'space', E = 'engineering';

export const QUESTIONS = [
  // ---------------- Physics ----------------
  mc('phy-01', P, 'Motion', 'easy', 'A car travels 120 km in 2 hours. What is its average speed?', ['40 km/h', '60 km/h', '120 km/h', '240 km/h'], 1, 'Average speed = distance ÷ time = 120 ÷ 2 = 60 km/h.'),
  nm('phy-02', P, 'Motion', 'easy', 'A stone falls from rest for 3 s. Taking g = 10 m/s², how far does it fall?', 45, 'm', 's = ½ g t² = ½ × 10 × 3² = 45 m.'),
  mc('phy-03', P, 'Forces', 'easy', 'What is the SI unit of force?', ['Joule', 'Watt', 'Newton', 'Pascal'], 2, 'Force is measured in newtons (N). 1 N = 1 kg·m/s².'),
  nm('phy-04', P, 'Forces', 'easy', 'A 5 kg trolley accelerates at 4 m/s². What is the resultant force?', 20, 'N', 'F = m a = 5 × 4 = 20 N.'),
  tf('phy-05', P, 'Forces', 'easy', 'Mass and weight are the same thing.', false, 'Mass (kg) is the amount of matter; weight (N) is the gravitational force on it, W = m g, and it changes from place to place.'),
  mc('phy-06', P, 'Motion', 'medium', 'A ball is thrown straight up. At its highest point…', ['its velocity is zero and its acceleration is zero', 'its velocity is zero but its acceleration is g downwards', 'its velocity is maximum', 'its acceleration is upwards'], 1, 'Gravity still acts, so the acceleration is g downwards even though the velocity is instantly zero.'),
  nm('phy-07', P, 'Energy', 'medium', 'What is the kinetic energy of a 2 kg ball moving at 6 m/s?', 36, 'J', 'KE = ½ m v² = ½ × 2 × 36 = 36 J.'),
  nm('phy-08', P, 'Energy', 'medium', 'What is the gravitational potential energy of a 3 kg object 10 m above the ground? (g = 10 m/s²)', 300, 'J', 'PE = m g h = 3 × 10 × 10 = 300 J.'),
  mc('phy-09', P, 'Waves', 'medium', 'Which of these cannot travel through a vacuum?', ['Light', 'Radio waves', 'Sound', 'X-rays'], 2, 'Sound is a mechanical wave and needs a medium. Light and other electromagnetic waves can cross a vacuum.'),
  nm('phy-10', P, 'Waves', 'medium', 'A wave has frequency 50 Hz and wavelength 4 m. What is its speed?', 200, 'm/s', 'v = f λ = 50 × 4 = 200 m/s.'),
  nm('phy-11', P, 'Electricity', 'easy', 'A 12 V battery drives a current through a 4 Ω resistor. What is the current?', 3, 'A', 'I = V ÷ R = 12 ÷ 4 = 3 A.'),
  nm('phy-12', P, 'Electricity', 'medium', 'Resistors of 6 Ω and 3 Ω are connected in parallel. What is the combined resistance?', 2, 'Ω', '1/R = 1/6 + 1/3 = 1/2, so R = 2 Ω.'),
  mc('phy-13', P, 'Electricity', 'medium', 'In a series circuit, which quantity is the same through every component?', ['Voltage', 'Current', 'Resistance', 'Power'], 1, 'There is only one path, so the same current flows through every component.'),
  nm('phy-14', P, 'Electricity', 'medium', 'A 100 W bulb is on for 5 hours. How much energy does it use?', 0.5, 'kWh', 'E = P t = 0.1 kW × 5 h = 0.5 kWh.'),
  mc('phy-15', P, 'Light', 'medium', 'Light passes from air into glass. It bends…', ['away from the normal', 'towards the normal', 'not at all', 'back into the air'], 1, 'Light slows down in glass (a denser medium) and bends towards the normal.'),
  nm('phy-16', P, 'Light', 'hard', 'What is the critical angle for light going from glass (n = 1.5) into air?', 41.8, '°', 'sin C = 1 ÷ n = 1 ÷ 1.5 = 0.667, so C = 41.8°.'),
  nm('phy-17', P, 'Light', 'hard', 'A concave mirror has focal length 10 cm. An object is 30 cm from it. How far from the mirror is the (real) image?', 15, 'cm', '1/v = 1/f − 1/u = 1/10 − 1/30 = 2/30, so v = 15 cm.'),
  nm('phy-18', P, 'Light', 'hard', 'An object is 20 cm from a convex lens of focal length 15 cm. How far from the lens is the (real) image?', 60, 'cm', '1/v = 1/f − 1/u = 1/15 − 1/20 = 1/60, so v = 60 cm.'),
  nm('phy-19', P, 'Forces', 'hard', 'A 2 kg mass moves in a circle of radius 1.5 m at 3 m/s. What centripetal force does it need?', 12, 'N', 'F = m v² ÷ r = 2 × 9 ÷ 1.5 = 12 N.'),
  nm('phy-20', P, 'Forces', 'medium', 'What is the momentum of a 1500 kg car moving at 20 m/s?', 30000, 'kg·m/s', 'p = m v = 1500 × 20 = 30 000 kg·m/s.'),
  nm('phy-21', P, 'Electricity', 'hard', 'Two charges of 1 µC each are 0.3 m apart. What is the force between them? (k = 9 × 10⁹ N·m²/C²)', 0.1, 'N', 'F = k q₁ q₂ ÷ r² = 9×10⁹ × 10⁻¹² ÷ 0.09 = 0.1 N.', 0.02),
  mc('phy-22', P, 'Forces', 'hard', 'The Earth pulls you down with your weight. What is the Newton’s third law reaction force?', ['The ground pushing up on you', 'You pulling up on the Earth', 'Air resistance', 'Your mass'], 1, 'Third-law pairs act on different bodies: the Earth pulls you, and you pull the Earth with an equal force. (The ground’s push is a different pair.)'),
  tf('phy-23', P, 'Energy', 'medium', 'In a perfectly elastic collision, kinetic energy is conserved.', true, 'That is what “elastic” means. In inelastic collisions, some kinetic energy becomes heat or deformation, but momentum is still conserved.'),
  nm('phy-24', P, 'Energy', 'hard', 'A 50 N force pulls a box 4 m along the floor, at 60° above the horizontal. How much work does it do?', 100, 'J', 'W = F s cos θ = 50 × 4 × cos 60° = 100 J.'),
  mc('phy-25', P, 'Gravitation', 'medium', 'The gravitational field strength on the Moon is about…', ['the same as on Earth', '1/6 of Earth’s', '6 times Earth’s', 'zero'], 1, 'The Moon’s g is about 1.6 m/s², roughly one sixth of 9.8 m/s².'),

  // ---------------- Mathematics ----------------
  nm('mat-01', M, 'Arithmetic', 'easy', 'What is 15% of 240?', 36, '', '15% × 240 = 0.15 × 240 = 36.'),
  nm('mat-02', M, 'Statistics', 'easy', 'Find the mean of 4, 8, 6, 10, 12.', 8, '', '(4 + 8 + 6 + 10 + 12) ÷ 5 = 40 ÷ 5 = 8.'),
  nm('mat-03', M, 'Statistics', 'easy', 'Find the median of 3, 9, 4, 7, 5.', 5, '', 'In order: 3, 4, 5, 7, 9. The middle value is 5.'),
  mc('mat-04', M, 'Geometry', 'easy', 'What is the sum of the interior angles of a quadrilateral?', ['180°', '270°', '360°', '540°'], 2, 'A quadrilateral splits into two triangles: 2 × 180° = 360°.'),
  nm('mat-05', M, 'Algebra', 'medium', 'Solve x² − 5x + 6 = 0. What is the larger root?', 3, '', '(x − 2)(x − 3) = 0, so x = 2 or 3. The larger root is 3.'),
  mc('mat-06', M, 'Algebra', 'medium', 'How many real roots does x² − 4x + 4 = 0 have?', ['None', 'One repeated root', 'Two different roots', 'Infinitely many'], 1, 'The discriminant b² − 4ac = 16 − 16 = 0, so there is one repeated root: x = 2.'),
  nm('mat-07', M, 'Coordinate geometry', 'medium', 'What is the slope of the line through (1, 2) and (3, 8)?', 3, '', 'Slope = (8 − 2) ÷ (3 − 1) = 6 ÷ 2 = 3.'),
  mc('mat-08', M, 'Trigonometry', 'medium', 'What is sin 30°?', ['1', '√3/2', '1/2', '0'], 2, 'sin 30° = 1/2 = 0.5.'),
  nm('mat-09', M, 'Geometry', 'medium', 'A right-angled triangle has sides 5 and 12 forming the right angle. How long is the hypotenuse?', 13, '', '√(5² + 12²) = √169 = 13.'),
  nm('mat-10', M, 'Geometry', 'medium', 'A circle has radius 10 cm. What is its area in cm²? (Use π = 3.14)', 314, 'cm²', 'A = π r² = 3.14 × 100 = 314 cm².'),
  mc('mat-11', M, 'Probability', 'medium', 'A fair die is rolled. What is the probability of getting an even number?', ['1/6', '1/3', '1/2', '2/3'], 2, 'Even numbers are 2, 4 and 6: 3 out of 6 outcomes, so 1/2.'),
  nm('mat-12', M, 'Probability', 'medium', 'Two fair dice are rolled. What is the probability that the sum is 7? (Give a decimal or a fraction.)', 1 / 6, '', 'There are 6 ways to make 7 out of 36: 6/36 = 1/6 ≈ 0.167.'),
  nm('mat-13', M, 'Algebra', 'hard', 'Solve x² − 5x − 14 = 0. What is the positive root?', 7, '', '(x − 7)(x + 2) = 0, so x = 7 or −2. The positive root is 7.'),
  nm('mat-14', M, 'Algebra', 'hard', 'What is the x-coordinate of the vertex of y = x² − 6x + 5?', 3, '', 'x = −b ÷ 2a = 6 ÷ 2 = 3 (the minimum point).'),
  mc('mat-15', M, 'Geometry', 'hard', 'Which quadrilateral always has equal diagonals?', ['Rhombus', 'Parallelogram (not a rectangle)', 'Rectangle', 'Kite'], 2, 'The diagonals of a rectangle are equal in length. In a rhombus and a general parallelogram they are not.'),
  nm('mat-16', M, 'Statistics', 'hard', 'Find the (population) standard deviation of 2, 4, 4, 4, 5, 5, 7, 9.', 2, '', 'The mean is 5; the squared deviations sum to 32; 32 ÷ 8 = 4; √4 = 2.'),
  tf('mat-17', M, 'Geometry', 'easy', 'The exterior angles of any convex polygon add up to 360°.', true, 'Walking round the polygon, you turn through one full turn: 360°.'),
  nm('mat-18', M, 'Arithmetic', 'medium', 'Calculate (−3)² + 2³.', 17, '', '(−3)² = 9 and 2³ = 8, so the total is 17.'),
  tf('mat-19', M, 'Probability', 'easy', 'The probability of an impossible event is 0.', true, 'Probabilities run from 0 (impossible) to 1 (certain).'),

  // ---------------- Chemistry ----------------
  mc('che-01', C, 'Acids and bases', 'easy', 'What is the pH of pure water at 25 °C?', ['0', '7', '10', '14'], 1, 'Pure water is neutral: [H⁺] = 10⁻⁷ mol/L, so pH = 7.'),
  nm('che-02', C, 'Moles', 'easy', 'What is the molar mass of water, H₂O? (H = 1, O = 16)', 18, 'g/mol', '2 × 1 + 16 = 18 g/mol.', 0.02),
  nm('che-03', C, 'Moles', 'medium', 'What is the molar mass of carbon dioxide, CO₂? (C = 12, O = 16)', 44, 'g/mol', '12 + 2 × 16 = 44 g/mol.'),
  mc('che-04', C, 'Atoms', 'easy', 'The atomic number of an element tells you its number of…', ['neutrons', 'protons', 'electron shells', 'isotopes'], 1, 'The atomic number is the number of protons in the nucleus.'),
  nm('che-05', C, 'Acids and bases', 'medium', 'What is the pH of 0.01 mol/L hydrochloric acid (a strong acid)?', 2, '', 'HCl dissociates completely: [H⁺] = 0.01 = 10⁻², so pH = 2.'),
  nm('che-06', C, 'Moles', 'medium', 'How many moles are there in 36 g of water? (M = 18 g/mol)', 2, 'mol', 'n = m ÷ M = 36 ÷ 18 = 2 mol.'),
  nm('che-07', C, 'Equations', 'medium', 'Balance 2H₂ + O₂ → ?H₂O. What number goes in front of H₂O?', 2, '', 'There are 4 hydrogen and 2 oxygen atoms on the left, so 2 H₂O are formed.'),
  nm('che-08', C, 'Gases', 'medium', '2 L of gas at 100 kPa is squeezed to 1 L at constant temperature. What is the new pressure?', 200, 'kPa', 'Boyle’s law: P₁V₁ = P₂V₂, so P₂ = 100 × 2 ÷ 1 = 200 kPa.'),
  nm('che-09', C, 'Gases', 'hard', 'What volume does 1 mole of an ideal gas occupy at 0 °C and 1 atm (in litres)?', 22.4, 'L', 'V = nRT ÷ P = 1 × 0.08206 × 273.15 ÷ 1 ≈ 22.4 L.'),
  nm('che-10', C, 'Acids and bases', 'hard', 'What volume of 0.2 mol/L NaOH neutralises 25 mL of 0.1 mol/L HCl? (Answer in mL.)', 12.5, 'mL', 'Moles of HCl = 0.025 × 0.1 = 0.0025; the same moles of NaOH are needed: 0.0025 ÷ 0.2 = 0.0125 L = 12.5 mL.'),
  mc('che-11', C, 'Atoms', 'medium', 'Which of these is a noble gas?', ['Oxygen', 'Neon', 'Nitrogen', 'Chlorine'], 1, 'Neon is in group 18, the noble gases, with a full outer shell.'),
  mc('che-12', C, 'Reaction rates', 'medium', 'Why does a reaction usually go faster when the temperature is raised?', ['The particles get smaller', 'More particles have enough energy to react and collide more often', 'The activation energy disappears', 'The products become more stable'], 1, 'Hotter particles move faster and a larger fraction exceed the activation energy.'),
  mc('che-13', C, 'Atoms', 'hard', 'What is the electron arrangement of sodium (atomic number 11)?', ['2, 8, 1', '2, 8, 2', '2, 9', '8, 3'], 0, '11 electrons fill the first shell with 2, the second with 8, and 1 is left in the third: 2, 8, 1.'),
  tf('che-14', C, 'Acids and bases', 'easy', 'An acid turns blue litmus paper red.', true, 'Acids turn blue litmus red; bases turn red litmus blue.'),
  nm('che-15', C, 'Acids and bases', 'hard', 'What is the pH of 0.001 mol/L sodium hydroxide (a strong base) at 25 °C?', 11, '', 'pOH = −log(0.001) = 3, so pH = 14 − 3 = 11.'),
  mc('che-16', C, 'Acids and bases', 'hard', 'When a weak acid has been exactly half neutralised by a strong base, the pH equals…', ['7', 'its pKa', '14 − pKa', '0'], 1, 'Then [A⁻] = [HA], and the Henderson–Hasselbalch equation gives pH = pKa.'),
  nm('che-17', C, 'Atoms', 'medium', 'How many valence electrons does a chlorine atom have?', 7, '', 'Chlorine is 2, 8, 7: seven electrons in the outer shell.'),

  // ---------------- Biology ----------------
  mc('bio-01', B, 'Cells', 'easy', 'Which part of the cell releases energy from food in respiration?', ['Nucleus', 'Mitochondrion', 'Ribosome', 'Cell wall'], 1, 'Mitochondria are the site of aerobic respiration.'),
  mc('bio-02', B, 'Plants', 'easy', 'Which process do plants use to make glucose from carbon dioxide and water?', ['Respiration', 'Digestion', 'Photosynthesis', 'Transpiration'], 2, 'Photosynthesis uses light energy to make glucose and oxygen.'),
  mc('bio-03', B, 'Genetics', 'medium', 'Two heterozygous tall pea plants (Tt × Tt) are crossed. What is the expected ratio of tall to dwarf offspring?', ['1 : 1', '3 : 1', '2 : 1', '1 : 3'], 1, 'The offspring are 1 TT : 2 Tt : 1 tt, so 3 tall : 1 dwarf.'),
  nm('bio-04', B, 'Genetics', 'medium', 'In a Tt × Tt cross, what percentage of the offspring are expected to be tall?', 75, '%', '3 out of 4 offspring (TT, Tt, Tt) are tall: 75%.'),
  mc('bio-05', B, 'Transport', 'medium', 'Osmosis is the movement of water…', ['from a high solute concentration to a low one through any gap', 'through a partially permeable membrane from a dilute solution to a more concentrated one', 'against a concentration gradient using energy', 'only in plant cells'], 1, 'Water moves across a partially permeable membrane from the dilute (high water potential) side to the concentrated (low water potential) side.'),
  tf('bio-06', B, 'Transport', 'medium', 'An animal cell placed in pure water may burst.', true, 'Water enters by osmosis and there is no cell wall to resist the swelling, so the cell can burst (lyse).'),
  mc('bio-07', B, 'Plants', 'medium', 'Light intensity is increased but the rate of photosynthesis stops rising. What is the likely reason?', ['The leaf is too warm to photosynthesise at all', 'Another factor, such as carbon dioxide or temperature, is now limiting', 'Light is no longer needed', 'The plant has stopped respiring'], 1, 'The rate is set by whichever factor is in shortest supply (the limiting factor).'),
  nm('bio-08', B, 'Populations', 'hard', 'Bacteria double every 3 hours. Starting with 100, how many are there after 9 hours?', 800, '', '9 hours = 3 doublings: 100 × 2³ = 800.'),
  mc('bio-09', B, 'Enzymes', 'medium', 'Why does an enzyme stop working at a high temperature?', ['It is used up', 'Its active site changes shape (it is denatured)', 'The substrate evaporates', 'It becomes a different enzyme'], 1, 'Heat breaks the bonds that hold the enzyme’s shape, so the substrate no longer fits the active site.'),
  mc('bio-10', B, 'Plants', 'easy', 'Which gas do plants take in for photosynthesis?', ['Oxygen', 'Nitrogen', 'Carbon dioxide', 'Hydrogen'], 2, 'Carbon dioxide enters through the stomata.'),
  mc('bio-11', B, 'Genetics', 'medium', 'An individual with the genotype Tt is called…', ['homozygous dominant', 'homozygous recessive', 'heterozygous', 'a mutant'], 2, 'Two different alleles (T and t) make the genotype heterozygous.'),
  nm('bio-12', B, 'Populations', 'hard', 'In logistic growth with carrying capacity K = 1000, at what population size is growth fastest?', 500, '', 'dN/dt = rN(1 − N/K) is largest at N = K/2 = 500.'),
  tf('bio-13', B, 'Cells', 'easy', 'Plant cells have a cell wall but animal cells do not.', true, 'The cell wall (made of cellulose) is found in plant cells, not animal cells.'),
  mc('bio-14', B, 'Genetics', 'medium', 'Two plants that are both TtRr are crossed. What is the expected phenotype ratio for the two traits?', ['3 : 1', '1 : 1 : 1 : 1', '9 : 3 : 3 : 1', '1 : 2 : 1'], 2, 'A dihybrid cross of two heterozygotes gives 9 : 3 : 3 : 1.'),
  mc('bio-15', B, 'Enzymes', 'medium', 'At a very high substrate concentration, the rate of an enzyme reaction levels off because…', ['the enzyme is denatured', 'all the active sites are occupied', 'the temperature drops', 'the substrate is used up'], 1, 'The enzyme is saturated: adding more substrate cannot speed things up (the Michaelis–Menten maximum).'),
  mc('bio-16', B, 'Cells', 'easy', 'In which part of a plant cell does photosynthesis happen?', ['Chloroplast', 'Vacuole', 'Nucleus', 'Mitochondrion'], 0, 'Chloroplasts contain the green pigment chlorophyll.'),

  // ---------------- Space ----------------
  nm('spa-01', S, 'Orbits', 'easy', 'A planet orbits the Sun at a = 4 AU. What is its period in years? (T² = a³)', 8, 'years', 'T² = 4³ = 64, so T = 8 years.'),
  mc('spa-02', S, 'Orbits', 'easy', 'According to Kepler’s second law, where does a planet move fastest in its orbit?', ['Aphelion (farthest from the Sun)', 'Perihelion (closest to the Sun)', 'Everywhere equally', 'At the ends of the minor axis'], 1, 'The line to the Sun sweeps equal areas in equal times, so the planet speeds up when it is close.'),
  mc('spa-03', S, 'Orbits', 'medium', 'Kepler’s first law says planets move in…', ['circles around the Sun', 'ellipses with the Sun at one focus', 'straight lines', 'spirals'], 1, 'Orbits are ellipses with the Sun at one focus.'),
  nm('spa-04', S, 'Orbits', 'medium', 'An asteroid orbits the Sun with a = 9 AU. What is its period in years?', 27, 'years', 'T² = 9³ = 729, so T = 27 years.'),
  nm('spa-05', S, 'Rockets', 'medium', 'A rocket has exhaust speed 3000 m/s and its mass falls to one tenth of its start mass. What is the ideal Δv? (ln 10 = 2.303)', 6908, 'm/s', 'Δv = vₑ ln(m₀/m_f) = 3000 × 2.303 ≈ 6908 m/s.'),
  tf('spa-06', S, 'Rockets', 'medium', 'A rocket needs air to push against in order to accelerate.', false, 'A rocket pushes exhaust backwards and is pushed forwards (Newton’s third law), so it works in a vacuum.'),
  mc('spa-07', S, 'Rockets', 'medium', 'For a rocket to lift off, its thrust-to-weight ratio must be…', ['less than 1', 'exactly 0', 'greater than 1', 'equal to its mass'], 2, 'Thrust must exceed the rocket’s weight for a net upward force.'),
  nm('spa-08', S, 'Rockets', 'hard', 'What is the escape velocity from Earth’s surface, in km/s?', 11.2, 'km/s', 'vₑₛc = √(2GM/R) ≈ 11.2 km/s.'),
  nm('spa-09', S, 'Rockets', 'hard', 'An engine expels gas at 2500 m/s at a rate of 40 kg/s. What is its thrust?', 100000, 'N', 'Thrust = vₑ × ṁ = 2500 × 40 = 100 000 N.'),
  mc('spa-10', S, 'Orbits', 'hard', 'The star’s mass is doubled and a planet keeps the same orbit size. Its period…', ['doubles', 'halves', 'is multiplied by 1/√2 (about 0.71)', 'does not change'], 2, 'T² = a³ ÷ M, so doubling M divides T² by 2 and T by √2.'),

  // ---------------- Engineering ----------------
  nm('eng-01', E, 'Machines', 'easy', 'A lever has a load of 100 N at 0.5 m from the fulcrum. The effort is applied 2 m from the fulcrum on the other side. What effort balances it?', 25, 'N', 'Effort × 2 = 100 × 0.5, so effort = 25 N.'),
  mc('eng-02', E, 'Machines', 'easy', 'A wheelbarrow is an example of…', ['a first class lever', 'a second class lever', 'a third class lever', 'a pulley'], 1, 'The load is between the wheel (fulcrum) and the handles (effort): a second class lever.'),
  nm('eng-03', E, 'Machines', 'medium', 'A pulley system with 4 supporting strands lifts a 400 N load. What is the ideal effort?', 100, 'N', 'Effort = load ÷ n = 400 ÷ 4 = 100 N.'),
  nm('eng-04', E, 'Machines', 'medium', 'A 20-tooth gear turning at 300 rpm drives a 60-tooth gear. How fast does the 60-tooth gear turn?', 100, 'rpm', 'Speed ratio = 60 ÷ 20 = 3, so 300 ÷ 3 = 100 rpm.'),
  mc('eng-05', E, 'Machines', 'medium', 'Two gears mesh directly. How do they turn?', ['In the same direction', 'In opposite directions', 'Only one turns', 'Neither turns'], 1, 'Meshing teeth push each other round, reversing the direction.'),
  nm('eng-06', E, 'Machines', 'medium', 'A machine lifts a 300 N load using an effort of 50 N. What is its mechanical advantage?', 6, '', 'MA = load ÷ effort = 300 ÷ 50 = 6.'),
  mc('eng-07', E, 'Electronics', 'medium', 'An AND gate outputs 1 only when…', ['either input is 1', 'both inputs are 1', 'both inputs are 0', 'the inputs differ'], 1, 'AND needs every input to be 1.'),
  mc('eng-08', E, 'Electronics', 'medium', 'Which gate outputs 1 when its two inputs are different?', ['AND', 'OR', 'XOR', 'NAND'], 2, 'XOR (exclusive OR) is 1 only when exactly one input is 1.'),
  nm('eng-09', E, 'Structures', 'hard', 'The depth of a rectangular beam is doubled (same width). By what factor does its second moment of area I = bh³/12 increase?', 8, 'times', 'I is proportional to h³, so 2³ = 8.'),
  nm('eng-10', E, 'Structures', 'hard', 'A steel has a yield stress of 250 MPa and the stress in a beam is 100 MPa. What is the safety factor?', 2.5, '', 'Safety factor = yield stress ÷ actual stress = 250 ÷ 100 = 2.5.'),
  nm('eng-11', E, 'Structures', 'hard', 'A 1000 N point load acts at the middle of a 4 m simply supported beam. What is the greatest bending moment? (M = PL/4)', 1000, 'N·m', 'M = P L ÷ 4 = 1000 × 4 ÷ 4 = 1000 N·m.'),
  tf('eng-12', E, 'Machines', 'medium', 'A gear train that reduces the speed gives a larger output torque (ignoring friction).', true, 'Power = torque × speed stays the same, so slower output means more torque.'),
  mc('eng-13', E, 'Electronics', 'medium', 'What is the output of a NAND gate when both inputs are 1?', ['0', '1', 'It depends on the supply', 'Undefined'], 0, 'NAND is AND followed by NOT: AND gives 1, so NAND gives 0.'),
];

export const SUBJECT_NAMES = { physics: 'Physics', mathematics: 'Maths', chemistry: 'Chemistry', biology: 'Biology', space: 'Space', engineering: 'Engineering' };
export const DIFFICULTIES = [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']];
export const topicsOf = (subject) => [...new Set(QUESTIONS.filter((q) => subject === 'all' || q.subject === subject).map((q) => q.topic))];
export const questionById = (id) => QUESTIONS.find((q) => q.id === id);
