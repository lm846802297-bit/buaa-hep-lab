---
name: vibe-coding-lab-orbit
description: "维护 LabOrbit 的双后端 API、认证授权、数据库迁移、附件或邮件链路，或协调跨模块及并行改动时使用。改动单个页面或组件按项目 AGENTS.md 和设计规范处理。"
---

# LabOrbit 跨模块开发

根目录 [AGENTS.md](../../../AGENTS.md) 定义日常开发、验证和发布权限。先定位变化影响的运行模式，再打开对应的文档和代码。

| 当前任务 | 入口 |
| --- | --- |
| 双后端 API、登录、资源权限或邮件 | [双后端契约](references/backend-contracts.md) |
| SQLite、D1、附件存储、运行环境或发布 | [部署与数据约定](../../../docs/CLOUDFLARE_DEPLOYMENT.md) |
| 多会话或共享文件有交集 | [并行开发流程](../../../docs/PARALLEL_DEVELOPMENT_WORKFLOW.md) |
| 切换课题组或品牌 | [课题组适配](references/lab-adaptation.md) |
| 界面、品牌或组件 | [设计规范](../../../design.md) 和受影响的源码 |

先核对自建、托管和演示模式的行为。改动共享契约时，核对接口输入、身份、资源归属、返回值和错误状态，并覆盖实际使用的后端。验证范围和生产操作权限按 AGENTS.md。
