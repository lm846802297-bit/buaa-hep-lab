/**
 * 演示模式本地持久化种子写入器（Wave 59 按需懒加载）
 */
export function seedDemoStorageWithData(STORAGE_KEYS, demoData, force = false) {
  if (typeof localStorage === 'undefined' || !STORAGE_KEYS || !demoData) return
  try {
    const isCurrentVersion = localStorage.getItem(STORAGE_KEYS.VERSION) === 'buaa-hep-1'
    if (!isCurrentVersion || force) {
      localStorage.setItem(STORAGE_KEYS.VERSION, 'buaa-hep-1')
      localStorage.setItem(STORAGE_KEYS.SEMINARS, JSON.stringify(demoData.DEMO_SEMINARS))
      localStorage.setItem(STORAGE_KEYS.PAPERS, JSON.stringify(demoData.DEMO_ARXIV_PAPERS))
      localStorage.setItem(STORAGE_KEYS.NOTICES, JSON.stringify(demoData.DEMO_NOTICES))
      localStorage.setItem(STORAGE_KEYS.RESOURCES_CATEGORIES, JSON.stringify(demoData.DEMO_RESOURCES_CATEGORIES))
      localStorage.setItem(STORAGE_KEYS.BOOKS, JSON.stringify(demoData.DEMO_BOOKS))
      localStorage.setItem(STORAGE_KEYS.LIBRARY, JSON.stringify(demoData.DEMO_LIBRARY_PAPERS))
      localStorage.setItem(STORAGE_KEYS.PENDING_IMPORTS, JSON.stringify(demoData.DEMO_PENDING_IMPORTS))
      localStorage.setItem(STORAGE_KEYS.TALKS, JSON.stringify(demoData.DEMO_TALKS))
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(demoData.DEMO_SITE_CONFIG))
      localStorage.setItem(STORAGE_KEYS.EMAILS, JSON.stringify(demoData.DEMO_EMAILS))
      localStorage.setItem(STORAGE_KEYS.FEEDBACK, JSON.stringify(demoData.DEMO_FEEDBACK_ITEMS))
      localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(demoData.DEMO_FAVORITES))
      localStorage.setItem(STORAGE_KEYS.MAILBOX_CONFIG, JSON.stringify({
        has_config: true,
        email_address: 'lab_demo@example.edu',
        protocol: 'imap',
        server_host: 'mail.example.edu',
        server_port: 993,
        use_ssl: true,
        username: 'lab_demo',
        has_password: true,
        updated_at: '2026-09-01T00:00:00Z'
      }))
      localStorage.setItem(STORAGE_KEYS.SMTP_CONFIG, JSON.stringify({
        has_config: true,
        host: 'mail.example.edu',
        port: 465,
        use_ssl: true,
        username: 'lab_demo',
        from_email: 'lab_demo@example.edu',
        from_name: '前沿科研课题组',
        has_password: true,
        use_imap_password: true,
        updated_at: '2026-09-01T00:00:00Z'
      }))
    } else if (!localStorage.getItem(STORAGE_KEYS.FAVORITES)) {
      localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(demoData.DEMO_FAVORITES))
    }
  } catch {}
}
