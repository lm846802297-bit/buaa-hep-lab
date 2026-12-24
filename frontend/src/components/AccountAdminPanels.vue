<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { authApi } from '../api/client'
import UserAvatar from './UserAvatar.vue'
import AppIcon from './AppIcon.vue'
import BaseDialog from './BaseDialog.vue'
import ThinHoundCheckbox from './ThinHoundCheckbox.vue'
import { getMemberPresence, presenceNow } from '../composables/usePresence'
import { notify, confirmAction } from '../composables/feedback'

const props = defineProps({
  user: { type: Object, required: true }
})

const members = ref([])
const permissionBusy = ref(false)
const updatingSeminarMemberId = ref(null)
const inviteCodes = ref([])
const inviteCodeBusy = ref(false)
const newCode = ref('')
const newNote = ref('')
const newInviteRole = ref('student')
const newInviteIdentity = ref('student')

const showCreateMemberModal = ref(false)
const creatingMember = ref(false)
const createMemberForm = ref({
  name: '',
  nickname: '',
  email: '',
  password: '',
  identity: 'student',
  role: 'student',
  can_manage_seminars: false
})

const onlineCount = computed(() => {
  const _ = presenceNow.value
  if (!Array.isArray(members.value)) return 0
  return members.value.filter(m => getMemberPresence(m, presenceNow.value) === 'online').length
})

async function loadAdminData() {
  try {
    const [mem, codes] = await Promise.all([authApi.getMembers(), authApi.getInviteCodes()])
    members.value = Array.isArray(mem) ? mem : []
    inviteCodes.value = Array.isArray(codes) ? codes : []
  } catch (e) {
    notify(e.message || '加载管理员成员与邀请码失败', 'error')
  }
}

let memberPollTimer = null

onMounted(() => {
  loadAdminData()
  memberPollTimer = setInterval(async () => {
    if (props.user?.role === 'admin' && typeof document !== 'undefined' && document.visibilityState === 'visible') {
      try {
        const mem = await authApi.getMembers()
        members.value = mem
      } catch (e) {
        // silent
      }
    }
  }, 30000)
})

onBeforeUnmount(() => {
  if (memberPollTimer) {
    clearInterval(memberPollTimer)
    memberPollTimer = null
  }
})

async function toggleSeminarPermission(member) {
  if (member.role === 'admin') {
    notify('系统管理员默认拥有全部组会管理权限，无需单独配置', 'info')
    return
  }
  if (updatingSeminarMemberId.value === member.id) return

  const prevVal = Boolean(member.can_manage_seminars)
  const targetVal = !prevVal
  member.can_manage_seminars = targetVal
  updatingSeminarMemberId.value = member.id

  try {
    const updatedMember = await authApi.setSeminarPermission(member.id, targetVal)
    member.can_manage_seminars = Boolean(updatedMember.can_manage_seminars)
    notify('组会管理权限已更新')
  } catch (e) {
    member.can_manage_seminars = prevVal
    notify(e.message || '更新权限失败', 'error')
  } finally {
    updatingSeminarMemberId.value = null
  }
}

async function toggleAdminRole(member) {
  const willBeAdmin = member.role !== 'admin'
  const memberDisplayName = member.real_name || member.name || member.nickname
  const actionText = willBeAdmin ? `将 ${memberDisplayName} 设为系统管理员` : `取消 ${memberDisplayName} 的管理员权限`
  if (!await confirmAction(`确定要${actionText}吗？`, { title: '变更管理员权限', confirmLabel: '确认变更', danger: !willBeAdmin })) return
  permissionBusy.value = true
  try {
    const updatedMember = await authApi.setMemberRole(member.id, willBeAdmin ? 'admin' : 'student')
    member.role = updatedMember.role
    member.can_manage_seminars = updatedMember.can_manage_seminars
    notify(`已更新 ${memberDisplayName} 的权限`)
  } catch (e) {
    notify(e.message || '更新权限失败', 'error')
  } finally {
    permissionBusy.value = false
  }
}

async function toggleMemberIdentity(member) {
  const memberDisplayName = member.real_name || member.name || member.nickname
  const newIdentity = member.identity === 'teacher' ? 'student' : 'teacher'
  permissionBusy.value = true
  try {
    const updatedMember = await authApi.setMemberIdentity(member.id, newIdentity)
    member.identity = updatedMember.identity
    notify(`已将 ${memberDisplayName} 的身份设为「${updatedMember.identity === 'teacher' ? '导师' : '学生'}」`)
  } catch (e) {
    notify(e.message || '更新身份失败', 'error')
  } finally {
    permissionBusy.value = false
  }
}

async function createInviteCode() {
  const code = newCode.value.trim()
  if (!code) return
  inviteCodeBusy.value = true
  try {
    const created = await authApi.createInviteCode(code, newNote.value.trim(), newInviteRole.value, newInviteIdentity.value)
    inviteCodes.value.unshift(created)
    newCode.value = ''
    newNote.value = ''
    notify(`邀请码 ${created.code} 已创建`)
  } catch (e) {
    notify(e.message || '创建失败', 'error')
  } finally {
    inviteCodeBusy.value = false
  }
}

function inviteAssignmentLabel(invite) {
  const authority = invite.registration_role === 'admin' ? '管理员' : '普通用户'
  const academicIdentity = invite.registration_identity === 'teacher' ? '导师' : '学生'
  return `${authority} · ${academicIdentity}`
}

async function updateInviteAssignment(ic, changes) {
  inviteCodeBusy.value = true
  try {
    const updatedInvite = await authApi.updateInviteCode(
      ic.id,
      changes.registration_role || ic.registration_role,
      changes.registration_identity || ic.registration_identity
    )
    Object.assign(ic, updatedInvite)
    notify(`邀请码 ${ic.code} 的注册身份已更新`)
  } catch (e) {
    notify(e.message || '更新失败', 'error')
  } finally {
    inviteCodeBusy.value = false
  }
}

async function toggleInviteCode(ic) {
  inviteCodeBusy.value = true
  try {
    const updated = await authApi.toggleInviteCode(ic.id)
    ic.is_active = updated.is_active
    notify(updated.is_active ? `邀请码 ${ic.code} 已启用` : `邀请码 ${ic.code} 已停用`)
  } catch (e) {
    notify(e.message || '操作失败', 'error')
  } finally {
    inviteCodeBusy.value = false
  }
}

async function deleteInviteCode(ic) {
  if (!await confirmAction(`确定删除邀请码「${ic.code}」？此操作不可撤销。`, { title: '删除邀请码', confirmLabel: '确认删除', danger: true })) return
  inviteCodeBusy.value = true
  try {
    await authApi.deleteInviteCode(ic.id)
    inviteCodes.value = inviteCodes.value.filter(c => c.id !== ic.id)
    notify(`邀请码 ${ic.code} 已删除`)
  } catch (e) {
    notify(e.message || '删除失败', 'error')
  } finally {
    inviteCodeBusy.value = false
  }
}

function copyCode(code) {
  if (!navigator.clipboard?.writeText) {
    notify('当前浏览器环境不支持自动复制', 'error')
    return
  }
  navigator.clipboard.writeText(code).then(() => notify(`已复制：${code}`)).catch(() => notify('复制失败', 'error'))
}

function openCreateMemberModal() {
  createMemberForm.value = {
    name: '',
    nickname: '',
    email: '',
    password: '',
    identity: 'student',
    role: 'student',
    can_manage_seminars: false
  }
  showCreateMemberModal.value = true
}

async function handleCreateMember() {
  if (!createMemberForm.value.name.trim()) {
    notify('请填写真实姓名', 'error')
    return
  }
  if (!createMemberForm.value.email.trim() || !createMemberForm.value.email.includes('@')) {
    notify('请输入有效的邮箱地址', 'error')
    return
  }
  if (!createMemberForm.value.password || createMemberForm.value.password.length < 8) {
    notify('初始密码长度不得少于 8 位', 'error')
    return
  }

  creatingMember.value = true
  try {
    const newMember = await authApi.createMember({
      name: createMemberForm.value.name.trim(),
      nickname: createMemberForm.value.nickname.trim(),
      email: createMemberForm.value.email.trim().toLowerCase(),
      password: createMemberForm.value.password,
      identity: createMemberForm.value.identity,
      role: createMemberForm.value.role,
      can_manage_seminars: createMemberForm.value.role === 'admin' || createMemberForm.value.can_manage_seminars
    })
    members.value.push(newMember)
    showCreateMemberModal.value = false
    notify(`成员「${newMember.real_name || newMember.name}」已创建成功`)
  } catch (e) {
    notify(e.message || '创建成员失败', 'error')
  } finally {
    creatingMember.value = false
  }
}

async function deleteMember(member) {
  if (member.id === props.user.id) {
    notify('不能删除当前登录的管理员账号', 'error')
    return
  }
  const displayName = member.real_name || member.name || member.nickname || member.email
  if (!await confirmAction(`确定彻底删除用户「${displayName}」(${member.email}) 吗？\n删除后该用户的账号凭证及个人配置将被清除，此操作不可撤销。`, { title: '彻底删除用户', confirmLabel: '确认删除', danger: true })) {
    return
  }
  permissionBusy.value = true
  try {
    await authApi.deleteMember(member.id)
    members.value = members.value.filter(m => m.id !== member.id)
    notify(`用户「${displayName}」已成功删除`)
  } catch (e) {
    notify(e.message || '删除用户失败', 'error')
  } finally {
    permissionBusy.value = false
  }
}
</script>

<template>
  <section class="panel account-section">
    <div class="section-title-row">
      <div class="member-section-heading">
        <h2>成员权限与身份设置</h2>
        <span class="muted member-count-text">（共 {{ members.length }} 位组员）</span>
        <span class="badge success online-count-badge">
          <span class="presence-dot-inline"></span>
          当前在线 {{ onlineCount }} / {{ members.length }} 人
        </span>
      </div>
      <div style="display: flex; align-items: center; gap: 10px;">
        <span class="badge cyan">管理员功能</span>
        <button type="button" class="button small primary" @click="openCreateMemberModal">
          <AppIcon name="plus" :size="15" />添加成员
        </button>
      </div>
    </div>
    <div class="members-perm-list">
      <div v-for="member in members" :key="member.id" class="member-perm-card">
        <div class="member-info">
          <div class="member-presence-wrap">
            <div class="member-avatar-chip">
              <UserAvatar :user="member" />
            </div>
            <span :class="['presence-dot-corner', getMemberPresence(member)]"></span>
          </div>
          <span class="member-name" :title="member.nickname && member.nickname !== (member.real_name || member.name) ? '昵称: ' + member.nickname : undefined">{{ member.real_name || member.name || member.nickname }}</span>
          <span class="member-email mono">{{ member.email }}</span>
          <span :class="['badge', member.identity === 'teacher' ? 'amber' : '']">
            {{ member.identity === 'teacher' ? '导师' : '学生' }}
          </span>
          <span v-if="member.role === 'admin'" class="badge cyan">系统管理员</span>
        </div>
        <div class="member-actions">
          <button
            type="button"
            class="button small ghost"
            :disabled="permissionBusy"
            :title="member.identity === 'teacher' ? '切换为学生身份' : '切换为导师身份'"
            @click="toggleMemberIdentity(member)"
          >
            {{ member.identity === 'teacher' ? '设为学生' : '设为导师' }}
          </button>
          <button
            type="button"
            :class="['button small', member.role === 'admin' ? 'secondary' : 'ghost']"
            :disabled="permissionBusy || (member.id === user.id && members.filter(m => m.role === 'admin').length <= 1)"
            :title="member.role === 'admin' ? '取消管理员权限' : '提升为管理员'"
            @click="toggleAdminRole(member)"
          >
            {{ member.role === 'admin' ? '取消管理员' : '设为管理员' }}
          </button>
          <ThinHoundCheckbox
            :checked="member.role === 'admin' || member.can_manage_seminars"
            :disabled="member.role === 'admin'"
            :title="member.role === 'admin' ? '管理员默认拥有组会管理权限' : '允许新增和修改组会日程'"
            label-position="before"
            :size="26"
            @change="toggleSeminarPermission(member)"
          >
            组会管理
          </ThinHoundCheckbox>
          <button
            type="button"
            class="button small ghost danger"
            :disabled="permissionBusy || member.id === user.id"
            :title="member.id === user.id ? '不能删除自己的账号' : '删除该成员账号'"
            @click="deleteMember(member)"
          >
            <AppIcon name="trash" :size="14" />删除
          </button>
        </div>
      </div>
    </div>
  </section>

  <!-- 邀请码管理 -->
  <section class="panel account-section">
    <div class="section-title-row">
      <h2>注册邀请码管理</h2>
      <span class="badge cyan">管理员功能</span>
    </div>

    <div class="invite-code-list">
      <div v-if="inviteCodes.length === 0" class="muted" style="padding: 12px 0;">暂无邀请码，请在下方创建。</div>
      <div v-for="ic in inviteCodes" :key="ic.id" class="invite-code-row">
        <div class="invite-code-info">
          <span class="invite-code-value mono">{{ ic.code }}</span>
          <span v-if="ic.note" class="invite-code-note muted">{{ ic.note }}</span>
          <span class="invite-code-target">{{ inviteAssignmentLabel(ic) }}</span>
          <span :class="['badge', ic.is_active ? 'green' : '']" style="font-size:11px;">{{ ic.is_active ? '激活' : '已停用' }}</span>
        </div>
        <div class="invite-code-actions">
          <div class="invite-choice" role="group" :aria-label="`${ic.code} 的权限类型`">
            <button type="button" :class="{ 'is-active': ic.registration_role === 'student' }" :aria-pressed="ic.registration_role === 'student'" :disabled="inviteCodeBusy" @click="updateInviteAssignment(ic, { registration_role: 'student' })">普通用户</button>
            <button type="button" :class="{ 'is-active': ic.registration_role === 'admin' }" :aria-pressed="ic.registration_role === 'admin'" :disabled="inviteCodeBusy" @click="updateInviteAssignment(ic, { registration_role: 'admin' })">管理员</button>
          </div>
          <div class="invite-choice" role="group" :aria-label="`${ic.code} 的学术身份`">
            <button type="button" :class="{ 'is-active': ic.registration_identity === 'student' }" :aria-pressed="ic.registration_identity === 'student'" :disabled="inviteCodeBusy" @click="updateInviteAssignment(ic, { registration_identity: 'student' })">学生</button>
            <button type="button" :class="{ 'is-active': ic.registration_identity === 'teacher' }" :aria-pressed="ic.registration_identity === 'teacher'" :disabled="inviteCodeBusy" @click="updateInviteAssignment(ic, { registration_identity: 'teacher' })">导师</button>
          </div>
          <button type="button" class="button small ghost" title="复制邀请码" @click="copyCode(ic.code)">复制</button>
          <button
            type="button"
            :class="['button small', ic.is_active ? 'secondary' : 'ghost']"
            :disabled="inviteCodeBusy"
            @click="toggleInviteCode(ic)"
          >{{ ic.is_active ? '停用' : '启用' }}</button>
          <button
            type="button"
            class="button small ghost danger"
            :disabled="inviteCodeBusy"
            @click="deleteInviteCode(ic)"
          >删除</button>
        </div>
      </div>
    </div>

    <form class="invite-code-form" @submit.prevent="createInviteCode">
      <div class="invite-code-inputs">
        <input v-model="newCode" placeholder="邀请码（如 LAB-2026）" maxlength="100" required style="flex:1;" aria-label="邀请码" />
        <input v-model="newNote" placeholder="备注（可选）" maxlength="200" style="flex:1;" aria-label="邀请码备注（可选）" />
        <div class="invite-choice invite-choice-new" role="group" aria-label="新邀请码的权限类型">
          <button type="button" :class="{ 'is-active': newInviteRole === 'student' }" :aria-pressed="newInviteRole === 'student'" @click="newInviteRole = 'student'">普通用户</button>
          <button type="button" :class="{ 'is-active': newInviteRole === 'admin' }" :aria-pressed="newInviteRole === 'admin'" @click="newInviteRole = 'admin'">管理员</button>
        </div>
        <div class="invite-choice invite-choice-new" role="group" aria-label="新邀请码的学术身份">
          <button type="button" :class="{ 'is-active': newInviteIdentity === 'student' }" :aria-pressed="newInviteIdentity === 'student'" @click="newInviteIdentity = 'student'">学生</button>
          <button type="button" :class="{ 'is-active': newInviteIdentity === 'teacher' }" :aria-pressed="newInviteIdentity === 'teacher'" @click="newInviteIdentity = 'teacher'">导师</button>
        </div>
      </div>
      <button type="submit" class="button primary small" :disabled="inviteCodeBusy || !newCode.trim()">创建邀请码</button>
    </form>
  </section>

  <!-- 管理员手动创建成员弹窗 -->
  <BaseDialog
    :open="showCreateMemberModal"
    title="手动创建组内成员账号"
    :busy="creatingMember"
    @close="showCreateMemberModal = false"
  >
    <form class="create-member-modal-form" @submit.prevent="handleCreateMember">
      <p class="muted" style="font-size: 13px; margin-bottom: 16px; line-height: 1.6;">
        管理员可直接录入组内成员账号与初始密码。创建完成后，成员即可凭此邮箱与密码直接登录系统，无需额外注册邀请码。
      </p>

      <div class="form-row create-member-grid-row">
        <label style="display: flex; flex-direction: column; gap: 6px; font-size: 13px;">
          <span>真实姓名 <strong style="color: var(--danger)">*</strong></span>
          <input v-model="createMemberForm.name" required placeholder="如 张三（用于组会主讲人辨认）" maxlength="100" />
        </label>
        <label style="display: flex; flex-direction: column; gap: 6px; font-size: 13px;">
          <span>昵称（选填）</span>
          <input v-model="createMemberForm.nickname" placeholder="组内称呼或常用简称" maxlength="50" />
        </label>
      </div>

      <div class="form-row create-member-grid-row">
        <label style="display: flex; flex-direction: column; gap: 6px; font-size: 13px;">
          <span>登录邮箱 <strong style="color: var(--danger)">*</strong></span>
          <input v-model="createMemberForm.email" type="email" required placeholder="如 name@example.edu" maxlength="100" />
        </label>
        <label style="display: flex; flex-direction: column; gap: 6px; font-size: 13px;">
          <span>初始登录密码 <strong style="color: var(--danger)">*</strong></span>
          <input v-model="createMemberForm.password" type="password" required minlength="8" placeholder="至少 8 位密码" autocomplete="new-password" />
        </label>
      </div>

      <div class="form-row create-member-grid-row">
        <label style="display: flex; flex-direction: column; gap: 6px; font-size: 13px;">
          <span>组内学术身份</span>
          <select v-model="createMemberForm.identity">
            <option value="student">学生 / 普通组员</option>
            <option value="teacher">导师 / PI</option>
          </select>
        </label>
        <label style="display: flex; flex-direction: column; gap: 6px; font-size: 13px;">
          <span>权限角色</span>
          <select v-model="createMemberForm.role">
            <option value="student">普通用户</option>
            <option value="admin">系统管理员</option>
          </select>
        </label>
      </div>

      <div v-if="createMemberForm.role !== 'admin'" style="margin-top: 6px; margin-bottom: 18px;">
        <ThinHoundCheckbox
          v-model="createMemberForm.can_manage_seminars"
          label-position="after"
          :size="26"
        >
          授权管理组会排期（允许创建和修改组会日程）
        </ThinHoundCheckbox>
      </div>

      <div class="form-actions" style="display: flex; justify-content: flex-end; gap: 10px; border-top: 1px solid var(--line); padding-top: 16px;">
        <button type="button" class="button secondary" :disabled="creatingMember" @click="showCreateMemberModal = false">
          取消
        </button>
        <button type="submit" class="button primary" :disabled="creatingMember">
          {{ creatingMember ? '正在创建…' : '立即创建成员' }}
        </button>
      </div>
    </form>
  </BaseDialog>
</template>

<style scoped>
.account-section {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
}

.section-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  width: 100%;
  min-width: 0;
}

.member-section-heading {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.member-count-text {
  font-size: 12px;
}

.online-count-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  padding: 3px 9px;
  border-radius: 999px;
  font-weight: 500;
}

.presence-dot-inline {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background-color: #10b981;
  box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7);
  animation: presence-breathe 2.4s ease-in-out infinite;
  display: inline-block;
  flex-shrink: 0;
}

.member-presence-wrap {
  position: relative;
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.member-avatar-chip {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--raised, rgba(255, 255, 255, 0.08));
  border: 1px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 13px;
  color: var(--text);
  overflow: hidden;
  user-select: none;
}

.presence-dot-corner {
  position: absolute;
  right: -1px;
  bottom: -1px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  border: 2px solid var(--surface);
  box-sizing: content-box;
  transition: background-color 0.3s ease, box-shadow 0.3s ease;
  pointer-events: none;
}

.presence-dot-corner.online {
  background-color: #10b981;
  box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7);
  animation: presence-breathe 2.4s ease-in-out infinite;
}

.presence-dot-corner.away {
  background-color: #f59e0b;
}

.presence-dot-corner.offline {
  background-color: #6b7280;
}

@keyframes presence-breathe {
  0% {
    box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7);
  }
  70% {
    box-shadow: 0 0 0 6px rgba(16, 185, 129, 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(16, 185, 129, 0);
  }
}

.members-perm-list {
  display: grid;
  gap: 10px;
  margin-top: 14px;
  width: 100%;
  min-width: 0;
}

.member-perm-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 16px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 10px;
  flex-wrap: wrap;
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
}

.member-info {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  min-width: 0;
  max-width: 100%;
}

.member-name {
  font-weight: 600;
  font-size: 14px;
  color: var(--text);
  overflow-wrap: anywhere;
}

.member-email {
  font-size: 12px;
  color: var(--muted);
  overflow-wrap: anywhere;
  word-break: break-all;
}

.member-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  min-width: 0;
  max-width: 100%;
}

.perm-checkbox-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--soft);
  cursor: pointer;
  white-space: nowrap;
}

.perm-checkbox-label input {
  accent-color: var(--accent);
  width: 16px;
  height: 16px;
}

.invite-code-list {
  display: grid;
  gap: 8px;
  margin-top: 14px;
  margin-bottom: 16px;
  width: 100%;
  min-width: 0;
}

.invite-code-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 8px;
  flex-wrap: wrap;
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
}

.invite-code-info {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  min-width: 0;
  max-width: 100%;
}

.invite-code-value {
  font-size: 14px;
  font-weight: 600;
  color: var(--text);
  letter-spacing: 0.03em;
  overflow-wrap: anywhere;
}

.invite-code-note {
  font-size: 12px;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.invite-code-target {
  font-size: 12px;
  color: var(--accent);
  border-left: 1px solid var(--line);
  padding-left: 10px;
  overflow-wrap: anywhere;
}

.invite-code-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  flex-wrap: wrap;
  min-width: 0;
  max-width: 100%;
}

.invite-choice {
  display: inline-grid;
  grid-template-columns: repeat(2, minmax(70px, 1fr));
  gap: 3px;
  padding: 3px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--raised);
  max-width: 100%;
  box-sizing: border-box;
}

.invite-choice button {
  min-height: 34px;
  padding: 6px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.4;
  white-space: nowrap;
  transition: background .18s ease, color .18s ease, transform .18s ease;
}

.invite-choice button:hover:not(:disabled) {
  background: rgba(208,231,232,.12);
  color: var(--text);
}

.invite-choice button:active:not(:disabled) {
  transform: scale(.98);
}

.invite-choice button.is-active {
  background: var(--surface);
  box-shadow: inset 0 0 0 1px rgba(208,231,232,.18);
  color: var(--text);
}

.invite-choice-new {
  flex: 1 1 160px;
  min-width: 0;
}

.invite-code-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 4px;
  width: 100%;
  min-width: 0;
}

.invite-code-inputs {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  width: 100%;
  min-width: 0;
}

.invite-code-inputs input {
  min-width: 0;
}


.invite-choice button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.create-member-grid-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  margin-bottom: 14px;
  width: 100%;
  min-width: 0;
}

@media (max-width: 768px) {
  .account-section {
    padding: 16px 14px !important;
  }

  .section-title-row {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }

  .section-title-row > div {
    width: 100%;
    flex-wrap: wrap;
    justify-content: space-between;
  }

  :deep(.form-row),
  .form-row,
  .create-member-grid-row {
    grid-template-columns: 1fr !important;
    gap: 12px;
  }

  .member-perm-card {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
    padding: 12px 14px;
  }

  .member-info {
    width: 100%;
    justify-content: flex-start;
  }

  .member-actions {
    width: 100%;
    justify-content: flex-start;
    gap: 8px;
  }

  .member-actions button {
    flex-grow: 1;
  }

  .invite-code-row {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
    padding: 12px 14px;
  }

  .invite-code-info {
    width: 100%;
  }

  .invite-code-actions {
    width: 100%;
    justify-content: flex-start;
    gap: 8px;
  }

  .invite-choice {
    width: 100%;
  }

  .invite-choice-new {
    min-width: 0;
    width: 100%;
  }

  .invite-code-inputs {
    flex-direction: column;
  }

  .invite-code-inputs input {
    width: 100%;
  }
}
</style>
