<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import PublicPageChrome from '../components/PublicPageChrome.vue'
import { directions, publicPeople, publications } from '../content/lab'
import { publicBrandIdentity } from '../content/brandIdentity'
import { directionTranslationsEn, peopleTranslationsEn } from '../content/publicI18n'
import { usePublicLocale } from '../composables/usePublicLocale'
import { syncPublicHeadMeta } from '../utils/publicHeadMeta'

const { isEn, locale, t } = usePublicLocale()
const copiedInquiry = ref(false)
let copiedInquiryTimer = null

function buildInquiryTemplate() {
  if (isEn.value) {
    return [
      'Subject: [Prospective Student / Academic Exchange] Inquiry on Particle Physics Phenomenology — [Your Name]',
      '',
      'Dear Prof. [Faculty Name],',
      '',
      'I am [Your Name], currently a [Year / Degree, e.g., 3rd-year Physics Undergraduate / MSc Student] at [Institution].',
      'I am writing to express my interest in [Undergraduate Research / MSc or PhD Application / Postdoctoral Fellowship / Visiting Exchange] with your group on [Dark Matter / Neutrinos / Collider Phenomenology / Phase Transitions & GWs / Quantum Metrology].',
      '',
      'Preparation & Reading Notes:',
      '- Completed coursework: [Quantum Mechanics, QFT, Statistical Mechanics, Computational Physics]',
      '- Group papers / topic guides reviewed: [e.g., arXiv:XXXX.XXXXX, key physics question]',
      '- Computational tools: [Python, Mathematica, FeynCalc, MadGraph5_aMC@NLO, etc.]',
      '',
      'Attached: CV, academic transcript, and brief research/reading notes.',
      '(Please send via the official university faculty homepage channel listed on /join.)',
    ].join('\n')
  }
  return [
    '主题：【科研训练 / 推免报考 / 学术访问】粒子物理唯象研究联系 — [你的姓名]',
    '',
    '尊敬的[导师姓名]老师：',
    '',
    '您好！我是[所在高校与年级/专业，如：XX大学物理学院大三本科生/硕士生][你的姓名]。',
    '我对课题组在[暗物质 / 中微子 / 希格斯与对撞机 / 相变引力波 / 量子精密测量]方向的工作非常感兴趣，希望能申请[本科科研训练 / 硕博推免报考 / 博士后合作研究 / 学术访问交流]。',
    '',
    '课程与文献准备情况：',
    '- 核心课程与基础：[量子力学、电动力学、统计物理、量子场论等]',
    '- 精读课题组论文/专题导读：[如 arXiv:XXXX.XXXXX，简述 1–2 个具体物理问题]',
    '- 数值与计算工具：[Python、Mathematica、FeynCalc、MadGraph5 等]',
    '',
    '附件：个人简历、成绩单及简短的文献阅读/研究兴趣说明。',
    '（请通过下方经核验的高校官方教师主页公开渠道发送。）',
  ].join('\n')
}

async function copyInquiryTemplate() {
  if (typeof navigator === 'undefined' || !navigator.clipboard) return
  try {
    await navigator.clipboard.writeText(buildInquiryTemplate())
    copiedInquiry.value = true
    if (copiedInquiryTimer) clearTimeout(copiedInquiryTimer)
    copiedInquiryTimer = setTimeout(() => { copiedInquiry.value = false }, 2200)
  } catch {
    copiedInquiry.value = false
  }
}

const confirmedPeople = computed(() =>
  publicPeople
    .filter(person => person.visibility === 'public')
    .map(person => {
      if (!isEn.value) return person
      const en = peopleTranslationsEn[person.id]
      return en ? { ...person, ...en } : person
    }),
)

const localizedDirections = computed(() =>
  directions.map(d => {
    if (!isEn.value) return d
    const en = directionTranslationsEn[d.id]
    return en ? { ...d, ...en } : d
  }),
)

const tracks = computed(() => (isEn.value ? [
  {
    code: '01',
    tag: 'UNDERGRADUATE',
    title: 'Undergraduate Research & Senior Thesis',
    summary: 'Build a rigorous foundation in quantum mechanics, special relativity, and computational physics while reading introductory particle phenomenology literature.',
    prep: [
      'Complete core courses in analytical mechanics, electrodynamics, and quantum mechanics',
      'Read at least one of our five public Topic Guides and review the accompanying conceptual questions',
      'Gain basic fluency with Python (NumPy/SciPy) or Mathematica for numerical checks and plotting',
    ],
  },
  {
    code: '02',
    tag: 'GRADUATE (MSc / PhD)',
    title: 'Prospective Graduate Students',
    summary: 'Engage directly with open questions in dark matter, neutrinos, collider phenomenology, cosmological phase transitions, gravitational waves, and quantum metrology.',
    prep: [
      'Familiarity with quantum field theory (QFT), Standard Model gauge structure, and scattering/decay calculations',
      'Read 2–3 representative group publications from our Publications Archive and note concrete physics questions',
      'Familiarity with HEP toolchains (FeynCalc, MadGraph5_aMC@NLO, HEPData, or finite-temperature potential codes) is helpful',
    ],
  },
  {
    code: '03',
    tag: 'POSTDOCTORAL FELLOWS',
    title: 'Postdoctoral Research & Collaboration',
    summary: 'Independent and collaborative research spanning dark matter phenomenology, neutrino probes, collider searches, cosmological phase transitions, gravitational waves, and quantum metrology.',
    prep: [
      'PhD in theoretical or phenomenological high-energy physics, astroparticle physics, or closely related fields',
      'Prepare a concise research statement, CV, publication list (INSPIRE-HEP / ORCID), and 1–2 concrete collaboration directions',
      'Check official university postdoctoral fellowship announcements and contact faculty via verified institutional channels below',
    ],
  },
  {
    code: '04',
    tag: 'COLLABORATION & VISITS',
    title: 'Visiting Scholars & Academic Exchange',
    summary: 'We welcome seminars, joint phenomenology studies, and cross-institutional collaborations across collider, astroparticle, and cosmological probes.',
    prep: [
      'Review our verified public research topics and recent arXiv / INSPIRE-HEP publications',
      'Check our curated Events directory for upcoming HEP workshops and conferences in China and internationally',
      'Use official university faculty profile channels listed below for formal invitations and correspondence',
    ],
  },
] : [
  {
    code: '01',
    tag: 'UNDERGRADUATE',
    title: '本科生科研训练与毕业论文',
    summary: '在夯实理论物理与计算物理基础的同时，通过专题导读与代表论文逐步进入高能粒子物理唯象研究。',
    prep: [
      '完成分析力学、电动力学与量子力学等核心课程学习',
      '精读本站五个公开研究方向的专题导读，梳理关键物理关系与适用边界',
      '掌握 Python（NumPy/SciPy）或 Mathematica 基础，能够完成数值检验与绘图',
    ],
  },
  {
    code: '02',
    tag: 'GRADUATE (MSc / PhD)',
    title: '硕博研究生报考与推免准备',
    summary: '面向暗物质、中微子、希格斯与对撞机、相变引力波及量子计量学等前沿方向开展独立课题研究。',
    prep: [
      '具备量子场论基础、标准模型规范结构及散射截面/衰变宽度计算训练',
      '从本站代表论文库中选读 2–3 篇近期工作，尝试整理研究问题与方法脉络',
      '了解 FeynCalc、MadGraph5_aMC@NLO、HEPData 或有限温有效势数值工具者更易快速上手',
    ],
  },
  {
    code: '03',
    tag: 'POSTDOCTORAL FELLOWS',
    title: '博士后研究与联合课题',
    summary: '欢迎高能理论与粒子唯象方向博士毕业生围绕暗物质、中微子、对撞机新物理、早期宇宙相变引力波与量子精密测量开展独立或联合研究。',
    prep: [
      '具有粒子物理理论/唯象学、天体粒子物理或相近领域的博士学位（或即将答辩）',
      '建议准备简明研究计划（Research Statement）、个人履历与 INSPIRE-HEP / ORCID 论文清单',
      '博士后招收政策与申请流程请以高校官方招聘通告及下方经核验的官方教师主页渠道为准',
    ],
  },
  {
    code: '04',
    tag: 'COLLABORATION & VISITS',
    title: '访问交流与科研合作',
    summary: '欢迎高能理论、唯象学与实验相关方向的同行开展学术报告、专题研讨与跨校联合研究。',
    prep: [
      '浏览本站公开研究方向与近期 arXiv / INSPIRE-HEP 代表成果',
      '关注本站公开学术活动目录中的国内外高能物理会议与研讨会信息',
      '请通过下方经核验的高校官方教师主页渠道进行正式联系与学术交流',
    ],
  },
]))

const joinFaqs = computed(() => (isEn.value ? [
  {
    q: 'Do I need to finish Quantum Field Theory before contacting the group as an undergraduate?',
    a: 'Not necessarily. Solid foundations in quantum mechanics, electrodynamics, statistical mechanics, and Python/Mathematica numerical fluency are sufficient to start guided reading and phenomenology exercises through our five Topic Guides.',
  },
  {
    q: 'How should I choose starter papers before sending an academic inquiry?',
    a: 'Start with the 29 featured papers on the homepage or filter our 108-paper Publications Archive by research direction. Reading 1–2 recent papers thoroughly and formulating concrete physics questions is much more effective than skimming dozens of abstracts.',
  },
  {
    q: 'Which computational toolchains are most helpful for phenomenology projects?',
    a: 'Python (NumPy, SciPy, Matplotlib) and Mathematica (FeynCalc / Package-X) form the daily core, complemented by MadGraph5_aMC@NLO, FeynRules, Pythia, HEPData, or finite-temperature effective potential solvers depending on the track. See our /tools page for curated links.',
  },
  {
    q: 'Where can I find official admissions timelines, quotas, or postdoctoral fellowship terms?',
    a: 'In compliance with our verified public-content policy, this site never mirrors unverified quotas, deadlines, or stipend figures. Always refer to the official School of Physics / Graduate School portals and the verified faculty homepages linked below.',
  },
  {
    q: 'How can external researchers propose a seminar talk or joint study?',
    a: 'Browse our Research Topics and recent arXiv publications to identify overlap, then reach out through the official institutional faculty channels listed below with a brief talk title, abstract, or collaboration outline.',
  },
] : [
  {
    q: '本科生联系课题组前，是否必须已经修完《量子场论》？',
    a: '不必强求。只要具备扎实的量子力学、电动力学、统计物理基础以及 Python / Mathematica 数值计算能力，即可依托本站五份公开专题导读，从基础阅读与唯象数值练习循序渐进切入。',
  },
  {
    q: '发信联系前，应该如何挑选和精读课题组论文？',
    a: '建议先浏览首页 29 篇近期代表成果，或在论文库中按感兴趣的方向筛选 1–2 篇近期论文进行精读；带着具体的物理问题或方法思考沟通，远比泛泛浏览大量摘要更有效。',
  },
  {
    q: '粒子唯象研究日常最常用哪些计算与工具链？',
    a: '核心以 Python（NumPy / SciPy / Matplotlib）与 Mathematica（FeynCalc 等符号计算）为主，视方向配合 MadGraph5_aMC@NLO、FeynRules、HEPData 或有限温有效势数值工具；详细索引与 8 项复现清单见「工具清单」页。',
  },
  {
    q: '正式推免、博士申请考核或博士后招收的时间节点与名额在哪里查询？',
    a: '遵循本站公开信息白名单原则，此处不汇总未经核验的名额、截止日期或津贴标准；请务必以所在高校研究生院、物理学院官方招生通告及下方经核验的官方教师主页渠道为准。',
  },
  {
    q: '校外同行如何联系开展学术报告（Seminar）或联合研究？',
    a: '欢迎结合本站公开研究方向与近期 arXiv / INSPIRE-HEP 论文，直接通过下方官方教师主页渠道联系，并附上简短的报告题目、摘要或合作研究设想。',
  },
]))

function updateTitle() {
  if (typeof document === 'undefined') return
  const brand = isEn.value ? t('brand.name') : publicBrandIdentity.name
  syncPublicHeadMeta({
    path: '/join',
    title: `${t('joinPage.pageTitle')} | ${brand}`,
    description: t('joinPage.intro'),
    locale: locale.value,
  })
}

onMounted(updateTitle)
onBeforeUnmount(() => {
  if (copiedInquiryTimer) clearTimeout(copiedInquiryTimer)
})
watch(locale, updateTitle)
</script>

<template>
  <main class="join-page">
    <PublicPageChrome active="join" />

    <nav class="breadcrumb" :aria-label="isEn ? 'Breadcrumb' : '面包屑'">
      <router-link to="/">{{ isEn ? t('brand.name') : publicBrandIdentity.name }}</router-link>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{{ t('joinPage.heading') }}</span>
    </nav>

    <header class="page-hero">
      <p class="eyebrow">{{ t('joinPage.eyebrow') }}</p>
      <h1 id="main-heading" tabindex="-1">{{ t('joinPage.heading') }}</h1>
      <p class="hero-lead">{{ t('joinPage.intro') }}</p>
      <div class="hero-actions">
        <router-link to="/guide" class="button primary">
          {{ t('nav.projectGuide') }} <span aria-hidden="true">↗</span>
        </router-link>
        <router-link to="/publications" class="button secondary">
          {{ t('peoplePage.browsePapers') }} ({{ publications.length }}) <span aria-hidden="true">↗</span>
        </router-link>
        <router-link to="/tools" class="button secondary">
          {{ t('joinPage.openTools') }} <span aria-hidden="true">↗</span>
        </router-link>
      </div>
    </header>

    <section class="tracks-section" :aria-label="t('joinPage.tracksHeading')">
      <p class="eyebrow">01 / PREPARATION TRACKS</p>
      <h2>{{ t('joinPage.tracksHeading') }}</h2>
      <div class="tracks-grid">
        <article v-for="track in tracks" :key="track.code" class="track-card">
          <div class="track-top">
            <span class="track-code">{{ track.code }}</span>
            <span class="track-tag">{{ track.tag }}</span>
          </div>
          <h3>{{ track.title }}</h3>
          <p class="track-summary">{{ track.summary }}</p>
          <ul class="track-list">
            <li v-for="item in track.prep" :key="item">{{ item }}</li>
          </ul>
        </article>
      </div>
    </section>

    <section class="reading-section" :aria-label="t('joinPage.readingHeading')">
      <p class="eyebrow">02 / RECOMMENDED STARTING GUIDES</p>
      <h2>{{ t('joinPage.readingHeading') }}</h2>
      <p class="section-intro">{{ t('joinPage.readingIntro') }}</p>
      <div class="guide-links-grid">
        <router-link
          v-for="dir in localizedDirections"
          :key="dir.id"
          :to="`/research/${dir.id}`"
          class="guide-link-card"
        >
          <span class="guide-meta">{{ dir.number }} · {{ dir.symbol }}</span>
          <strong>{{ dir.title }}</strong>
          <p>{{ dir.question }}</p>
          <span class="guide-cta">{{ t('home.openGuide') }} →</span>
        </router-link>
      </div>
    </section>

    <section class="join-faq-section" :aria-label="t('joinPage.faqHeading')">
      <p class="eyebrow">03 / FREQUENTLY ASKED QUESTIONS</p>
      <h2>{{ t('joinPage.faqHeading') }}</h2>
      <p class="section-intro">{{ t('joinPage.faqIntro') }}</p>
      <div class="join-faq-list">
        <details v-for="(item, idx) in joinFaqs" :key="item.q" class="join-faq-item" :open="idx === 0">
          <summary>{{ item.q }}</summary>
          <p>{{ item.a }}</p>
        </details>
      </div>
    </section>

    <section class="contact-section" :aria-label="t('joinPage.contactHeading')">
      <p class="eyebrow">04 / OFFICIAL ACADEMIC CHANNELS</p>
      <h2>{{ t('joinPage.contactHeading') }}</h2>
      <p class="section-intro">{{ t('joinPage.contactPolicy') }}</p>
      <div class="contact-template-bar">
        <button type="button" class="button secondary copy-inquiry-btn" aria-live="polite" @click="copyInquiryTemplate">
          {{ copiedInquiry ? (isEn ? 'Copied Email Outline' : '已复制邮件模板') : (isEn ? 'Copy Inquiry Email Template' : '复制学术联系邮件模板') }}
        </button>
        <span class="contact-template-note">
          {{ isEn ? 'Structured academic outline (no private emails published — send via official faculty channels below).' : '结构化首信提纲（本站不公开私人邮箱，请通过下方高校官方教师主页渠道联系）。' }}
        </span>
      </div>
      <div class="channel-grid">
        <article v-for="person in confirmedPeople" :key="person.id" class="channel-card">
          <span class="channel-role">{{ person.groupRole }}</span>
          <h3>{{ person.name }} <small>{{ person.english }}</small></h3>
          <p class="channel-aff">{{ person.institution }} · {{ person.title }}</p>
          <p class="channel-field">{{ person.field }}</p>
          <div class="channel-links">
  <a
            :href="person.source_url"
            target="_blank"
            rel="noopener noreferrer"
            class="channel-link"
          >
            {{ t('peoplePage.officialHomepage') }} ↗
          </a>
  <a v-if="person.inspire_url" :href="person.inspire_url" target="_blank" rel="noopener noreferrer" class="channel-link">INSPIRE-HEP <span aria-hidden="true">↗</span></a>
  <a v-if="person.orcid" :href="`https://orcid.org/${person.orcid}`" target="_blank" rel="noopener noreferrer" class="channel-link">ORCID <span aria-hidden="true">↗</span></a>
</div>
        </article>
      </div>
    </section>

    <footer class="page-footer">
      <p>{{ t('joinPage.footerPolicy') }}</p>
      <router-link to="/" class="button secondary">{{ t('nav.backHomeShort') }}</router-link>
    </footer>
  </main>
</template>

<style scoped>
.join-page {
  width: min(1080px, calc(100% - 32px));
  margin: 0 auto;
  padding: 20px 0 84px;
  color: var(--text);
}

.breadcrumb {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 18px;
  font-size: 13px;
  color: var(--muted);
}

.breadcrumb a {
  color: var(--soft, var(--text));
  text-decoration: none;
}

.breadcrumb a:hover {
  color: var(--accent);
}

.page-hero {
  padding-bottom: 28px;
  border-bottom: 1px solid var(--line, rgba(41, 65, 93, 0.2));
  margin-bottom: 34px;
}

.eyebrow {
  margin: 0 0 8px;
  font-family: var(--font-mono, monospace);
  font-size: 11px;
  letter-spacing: 0.16em;
  color: var(--accent);
}

.page-hero h1 {
  margin: 0 0 12px;
  font-size: clamp(28px, 4vw, 40px);
  line-height: 1.2;
}

.hero-lead {
  max-width: 760px;
  margin: 0 0 20px;
  color: var(--soft, var(--muted));
  font-size: 15px;
  line-height: 1.75;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.24));
  transition: border-color 0.16s ease, transform 0.16s ease;
}

.button.primary {
  background: var(--accent);
  border-color: var(--accent);
  color: #ffffff;
}

.button.secondary {
  background: var(--surface);
  color: var(--text);
}

.button:hover {
  transform: translateY(-1px);
  border-color: var(--accent);
}

section {
  margin-bottom: 42px;
}

section h2 {
  margin: 0 0 12px;
  font-size: clamp(20px, 2.5vw, 26px);
}

.section-intro {
  margin: 0 0 18px;
  color: var(--muted);
  font-size: 14px;
  line-height: 1.7;
  max-width: 780px;
}

.tracks-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.track-card,
.channel-card {
  padding: 20px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.2));
  border-radius: 16px;
  background: var(--surface);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.track-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: var(--font-mono, monospace);
  font-size: 11px;
}

.track-code {
  color: var(--accent);
  font-weight: 700;
}

.track-tag,
.channel-role {
  color: var(--muted);
  letter-spacing: 0.08em;
  font-size: 11px;
  font-family: var(--font-mono, monospace);
}

.track-card h3,
.channel-card h3 {
  margin: 0;
  font-size: 17px;
  line-height: 1.35;
}

.channel-card h3 small {
  font-weight: 400;
  color: var(--muted);
  font-size: 13px;
}

.track-summary {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.65;
  color: var(--soft, var(--text));
}

.track-list {
  margin: 4px 0 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--muted);
}

.guide-links-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 14px;
}

.guide-link-card {
  padding: 18px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.2));
  border-radius: 14px;
  background: var(--surface);
  text-decoration: none;
  color: var(--text);
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: border-color 0.16s ease, transform 0.16s ease;
}

.guide-link-card:hover {
  border-color: var(--accent);
  transform: translateY(-2px);
}

.guide-meta {
  font-family: var(--font-mono, monospace);
  font-size: 12px;
  color: var(--accent);
}

.guide-link-card p {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: var(--muted);
}

.guide-cta {
  margin-top: auto;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--accent);
}

.channel-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 16px;
}

.channel-aff,
.channel-field {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.6;
  color: var(--muted);
}

.channel-link {
  margin-top: auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--accent);
  text-decoration: none;
}

.channel-link:hover {
  text-decoration: underline;
}

.page-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-top: 24px;
  border-top: 1px solid var(--line, rgba(41, 65, 93, 0.2));
  color: var(--muted);
  font-size: 13px;
}

.page-footer p {
  margin: 0;
  max-width: 680px;
  line-height: 1.65;
}

@media (max-width: 880px) {
  .tracks-grid {
    grid-template-columns: 1fr;
  }
}
.channel-links { display:flex; flex-wrap:wrap; gap:10px 16px; align-items:center; }
.contact-template-bar { display:flex; flex-wrap:wrap; align-items:center; gap:12px; margin:0 0 18px; }
.contact-template-note { color:var(--muted); font-size:12.5px; line-height:1.5; }
@media print {
  .breadcrumb, .hero-actions, .contact-template-bar, .page-footer { display:none !important; }
  .join-page { width:100%; max-width:none; padding:0; color:#111; background:#fff; }
  .track-card, .channel-card { break-inside:avoid; background:#fff; border-color:#ccc; }
}

.join-page button:focus-visible,
.join-page a:focus-visible {
  outline: 2px solid var(--accent, #254e7a);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .join-page *,
  .join-page *::before,
  .join-page *::after {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}

.join-faq-section {
  margin-top: 44px;
}

.join-faq-list {
  display: grid;
  gap: 10px;
  margin-top: 16px;
}

.join-faq-item {
  border: 1px solid var(--line, rgba(24, 34, 48, 0.14));
  border-radius: 12px;
  background: var(--surface, #fff);
  padding: 14px 18px;
}

.join-faq-item summary {
  cursor: pointer;
  font-weight: 600;
  font-size: 14.5px;
  line-height: 1.5;
  color: var(--text);
}

.join-faq-item p {
  margin: 10px 0 0;
  font-size: 13.5px;
  line-height: 1.75;
  color: var(--soft, var(--muted));
}
</style>