// Fictional sandbox member profiles used by isDemo.js and demoData.js.
// Kept separate from demoData.js so public entry routes do not pull lab.js into the root bundle.
export const DEMO_MEMBERS = [
  { id: 1, name: '李华（演示管理员）', real_name: '李华', email: 'admin@example.invalid', role: 'admin', identity: 'teacher', bio: '演示管理员账号。', can_manage_seminars: true, is_tutorial_completed: true, tutorial_completed: true, created_at: '2026-01-10T08:00:00Z' },
  { id: 2, name: '陈晨（演示组员）', real_name: '陈晨', email: 'member@example.invalid', role: 'member', identity: 'student', bio: '演示账号：暗物质与长寿命粒子。', can_manage_seminars: true, is_tutorial_completed: true, tutorial_completed: true, created_at: '2026-03-01T09:00:00Z' },
  { id: 3, name: '示例研究员', real_name: '示例研究员', email: 'researcher@example.invalid', role: 'member', identity: 'postdoc', bio: '演示账号：中微子新相互作用。', can_manage_seminars: true, is_tutorial_completed: true, tutorial_completed: true, created_at: '2026-02-15T10:00:00Z' },
  { id: 4, name: '示例学生', real_name: '示例学生', email: 'student@example.invalid', role: 'member', identity: 'student', bio: '演示账号：对撞机与暗物质唯象学。', can_manage_seminars: false, is_tutorial_completed: true, tutorial_completed: true, created_at: '2026-05-20T14:30:00Z' },
]
