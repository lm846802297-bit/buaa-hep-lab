<script setup>
import AppIcon from './AppIcon.vue'

const emit = defineEmits(['open-hep-drawer'])
</script>

<template>
  <section
    class="glass-card home-frontier-section liquid-glass-card"
    aria-label="前沿学习讲义与实战研究快览"
  >
    <div class="home-conf-heading">
      <div class="heading-left">
        <AppIcon name="sparkle" :size="18" />
        <span>前沿讲义与物理计算快览</span>
      </div>
      <router-link to="/learning" class="conf-top-link" title="进入全部 7 篇学习与计算讲义">
        <span>全部 7 篇专题</span>
        <AppIcon name="right" :size="15" />
      </router-link>
    </div>

    <div class="frontier-quick-grid">
      <router-link to="/learning" class="frontier-mini-card">
        <span class="frontier-tag">06 / 暗物质唯象</span>
        <strong>热退耦冻出与直接探测反冲</strong>
        <small>Lee-Weinberg 截断、Helm 形状因子与 v_min(E_R)</small>
      </router-link>
      <router-link to="/learning" class="frontier-mini-card">
        <span class="frontier-tag">07 / 早期宇宙</span>
        <strong>一阶相变与随机引力波谱</strong>
        <small>热有效势、欧氏作用量 S₃/T 与 Caprini 峰频映射</small>
      </router-link>
      <router-link to="/guide" class="frontier-mini-card">
        <span class="frontier-tag">实战教学 · 6 阶段</span>
        <strong>科研项目研究导航</strong>
        <small>暗物质 / LLP / 引力波 3 条端到端路线与离线验证</small>
      </router-link>
    </div>

    <div class="frontier-drawer-bar">
      <span class="frontier-bar-label">一键拉起 5 标签物理计算与实时绘图抽屉：</span>
      <div class="frontier-bar-actions">
        <button type="button" class="frontier-chip-btn" @click="emit('open-hep-drawer', 'kinematics')">暗物质反冲曲线</button>
        <button type="button" class="frontier-chip-btn" @click="emit('open-hep-drawer', 'gw')">相变引力波频谱</button>
        <button type="button" class="frontier-chip-btn" @click="emit('open-hep-drawer', 'collider')">对撞机 Z_A 曲线</button>
        <button type="button" class="frontier-chip-btn" @click="emit('open-hep-drawer', 'units')">自然单位换算</button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.home-frontier-section {
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.home-conf-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.heading-left {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
}
.conf-top-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: inherit;
  opacity: 0.78;
  text-decoration: none;
  transition: opacity 0.15s ease;
}
.conf-top-link:hover {
  opacity: 1;
}
.frontier-quick-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.frontier-mini-card {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.04);
  color: inherit;
  text-decoration: none;
  transition: transform 0.16s ease, border-color 0.16s ease, background 0.16s ease;
}
.frontier-mini-card:hover {
  transform: translateY(-2px);
  border-color: rgba(147, 197, 253, 0.55);
  background: rgba(255, 255, 255, 0.08);
}
.frontier-tag {
  font-size: 11px;
  letter-spacing: 0.06em;
  opacity: 0.78;
}
.frontier-mini-card strong {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.4;
}
.frontier-mini-card small {
  font-size: 12px;
  line-height: 1.5;
  opacity: 0.78;
}
.frontier-drawer-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 10px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}
.frontier-bar-label {
  font-size: 12px;
  opacity: 0.82;
}
.frontier-bar-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.frontier-chip-btn {
  padding: 6px 11px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.06);
  color: inherit;
  font-size: 12px;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}
.frontier-chip-btn:hover {
  background: rgba(255, 255, 255, 0.14);
  border-color: rgba(147, 197, 253, 0.65);
}
@media (max-width: 900px) {
  .frontier-quick-grid {
    grid-template-columns: 1fr;
  }
}
</style>
