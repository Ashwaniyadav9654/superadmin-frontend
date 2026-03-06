// User ABAC Permissions System (Organization-focused)

function debugTrace(label: string) {
  const stack = new Error().stack;
  console.log(`[TRACE: ${label}]`, stack);
}

// Type definitions for regular users
export type User = {
  id: string
  email?: string
  userName: string
  firstName?: string 
  lastName?: string 
  orgId: string
  orgRole: OrgRole
  isActive?: boolean 
  isLocked?: boolean
  lastLoginAt?: Date
  createdAt: Date
}

export type Organization = {
  id: string
  name: string
  slug?: string
  ownerId?: string 
  plan: PlanType 
  status: SubscriptionStatus 
  createdAt: Date
  createdByUserId: string
}

type Department = {
  id: string
  name: string
  organizationId: string
  parentId?: string
  isActive: boolean
  createdAt: Date
  createdByUserId: string
}

type Meeting = {
  id: string
  organizationId: string
  departmentId?: string
  createdByUserId: string
  title: string
  startDateTime: Date
  status: EventStatus
  createdAt: Date
}

type Event = {
  id: string
  organizationId: string
  departmentId?: string
  createdByUserId: string
  title: string
  startDateTime: Date
  status: EventStatus
  createdAt: Date
}

type Task = {
  id: string
  organizationId: string
  departmentId?: string
  assignedToId: string
  reportToId?: string
  status: TaskStatus
  priority: Priority
  createdAt: Date
  createdByUserId: string
}

type MeetingSummary = {
  id: string
  organizationId: string
  departmentId?: string
  meetingId?: string
  createdByUserId?: string
  title: string
  meetingDate: Date
  createdAt: Date
}

type GeneratedContent = {
  id: string
  organizationId: string
  departmentId?: string
  createdForId: string
  type: ContentType
  isArchived: boolean
  createdAt: Date
  createdByUserId: string
}

type PerformanceRecord = {
  id: string
  organizationId: string
  userId: string
  meetingId?: string
  taskId?: string
  scoreType: ScoreType
  points: number
  awardedAt: Date
  createdByUserId: string
}

type Subscription = {
  id: string
  organizationId: string
  status: SubscriptionStatus
  plan: PlanType
  currentPeriodEnd: Date
  createdAt: Date
  createdByUserId: string
}

type UsageLog = {
  id: string
  organizationId: string
  userId: string
  type: UsageLogType
  date: Date
  createdAt: Date
}

// Enums
export type OrgRole = "super_admin" | "admin" | "member" | "viewer"
type PlanType = "freemium" | "essentials" | "professional" | "enterprise" | "ultimate"
type SubscriptionStatus = "active" | "inactive" | "cancelled" | "suspended" | "pending" | "past_due"
type EventStatus = "scheduled" | "in_progress" | "completed" | "cancelled"
type TaskStatus = "todo" | "in_progress" | "completed" | "cancelled"
type Priority = "low" | "medium" | "high" | "urgent"
type ContentType = "email" | "message" | "document" | "contract" | "report" | "other"
type ScoreType = "attendance" | "high_quality_completion" | "early_completion" | "on_time_completion" | "missed_deadline" | "meeting_performance"
type UsageLogType = "meeting_created" | "summary_generated" | "tasks_generated" | "tasks_assigned" | "performance_analysis"

// Permission check type
type UserPermissionCheck<Key extends keyof UserPermissions> =
  | boolean
  | ((user: User, data: UserPermissions[Key]["dataType"]) => boolean)

// User roles with permissions type
type UserRolesWithPermissions = {
  [R in OrgRole]: Partial<{
    [Key in keyof UserPermissions]: Partial<{
      [Action in UserPermissions[Key]["action"]]: UserPermissionCheck<Key>
    }>
  }>
}

// User permissions definition
export type UserPermissions = {
  organization: {
    dataType: Organization
    action: "view" | "create" | "update" | "manage_billing" | "invite_members" | "remove_members" | "change_member_roles"
  }
  users: {
    dataType: User
    action: "view_in_org" | "view_profile" | "update_own" | "update_others" | "invite" | "remove"
  }
  departments: {
    dataType: Department
    action: "view" | "create" | "update" | "delete" | "view_members" | "manage_members" | "add_members" | "remove_members" | "change_member_roles" | "see_department_switcher"
  }
  meetings: {
    dataType: Meeting
    action: "view" | "view_own" | "create" | "update" | "update_own" | "delete" | "delete_own"
  }
  events: {
    dataType: Event
    action: "view" | "view_own" | "create" | "update" | "update_own" | "delete" | "delete_own"
  }
  tasks: {
    dataType: Task
    action: "view" | "view_assigned" | "view_own" | "create" | "assign" | "update" | "update_own" | "delete" | "delete_own"
  }
  meetingSummaries: {
    dataType: MeetingSummary
    action: "view" | "view_own" | "create" | "update" | "update_own" | "delete" | "delete_own"
  }
  generatedContents: {
    dataType: GeneratedContent
    action: "view" | "view_own" | "create" | "update" | "update_own" | "delete" | "delete_own" | "archive"
  }
  performanceRecords: {
    dataType: PerformanceRecord
    action: "view" | "view_own" | "view_team" | "create" | "update" | "delete"
  }
  subscriptions: {
    dataType: Subscription
    action: "view" | "create" | "manage" | "cancel" | "modify_plan"
  }
  usageLogs: {
    dataType: UsageLog
    action: "view" | "view_own" | "export" | "analyze"
  }
}

// Helper functions for user permissions
const hasOrgRole = (user: User, role: OrgRole) =>
  user.orgRole === role

const isSuperAdmin = (user: User) =>
  user.orgRole === "super_admin"

const isAdmin = (user: User) =>
  user.orgRole === "admin" || user.orgRole === "super_admin"

const isMember = (user: User) =>
  ["member", "admin", "super_admin"].includes(user.orgRole)

const isViewer = (user: User) =>
  ["viewer", "member", "admin", "super_admin"].includes(user.orgRole)

const isOwner = (user: User, data: any) =>
  data.createdByUserId === user.id || data.assignedToId === user.id || data.createdForId === user.id

const belongsToSameOrg = (user: User, data: any) =>
  data.organizationId === user.orgId

const isRecentData = (createdAt: Date, daysThreshold: number = 30) =>
  (Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24) <= daysThreshold

const hasHighTierPlan = (org: Organization) =>
  ["professional", "enterprise", "ultimate"].includes(org.plan)

const isInDepartment = (user: User, departmentId?: string) =>
  // This would need to be implemented based on your user-department relationship
  true // Placeholder - implement based on your data model

// RBAC Rules for Organization Users
const USER_ROLES = {
  "super_admin": {
    organization: {
      view: true,
      update: true,
      manage_billing: true,
      invite_members: true,
      remove_members: true,
      change_member_roles: true,
    },
    users: {
      view_in_org: true,
      view_profile: true,
      update_own: true,
      update_others: true,
      invite: true,
      remove: true,
    },
    departments: {
      view: true,
      view_members: true,
      create: true,
      update: true,
      delete: true,
      manage_members: true,
      add_members : true,
      remove_members : true,
      change_member_roles : true,
      see_department_switcher : false
    },
    meetings: {
      view: true,
      view_own: true,
      create: true,
      update: true,
      update_own: true,
      delete: true,
      delete_own: true,
    },
    events: {
      view: true,
      view_own: true,
      create: true,
      update: true,
      update_own: true,
      delete: true,
      delete_own: true,
    },
    tasks: {
      view: true,
      view_assigned: true,
      view_own: true,
      create: true,
      assign: true,
      update: true,
      update_own: true,
      delete: true,
      delete_own: true,
    },
    meetingSummaries: {
      view: true,
      view_own: true,
      create: true,
      update: true,
      update_own: true,
      delete: true,
      delete_own: true,
    },
    generatedContents: {
      view: true,
      view_own: true,
      create: true,
      update: true,
      update_own: true,
      delete: true,
      delete_own: true,
      archive: true,
    },
    performanceRecords: {
      view: true,
      view_own: true,
      view_team: true,
      create: true,
      update: true,
      delete: true,
    },
    subscriptions: {
      view: true,
      create: true,
      manage: true,
      cancel: true,
      modify_plan: true,
    },
    usageLogs: {
      view: true,
      view_own: true,
      export: true,
      analyze: true,
    },
  },
  "admin": {
    organization: {
      view: true,
      update: true,
      manage_billing: false,
      invite_members: true,
      remove_members: false,
      change_member_roles: true,
    },
    users: {
      view_in_org: true,
      view_profile: true,
      update_own: true,
      update_others: (user: User, targetUser: User) => targetUser.orgRole === "member" || targetUser.orgRole === "viewer",
      invite: true,
      remove: (user: User, targetUser: User) => targetUser.orgRole === "member" || targetUser.orgRole === "viewer",
    },
    departments: {
      view: true,
      view_members: true,
      create: true,
      update: true,
      delete: (user: User, dept: Department) => dept.isActive === false,
      manage_members: true,
      add_members : true,
      remove_members : true,
      change_member_roles : true,
      see_department_switcher : false
    },
    meetings: {
      view: true,
      view_own: true,
      create: true,
      update: (user: User, meeting: Meeting) => isOwner(user, meeting) || isRecentData(meeting.createdAt, 7),
      update_own: true,
      delete: (user: User, meeting: Meeting) => isOwner(user, meeting),
      delete_own: true,
    },
    events: {
      view: true,
      view_own: true,
      create: true,
      update: (user: User, event: Event) => isOwner(user, event) || isRecentData(event.createdAt, 7),
      update_own: true,
      delete: (user: User, event: Event) => isOwner(user, event),
      delete_own: true,
    },
    tasks: {
      view: true,
      view_assigned: true,
      view_own: true,
      create: true,
      assign: true,
      update: (user: User, task: Task) => task.status !== "completed",
      update_own: true,
      delete: (user: User, task: Task) => isOwner(user, task) && task.status !== "completed",
      delete_own: true,
    },
    meetingSummaries: {
      view: true,
      view_own: true,
      create: true,
      update: (user: User, summary: MeetingSummary) => isOwner(user, summary) || isRecentData(summary.createdAt, 7),
      update_own: true,
      delete: (user: User, summary: MeetingSummary) => isOwner(user, summary),
      delete_own: true,
    },
    generatedContents: {
      view: true,
      view_own: true,
      create: true,
      update: (user: User, content: GeneratedContent) => !content.isArchived,
      update_own: true,
      delete: (user: User, content: GeneratedContent) => isOwner(user, content) && !content.isArchived,
      delete_own: true,
      archive: true,
    },
    performanceRecords: {
      view: true,
      view_own: true,
      view_team: true,
      create: true,
      update: (user: User, record: PerformanceRecord) => isRecentData(record.awardedAt, 30),
      delete: false,
    },
    subscriptions: {
      view: true,
      create: false,
      manage: false,
      cancel: false,
      modify_plan: false,
    },
    usageLogs: {
      view: true,
      view_own: true,
      export: (user: User, log: UsageLog) => isRecentData(log.date, 90),
      analyze: true,
    },
  },
  "member": {
    organization: {
      view: true,
      update: false,
      manage_billing: false,
      invite_members: false,
      remove_members: false,
      change_member_roles: false,
    },
    users: {
      view_in_org: true,
      view_profile: true,
      update_own: true,
      update_others: false,
      invite: false,
      remove: false,
    },
    departments: {
      view: true,
      view_members: (user: User, dept: Department) => isInDepartment(user, dept.id),
      create: false,
      update: false,
      delete: false,
      manage_members: false,
      add_members : false,
      remove_members : false,
      change_member_roles : false,
      see_department_switcher : true
    },
    meetings: {
      view: true,
      view_own: true,
      create: true,
      update: (user: User, meeting: Meeting) => isOwner(user, meeting),
      update_own: true,
      delete: (user: User, meeting: Meeting) => isOwner(user, meeting),
      delete_own: true,
    },
    events: {
      view: true,
      view_own: true,
      create: true,
      update: (user: User, event: Event) => isOwner(user, event),
      update_own: true,
      delete: (user: User, event: Event) => isOwner(user, event),
      delete_own: true,
    },
    tasks: {
      view: true,
      view_assigned: true,
      view_own: true,
      create: true,
      assign: false,
      update: (user: User, task: Task) => task.assignedToId === user.id || task.createdByUserId === user.id,
      update_own: true,
      delete: (user: User, task: Task) => isOwner(user, task) && task.status !== "completed",
      delete_own: true,
    },
    meetingSummaries: {
      view: true,
      view_own: true,
      create: true,
      update: (user: User, summary: MeetingSummary) => isOwner(user, summary),
      update_own: true,
      delete: (user: User, summary: MeetingSummary) => isOwner(user, summary),
      delete_own: true,
    },
    generatedContents: {
      view: true,
      view_own: true,
      create: true,
      update: (user: User, content: GeneratedContent) => isOwner(user, content) && !content.isArchived,
      update_own: true,
      delete: (user: User, content: GeneratedContent) => isOwner(user, content),
      delete_own: true,
      archive: (user: User, content: GeneratedContent) => isOwner(user, content),
    },
    performanceRecords: {
      view: (user: User, record: PerformanceRecord) => record.userId === user.id,
      view_own: true,
      view_team: false,
      create: false,
      update: false,
      delete: false,
    },
    subscriptions: {
      view: false,
      create: false,
      manage: false,
      cancel: false,
      modify_plan: false,
    },
    usageLogs: {
      view: (user: User, log: UsageLog) => log.userId === user.id,
      view_own: true,
      export: false,
      analyze: false,
    },
  },
  "viewer": {
    organization: {
      view: true,
      update: false,
      manage_billing: false,
      invite_members: false,
      remove_members: false,
      change_member_roles: false,
    },
    users: {
      view_in_org: true,
      view_profile: true,
      update_own: true,
      update_others: false,
      invite: false,
      remove: false,
    },
    departments: {
      view: true,
      view_members: (user: User, dept: Department) => isInDepartment(user, dept.id),
      create: false,
      update: false,
      delete: false,
      manage_members: false,
      add_members : false,
      remove_members : false,
      change_member_roles : false,
      see_department_switcher : true
    },
    meetings: {
      view: true,
      view_own: true,
      create: false,
      update: false,
      update_own: false,
      delete: false,
      delete_own: false,
    },
    events: {
      view: true,
      view_own: true,
      create: false,
      update: false,
      update_own: false,
      delete: false,
      delete_own: false,
    },
    tasks: {
      view: true,
      view_assigned: true,
      view_own: false,
      create: false,
      assign: false,
      update: (user: User, task: Task) => task.assignedToId === user.id && task.status !== "completed",
      update_own: false,
      delete: false,
      delete_own: false,
    },
    meetingSummaries: {
      view: true,
      view_own: true,
      create: false,
      update: false,
      update_own: false,
      delete: false,
      delete_own: false,
    },
    generatedContents: {
      view: true,
      view_own: false,
      create: false,
      update: false,
      update_own: false,
      delete: false,
      delete_own: false,
      archive: false,
    },
    performanceRecords: {
      view: (user: User, record: PerformanceRecord) => record.userId === user.id,
      view_own: true,
      view_team: false,
      create: false,
      update: false,
      delete: false,
    },
    subscriptions: {
      view: false,
      create: false,
      manage: false,
      cancel: false,
      modify_plan: false,
    },
    usageLogs: {
      view: (user: User, log: UsageLog) => log.userId === user.id,
      view_own: true,
      export: false,
      analyze: false,
    },
  },
} as const satisfies UserRolesWithPermissions

// User permission checking function
export function hasUserPermission<Resource extends keyof UserPermissions>(
  user: User,
  resource: Resource,
  action: UserPermissions[Resource]["action"],
  data?: UserPermissions[Resource]["dataType"]
) {
  if (!user.isActive || user.isLocked) return false
  
  const permission = (USER_ROLES as UserRolesWithPermissions)[user.orgRole][resource]?.[action]

  if (permission == null) return false
  if (typeof permission === "boolean") return permission
  return data != null && permission(user, data)
}

// Advanced permission checking with context
export function hasUserPermissionWithContext<Resource extends keyof UserPermissions>(
  user: User,
  resource: Resource,
  action: UserPermissions[Resource]["action"],
  data?: UserPermissions[Resource]["dataType"],
  context?: {
    departmentId?: string
    urgent?: boolean
    requestReason?: string
    teamContext?: boolean
  }
) {
  // Basic permission check first
  const hasBasicPermission = hasUserPermission(user, resource, action, data)
  
  if (!hasBasicPermission) return false
  
  // Additional context-based restrictions
  if (context) {
    // Department-specific checks
    if (context.departmentId && data && 'departmentId' in data) {
      if (!isInDepartment(user, context.departmentId) && !isAdmin(user)) {
        return false
      }
    }
    
    // Urgent operations require admin privileges
    if (context.urgent && !isAdmin(user)) {
      return false
    }
    
    // Team context permissions
    if (context.teamContext && !isMember(user)) {
      return false
    }
  }
  
  return true
}

// Role hierarchy checking
export function hasHigherOrEqualOrgRole(user: User, targetRole: OrgRole): boolean {
  const roleHierarchy = {
    "super_admin": 4,
    "admin": 3,
    "member": 2,
    "viewer": 1,
  }
  
  const userRoleLevel = roleHierarchy[user.orgRole] || 0
  const targetRoleLevel = roleHierarchy[targetRole] || 0
  
  return userRoleLevel >= targetRoleLevel
}

// Organization-specific permission checking (ensures user belongs to org)
export function hasUserOrgPermission<Resource extends keyof UserPermissions>(
  user: User,
  resource: Resource,
  action: UserPermissions[Resource]["action"],
  data?: UserPermissions[Resource]["dataType"]
) {
  // Check if data belongs to user's organization
  if (data && 'organizationId' in data && data.organizationId !== user.orgId) {
    return false
  }
  
  return hasUserPermission(user, resource, action, data)
}