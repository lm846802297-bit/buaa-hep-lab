// English-only content translations for homepage directions, categories, resources, and faculty.
// Loaded lazily on the public homepage when switching to English; re-exported synchronously via publicI18n.js for subpages.

export const directionTranslationsEn = {
  dark: {
    title: 'Dark Matter & Dark Sectors',
    text: 'Thermal relics, coannihilation, inelastic dark matter, and ultralight scalar models linking collider, direct-detection, and cosmological probes.',
    question: 'How is dark matter produced and what observable imprints does it leave across mass scales and interactions?',
    methods: 'Analyze thermal freeze-out, coannihilation, inelastic scattering, and off-diagonal flavor couplings of ultralight scalars to connect production mechanisms with experimental predictions.',
    probes: 'Connect direct detection, precision flavor observables, atomic clocks, and collider searches to map complementary constraints on dark-sector models.',
    detail: 'Signals depend on model parameters, thermal history, and local halo assumptions; predictions and bounds must be compared under consistent assumptions.',
    tags: ['Dark Matter Models', 'Dark Sectors', 'Complementary Bounds'],
  },
  neutrino: {
    title: 'Neutrinos & New Interactions',
    text: 'Neutrino mass mechanisms, sterile neutrinos, and new leptonic interactions connecting solar neutrinos, early-universe cosmology, precision measurements, and colliders.',
    question: 'How do neutrino-portal particles affect early-universe evolution and low-energy processes, and how can new leptonic forces be cross-tested?',
    methods: 'Construct models of light scalars, sterile neutrinos, and leptophilic gauge interactions, mapping masses, couplings, and lifetimes to observables.',
    probes: 'Combine cosmological bounds, solar neutrino fluxes, muon magnetic moment observables, and displaced lepton signatures at future colliders.',
    detail: 'Constraints depend on mass, coupling, lifetime, and cosmological history; muon (g-2) constrains only models with explicit contributions.',
    tags: ['Sterile Neutrinos', 'New Interactions', 'Non-Collider Probes'],
  },
  collider: {
    title: 'Higgs & Collider Phenomenology',
    text: 'Probing beyond-Standard-Model particles and anomalous couplings via Higgs, top-quark, and long-lived particle production and decays at the LHC and future colliders.',
    question: 'How can Higgs, top-quark, and long-lived particle signatures test new couplings, light states, and dark sectors?',
    methods: 'Derive spectra, production channels, decay chains, and spin correlations from explicit BSM Lagrangians for the HL-LHC and future lepton/hadron colliders.',
    probes: 'Target visible final states, missing transverse momentum, and displaced vertices alongside precision lepton measurements.',
    detail: 'Distinguish theoretical cross sections, detector acceptances, and experimental limits; future projections depend on stated luminosity and analysis assumptions.',
    tags: ['Higgs Physics', 'Long-Lived Particles', 'Future Colliders'],
  },
  phase: {
    title: 'Phase Transitions & Gravitational Waves',
    text: 'Dynamics of dark-sector and electroweak phase transitions linking particle physics models to stochastic gravitational-wave backgrounds and collider complementarity.',
    question: 'Can dark-sector or extended electroweak phase transitions generate observable gravitational-wave backgrounds alongside collider signatures?',
    methods: 'Combine finite-temperature effective potentials, nucleation dynamics, and cosmological evolution with quantum-information diagnostics.',
    probes: 'Evaluate complementarity between PTA/space-based gravitational-wave observatories and collider searches under explicit nucleation and source-model assumptions.',
    detail: 'The Standard Model electroweak transition is a crossover; strong first-order transitions require BSM extensions, and GW spectra depend on nucleation and hydrodynamical modeling.',
    tags: ['First-Order Phase Transitions', 'Dark Sectors', 'Gravitational Waves'],
  },
  precision: {
    title: 'Quantum Metrology & Precision Measurements',
    text: 'Applying quantum information theory to collider precision measurements, comparing quantum Fisher information against realizable observables and statistical analyses.',
    question: 'How much information about new couplings does a single collision carry, and how close do momentum and angular observables come to the quantum limit?',
    methods: 'Use quantum Fisher information and spin density matrices to benchmark spin correlations, angular distributions, and optimal observables.',
    probes: 'Target dipole moments, Higgs couplings, and anomalous top-quark interactions while separating ideal quantum limits from finite statistics and detector systematics.',
    detail: 'Quantum precision limits define idealized upper bounds; realistic sensitivities also depend on decay modes, phase-space cuts, efficiencies, and systematic uncertainties.',
    tags: ['Quantum Fisher Information', 'Spin Correlations', 'Collider Precision'],
  },
}

export const publicationCategoryLabelsEn = {
  dark: 'Dark Matter & Dark Sectors',
  neutrino: 'Neutrinos & New Forces',
  collider: 'Higgs & Colliders',
  llp: 'Long-Lived Particles',
  phase: 'Phase Transitions & GW',
  precision: 'Quantum Metrology',
}

export const resourceCategoryLabelsEn = {
  '文献与综述': 'Literature & Reviews',
  '实验与数据': 'Experiments & Data',
  '计算与复现': 'Computing & Reproducibility',
  '直接探测实验': 'Direct Detection Experiments',
  '中微子与天体物理': 'Neutrinos & Astrophysics',
  '中微子实验': 'Neutrino Experiments',
  '公开实验数据': 'Open Experimental Data',
  '可复现工作流': 'Reproducible Workflows',
  '对撞机实验': 'Collider Experiments',
  '引力波公开数据': 'Gravitational-Wave Open Data',
  '文献与引用关系': 'Literature & Citations',
  '空间引力波探测': 'Space-Based GW Missions',
  '符号计算': 'Symbolic Computation',
  '综述与粒子性质': 'Reviews & Particle Properties',
  '脉冲星计时阵列': 'Pulsar Timing Arrays',
  '计算与事例生成': 'Simulation & Event Generators',
  '计算与数据分析': 'Computing & Data Analysis',
  '预印本与最新研究': 'Preprints & Latest Research',
}

export const resourceDescriptionsEn = {
  pdg: 'Particle properties, Standard Model reviews, and experimental summaries; always verify edition and errata when citing.',
  inspire: 'High-energy physics literature, author profiles, citation records, and cross-checked journal/DOI metadata.',
  arxiv: 'High-energy phenomenology preprints and version history; verify peer-reviewed journal status separately.',
  hepdata: 'Machine-readable tables and histograms accompanying experimental HEP publications for analysis validation.',
  'cern-open-data': 'Public experimental datasets, software containers, and analysis documentation; verify release conditions before use.',
  feyncalc: 'Symbolic quantum field theory package in Mathematica for Dirac algebra, traces, and loop calculations.',
  madgraph: 'Matrix-element and event generation framework; verify software versions and UFO model cards per study.',
  root: 'High-energy physics data analysis framework with official tutorials for statistical modeling and visualization.',
  reana: 'Reproducible research data analysis platform organizing inputs, containerized environments, and computational workflows.',
}

export const peopleTranslationsEn = {
  advisor: {
    groupRole: 'Group Advisor',
    institution: 'School of Physics, Beihang University',
    title: 'Associate Professor · Ph.D. Supervisor',
    field: 'High-Energy Particle Physics Phenomenology',
    intro: 'Focuses on physics beyond the Standard Model and phenomenology, investigating new mechanisms of elementary particles and interactions by combining theoretical modeling with complementary collider and non-collider probes.',
    topics: ['New Particles Beyond the SM', 'Dark Matter Models & Detection', 'Neutrino Models & Non-Standard Interactions', 'Higgs Physics', 'Collider & Non-Collider BSM Probes'],
  },
  'academic-guidance-1': {
    groupRole: 'Academic Guidance',
    institution: 'School of Physics, Peking University',
    title: 'Tenured Associate Professor',
    field: 'Theoretical Particle Physics',
    intro: 'Conducts research in theoretical particle physics spanning dark matter, collider physics, Higgs physics, neutrino physics, and astroparticle physics beyond the Standard Model.',
    topics: ['Dark Matter Physics', 'Collider Physics', 'Higgs Physics', 'Neutrino Physics', 'Astroparticle Physics'],
    highlights: ['Research published in Physical Review Letters, Nature Communications, Physical Review D, JHEP, JCAP, and Communications Physics.'],
  },
}

export const featuredPublicationSummariesEn = {
  "2611.35653": "Studies high-energy nuclear recoils induced by radiative 2→3 inelastic dark-matter–nucleus scattering and discusses connections to high-energy events in liquid-xenon direct detection experiments.",
  "2610.04971": "Investigates anomalous Wtb couplings via b-quark and W-boson spin correlations in top-quark pair production and estimates statistical sensitivity at the HL-LHC.",
  "2608.27258": "Constructs UV-complete models for an axial-vector leptophilic U_A(1)_{Lμ−Lτ} gauge interaction and analyzes existing experimental bounds and future collider tests.",
  "2608.07995": "Extends the quantum-entanglement dictionary for scattering and decay processes to finite-density media, analyzing entanglement production between flavor and kinetic degrees of freedom.",
  "2607.28346": "Develops a coarse-grained POVM spin-tomography framework for collider final states with missing neutrinos and assesses spin-density-matrix reconstruction under kinematic ambiguities.",
  "2604.01304": "Proposes supermassive primordial black hole formation from a domain-wall-catalyzed dark phase transition and explores links to Little Red Dots and pulsar timing array gravitational waves.",
  "2603.17237": "Investigates ultralight scalar dark matter with off-diagonal flavor couplings and maps complementary constraints from time-domain observations and precision flavor physics.",
  "2511.17321": "Uses final-state entanglement in Higgs boson decays to evaluate the sensitivity of quantum-information observables for Standard Model and new-physics parameter inference.",
  "2510.20672": "Analyzes an axial-vector leptophilic fifth force sourced by solar neutrinos and derives phenomenological constraints across precision experiments.",
  "2509.23925": "Explores complementary gravitational-wave and displaced-vertex collider signatures for scalar-mediated sterile neutrino models.",
  "2504.20163": "Analyzes light-boson-mediated neutrino self-interactions in light of the KM3NeT ultrahigh-energy event and their absorption imprints on astrophysical neutrino spectra.",
  "2407.06523": "Examines UV completions of semileptonic four-fermion operators with Majorana dark matter and analyzes one-loop lepton-flavor-conserving and violating observables.",
  "2508.13276": "Studies complementary collider searches and gravitational-wave observatory probes of purely inelastic scalar dark matter.",
  "2506.10673": "Examines conditions for approaching the ultimate quantum precision limit at colliders and illustrates accessible information and precision through case studies.",
  "2505.06001": "Investigates scattering entanglement entropy maxima as a possible diagnostic of first-order electroweak phase transitions while noting it is not a universal criterion.",
  "2412.10724": "Studies a light vector-boson fifth force coupling to lepton spins and nucleons and places parameter-space constraints using neutrino oscillation experiments.",
  "2409.17243": "Evaluates the discovery potential for long-lived sterile neutrinos at future muon colliders.",
  "2306.08039": "Uses a resonantly coupled hybrid spin quantum sensor to extend sensitivity to non-gravitational ultralight dark matter interactions across a broad mass range.",
  "2407.11653": "Studies particle conversions beyond the WKB approximation and discusses solar-induced gravitational-wave production from dark-photon dark matter.",
  "2405.02084": "Analyzes contributions from a geocentric long-range muon spin force to the muon anomalous magnetic moment and complementary bounds from neutrino oscillations.",
  "2403.07528": "Studies a co-interacting dark matter model dominated by dark photons with a subdominant millicharged fermion component and its enhanced monochromatic photon emission.",
  "2311.12934": "Investigates long-lived decay signatures and displaced-signal collider sensitivities for vectorlike leptons and their accompanying light scalar.",
  "2309.16600": "Proposes and demonstrates an accelerated resonant scanning strategy beyond conventional bandwidth limits to place new experimental bounds on ultralight dark matter.",
  "2309.00231": "Examines medium-enhanced nonresonant production of dark-sector particles in the scattering-dominance regime and its astrophysical and cosmological implications.",
  "2210.09335": "Investigates axion-like particle explanations of the muon (g−2) anomaly and their tests at future Tera-Z and Higgs factories.",
  "2111.01164": "Studies heavy long-lived coannihilation partners in inelastic dark matter models and their displaced signatures at the LHC.",
  "2110.14665": "Explores connections between a light neutrinophilic scalar, early-universe cosmological bounds, and the muon anomalous magnetic moment.",
  "2104.06421": "Connects collider searches and gravitational-wave probes to test lepton-portal dark matter models.",
  "2102.10118": "Analyzes phenomenological challenges and experimental constraints facing a QCD axion around the 10 MeV mass scale."
}

export const featuredPublicationCitationTitles = {
  "2611.35653": "High-Energy Nuclear Recoils from $2\\to3$ Dark Matter Scattering",
  "2608.27258": "An Axial $U_A(1)_{L_\\mu-L_\\tau}$: UV Completion and Experimental Searches",
  "2608.07995": "Flavor--Kinetic Entanglement Production from Decay and Scattering at Finite Density",
  "2405.02084": "Muon $(g-2)$, long-range muon spin force, and neutrino oscillations",
  "2210.09335": "The ALP explanation to muon $(g-2)$ and its test at future Tera-$Z$ and Higgs factories",
  "2110.14665": "A $\\nu$ scalar in the early universe and $(g-2)_{\\mu}$",
  "2610.04971": "Probing anomalous $Wtb$ couplings through $bW$ spin correlations in top-quark pair production at the HL-LHC"
}
