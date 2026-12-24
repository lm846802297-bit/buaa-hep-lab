import { describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import PublicHomeView from './PublicHomeView.vue'
import { lab, advisorProfile, collaborators, publications, featuredPublications, directions, publicResources } from '../content/lab'
import { publicBrandIdentity } from '../content/brandIdentity'

describe('Public academic website', () => {
  it('renders research and verified papers without a session or backend', async () => {
    const app = createSSRApp(PublicHomeView)
    app.component('router-link', { props: ['to'], setup: (props, { slots }) => () => h('a', { href: props.to }, slots.default?.()) })
    const html = await renderToString(app)
    expect(html).toContain('科研导航')
    expect(html).toContain('高能粒子物理唯象学')
    expect(html).toContain(publicBrandIdentity.name)
    expect(html).toContain(publicBrandIdentity.fractionMark)
    expect(html).toContain(publicBrandIdentity.academicFocus)
    expect(html.toLowerCase()).toContain(publicBrandIdentity.englishDescriptor.toLowerCase())
    expect(html).toContain('暂定名称')
    // Keep exactly one collaboration entry in the header navigation,
    // styled prominently rather than duplicated as a second CTA.
    expect(html.match(/class="worldline-hub-link"/g)).toHaveLength(1)
    expect(html).toContain('href="/hub"')
    expect(html).not.toContain('header-hub-cta')
    expect(html).toContain('组内协作')
    // The reference composition is implemented as a responsive blueprint hero,
    // while all existing public content sections remain on the page.
    expect(html).toContain('class="worldline-blueprint-layer"')
    expect(html).toContain('id="worldline-hero-title"')
    expect(html).toContain('Particle Physics')
    expect(html).not.toContain('class="worldline-detector-photo"')
    expect(html.match(/<img\b[^>]*class="worldline-blueprint-art"[^>]*>/g)).toHaveLength(1)
    expect(html).toMatch(/class="worldline-blueprint-art"[^>]*src="\/images\/particle-accelerator-blueprint-original\.png"[^>]*alt=""/)
    expect(html).toMatch(/class="worldline-blueprint-art"[^>]*width="1672" height="941"/)
    expect(html).not.toContain('About Our Group')
    expect(html).toContain('class="worldline-home visual-blueprint"')
    expect(html).not.toContain('class="public-header"')
    expect(html).toContain('Scientific Atelier · 粒子加速器蓝图概念插画')
    expect(html).toContain('课题组提供的视觉参考图 · 非实验数据')
    expect(html).not.toContain('worldline-track-overlay')
    // Only the blueprint composition ships. The former "ATLAS 实景" and "碰撞事件"
    // modes referenced Wikimedia files that never resolved for visitors, leaving an
    // empty hero box, so the switcher is intentionally absent now.
    expect(html).not.toContain('首页右侧主视觉模式')
    expect(html).not.toContain('ATLAS 实景')
    expect(html).not.toContain('碰撞事件')
    expect(html).not.toContain('class="detector-photo"')
    expect(html).not.toContain('photo by zipckr (Flickr)')
    expect(html).not.toContain('https://creativecommons.org/licenses/by/2.0/')
    expect(html).toContain('并非真实实验事件显示图')
    expect(html).not.toContain('aria-label="切换官网风格"')
    expect(html).toContain('BibTeX')
    expect(html).toContain('aria-label="导师：王小平"')
    expect(html).toContain('aria-label="学术指导：刘佳"')
    expect(html).not.toContain('合作成员')
    expect(html).toContain('副教授 · 博士生导师')
    expect(html).toContain(advisorProfile.intro)
    for (const topic of advisorProfile.topics) expect(html).toContain(topic)
    expect(html).toContain('刘佳')
    expect(html).toContain('北京大学物理学院')
    expect(html).toContain('长聘副教授')
    expect(html).toContain('Jia Liu')
    for (const person of collaborators) {
      expect(html).toContain(person.intro)
      for (const topic of person.topics) expect(html).toContain(topic)
      for (const highlight of person.highlights) expect(html).toContain(highlight)
    }
    expect(html).toContain('https://faculty.pku.edu.cn/liujia/zh_CN/index.htm')
    expect(featuredPublications).toHaveLength(29)
    for (const paper of featuredPublications.slice(0, 6)) expect(html).toContain(`https://arxiv.org/abs/${paper.id}`)
    expect(html).toContain('paper-expand-toggle')
    expect(html).toContain(`(${publications.length})`)
    expect(html).toContain('id="physics-resources"')
    for (const resource of publicResources) {
      expect(html).toContain(resource.url)
      expect(html).toContain(resource.description)
    }
    // Static rendering includes the full, script-free descriptions of every direction.
    for (const direction of directions) {
      for (const key of ['question', 'methods', 'probes']) expect(html).toContain(direction[key])
    }
    expect(html).not.toContain('演示管理员')
    expect(html).not.toContain('邮箱')
    expect(html).not.toContain('办公地点')
  })
  it('makes all five detailed research guides easy to discover from the public homepage', async () => {
    const app = createSSRApp(PublicHomeView)
    app.component('router-link', { props: ['to'], setup: (props, { slots }) => () => h('a', { href: props.to }, slots.default?.()) })
    const html = await renderToString(app)
    expect(html).toContain('href="#research-guides"')
    expect(html).toContain('id="research-guides"')
    expect(html).toContain('专题导读')
    expect(html).toContain('topic-guide-entry')
    expect(html).toContain('进入暗物质与暗扇区专题导读')
    expect(html).toContain('打开专题导读')
    for (const direction of directions) {
      expect(html).toContain('href="/research/' + direction.id + '"')
      expect(html).toContain(direction.title)
    }
  })
  it('renders a bilingual research-to-publications link and a focusable destination before hydration', async () => {
    const app = createSSRApp(PublicHomeView)
    app.component('router-link', { props: ['to'], setup: (props, { slots }) => () => h('a', { href: props.to }, slots.default?.()) })
    const html = await renderToString(app)
    expect(html).toMatch(/<a href="#publications" class="button secondary related-papers"[^>]*>本方向代表论文 · <span lang="en"[^>]*>Selected papers<\/span><\/a>/)
    expect(html).toMatch(/<section id="publications" tabindex="-1" aria-labelledby="publications-title"/)
    expect(html).toMatch(/<h2 id="publications-title"[^>]*>以研究回应问题。<\/h2>/)
  })
  it('keeps the public content profile limited to approved academic fields', () => {
    expect(Object.keys(lab).sort()).toEqual(['name', 'provisional', 'shortName', 'institution', 'field', 'english', 'advisor', 'source', 'intro'].sort())
    expect(lab.provisional).toBe(true)
    expect(JSON.stringify(lab)).not.toMatch(/[\w.-]+@[\w.-]+/)
    expect(Object.keys(advisorProfile).sort()).toEqual(['name', 'groupRole', 'english', 'institution', 'title', 'field', 'topics', 'intro', 'source', 'orcid', 'inspire_url'].sort())
    expect(JSON.stringify(advisorProfile)).not.toMatch(/邮箱|电话|办公|履历|照片|[\w.-]+@[\w.-]+/)
    for (const person of collaborators) {
      expect(Object.keys(person).sort()).toEqual(['name', 'english', 'groupRole', 'institution', 'title', 'field', 'intro', 'highlights', 'topics', 'source', 'orcid', 'inspire_url'].sort())
      expect(JSON.stringify(person)).not.toMatch(/邮箱|电话|办公|履历|照片|[\w.-]+@[\w.-]+/)
    }
    expect(publications.every(p => /^\d{4}\.\d{4,5}$/.test(p.id))).toBe(true)
    expect(new Set(publications.map(p => p.id)).size).toBe(publications.length)
    for (const direction of directions) {
      expect(direction.references.length).toBeGreaterThanOrEqual(2)
      expect(direction.references.length).toBeLessThanOrEqual(4)
      for (const id of direction.references) expect(publications.find(p => p.id === id)?.categories).toContain(direction.id)
    }
    expect(publicResources).toHaveLength(9)
    expect(new Set(publicResources.map(resource => resource.url)).size).toBe(publicResources.length)
    for (const resource of publicResources) {
      expect(Object.keys(resource).sort()).toEqual(['id', 'name', 'category', 'url', 'description'].sort())
      expect(new URL(resource.url).protocol).toBe('https:')
      expect(JSON.stringify(resource)).not.toMatch(/邮箱|电话|办公|[\w.-]+@[\w.-]+\.[A-Za-z]{2,}/)
    }
  })
})
