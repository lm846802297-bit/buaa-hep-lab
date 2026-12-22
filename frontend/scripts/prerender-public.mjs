import { createServer } from 'vite'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

// Render only explicit public-content allowlists. This script must never access API, D1 or member-only records.
const outputDir = process.argv[2] || 'dist'
const publicOrigin = 'https://buaa-hep-hub.pages.dev'
const isDemo = process.env.VITE_DEMO_MODE === 'true'
const base = process.env.GITHUB_PAGES === 'true'
  ? `/${process.env.GITHUB_REPOSITORY?.split('/')[1] || 'lab-orbit'}/`
  : '/'
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true } })

function escapeHtml(value = '') {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function routeUrl(path) {
  return `${publicOrigin}${path === '/' ? '/' : path}`
}

function routeCss(manifest, key) {
  return (manifest[key]?.css || []).map(file => `<link rel="stylesheet" href="${base}${file}">`).join('\n')
}

function breadcrumbJsonLd(crumbs = []) {
  if (!crumbs.length) return ''
  const item = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: crumb.url,
    })),
  }
  return `<script type="application/ld+json">${JSON.stringify(item).replace(/</g, '\\u003c')}</script>`
}

function routeJsonLd(kind, url, title, description, data = {}, crumbs = []) {
  const item = {
    '@context': 'https://schema.org',
    '@type': kind,
    name: title,
    url,
    description,
    ...data,
  }
  const primary = `<script type="application/ld+json">${JSON.stringify(item).replace(/</g, '\\u003c')}</script>`
  const bc = breadcrumbJsonLd(crumbs)
  return bc ? `${primary}\n${bc}` : primary
}

function withMetadata(template, { title, description, url, css, jsonld = '' }) {
  let html = template
    .replace('<div id="app"></div>', '<div id="app">__PUBLIC_SSR_CONTENT__</div>')
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/>/, `<meta name="description" content="${escapeHtml(description)}" />`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/>/, `<link rel="canonical" href="${escapeHtml(url)}" />`)
    .replace(/<link rel="alternate" hreflang="zh-CN" href="[^"]*"\s*\/>/, `<link rel="alternate" hreflang="zh-CN" href="${escapeHtml(url)}" />`)
    .replace(/<link rel="alternate" hreflang="en" href="[^"]*"\s*\/>/, `<link rel="alternate" hreflang="en" href="${escapeHtml(url)}?lang=en" />`)
    .replace(/<link rel="alternate" hreflang="x-default" href="[^"]*"\s*\/>/, `<link rel="alternate" hreflang="x-default" href="${escapeHtml(url)}" />`)
    .replace(/<meta name="robots" content="[^"]*"\s*\/>/, `<meta name="robots" content="${isDemo ? 'noindex,nofollow' : 'index,follow'}" />`)
    .replace(/<meta property="og:url" content="[^"]*"\s*\/>/, `<meta property="og:url" content="${escapeHtml(url)}" />`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/>/, `<meta property="og:title" content="${escapeHtml(title)}" />`)
    .replace(/<meta property="og:description" content="[^"]*"\s*\/>/, `<meta property="og:description" content="${escapeHtml(description)}" />`)
    .replace(/<meta name="twitter:title" content="[^"]*"\s*\/>/, `<meta name="twitter:title" content="${escapeHtml(title)}" />`)
    .replace(/<meta name="twitter:description" content="[^"]*"\s*\/>/, `<meta name="twitter:description" content="${escapeHtml(description)}" />`)
    .replace('</head>', `${css}\n${jsonld}\n</head>`)
  return html
}

async function renderPublicRoute(template, manifest, Component, props, meta, cssKey) {
  const app = createSSRApp(Component, props || {})
  app.component('router-link', {
    props: ['to'],
    setup: (linkProps, { slots }) => () => {
      let target = ''
      if (typeof linkProps.to === 'string') {
        target = linkProps.to
      } else if (linkProps.to && typeof linkProps.to === 'object') {
        const path = linkProps.to.path || '/'
        const params = linkProps.to.query ? new URLSearchParams(linkProps.to.query).toString() : ''
        const hash = linkProps.to.hash || ''
        target = `${path}${params ? `?${params}` : ''}${hash}`
      }
      return h('a', { href: `${base.replace(/\/$/, '')}${target}` }, slots.default?.())
    },
  })
  const pageContent = await renderToString(app)
  // The runtime App shell is not rendered here. Unlike the other static
  // pages, the homepage view relies on the shell for its main landmark.
  const content = meta.path === '/'
    ? `<a href="#research" class="skip-link">跳到研究内容</a><main id="main-content" class="public-workspace">${pageContent}</main>`
    : pageContent
  let html = withMetadata(template, {
    ...meta,
    css: routeCss(manifest, cssKey),
    jsonld: meta.jsonld || '',
  })
  html = html.replace('__PUBLIC_SSR_CONTENT__', content)
  const outputPath = meta.path === '/'
    ? join(outputDir, 'index.html')
    : join(outputDir, meta.path.replace(/^\//, ''), 'index.html')
  await mkdir(dirname(outputPath), { recursive: true })
  await writeFile(outputPath, html)
  return outputPath
}

try {
  const { default: PublicHome } = await server.ssrLoadModule('/src/views/PublicHomeView.vue')
  const { default: ResearchTopic } = await server.ssrLoadModule('/src/views/ResearchTopicView.vue')
  const { default: PublicationsView } = await server.ssrLoadModule('/src/views/PublicationsView.vue')
  const { default: PeopleView } = await server.ssrLoadModule('/src/views/PeopleView.vue')
  const { default: EventsView } = await server.ssrLoadModule('/src/views/EventsView.vue')
  const { default: ToolsView } = await server.ssrLoadModule('/src/views/ToolsView.vue')
  const { default: ResearchProjectGuideView } = await server.ssrLoadModule('/src/views/ResearchProjectGuideView.vue')
  const { default: JoinUsView } = await server.ssrLoadModule('/src/views/JoinUsView.vue')
  const { lab, publications, featuredPublications, directions, publicPeople, publicEvents, publicContentIndexCheckedAt } = await server.ssrLoadModule('/src/content/lab.js')
  const { hepEvents } = await server.ssrLoadModule('/src/content/hepEvents.js')
  const { publicBrandIdentity } = await server.ssrLoadModule('/src/content/brandIdentity.js')
  const { publicationBibtex, publicationCslJson } = await server.ssrLoadModule('/src/utils/publications.js')
  const template = await readFile(`${outputDir}/index.html`, 'utf8')
  const manifest = JSON.parse(await readFile(`${outputDir}/.vite/manifest.json`, 'utf8'))

  const homeTitle = `${publicBrandIdentity.name} | ${publicBrandIdentity.academicFocus}`
  const homeDescription = '引力之外：高能理论与粒子唯象研究。北京航空航天大学粒子物理研究组（暂定名称）关注暗物质、中微子、希格斯物理与标准模型之外的新物理，并提供经确认的代表论文与公开科研资源。'
  const homeJsonLd = `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [
    { '@type': 'ResearchOrganization', '@id': `${publicOrigin}/#group`, name: `${lab.name}${lab.provisional ? '（暂定名称）' : ''}`, url: `${publicOrigin}/`, description: lab.intro, parentOrganization: { '@type': 'CollegeOrUniversity', name: lab.institution } },
    { '@type': 'CollectionPage', url: `${publicOrigin}/`, name: '研究方向与代表论文', mainEntity: { '@type': 'ItemList', itemListElement: featuredPublications.map((paper, index) => ({ '@type': 'ListItem', position: index + 1, item: { '@type': 'ScholarlyArticle', name: paper.title, url: paper.source_url, identifier: `arXiv:${paper.id}`, author: paper.authors.map(name => ({ '@type': 'Person', name })), ...(paper.doi ? { sameAs: `https://doi.org/${paper.doi}` } : {}) } })) } },
  ] }).replace(/</g, '\\u003c')}</script>`
  await renderPublicRoute(template, manifest, PublicHome, {}, {
    path: '/',
    title: homeTitle,
    description: homeDescription,
    url: routeUrl('/'),
    jsonld: homeJsonLd,
  }, 'src/views/PublicHomeView.vue')

  for (const topic of directions) {
    const path = `/research/${topic.id}`
    const title = `${topic.title} | ${publicBrandIdentity.name}`
    const description = `${topic.question} ${topic.detail}`
    const jsonld = routeJsonLd('Article', routeUrl(path), title, description, {
      about: topic.tags.map(name => ({ '@type': 'Thing', name })),
      citation: topic.references.map(id => publications.find(paper => paper.id === id)?.source_url).filter(Boolean),
    }, [
      { name: publicBrandIdentity.name, url: routeUrl('/') },
      { name: '研究方向', url: `${routeUrl('/')}#research` },
      { name: topic.title, url: routeUrl(path) },
    ])
    await renderPublicRoute(template, manifest, ResearchTopic, { topic: topic.id }, {
      path, title, description, url: routeUrl(path), jsonld,
    }, 'src/views/ResearchTopicView.vue')
  }

  const publicationsPath = '/publications'
  await renderPublicRoute(template, manifest, PublicationsView, {}, {
    path: publicationsPath,
    title: `代表论文与成果库 | ${publicBrandIdentity.name}`,
    description: '完整收录课题组王小平导师与刘佳学术指导经 arXiv 与 INSPIRE-HEP 核验的全部 108 篇研究论文与预印本（2008–2026），支持按成员、方向、年份与关键词检索并导出 BibTeX / RIS / CSV。',
    url: routeUrl(publicationsPath),
    jsonld: routeJsonLd('CollectionPage', routeUrl(publicationsPath), `代表论文与成果库 | ${publicBrandIdentity.name}`, '经课题组核验的公开代表论文与预印本目录。', {
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: publications.map((paper, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': 'ScholarlyArticle',
            name: paper.title,
            url: paper.source_url,
            identifier: `arXiv:${paper.id}`,
            author: paper.authors.map(name => ({ '@type': 'Person', name })),
            ...(paper.doi ? { sameAs: `https://doi.org/${paper.doi}` } : {}),
          },
        })),
      },
    }, [
      { name: publicBrandIdentity.name, url: routeUrl('/') },
      { name: '代表论文与成果库', url: routeUrl(publicationsPath) },
    ]),
  }, 'src/views/PublicationsView.vue')

  const peoplePath = '/people'
  await renderPublicRoute(template, manifest, PeopleView, {}, {
    path: peoplePath,
    title: `团队与学术指导 | ${publicBrandIdentity.name}`,
    description: '仅展示已确认可公开的学术人员资料与官方个人主页；本页面不是完整人员名册。',
    url: routeUrl(peoplePath),
    jsonld: routeJsonLd('CollectionPage', routeUrl(peoplePath), `团队与学术指导 | ${publicBrandIdentity.name}`, '已确认公开的学术人员资料。', {
      mainEntity: publicPeople.filter(person => person.visibility === 'public').map(person => ({
        '@type': 'Person',
        name: person.name,
        alternateName: person.english,
        url: person.source_url,
        affiliation: person.institution,
        sameAs: [person.inspire_url, person.orcid ? `https://orcid.org/${person.orcid}` : null].filter(Boolean),
      })),
    }, [
      { name: publicBrandIdentity.name, url: routeUrl('/') },
      { name: '团队与学术指导', url: routeUrl(peoplePath) },
    ]),
  }, 'src/views/PeopleView.vue')

  const eventsPath = '/events'
  await renderPublicRoute(template, manifest, EventsView, {}, {
    path: eventsPath,
    title: `公开学术活动 | ${publicBrandIdentity.name}`,
    description: '经过确认的公开报告、研讨会与会议。内部组会排期与会议链接不会自动公开。',
    url: routeUrl(eventsPath),
    jsonld: routeJsonLd('CollectionPage', routeUrl(eventsPath), `公开学术活动 | ${publicBrandIdentity.name}`, '经过确认的公开报告、研讨会与会议。', {
      mainEntity: [
        ...publicEvents.filter(event => event.visibility === 'public').map(event => ({ '@type': 'Event', name: event.title, startDate: event.start_at, endDate: event.end_at, url: event.source_url })),
        ...hepEvents.map(ev => ({
          '@type': 'Event',
          name: ev.name,
          startDate: ev.start,
          ...(ev.end ? { endDate: ev.end } : {}),
          ...(ev.city ? { location: { '@type': 'Place', name: ev.city } } : {}),
          url: ev.url,
        })),
      ],
    }, [
      { name: publicBrandIdentity.name, url: routeUrl('/') },
      { name: '公开学术活动', url: routeUrl(eventsPath) },
    ]),
  }, 'src/views/EventsView.vue')

  const toolsPath = '/tools'
  await renderPublicRoute(template, manifest, ToolsView, {}, {
    path: toolsPath,
    title: `工具与可复现研究清单 | ${publicBrandIdentity.name}`,
    description: '高能粒子物理唯象研究常用的公开数据库、计算框架与 8 项科研计算可复现检查清单。',
    url: routeUrl(toolsPath),
    jsonld: routeJsonLd('CollectionPage', routeUrl(toolsPath), `工具与可复现研究清单 | ${publicBrandIdentity.name}`, '公开高能物理计算工具、离线物理计算器与可复现研究清单。', {
      mainEntity: {
        '@type': 'WebApplication',
        name: 'BUAA HEP Offline Phenomenology Calculators',
        applicationCategory: 'ScienceApplication',
        operatingSystem: 'Any (Browser Offline)',
        url: `${routeUrl(toolsPath)}#hep-calculator`,
        featureList: [
          'HEP Natural Units & LLP Decay Length Converter (CODATA/PDG)',
          'Two-Body Decay Kinematics & Elastic/Inelastic Dark Matter Nuclear Recoil Calculator (Xe/Ar/Ge/Si)',
          'First-Order Phase Transition Gravitational Wave Peak Frequency Estimator (Caprini et al.)',
          'Collider Event Yield & Asimov Significance Calculator (Cowan-Cranmer-Gross-Vitells)',
          'CEvNS Nuclear Recoil & Light Vector Z-prime Mediator Calculator (Helm Form Factor)',
          'Axion & Ultralight Dark Matter Coherence and Sikivie Haloscope Power Calculator',
          'arXiv Identifier Parser & BibTeX Stub Generator',
        ],
      },
    }, [
      { name: publicBrandIdentity.name, url: routeUrl('/') },
      { name: '工具与可复现研究清单', url: routeUrl(toolsPath) },
    ]),
  }, 'src/views/ToolsView.vue')

  const guidePath = '/guide'
  await renderPublicRoute(template, manifest, ResearchProjectGuideView, {}, {
    path: guidePath,
    title: `科研项目研究导航教学 | ${publicBrandIdentity.name}`,
    description: '面向访客与研究生的端到端高能粒子物理唯象科研导航：暗物质探测、对撞机 LLP、一阶相变引力波、中微子 CEνNS 与轴子/超轻暗物质五条 6 阶段实战路线及离线计算沙盒。',
    url: routeUrl(guidePath),
    jsonld: routeJsonLd('WebPage', routeUrl(guidePath), `科研项目研究导航教学 | ${publicBrandIdentity.name}`, '高能粒子物理唯象科研项目端到端导航教学与离线计算沙盒。', {
      mainEntity: {
        '@type': 'HowTo',
        name: 'Complete an End-to-End HEP Phenomenology Research Project',
        description: 'Six-stage guided phenomenology workflows covering dark matter direct detection, collider long-lived particles, cosmological phase-transition gravitational waves, neutrino CEvNS/NSI, and axion/ultralight dark matter precision searches.',
        step: [
          { '@type': 'HowToStep', position: 1, name: 'Problem Scoping & Physics Hypothesis' },
          { '@type': 'HowToStep', position: 2, name: 'Literature Survey & Experimental Baseline Audit' },
          { '@type': 'HowToStep', position: 3, name: 'Model Construction & Consistency Checks' },
          { '@type': 'HowToStep', position: 4, name: 'Offline Numerical Benchmark & Sandbox Verification' },
          { '@type': 'HowToStep', position: 5, name: 'Uncertainty Budget & Reproducibility Audit' },
          { '@type': 'HowToStep', position: 6, name: 'Synthesis, Publication Figures & Archival Deliverable' },
        ],
      },
    }, [
      { name: publicBrandIdentity.name, url: routeUrl('/') },
      { name: '科研项目研究导航教学', url: routeUrl(guidePath) },
    ]),
  }, 'src/views/ResearchProjectGuideView.vue')

  const joinPath = '/join'
  await renderPublicRoute(template, manifest, JoinUsView, {}, {
    path: joinPath,
    title: `加入我们与学术交流 | ${publicBrandIdentity.name}`,
    description: '面向本科生科研训练、硕博申请及访问交流的阅读路线、专题导读入口与高校官方教师主页渠道。',
    url: routeUrl(joinPath),
    jsonld: routeJsonLd('WebPage', routeUrl(joinPath), `加入我们与学术交流 | ${publicBrandIdentity.name}`, '高能粒子物理研究组学术准备路线与官方联系渠道。', {}, [
      { name: publicBrandIdentity.name, url: routeUrl('/') },
      { name: '加入我们与学术交流', url: routeUrl(joinPath) },
    ]),
  }, 'src/views/JoinUsView.vue')

  if (!isDemo) {
    const publicPaths = ['/', '/publications', ...directions.map(topic => `/research/${topic.id}`), '/people', '/events', '/tools', '/guide', '/join']
    const lastmod = publicContentIndexCheckedAt ? `\n    <lastmod>${escapeHtml(publicContentIndexCheckedAt)}</lastmod>` : ''
    const urls = publicPaths.map(path => `  <url>\n    <loc>${routeUrl(path)}</loc>${lastmod}\n  </url>`).join('\n')
    await writeFile(join(outputDir, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`)
    await writeFile(join(outputDir, 'publications.bib'), `${publicationBibtex(publications)}\n`)
    await writeFile(join(outputDir, 'publications.csl.json'), publicationCslJson(publications))
  }

  console.log(`Prerendered homepage, publications archive, ${directions.length} research topics, people, events, tools, guide, and join pages without API or database access.`)
} finally {
  await server.close()
}
