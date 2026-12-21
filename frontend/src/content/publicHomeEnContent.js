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
