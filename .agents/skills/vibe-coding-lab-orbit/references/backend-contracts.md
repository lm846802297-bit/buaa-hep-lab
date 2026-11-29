
# LabOrbit 双后端契约

| 层 | 从这里定位 |
| --- | --- |
| FastAPI 自建后端 | [backend/routers](../../../../backend/routers) |
| Pages Functions 托管后端 | [frontend/functions/api](../../../../frontend/functions/api) |
| 前端请求与会话处理 | [frontend/src/api/client.js](../../../../frontend/src/api/client.js) |
| 演示请求与样例数据 | [frontend/src/mock](../../../../frontend/src/mock) |
| D1 schema | [scripts/schema_d1.sql](../../../../scripts/schema_d1.sql) |
| 隔离验证和部署权限 | [部署文档](../../../../docs/CLOUDFLARE_DEPLOYMENT.md) |

1. 对照两个后端的路由、方法、数据形状、错误与状态码。再核对客户端和演示数据入口是否依赖同一契约。
2. 鉴权或资源变更检查匿名、有效身份、过期会话和跨账号场景。从服务端校验资源归属。文件、邮箱或外部网络改动复用相应权限验证。
3. 修改 schema 时分别核对自建 SQLite 与 D1 的定义、旧数据兼容性和恢复方法。按部署文档在隔离环境验证。
4. 根据当前配置确认附件使用 D1 或已绑定的对象存储。验证部署文档列出的大小、授权及部分写入失败场景。
