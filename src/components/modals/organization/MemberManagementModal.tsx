"use client";

import React, { useState, useEffect, useRef, Dispatch, SetStateAction } from "react";
import { Users, Plus, X, Search, ChevronDown, Trash2, UserPlus, Mail, Shield, MoreVertical, Edit, UserX } from "lucide-react";
import axios from "axios";
import toast from 'react-hot-toast';
import { useApi } from "@/utils/api";
import { useUserPermissions } from "@/utils/useUserPermissions";
import { useUser } from "@clerk/nextjs";
import { OrgRole } from "@/utils/permissions";

// Organization interface
interface Organization {
  id: string;
  name: string;
  slug?: string;
  logo?: string;
  ownerId: string;
  plan: string;
  orgJoinedAt?: string;
  subscriptionId?: string;
  status: string;
  createdAt: Date;
  updatedAt: string;
  remainingMeetingsLimit?: number; 
  meetingsLimitLastUpdatedAt?: string;
}

// User interface for dropdown suggestions
interface User {
  id: string;
  email?: string;
  userName: string;
  firstName?: string;
  lastName?: string;
  avatar?: string;
  orgId: string;
  isActive?: boolean;
  isLocked?: boolean;
  orgRole: OrgRole;
  createdAt: Date;
  updatedAt?: string;
  orgJoinedAt?: string;
  remainingGenerationsLimit?: string;
  generationsLimitLastUpdatedAt?: string;
}

// Organization Member interface
interface OrganizationMember {
  id: string;
  email?: string;
  userName: string;
  firstName?: string;
  lastName?: string;
  avatar?: string;
  orgId: string;
  orgRole: OrgRole;
  createdAt: Date;
  updatedAt?: string;
  orgJoinedAt?: string;
  remainingGenerationsLimit?: string;
  generationsLimitLastUpdatedAt?: string;
}

// Modal mode type
type ModalMode = "add" | "view";

// Props interface
interface MemberManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: ModalMode;
  organization: Organization | null;
  onSuccess?: () => void;
}

// Modal state interface
interface ModalState {
  isOpen: boolean;
  member: User | null;
  loading: boolean;
}

// Role options
const ROLES = [
  { value: "member", label: "Member" },
  { value: "super_admin", label: "Super Admin" },
  { value: "admin", label: "Admin" },
  { value: "viewer", label: "Viewer" }
] as const;

// Modal Component
const Modal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}> = ({ isOpen, onClose, children, className = "" }) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-[10001] flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={handleBackdropClick}
    >
      <div className={`
        relative w-full max-h-[90vh] overflow-y-auto mx-4
        bg-white dark:bg-gray-900 
        rounded-2xl shadow-2xl
        border border-gray-200 dark:border-gray-700
        transform transition-all duration-300 scale-100
        animate-in zoom-in-95 duration-200
        ${className}
      `}>
        {children}
      </div>
    </div>
  );
};

// Action Dropdown Component
const ActionDropdown: React.FC<{
  member: OrganizationMember;
  onUpdateRole: (member: OrganizationMember) => void;
  onRemove: (member: OrganizationMember) => void;
  isOwner: boolean;
  disabled?: boolean;
}> = ({ member, onUpdateRole, onRemove, isOwner, disabled = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { hasPermission } = useUserPermissions();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (isOwner) {
    return (
      <span className="text-xs text-gray-400 dark:text-gray-500 font-medium px-2 py-1">
        Owner
      </span>
    );
  }

  const canUpdate = hasPermission("organization", "change_member_roles");
  const canDelete = hasPermission("organization", "remove_members");

  if (!canUpdate && !canDelete) {
    return null;
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
        className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      {isOpen && (
        <div className="absolute right-0 bottom-full mb-1 w-48 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-[100]">
          <div className="py-1">
            {canUpdate && (
              <button
                onClick={() => {
                  onUpdateRole(member);
                  setIsOpen(false);
                }}
                className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 transition-colors"
              >
                <Edit className="w-4 h-4" />
                Update Role
              </button>
            )}
            {canDelete && (
              <button
                onClick={() => {
                  onRemove(member);
                  setIsOpen(false);
                }}
                className="w-full px-4 py-2 text-left text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2 transition-colors"
              >
                <UserX className="w-4 h-4" />
                Remove Member
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// Update Role Modal
const UpdateRoleModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  member: OrganizationMember | null;
  onConfirm: (newRole: string) => void;
  isLoading: boolean;
}> = ({ isOpen, onClose, member, onConfirm, isLoading }) => {
  const [selectedRole, setSelectedRole] = useState(member?.orgRole || "member");

  useEffect(() => {
    if (member) {
      setSelectedRole(member?.orgRole || "member");
    }
  }, [member]);

  if (!member) return null;

  const getMemberDisplayName = (member: OrganizationMember): string => {
    if (member.firstName && member.lastName) {
      return `${member.firstName} ${member.lastName}`;
    }
    return member.userName || 'Unknown User';
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-md">
      <div className="p-6">
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/20">
              <Edit className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Update Role
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Change role for {getMemberDisplayName(member)}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isLoading}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
            Select New Role
          </label>
          <div className="space-y-2">
            {ROLES.map((role) => (
              <label key={role.value} className="flex items-center gap-3 p-3 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors">
                <input
                  type="radio"
                  name="role"
                  value={role.value}
                  checked={selectedRole === role.value}
                  onChange={(e) => setSelectedRole(e.target.value as OrgRole)}
                  disabled={isLoading}
                  className="w-4 h-4 text-blue-600 focus:ring-blue-500 focus:ring-2 border-gray-300 dark:border-gray-600"
                />
                <div>
                  <div className="font-medium text-gray-900 dark:text-white">
                    {role.label}
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    {role.value === 'super_admin' && 'Full access to organization and admin management'}
                    {role.value === 'admin' && 'Full access to organization management'}
                    {role.value === 'member' && 'Standard member with basic access'}
                    {role.value === 'viewer' && 'Read-only access to organization content'}
                  </div>
                </div>
              </label>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            onClick={() => onConfirm(selectedRole)}
            disabled={isLoading || selectedRole === member.orgRole}
            className="px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-lg"
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Updating...
              </>
            ) : (
              'Update Role'
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
};

// Remove Member Modal
const RemoveMemberModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  member: OrganizationMember | null;
  onConfirm: () => void;
  isLoading: boolean;
}> = ({ isOpen, onClose, member, onConfirm, isLoading }) => {
  if (!member) return null;

  const getMemberDisplayName = (member: OrganizationMember): string => {
    if (member.firstName && member.lastName) {
      return `${member.firstName} ${member.lastName}`;
    }
    return member.userName || 'Unknown User';
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-md">
      <div className="p-6">
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/20">
              <UserX className="w-5 h-5 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Remove Member
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                This action cannot be undone
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isLoading}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mb-6">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
            <p className="text-red-800 dark:text-red-200">
              Are you sure you want to remove <span className="font-semibold">{getMemberDisplayName(member)}</span> from this organization?
            </p>
            <p className="text-red-700 dark:text-red-300 text-sm mt-2">
              They will lose access to all organization resources and will need to be re-invited to rejoin.
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className="px-4 py-2.5 text-sm font-medium text-white bg-red-600 hover:bg-red-700 disabled:bg-red-400 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-lg"
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Removing...
              </>
            ) : (
              <>
                <UserX className="w-4 h-4" />
                Remove Member
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
};

// User Dropdown Component for Add Member
interface UserDropdownProps {
  value: string;
  onChange: (userId: string, user: User) => void;
  onDirectInputChange?: (value: string) => void;
  disabled?: boolean;
  error?: string;
  placeholder?: string;
  selectedUserName?: string;
  allowDirectInput?: boolean;
  onReset?: React.RefObject<{ reset: () => void } | null>;
  fetchUnorganizedUsers: (page?: number, limit?: number, organizationId?: string) => Promise<{ data: User[]; total: number }>;
  searchUnorganizedUsers: (query: string, page?: number, limit?: number, organizationId?: string) => Promise<{ data: User[]; total: number }>;
}

const UserDropdown: React.FC<UserDropdownProps> = ({
  value,
  onChange,
  onDirectInputChange,
  disabled = false,
  error,
  placeholder = "Search and select user...",
  selectedUserName,
  allowDirectInput = true,
  onReset,
  fetchUnorganizedUsers,
  searchUnorganizedUsers
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [displayValue, setDisplayValue] = useState(selectedUserName || "");
  const [directInputMode, setDirectInputMode] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { user, hasPermission } = useUserPermissions();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    console.log('UserDropdown props updated:', { value, selectedUserName });
    if (selectedUserName) {
      setDisplayValue(selectedUserName);
      setDirectInputMode(false);
    }
  }, [selectedUserName]);

  useEffect(() => {
    if (onReset && onReset.current) {
      const resetDropdown = () => {
        setDisplayValue("");
        setSearchQuery("");
        setDirectInputMode(false);
        setIsOpen(false);
      };
      onReset.current = { reset: resetDropdown };
    }
  }, [onReset]);

  const fetchInitialUsers = async () => {
    if (!hasPermission("users", "view_in_org")) {
      toast.error("You do not have permission to view users.");
      return;
    }
    try {
      setLoading(true);
      const result = await fetchUnorganizedUsers(1, 10, user?.orgId);
      console.log('Fetched initial users:', result.data);
      const validUsers = result.data.filter(user => user.id && user.id.trim() !== '');
      if (validUsers.length !== result.data.length) {
        console.warn('Some users have invalid IDs:', result.data);
      }
      setUsers(validUsers);
    } catch (error) {
      console.error('Error fetching users:', error);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const searchUsers = async (query: string) => {
    if (!hasPermission("users", "view_in_org")) {
      toast.error("You do not have permission to view users.");
      return;
    }
    if (!query.trim()) {
      await fetchInitialUsers();
      return;
    }

    try {
      setLoading(true);
      const result = await searchUnorganizedUsers(query, 1, 10, user?.orgId);
      console.log('Searched users:', result.data);
      const validUsers = result.data.filter(user => user.id && user.id.trim() !== '');
      if (validUsers.length !== result.data.length) {
        console.warn('Some users have invalid IDs:', result.data);
      }
      setUsers(validUsers);
    } catch (error) {
      console.error('Error searching users:', error);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    console.log('UserDropdown handleInputChange:', { query, selectedUserName });
    setDisplayValue(query);
    setSearchQuery(query);

    if (directInputMode && onDirectInputChange) {
      onDirectInputChange(query);
    } else {
      // Only clear selection if the user explicitly clears the input
      if (query === "" && selectedUserName) {
        onChange("", {} as User);
      }

      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
      debounceTimeoutRef.current = setTimeout(() => {
        searchUsers(query);
      }, 300);
    }
  };

  const handleUserSelect = (user: User) => {
    setDisplayValue(getUserDisplayName(user));
    setSearchQuery("");
    setIsOpen(false);
    onChange(user.id, user);
  };

  const handleDirectInput = () => {
    setDirectInputMode(true);
    setDisplayValue("");
    setSearchQuery("");
    setIsOpen(false);
    onChange("", {} as User);
    if (onDirectInputChange) {
      onDirectInputChange("");
    }
  };

  const handleInputFocus = () => {
    setIsOpen(true);
    if (users.length === 0 && !directInputMode) {
      fetchInitialUsers();
    }
  };

  const handleInputBlur = () => {
    if (directInputMode && displayValue.trim() && onDirectInputChange) {
      onDirectInputChange(displayValue.trim());
    }
  };

  const getUserDisplayName = (user: User): string => {
    if (user.firstName && user.lastName) {
      return `${user.firstName} ${user.lastName} (${user.userName})`;
    }
    return user.userName;
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="relative">
        <input
          type="text"
          placeholder={placeholder}
          value={displayValue}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onBlur={handleInputBlur}
          disabled={disabled}
          className={`
            w-full px-4 py-3 pr-10 rounded-xl border transition-all duration-200 
            text-gray-900 dark:text-white 
            bg-white dark:bg-gray-800 
            placeholder-gray-400 dark:placeholder-gray-500
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
            disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-50 dark:disabled:bg-gray-700
            ${error 
              ? "border-red-300 dark:border-red-600 focus:ring-red-500" 
              : "border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500"
            }
          `}
        />
        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
          <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </div>
      </div>

      {error && (
        <p className="mt-1 text-sm text-red-600 dark:text-red-400">{error}</p>
      )}

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl shadow-lg max-h-60 overflow-y-auto">
          {loading ? (
            <div className="p-4 flex items-center justify-center">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
              <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">Searching users...</span>
            </div>
          ) : users.length > 0 ? (
            <div className="py-1">
              {allowDirectInput && (
                <button
                  className="w-full px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-3 transition-colors border-b border-gray-200 dark:border-gray-600"
                  onClick={handleDirectInput}
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gray-500 to-gray-600 flex items-center justify-center text-white text-sm font-medium">
                    <Plus className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      Enter custom ID or email
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                      Use a direct user ID or email
                    </p>
                  </div>
                </button>
              )}
              {users.map((user) => (
                <button
                  key={user.id}
                  className="w-full px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-3 transition-colors"
                  onClick={() => handleUserSelect(user)}
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-sm font-medium">
                    {user.userName.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {getUserDisplayName(user)}
                    </p>
                    {user.email && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                        {user.email}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="p-4 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {searchQuery ? `No users found for "${searchQuery}"` : "No unorganized users available"}
              </p>
              {allowDirectInput && (
                <button
                  className="mt-2 text-blue-600 dark:text-blue-400 text-sm font-medium hover:underline"
                  onClick={handleDirectInput}
                >
                  Enter custom ID or email instead
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default function MemberManagementModal({
  isOpen,
  onClose,
  mode,
  organization,
  onSuccess
}: MemberManagementModalProps) {
  const [activeTab, setActiveTab] = useState<"view" | "add">("view");
  const [loading, setLoading] = useState(false);
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [totalMembers, setTotalMembers] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedRole, setSelectedRole] = useState("member");
  const [emailInput, setEmailInput] = useState("");
  const [errors, setErrors] = useState<{[key: string]: string}>({});
  const [searchQuery, setSearchQuery] = useState("");
  const userDropdownResetRef = useRef<{ reset: () => void } | null>(null);

  const { user: loggedInUser, user, isLoading: isPermissionsLoading, hasPermission } = useUserPermissions();
  const api = useApi();

  const [updateRoleModal, setUpdateRoleModal] = useState<ModalState>({
    isOpen: false,
    member: null,
    loading: false
  });

  const [removeMemberModal, setRemoveMemberModal] = useState<ModalState>({
    isOpen: false,
    member: null,
    loading: false
  });

  const membersPerPage = 10;

  useEffect(() => {
    if (mode === "add") setActiveTab("add");
    else setActiveTab("view");
  }, [mode]);

  useEffect(() => {
    if (activeTab === "view" && organization && isOpen && !isPermissionsLoading && user) {
      fetchMembers(1);
    }
  }, [activeTab, organization, isOpen, isPermissionsLoading, user]);

  useEffect(() => {
    if (!isOpen) {
      resetForm();
      setCurrentPage(1);
      setSearchQuery("");
    }
  }, [isOpen]);

  useEffect(() => {
    console.log('MemberManagementModal state:', { selectedUserId, selectedUser, emailInput });
  }, [selectedUserId, selectedUser, emailInput]);

  const resetForm = () => {
    setSelectedUser(null);
    setSelectedUserId("");
    setSelectedRole("member");
    setEmailInput("");
    setErrors({});
    if (userDropdownResetRef.current) {
      userDropdownResetRef.current.reset();
    }
  };

  // API functions
  const fetchUnorganizedUsers = async (page: number = 1, limit: number = 10, organizationId?: string): Promise<{ data: User[]; total: number }> => {
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      throw new Error('Backend URL not configured');
    }

    try {
      const response = await api.get(`${backendUrl}/api/user/fetch-unorganized?page=${page}&limit=${limit}${organizationId ? `&organizationId=${organizationId}` : ''}`);
      const data = response.data;
      
      const users = data.data?.map((item: any) => {
        const userId = item.db?.id || item.clerk?.id || '';
        if (!userId) {
          console.warn('User with no ID in fetchUnorganizedUsers:', item);
        }
        return {
          id: userId,
          userName: item.db?.userName || item.clerk?.username || '',
          email: item.db?.email || (item.clerk?.emailAddresses?.[0]?.emailAddress || ''),
          firstName: item.db?.firstName || item.clerk?.firstName || '',
          lastName: item.db?.lastName || item.clerk?.lastName || ''
        };
      }).filter((user: User) => user.id && user.id.trim() !== '') || [];
      
      console.log('fetchUnorganizedUsers processed users:', users);
      return { data: users, total: data.meta?.total || 0 };
    } catch (error) {
      console.error('Error fetching unorganized users:', error);
      return { data: [], total: 0 };
    }
  };

  const searchUnorganizedUsers = async (query: string, page: number = 1, limit: number = 10, organizationId?: string): Promise<{ data: User[]; total: number }> => {
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      throw new Error('Backend URL not configured');
    }

    try {
      const response = await api.get(`${backendUrl}/api/user/search-unorganized?query=${encodeURIComponent(query)}&page=${page}&limit=${limit}${organizationId ? `&organizationId=${organizationId}` : ''}`);
      const data = response.data;
      
      const users = data.data?.map((item: any) => {
        const userId = item.db?.id || item.clerk?.id || '';
        if (!userId) {
          console.warn('User with no ID in searchUnorganizedUsers:', item);
        }
        return {
          id: userId,
          userName: item.db?.userName || item.clerk?.username || '',
          email: item.db?.email || (item.clerk?.emailAddresses?.[0]?.emailAddress || ''),
          firstName: item.db?.firstName || item.clerk?.firstName || '',
          lastName: item.db?.lastName || item.clerk?.lastName || ''
        };
      }).filter((user: User) => user.id && user.id.trim() !== '') || [];
      
      console.log('searchUnorganizedUsers processed users:', users);
      return { data: users, total: data.meta?.total || 0 };
    } catch (error) {
      console.error('Error searching unorganized users:', error);
      return { data: [], total: 0 };
    }
  };

  const fetchOrganizationMembers = async (orgId: string, page: number = 1, limit: number = 10, organizationId?: string): Promise<{ data: OrganizationMember[]; total: number }> => {
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      throw new Error('Backend URL not configured');
    }

    try {
      const response = await api.get(`${backendUrl}/api/organization/members/${orgId}?page=${page}&limit=${limit}${organizationId ? `&organizationId=${organizationId}` : ''}`);
      return {
        data: response.data.members || [],
        total: response.data.pagination?.total || response.data.total || 0
      };
    } catch (error) {
      console.error('Error fetching organization members:', error); 
      return { data: [], total: 0 };
    }
  };

  const searchOrganizationMembers = async (
    orgId: string,
    query: string,
    page: number = 1,
    limit: number = 10,
    organizationId?: string
  ): Promise<{ data: OrganizationMember[]; total: number }> => {
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      throw new Error('Backend URL not configured');
    }

    try {
      const response = await api.get(
        `${backendUrl}/api/organization/members/${orgId}/search?query=${encodeURIComponent(query)}&page=${page}&limit=${limit}${organizationId ? `&organizationId=${organizationId}` : ''}`
      );
      return {
        data: response.data.members || [],
        total: response.data.pagination?.total || response.data.total || 0
      };
    } catch (error) {
      console.error('Error searching organization members:', error);
      return { data: [], total: 0 };
    }
  };

  const addMemberToOrganization = async (orgId: string, userId?: string, email?: string, role: string = 'member'): Promise<void> => {
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      throw new Error('Backend URL not configured');
    }

    const payload: any = { role };
    if (userId) {
      payload.userId = userId;
      const response = await api.put(`${backendUrl}/core/organization/add-user/${orgId}`, payload);
      return response.data;
    }
    if (email) {
      payload.email = email;
      payload.createdByUserId = loggedInUser?.id;
      const response = await api.put(`${backendUrl}/core/organization/invite-user/${orgId}`, payload);
      return response.data;
    }

    throw new Error('Either userId or email must be provided');
  };

  const removeMemberFromOrganization = async (orgId: string, userId: string): Promise<void> => {
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      throw new Error('Backend URL not configured');
    }

    const response = await api.put(`${backendUrl}/core/organization/remove-user/${orgId}`, {
      userId
    });
    return response.data;
  };

  const updateMemberRole = async (orgId: string, userId: string, role: string): Promise<void> => {
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      throw new Error('Backend URL not configured');
    }

    const response = await api.put(`${backendUrl}/core/organization/update-user-role/${orgId}`, {
      userId,
      role
    });
    return response.data;
  };

  const fetchMembers = async (page: number = 1) => {
    if (!organization) return;

    if (!hasPermission("users", "view_in_org")) {
      toast.error("You do not have permission to view users.");
      setMembers([]);
      setTotalMembers(0);
      setLoading(false);
      return;
    }
    
    try {
      setLoading(true);
      const result = searchQuery.trim()
        ? await searchOrganizationMembers(organization.id, searchQuery, page, membersPerPage, user?.orgId)
        : await fetchOrganizationMembers(organization.id, page, membersPerPage, user?.orgId);
      setMembers(result.data);
      setTotalMembers(result.total);
      setCurrentPage(page);
    } catch (error) {
      console.error('Error fetching members:', error);
      setMembers([]);
      setTotalMembers(0);
      toast.error('Failed to fetch organization members');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (query: string) => {
    if (!organization) return;
    
    setSearchQuery(query);
    
    const timeoutId = setTimeout(async () => {
      try {
        setLoading(true);
        const result = query.trim()
          ? await searchOrganizationMembers(organization.id, query, 1, membersPerPage, user?.orgId)
          : await fetchOrganizationMembers(organization.id, 1, membersPerPage, user?.orgId);
        
        setMembers(result.data);
        setTotalMembers(result.total);
        setCurrentPage(1);
      } catch (error) {
        console.error('Error searching members:', error);
        setMembers([]);
        setTotalMembers(0);
        toast.error('Failed to search members');
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  };

  const handleUserSelect = (userId: string, user: User) => {
    setSelectedUserId(userId);
    setSelectedUser(user);
    setEmailInput("");
    if (errors.user) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.user;
        return newErrors;
      });
    }
  };

  const handleAddMember = async () => {
    if (!organization) return;

    if (!hasPermission("users", "invite")) {
      toast.error("You do not have permission to add users.");
      setErrors({ submit: "Permission denied: Cannot add users." });
      return;
    }

    console.log('handleAddMember called with:', { selectedUserId, emailInput, selectedRole });

    const newErrors: {[key: string]: string} = {};
    
    if (!selectedUserId && !emailInput.trim()) {
      newErrors.user = "Please select a user or enter an email";
    }

    if (emailInput.trim() && !emailInput.includes('@')) {
      newErrors.email = "Please enter a valid email address";
    }

    if (!selectedRole) {
      newErrors.role = "Please select a role";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      console.log('Validation errors:', newErrors);
      return;
    }

    try {
      setLoading(true);
      
      await addMemberToOrganization(
        organization.id,
        selectedUserId || undefined,
        emailInput.trim() || undefined,
        selectedRole
      );

      const memberName = selectedUser?.userName || emailInput.trim() || 'User';
      toast.success(`Successfully added ${memberName} to the organization!`);

      resetForm();
      setActiveTab("view");
      await fetchMembers(currentPage);

      onSuccess?.();
      
    } catch (error) {
      console.error('Error adding member:', error);
      const errorMessage = axios.isAxiosError(error) 
        ? error.response?.data?.message || error.message 
        : 'Failed to add member';
      setErrors({ submit: errorMessage });
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateRole = (member: OrganizationMember) => {
    setUpdateRoleModal({
      isOpen: true,
      member,
      loading: false
    });
  };

  const handleUpdateRoleConfirm = async (newRole: string) => {
    if (!organization || !updateRoleModal.member) return;

    if (!hasPermission("users", "update_others", updateRoleModal.member )) {
      toast.error("You do not have permission to update this user's role.");
      setUpdateRoleModal({ isOpen: false, member: null, loading: false });
      return;
    }

    try {
      setUpdateRoleModal(prev => ({ ...prev, loading: true }));
      
      await updateMemberRole(organization.id, updateRoleModal.member!.id, newRole);
      
      const memberName = getMemberDisplayName(updateRoleModal.member!);
      const roleLabel = ROLES.find(r => r.value === newRole)?.label || newRole;
      toast.success(`Successfully updated ${memberName}'s role to ${roleLabel}!`);
      
      setUpdateRoleModal({
        isOpen: false,
        member: null,
        loading: false
      });
      
      setTimeout(async() => {
        await fetchMembers(currentPage);
      }, 2500);
      
      onSuccess?.();
      
    } catch (error) {
      console.error('Error updating member role:', error);
      const errorMessage = axios.isAxiosError(error) 
        ? error.response?.data?.message || error.message 
        : 'Failed to update role';
      toast.error(errorMessage);
      setUpdateRoleModal(prev => ({ ...prev, loading: false }));
    }
  };

  const handleRemoveMember = (member: OrganizationMember) => {
    setRemoveMemberModal({
      isOpen: true,
      member,
      loading: false
    });
  };

  const handleRemoveMemberConfirm = async () => {
    if (!organization || !removeMemberModal.member) return;

    if (!hasPermission("users", "remove", removeMemberModal.member )) {
      toast.error("You do not have permission to remove this user.");
      setRemoveMemberModal({ isOpen: false, member: null, loading: false });
      return;
    }

    try {
      setRemoveMemberModal(prev => ({ ...prev, loading: true }));
      
      await removeMemberFromOrganization(organization.id, removeMemberModal.member!.id);
      
      const memberName = getMemberDisplayName(removeMemberModal.member!);
      toast.success(`Successfully removed ${memberName} from the organization!`);
      
      setRemoveMemberModal({
        isOpen: false,
        member: null,
        loading: false
      });
      
      const newTotal = totalMembers - 1;
      const newTotalPages = Math.ceil(newTotal / membersPerPage);
      const pageToFetch = currentPage > newTotalPages ? Math.max(1, newTotalPages) : currentPage;
      
      await fetchMembers(pageToFetch);
      
      onSuccess?.();
      
    } catch (error) {
      console.error('Error removing member:', error);
      const errorMessage = axios.isAxiosError(error) 
        ? error.response?.data?.message || error.message 
        : 'Failed to remove member';
      toast.error(errorMessage);
      setRemoveMemberModal(prev => ({ ...prev, loading: false }));
    }
  };

  const getMemberDisplayName = (member: OrganizationMember): string => {
    if (member.firstName && member.lastName) {
      return `${member.firstName} ${member.lastName}`;
    }
    return member.userName || 'Unknown User';
  };

  const getUserDisplayName = (user: User): string => {
    if (user.firstName && user.lastName) {
      return `${user.firstName} ${user.lastName} (${user.userName})`;
    }
    return user.userName;
  };

  const getRoleColor = (role: string) => {
    switch (role.toLowerCase()) {
      case "super_admin":
        return "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400";
      case "admin":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400";
      case "member":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400";
      case "viewer":
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
    }
  };

  const getRoleLabel = (role: string) => {
    const roleObj = ROLES.find(r => r.value === role);
    return roleObj ? roleObj.label : role.charAt(0).toUpperCase() + role.slice(1);
  };

  const totalPages = Math.ceil(totalMembers / membersPerPage);

  if (isPermissionsLoading || !user) {
    return (
      <Modal isOpen={isOpen} onClose={onClose} className="max-w-md">
        <div className="p-6 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-500 dark:text-gray-400">Loading permissions...</p>
        </div>
      </Modal>
    );
  }

  if (!organization || organization.id !== user.orgId) {
    return (
      <Modal isOpen={isOpen} onClose={onClose} className="max-w-md">
        <div className="p-6 text-center">
          <Shield className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Invalid Organization
          </h3>
          <p className="text-gray-500 dark:text-gray-400 mb-6">
            You can only manage members of your own organization.
          </p>
          <button
            onClick={onClose}
            className="px-6 py-3 text-sm font-medium text-white bg-blue-600 rounded-xl"
          >
            Close
          </button>
        </div>
      </Modal>
    );
  }

  if (!hasPermission("users", "view_in_org")) {
    return (
      <Modal isOpen={isOpen} onClose={onClose} className="max-w-md">
        <div className="p-6 text-center">
          <Shield className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Permission Denied
          </h3>
          <p className="text-gray-500 dark:text-gray-400 mb-6">
            You do not have permission to view or manage members.
          </p>
          <button
            onClick={onClose}
            className="px-6 py-3 text-sm font-medium text-white bg-blue-600 rounded-xl"
          >
            Close
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <>
      <Modal isOpen={isOpen} onClose={onClose} className="max-w-6xl">
        <div className="p-6 lg:p-8">
          <div className="flex items-center justify-between mb-6 pb-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Manage Members
                </h2>
                <p className="text-gray-500 dark:text-gray-400 mt-1">
                  Add or manage members for {organization.name}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="flex space-x-1 mb-8 bg-gray-100 dark:bg-gray-800 rounded-xl p-1">
            <button
              onClick={() => setActiveTab("view")}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-all duration-200 ${
                activeTab === "view"
                  ? "bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              <Users className="w-4 h-4" />
              View Members
            </button>
            <button
              onClick={() => setActiveTab("add")}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-all duration-200 ${
                activeTab === "add"
                  ? "bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              }`}
              disabled={!hasPermission("users", "invite")}
            >
              <UserPlus className="w-4 h-4" />
              Add Member
            </button>
          </div>

          {activeTab === "view" && (
            <div className="space-y-6">
              <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Users className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                    <div>
                      <h3 className="font-medium text-gray-900 dark:text-gray-100">
                        Organization Members
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {totalMembers} member{totalMembers !== 1 ? 's' : ''} in {organization.name}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="relative">
                <input
                  type="text"
                  placeholder="Search by name or ID..."
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="
                    w-full px-4 py-3 pl-10 rounded-xl border border-gray-300 dark:border-gray-600
                    bg-white dark:bg-gray-800 text-gray-900 dark:text-white
                    placeholder-gray-400 dark:placeholder-gray-500
                    focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                  "
                />
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  <span className="ml-3 text-gray-600 dark:text-gray-400">Loading members...</span>
                </div>
              ) : members.length > 0 ? (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
                      <thead>
                        <tr className="bg-gray-50 dark:bg-gray-700">
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Member</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Username</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Email</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Role</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Joined</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {members.map((member) => (
                          <tr key={member.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-medium">
                                  {(member.userName || 'U').charAt(0).toUpperCase()}
                                </div>
                                <span className="text-sm font-medium text-gray-900 dark:text-white">
                                  {getMemberDisplayName(member)}
                                  {member.id === organization.ownerId && (
                                    <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400">
                                      <Shield className="w-3 h-3 mr-1" />
                                      Owner
                                    </span>
                                  )}
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                              @{member.userName || 'unknown'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                              {member.email || '-'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium ${getRoleColor(member.orgRole || 'member')}`}>
                                {getRoleLabel(member.orgRole || 'member')}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                              {member.orgJoinedAt ? new Date(member.orgJoinedAt).toLocaleDateString() : '-'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right">
                              <ActionDropdown
                                member={member}
                                onUpdateRole={handleUpdateRole}
                                onRemove={handleRemoveMember}
                                isOwner={member.id === organization.ownerId}
                                disabled={loading || updateRoleModal.loading || removeMemberModal.loading}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {totalPages > 1 && (
                    <div className="flex items-center justify-between bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-6 py-4">
                      <div className="text-sm text-gray-700 dark:text-gray-300">
                        Showing {((currentPage - 1) * membersPerPage) + 1} to {Math.min(currentPage * membersPerPage, totalMembers)} of {totalMembers} members
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => fetchMembers(currentPage - 1)}
                          disabled={currentPage === 1 || loading}
                          className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          Previous
                        </button>
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          Page {currentPage} of {totalPages}
                        </span>
                        <button
                          onClick={() => fetchMembers(currentPage + 1)}
                          disabled={currentPage === totalPages || loading}
                          className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-12">
                  <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 dark:text-gray-400">
                    No members found in this organization
                  </p>
                  <button
                    onClick={() => setActiveTab("add")}
                    className="mt-4 inline-flex items-center px-4 py-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Add the first member
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === "add" && (
            <div className="space-y-6">
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <UserPlus className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <div>
                    <h3 className="font-medium text-blue-900 dark:text-blue-100">
                      Add New Member
                    </h3>
                    <p className="text-sm text-blue-700 dark:text-blue-300">
                      Search for existing users or invite someone by email
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Select User <span className="text-red-500">*</span>
                  </label>
                  <UserDropdown
                    value={selectedUserId}
                    onChange={handleUserSelect}
                    onDirectInputChange={(value: string) => {
                      setEmailInput(value);
                      setSelectedUser(null);
                      setSelectedUserId("");
                      setErrors((prev) => {
                        const newErrors = { ...prev };
                        delete newErrors.user;
                        delete newErrors.email;
                        return newErrors;
                      });
                    }}
                    disabled={loading}
                    error={errors.user}
                    placeholder="Search and select user..."
                    selectedUserName={selectedUser ? getUserDisplayName(selectedUser) : ""}
                    allowDirectInput={true}
                    onReset={userDropdownResetRef}
                    fetchUnorganizedUsers={fetchUnorganizedUsers}
                    searchUnorganizedUsers={searchUnorganizedUsers}
                  />
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                    Search for existing users or enter a custom ID
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Or Invite by Email
                  </label>
                  <input
                    type="email"
                    placeholder="Enter email address"
                    value={emailInput}
                    onChange={(e) => {
                      setEmailInput(e.target.value);
                      setSelectedUser(null);
                      setSelectedUserId("");
                      setErrors((prev) => {
                        const newErrors = { ...prev };
                        delete newErrors.user;
                        delete newErrors.email;
                        return newErrors;
                      });
                    }}
                    disabled={loading}
                    className={`
                      w-full px-4 py-3 rounded-xl border transition-all duration-200 
                      text-gray-900 dark:text-white 
                      bg-white dark:bg-gray-800 
                      placeholder-gray-400 dark:placeholder-gray-500
                      focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                      disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-50 dark:disabled:bg-gray-700
                      ${errors.email 
                        ? "border-red-300 dark:border-red-600 focus:ring-red-500" 
                        : "border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500"
                      }
                    `}
                  />
                  {errors.email && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.email}</p>
                  )}
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                    They'll receive an invitation to join
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Role <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedRole}
                  onChange={(e) => {
                    setSelectedRole(e.target.value);
                    setErrors((prev) => {
                      const newErrors = { ...prev };
                      delete newErrors.role;
                      return newErrors;
                    });
                  }}
                  disabled={loading}
                  className={`
                    w-full px-4 py-3 rounded-xl border transition-all duration-200 
                    text-gray-900 dark:text-white 
                    bg-white dark:bg-gray-800 
                    focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                    hover:border-gray-400 dark:hover:border-gray-500 
                    disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-50 dark:disabled:bg-gray-700
                    ${errors.role 
                      ? "border-red-300 dark:border-red-600 focus:ring-red-500" 
                      : "border-gray-300 dark:border-gray-600"
                    }
                  `}
                >
                  {ROLES.map((role) => (
                    <option key={role.value} value={role.value}>
                      {role.label}
                    </option>
                  ))}
                </select>
                {errors.role && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.role}</p>
                )}
              </div>

              {errors.submit && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
                  <p className="text-red-700 dark:text-red-300 text-sm">{errors.submit}</p>
                </div>
              )}

              <div className="flex justify-end gap-4 pt-6 border-t border-gray-200 dark:border-gray-700">
                <button
                  onClick={onClose}
                  disabled={loading}
                  className="px-6 py-3 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 border border-gray-300 dark:border-gray-600 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddMember}
                  disabled={loading}
                  className="px-6 py-3 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl flex items-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Adding...
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      Add Member
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {activeTab === "view" && (
            <div className="flex justify-end gap-4 pt-6 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={onClose}
                className="px-6 py-3 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 border border-gray-300 dark:border-gray-600 rounded-xl transition-all duration-200"
              >
                Close
              </button>
            </div>
          )}
        </div>
      </Modal>

      <UpdateRoleModal
        isOpen={updateRoleModal.isOpen}
        onClose={() => setUpdateRoleModal({ isOpen: false, member: null, loading: false })}
        member={updateRoleModal.member}
        onConfirm={handleUpdateRoleConfirm}
        isLoading={updateRoleModal.loading}
      />

      <RemoveMemberModal
        isOpen={removeMemberModal.isOpen}
        onClose={() => setRemoveMemberModal({ isOpen: false, member: null, loading: false })}
        member={removeMemberModal.member}
        onConfirm={handleRemoveMemberConfirm}
        isLoading={removeMemberModal.loading}
      />
    </>
  );
} 