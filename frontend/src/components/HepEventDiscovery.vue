<script setup>
import { computed, ref } from 'vue'
import { shanghaiToday } from '../utils/schedule'
import { hepEvents, hepEventSources, hepEventRegions, hepEventTypes, hepEventFormats, hepDeadlineTypes, selectHepEvents } from '../content/hepEvents'

const region = ref('')
const type = ref('')
const format = ref('')
const search = ref('')
const expanded = ref(false)
const shownLimit = 6
const today = shanghaiToday()
const visible = computed(() => selectHepEvents(hepEvents, {
  today, region: region.value, type: type.value, format: format.value, search: search.value,
}))
const shown = computed(() => expanded.value ? visible.value : visible.value.slice(0, shownLimit))
</script>

<template>
  <section class="glass-card hep-discovery" aria-labelledby="hep-discovery-title">
    <header>
      <h2 id="hep-discovery-title">高能物理会议、讲座与学校</h2>
      <p class="muted">收录国内外公开活动，侧重粒子物理唯象、SUSY 和其他新物理，兼收北京小型研讨会与可线上参加的报告。这里是外部活动目录，不是组内排期，也不代表已经报名。</p>
    </header>
    <div class="discovery-filters">
      <label>地区
        <select v-model="region">
          <option value="">全部地区</option>
          <option value="beijing">北京</option>
          <option v-for="(label, key) in hepEventRegions" :key="key" :value="key">{{ label }}</option>
        </select>
      </label>
      <label>活动类型
        <select v-model="type">
          <option value="">全部类型</option>
          <option v-for="(label, key) in hepEventTypes" :key="key" :value="key">{{ label }}</option>
        </select>
      </label>
      <label>参加方式
        <select v-model="format">
          <option value="">不限方式</option>
          <option value="online">可线上参加</option>
        </select>
      </label>
      <label>关键词
        <input v-model="search" type="search" placeholder="例如 SUSY、暗物质、腾讯会议">
      </label>
    </div>
    <p class="discovery-count muted" role="status">{{ visible.length }} 场未来或正在举行的活动</p>
    <ul v-if="visible.length" id="hep-discovery-results" class="discovery-results">
      <li v-for="event in shown" :key="event.id">
        <h3><a :href="event.url" target="_blank" rel="noopener noreferrer">{{ event.name }}</a></h3>
        <p><time :datetime="event.start">{{ event.start }}</time><template v-if="event.end !== event.start"> 至 <time :datetime="event.end">{{ event.end }}</time></template> · {{ hepEventTypes[event.type] }}<template v-if="event.city"> · {{ event.city }}</template><template v-if="event.format"> · {{ hepEventFormats[event.format] }}</template></p>
        <p v-if="event.localStart || event.speaker || event.platform" class="muted">
          <template v-if="event.localStart"><time :datetime="`${event.start}T${event.localStart}`">{{ event.localStart }}</time>（{{ event.timeZone === 'Asia/Shanghai' ? '北京时间' : event.timeZone }}）</template><template v-if="event.speaker"> · {{ event.speaker }}</template><template v-if="event.platform"> · {{ event.platform }}</template>
        </p>
        <p class="muted">{{ event.topics.join(' · ') }}</p>
        <p v-if="event.deadlines?.length" class="discovery-deadlines">
          <a v-for="deadline in event.deadlines" :key="deadline.kind" :href="deadline.url" target="_blank" rel="noopener noreferrer">
            {{ hepDeadlineTypes[deadline.kind] }}截止：<time :datetime="deadline.date">{{ deadline.date }}</time>{{ deadline.date < today ? "（已过）" : "" }}
          </a>
        </p>
        <p v-else-if="event.type !== 'talk'" class="muted">截止日期：见主办方网站</p>
        <p v-if="event.fundingNote">{{ event.fundingNote }}</p>
        <p class="muted discovery-checked">来源核对：<time :datetime="event.checkedOn">{{ event.checkedOn }}</time></p>
      </li>
    </ul>
    <p v-else>没有符合筛选条件的活动。可清空筛选，或查看下方主办方入口。</p>
    <button v-if="visible.length > shownLimit" class="button small ghost" type="button" :aria-expanded="expanded" aria-controls="hep-discovery-results" @click="expanded = !expanded">
      {{ expanded ? "收起列表" : "显示全部活动" }}
    </button>
    <details class="source-links">
      <summary>主办方活动日历、讲座与学校公告</summary>
      <ul>
        <li v-for="source in hepEventSources" :key="source.url">
          <a :href="source.url" target="_blank" rel="noopener noreferrer">{{ source.label }}</a>
        </li>
      </ul>
      <p class="muted">未公布或未核实截止日的活动以官网为准。日期按主办方当地日期列出，请留意具体截止时区。</p>
    </details>
  </section>
</template>

<style scoped>
.hep-discovery { padding: clamp(14px, 3vw, 24px); margin-bottom: 18px; }
.hep-discovery h2 { margin: 0 0 6px; font-size: 1.2rem; }
.hep-discovery p { margin: 4px 0; }
.discovery-filters { display: flex; flex-wrap: wrap; align-items: end; gap: 10px 16px; margin-top: 16px; }
.discovery-filters label { display: grid; gap: 4px; font-size: .875rem; }
.discovery-filters select, .discovery-filters input { width: 100%; }
.discovery-filters label:last-child { flex: 1 1 200px; }
p.discovery-count { margin: 14px 0 6px; }
.discovery-results { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 275px), 1fr)); gap: 10px 14px; }
.discovery-results li { border: 1px solid var(--line); border-radius: 10px; padding: 12px; overflow-wrap: anywhere; }
.discovery-results h3 { font-size: .975rem; margin: 0 0 6px; }
.discovery-results p { font-size: .875rem; }
.discovery-results .discovery-checked { font-size: .78rem; }
.discovery-deadlines { display: flex; flex-wrap: wrap; gap: 5px 12px; }
.hep-discovery a { text-decoration: underline; text-underline-offset: 3px; }
.hep-discovery button { margin-top: 10px; }
.source-links { margin-top: 14px; }
.source-links summary { cursor: pointer; }
.source-links ul { margin: 8px 0; }
</style>
