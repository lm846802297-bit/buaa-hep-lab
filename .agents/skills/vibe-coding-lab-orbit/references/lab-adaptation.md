
# LabOrbit 课题组适配

- 修改站点名称、依托单位和元数据前，对照 [HTML 入口](../../../../frontend/index.html) 与 [站点配置](../../../../frontend/src/composables/useSiteConfig.js)。分别核对公开入口和登录后的展示。
- 品牌视觉遵循 [设计规范](../../../../design.md)。核对 [应用外壳](../../../../frontend/src/App.vue)、[静态资产](../../../../frontend/public) 和浏览器图标的实际引用。
- 改学科与样例来源时，从 [演示数据](../../../../frontend/src/mock/demoData.js) 和当前自建后端种子确定影响范围。邮件域名配置按当前 [邮箱入口](../../../../frontend/src/views/MailboxView.vue) 与双后端契约核对。
