'use client';

import { useUser, useOrganization } from '@clerk/nextjs';
import type {
  User,
  OrgRole,
  UserPermissions,
  Organization,
} from './permissions'; // Adjust path to your permissions file
import {
  hasUserPermission,
  hasUserPermissionWithContext,
  hasHigherOrEqualOrgRole,
  hasUserOrgPermission,
} from './permissions'; // Import ABAC logic
import { useApi } from './api';

export const useUserPermissions = () => {
  const { user: clerkUser, isLoaded } = useUser();
  const { organization, isLoaded: orgLoaded, membership } = useOrganization();

  const api = useApi()

  const fetchOrgData = async (organizationId:string)=>{

    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
  if (!backendUrl) {
    throw new Error('Backend URL not configured');
  }

    const response = await api.get(`${backendUrl}/api/organization/fetch/${organizationId}`);
    const data = response.data;

    console.log("This is the fetched org -");
    console.log(data);
  }

  
  if (!isLoaded || !clerkUser || !orgLoaded || !organization || !membership) {
    return {
      user: null,
      organization: null,
      isLoading: true,
      hasPermission: () => false,
      hasPermissionWithContext: () => false,
      hasHigherOrEqualRole: () => false,
      hasOrgPermission: () => false,
      canManageUsers: () => false,
      canManageBilling: () => false,
      canCreateContent: () => false,
      canDeleteContent: () => false,
      canViewAnalytics: () => false,
    };
  }

  const user: User = {
    id: clerkUser.id,
    email: clerkUser.primaryEmailAddress?.emailAddress || '',
    userName: clerkUser.username || clerkUser.id,
    firstName: clerkUser.firstName ?? undefined,
    lastName: clerkUser.lastName ?? undefined,
    orgId: organization.id,
    orgRole: (membership.role.split(":")[1] as OrgRole) || 'org:viewer',
    isActive: true,
    isLocked: false,
    lastLoginAt: clerkUser.lastSignInAt ? new Date(clerkUser.lastSignInAt) : undefined,
    createdAt: clerkUser.createdAt ? new Date(clerkUser.createdAt) : new Date(),
  };

  const orgData: Organization = {
    id: organization.id,
    name: organization.name,
    slug: organization.slug ?? undefined,
    plan: 'professional' as const, // You might want to get this from your database
    status: 'active' as const, // You might want to get this from your database
    createdAt: organization.createdAt ? new Date(organization.createdAt) : new Date(),
    createdByUserId: clerkUser.id, // Use createdBy from Clerk, fallback to current user ID
  };

  // fetchOrgData(organization.id);

  const hasPermission = <Resource extends keyof UserPermissions>(
    resource: Resource,
    action: UserPermissions[Resource]['action'],
    data?: UserPermissions[Resource]['dataType']
  ) => {
    return hasUserPermission(user, resource, action, data)
  }; 

  
  const hasPermissionWithContext = <Resource extends keyof UserPermissions>(
    resource: Resource,
    action: UserPermissions[Resource]['action'],
    data?: UserPermissions[Resource]['dataType'],
    context?: {
      departmentId?: string;
      urgent?: boolean;
      requestReason?: string;
      teamContext?: boolean;
    }
  ) => {
    return hasUserPermissionWithContext(user, resource, action, data, context)
  };

  const hasHigherOrEqual = (targetRole: OrgRole) =>
    hasHigherOrEqualOrgRole(user, targetRole);

  const hasOrgPermission = <Resource extends keyof UserPermissions>(
    resource: Resource,
    action: UserPermissions[Resource]['action'],
    data?: UserPermissions[Resource]['dataType']
  ) => hasUserOrgPermission(user, resource, action, data);

  // Convenience methods for common permission checks
  const canManageUsers = () => 
    hasPermission('users', 'invite') || hasPermission('users', 'remove');

  const canManageBilling = () =>
    hasPermission('organization', 'manage_billing', orgData);

  const canCreateContent = () =>
    hasPermission('meetings', 'create') || 
    hasPermission('tasks', 'create') || 
    hasPermission('events', 'create');

  const canDeleteContent = (data?: any) =>
    hasPermission('meetings', 'delete', data) || 
    hasPermission('tasks', 'delete', data) || 
    hasPermission('events', 'delete', data);

  const canViewAnalytics = () =>
    hasPermission('usageLogs', 'analyze') || 
    hasPermission('performanceRecords', 'view_team');

  // Role-based convenience checks
  const isSuperAdmin = user.orgRole === 'super_admin';
  const isAdmin = user.orgRole === 'admin' || user.orgRole === 'super_admin';
  const isMember = ['member', 'admin', 'super_admin'].includes(user.orgRole);
  const isViewer = ['viewer', 'member', 'admin', 'super_admin'].includes(user.orgRole);

  return {
    user,
    organization: orgData,
    isLoading: false,
    hasPermission,
    hasPermissionWithContext,
    hasHigherOrEqualRole: hasHigherOrEqual,
    hasOrgPermission,
    
    // Convenience methods
    canManageUsers,
    canManageBilling,
    canCreateContent,
    canDeleteContent,
    canViewAnalytics,
    
    // Role checks
    isSuperAdmin,
    isAdmin,
    isMember,
    isViewer,
    
    // Current user role
    role: user.orgRole,
    
    // Organization info
    organizationId: organization.id,
    organizationName: organization.name,
  };
};

// Example usage hook for specific features
export const useMeetingPermissions = () => {
  const { hasPermission, hasPermissionWithContext, user } = useUserPermissions();
  
  return {
    canViewMeetings: () => hasPermission('meetings', 'view'),
    canCreateMeetings: () => hasPermission('meetings', 'create'),
    canUpdateMeeting: (meeting: any) => hasPermission('meetings', 'update', meeting),
    canDeleteMeeting: (meeting: any) => hasPermission('meetings', 'delete', meeting),
    canUpdateOwnMeeting: (meeting: any) => hasPermission('meetings', 'update_own', meeting),
    canDeleteOwnMeeting: (meeting: any) => hasPermission('meetings', 'delete_own', meeting),
    canUrgentUpdateMeeting: (meeting: any) => 
      hasPermissionWithContext('meetings', 'update', meeting, { urgent: true }),
  };
};

export const useTaskPermissions = () => {
  const { hasPermission, hasPermissionWithContext, user } = useUserPermissions();
  
  return {
    canViewTasks: (task?: any) => hasPermission('tasks', 'view', task),
    canViewAssignedTasks: () => hasPermission('tasks', 'view_assigned'),
    canViewOwnTasks: () => hasPermission('tasks', 'view_own'),
    canCreateTasks: () => hasPermission('tasks', 'create'),
    canAssignTasks: () => hasPermission('tasks', 'assign'),
    canUpdateTask: (task: any) => hasPermission('tasks', 'update', task),
    canUpdateOwnTask: (task: any) => hasPermission('tasks', 'update_own', task),
    canDeleteTask: (task: any) => hasPermission('tasks', 'delete', task),
    canDeleteOwnTask: (task: any) => hasPermission('tasks', 'delete_own', task),
    canUrgentUpdateTask: (task: any) => 
      hasPermissionWithContext('tasks', 'update', task, { urgent: true }),
    isTaskAssignedToMe: (task: any) => task?.assignedToId === user?.id,
    isTaskCreatedByMe: (task: any) => task?.createdByUserId === user?.id,
  };
};

export const useDepartmentPermissions = () => {
  const { hasPermission, hasPermissionWithContext } = useUserPermissions();
  
  return {
    canViewDepartments: () => hasPermission('departments', 'view'),
    canViewDepartmentMembers: (department: any) => 
      hasPermission('departments', 'view_members', department),
    canCreateDepartments: () => hasPermission('departments', 'create'),
    canUpdateDepartment: (department: any) => hasPermission('departments', 'update', department),
    canDeleteDepartment: (department: any) => hasPermission('departments', 'delete', department),
    canManageDepartmentMembers: (department: any) => 
      hasPermission('departments', 'manage_members', department),
    canAccessDepartmentWithContext: (department: any, departmentId: string) =>
      hasPermissionWithContext('departments', 'view', department, { departmentId }),
  };
};

export const useContentPermissions = () => {
  const { hasPermission, user } = useUserPermissions();
  
  return {
    canViewContent: (content: any) => hasPermission('generatedContents', 'view', content),
    canViewOwnContent: () => hasPermission('generatedContents', 'view_own'),
    canCreateContent: () => hasPermission('generatedContents', 'create'),
    canUpdateContent: (content: any) => hasPermission('generatedContents', 'update', content),
    canUpdateOwnContent: (content: any) => hasPermission('generatedContents', 'update_own', content),
    canDeleteContent: (content: any) => hasPermission('generatedContents', 'delete', content),
    canDeleteOwnContent: (content: any) => hasPermission('generatedContents', 'delete_own', content),
    canArchiveContent: (content: any) => hasPermission('generatedContents', 'archive', content),
    isContentCreatedForMe: (content: any) => content?.createdForId === user?.id,
    isContentCreatedByMe: (content: any) => content?.createdByUserId === user?.id,
  };
};

export const usePerformancePermissions = () => {
  const { hasPermission, user } = useUserPermissions();
  
  return {
    canViewPerformance: (record: any) => hasPermission('performanceRecords', 'view', record),
    canViewOwnPerformance: () => hasPermission('performanceRecords', 'view_own'),
    canViewTeamPerformance: () => hasPermission('performanceRecords', 'view_team'),
    canCreatePerformanceRecord: () => hasPermission('performanceRecords', 'create'),
    canUpdatePerformanceRecord: (record: any) => hasPermission('performanceRecords', 'update', record),
    canDeletePerformanceRecord: (record: any) => hasPermission('performanceRecords', 'delete', record),
    isMyPerformanceRecord: (record: any) => record?.userId === user?.id,
  };
};

export const useOrganizationPermissions = () => {
  const { hasPermission, organization } = useUserPermissions();
  
  return {
    canViewOrganization: () => hasPermission('organization', 'view', organization as Organization),
    canUpdateOrganization: () => hasPermission('organization', 'update', organization as Organization),
    canManageBilling: () => hasPermission('organization', 'manage_billing', organization as Organization),
    canInviteMembers: () => hasPermission('organization', 'invite_members', organization as Organization),
    canRemoveMembers: () => hasPermission('organization', 'remove_members', organization as Organization),
    canChangeRoles: () => hasPermission('organization', 'change_member_roles', organization as Organization),
    canManageSubscription: () => hasPermission('subscriptions', 'manage'),
    canCancelSubscription: () => hasPermission('subscriptions', 'cancel'),
    canModifyPlan: () => hasPermission('subscriptions', 'modify_plan'),
  };
};

// Compound permission hooks for complex UI components
export const useDataManagementPermissions = () => {
  const meetingPerms = useMeetingPermissions();
  const taskPerms = useTaskPermissions();
  const contentPerms = useContentPermissions();
  const { hasPermission } = useUserPermissions();
  
  return {
    // Combined permissions for dashboard
    canAccessDashboard: () => 
      hasPermission('meetings', 'view') || 
      hasPermission('tasks', 'view_assigned') ||
      hasPermission('performanceRecords', 'view_own'),
    
    // Can create any type of content
    canCreateAnyContent: () =>
      meetingPerms.canCreateMeetings() ||
      taskPerms.canCreateTasks() ||
      contentPerms.canCreateContent() ||
      hasPermission('events', 'create'),
    
    // Can manage team activities
    canManageTeamActivities: () =>
      meetingPerms.canUpdateMeeting(null) ||
      taskPerms.canAssignTasks() ||
      hasPermission('departments', 'manage_members'),
    
    // Analytics access
    canAccessAnalytics: () =>
      hasPermission('usageLogs', 'analyze') ||
      hasPermission('performanceRecords', 'view_team') ||
      hasPermission('usageLogs', 'export'),
  };
};

// Type-safe permission checker with better TypeScript inference
export function createPermissionChecker<T extends keyof UserPermissions>(
  resource: T
) {
  return (action: UserPermissions[T]['action']) => {
    const { hasPermission } = useUserPermissions();
    return (data?: UserPermissions[T]['dataType']) => 
      hasPermission(resource, action, data);
  };
}