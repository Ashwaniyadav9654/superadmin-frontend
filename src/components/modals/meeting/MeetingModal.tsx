"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Calendar, Plus, X, ChevronDown, Settings, Clock, MapPin, Users, Link as LinkIcon } from "lucide-react";
import toast, { Toaster } from 'react-hot-toast';
import { useApi } from "@/utils/api";
import { useUser, useOrganization } from "@clerk/nextjs";
import { useDepartment } from "../../../context/DepartmentContext";

// Meeting interfaces based on Prisma model
interface Meeting {
  id: string;
  organizationId: string;
  departmentId?: string;
  createdById: string;
  title: string;
  description?: string;
  startDateTime: string;
  endDateTime?: string;
  type: MeetingType;
  meetingPlatform: MeetingPlatform;
  link?: string;
  venue?: string;
  maxAttendees?: number;
  actualAttendees?: number;
  status: EventStatus;
  createdAt: string;
  updatedAt: string;
  organization: { id: string; name: string };
  department?: { id: string; name: string };
  createdBy: { id: string; email: string };
  members: { id: string; email: string }[];
  meetingBots: any[];
}

// Enums from Prisma model
enum MeetingType {
  online = "online",
  offline = "offline",
  hybrid = "hybrid"
}

enum MeetingPlatform {
  zoom = "zoom",
  teams = "microsoft_teams",
  meet = "google_meet",
  other = "other"
}

enum EventStatus {
  scheduled = "scheduled",
  in_progress = "in_progress",
  completed = "completed",
  cancelled = "cancelled"
}

// Organization and Department interfaces
interface Organization {
  id: string;
  name: string;
  slug?: string;
  logo?: string;
  status: string;
}

interface Department {
  id: string;
  name: string;
  description?: string;
  organizationId: string;
}

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

// API Response interfaces
interface ApiOrganizationResponse {
  clerk: any;
  db: {
    id: string;
    slug: string;
    name: string;
    logo: string;
    status: string;
  };
}

// Modal mode type
type ModalMode = "add" | "edit" | "view";

// Props interface
interface MeetingModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: ModalMode;
  meeting?: Meeting | null;
  onSuccess?: () => void;
  loading?: boolean;
}

// Form data interface
interface MeetingFormData {
  title: string;
  description: string;
  departmentId: string;
  memberEmails: string[];
  startDateTime: string;
  endDateTime: string;
  type: MeetingType;
  meetingPlatform: MeetingPlatform;
  link: string;
  venue: string;
  maxAttendees: string;
  status?: EventStatus;
}

// Form errors interface
interface FormErrors {
  title?: string;
  startDateTime?: string;
  endDateTime?: string;
  link?: string;
  venue?: string;
  maxAttendees?: string;
  status?: string;
  submit?: string;
}

// Date/Time utility functions
const formatDateTimeForInput = (dateTime: string): string => {
  if (!dateTime) return "";
  
  try {
    const date = new Date(dateTime);
    
    // Handle invalid dates
    if (isNaN(date.getTime())) {
      console.warn('Invalid date provided to formatDateTimeForInput:', dateTime);
      return "";
    }
    
    // Get local date components
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    
    // Format: YYYY-MM-DDTHH:mm (local time)
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  } catch (error) {
    console.error('Error formatting date for input:', error);
    return "";
  }
};

const formatInputDateTimeToISO = (inputDateTime: string): string => {
  if (!inputDateTime) return "";
  
  try {
    // Create date from input (input is in local time)
    const date = new Date(inputDateTime);
    
    // Handle invalid dates
    if (isNaN(date.getTime())) {
      console.warn('Invalid date provided to formatInputDateTimeToISO:', inputDateTime);
      return "";
    }
    
    // Return ISO string (this will be in UTC)
    return date.toISOString();
  } catch (error) {
    console.error('Error converting input date to ISO:', error);
    return "";
  }
};

const formatDateTimeForDisplay = (dateTime: string): string => {
  if (!dateTime) return "N/A";
  
  try {
    const date = new Date(dateTime);
    
    if (isNaN(date.getTime())) {
      return "Invalid Date";
    }
    
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  } catch (error) {
    console.error('Error formatting date for display:', error);
    return "Invalid Date";
  }
};

// Helper function to transform API response to Organization format
const transformApiResponseToOrganization = (apiData: ApiOrganizationResponse): Organization => {
  return {
    id: apiData.db.id,
    name: apiData.db.name,
    slug: apiData.db.slug,
    logo: apiData.db.logo,
    status: apiData.db.status,
  };
};

// API functions
const fetchOrganizations = async (api: ReturnType<typeof useApi>, page: number = 1, limit: number = 10): Promise<{ data: Organization[]; total: number }> => {
  const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
  if (!backendUrl) {
    throw new Error('Backend URL not configured');
  }

  try {
    const response = await api.get(`${backendUrl}/api/organization/fetch-many?page=${page}&limit=${limit}`);
    const data = response.data;
    
    let transformedData: Organization[] = [];
    if (data.data && Array.isArray(data.data)) {
      transformedData = data.data.map((item: ApiOrganizationResponse) => 
        transformApiResponseToOrganization(item)
      );
    }
    
    return { 
      data: transformedData, 
      total: data.meta?.total || data.total || 0 
    };
  } catch (error) {
    console.error('Error fetching organizations:', error);
    return { data: [], total: 0 };
  }
};

const searchOrganizations = async (api: ReturnType<typeof useApi>, query: string, page: number = 1, limit: number = 10): Promise<{ data: Organization[]; total: number }> => {
  const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
  if (!backendUrl) {
    throw new Error('Backend URL not configured');
  }

  try {
    const response = await api.get(`${backendUrl}/api/organization/search?query=${encodeURIComponent(query)}&page=${page}&limit=${limit}`);
    const data = response.data;
    
    let transformedData: Organization[] = [];
    if (data.data && Array.isArray(data.data)) {
      transformedData = data.data.map((item: ApiOrganizationResponse) => 
        transformApiResponseToOrganization(item)
      );
    }
    
    return { 
      data: transformedData, 
      total: data.meta?.total || data.total || 0 
    };
  } catch (error) {
    console.error('Error searching organizations:', error);
    return { data: [], total: 0 };
  }
};

const fetchDepartmentsByOrg = async (api: ReturnType<typeof useApi>, organizationId: string, page: number = 1, limit: number = 10): Promise<{ data: Department[]; total: number }> => {
  const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
  if (!backendUrl) {
    throw new Error('Backend URL not configured');
  }

  try {
    const response = await api.get(`${backendUrl}/api/department/fetch-by-org/${organizationId}?page=${page}&limit=${limit}`);
    const data = response.data;
    
    return { 
      data: data.data || [], 
      total: data.meta?.total || data.total || 0 
    };
  } catch (error) {
    console.error('Error fetching departments:', error);
    return { data: [], total: 0 };
  }
};

const fetchMembers = async (api: ReturnType<typeof useApi>, organizationId: string, page: number = 1, limit: number = 10): Promise<{ data: User[]; total: number }> => {
  const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
  if (!backendUrl) {
    throw new Error('Backend URL not configured');
  }

  try {
    const response = await api.get(`${backendUrl}/api/organization/members/${organizationId}?page=${page}&limit=${limit}`);
    const data = response.data;
    
    return { 
      data: data.members || [], 
      total: data.meta?.total || data.total || 0 
    };
  } catch (error) {
    console.error('Error fetching members:', error);
    return { data: [], total: 0 };
  }
};

const searchMembers = async (api: ReturnType<typeof useApi>, organizationId: string, query: string, page: number = 1, limit: number = 10): Promise<{ data: User[]; total: number }> => {
  const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
  if (!backendUrl) {
    throw new Error('Backend URL not configured');
  }

  try {
    const response = await api.get(`${backendUrl}/api/organization/members/${organizationId}/search?query=${encodeURIComponent(query)}&page=${page}&limit=${limit}`);
    const data = response.data;
    
    return { 
      data: data.members || [], 
      total: data.meta?.total || data.total || 0 
    };
  } catch (error) {
    console.error('Error searching members:', error);
    return { data: [], total: 0 };
  }
};

// Department Dropdown Component
const DepartmentDropdown: React.FC<{
  value: string;
  onChange: (deptId: string, dept: Department) => void;
  disabled?: boolean;
  error?: string;
  placeholder?: string;
  organizationId: string;
  selectedDeptName?: string;
  onReset?: React.RefObject<{ reset: () => void } | null>;
}> = ({ value, onChange, disabled = false, error, placeholder = "Search and select department (optional)...", organizationId, selectedDeptName, onReset }) => {
  const api = useApi();
  const [isOpen, setIsOpen] = useState(false);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(false);
  const [displayValue, setDisplayValue] = useState(selectedDeptName || "");
  const dropdownRef = useRef<HTMLDivElement>(null);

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
    if (selectedDeptName) {
      setDisplayValue(selectedDeptName);
    }
  }, [selectedDeptName]);

  useEffect(() => {
    if (onReset) {
      const resetDropdown = () => {
        setDisplayValue("");
        setIsOpen(false);
      };
      (onReset as any).current = { reset: resetDropdown };
    }
  }, [onReset]);

  const fetchInitialDepartments = async () => {
    if (!organizationId) return;
    
    try {
      setLoading(true);
      const result = await fetchDepartmentsByOrg(api, organizationId, 1, 20);
      setDepartments(result.data);
    } catch (error) {
      console.error('Error fetching departments:', error);
      setDepartments([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDeptSelect = (dept: Department | null) => {
    if (dept) {
      setDisplayValue(dept.name);
      onChange(dept.id, dept);
    } else {
      setDisplayValue("None (No Department)");
      onChange("", {} as Department);
    }
    setIsOpen(false);
  };

  const handleInputFocus = () => {
    setIsOpen(true);
    if (departments.length === 0 && organizationId) {
      fetchInitialDepartments();
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="relative">
        <input
          type="text"
          placeholder={organizationId ? placeholder : "Select organization first..."}
          value={displayValue}
          onFocus={handleInputFocus}
          readOnly
          disabled={disabled || !organizationId}
          className={`
            w-full px-4 py-3 pr-10 rounded-xl border transition-all duration-200 cursor-pointer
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

      {isOpen && organizationId && (
        <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl shadow-lg max-h-60 overflow-y-auto">
          {loading ? (
            <div className="p-4 flex items-center justify-center">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
              <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">Loading departments...</span>
            </div>
          ) : (
            <div className="py-1">
              <button
                className="w-full px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-3 transition-colors border-b border-gray-200 dark:border-gray-600"
                onClick={() => handleDeptSelect(null)}
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gray-500 to-gray-600 flex items-center justify-center text-white text-sm font-medium">
                  <X className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                    None (No Department)
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    Organization-wide meeting
                  </p>
                </div>
              </button>
              {departments.map((dept) => (
                <button
                  key={dept.id}
                  className="w-full px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-3 transition-colors"
                  onClick={() => handleDeptSelect(dept)}
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-500 to-blue-600 flex items-center justify-center text-white text-sm font-medium">
                    {dept.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {dept.name}
                    </p>
                    {dept.description && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                        {dept.description}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Multi User Selector Component (for memberEmails)
const MultiUserSelector: React.FC<{
  organizationId: string;
  value: string[];
  onChange: (emails: string[], users: User[]) => void;
  disabled?: boolean;
  error?: string;
  placeholder?: string;
  initialUsers?: User[];
}> = ({ organizationId, value, onChange, disabled = false, error, placeholder = "Search and add members...", initialUsers = [] }) => {
  const api = useApi();
  const [selectedUsers, setSelectedUsers] = useState<User[]>(initialUsers);
  const [searchQuery, setSearchQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  const initializationRef = useRef(true);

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
    const currentEmails = selectedUsers.map(u => u.email).sort();
    const initialEmails = initialUsers.map(u => u.email).sort();
    
    if (JSON.stringify(currentEmails) !== JSON.stringify(initialEmails)) {
      setSelectedUsers(initialUsers);
    }
  }, [initialUsers]);

  useEffect(() => {
    if (initializationRef.current) {
      initializationRef.current = false;
      return;
    }
    
    const currentEmails = selectedUsers.map((u) => u.email);
    if (JSON.stringify(currentEmails.sort()) !== JSON.stringify([...value].sort())) {
      onChange(currentEmails, selectedUsers);
    }
  }, [selectedUsers]);

  useEffect(() => {
    if (organizationId && isOpen && users.length === 0 && !loading) {
      fetchInitialUsers();
    }
  }, [organizationId, isOpen]);

  const fetchInitialUsers = async () => {
    if (!organizationId) {
      setFetchError("Please select an organization first");
      setUsers([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setFetchError(null);
      const result = await fetchMembers(api, organizationId, 1, 10);
      setUsers(result.data.filter((u) => !selectedUsers.some((s) => s.id === u.id)));
    } catch (error) {
      console.error('Error fetching users:', error);
      setFetchError("Failed to load users. Please try again.");
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const searchUsers = async (query: string) => {
    if (!query.trim()) {
      await fetchInitialUsers();
      return;
    }
    if (!organizationId) {
      setFetchError("Please select an organization first");
      setUsers([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setFetchError(null);
      const result = await searchMembers(api, organizationId, query, 1, 10);
      setUsers(result.data.filter((u) => !selectedUsers.some((s) => s.id === u.id)));
    } catch (error) {
      console.error('Error searching users:', error);
      setFetchError("Failed to search users. Please try again.");
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled) return;
    const query = e.target.value;
    setSearchQuery(query);
    const timeoutId = setTimeout(() => {
      searchUsers(query);
    }, 300);
    return () => clearTimeout(timeoutId);
  };

  const handleUserSelect = (user: User) => {
    const newSelectedUsers = [...selectedUsers, user];
    setSelectedUsers(newSelectedUsers);
    setSearchQuery("");
    setUsers(users.filter((u) => u.id !== user.id));
    setIsOpen(true);
  };

  const removeUser = (id: string) => {
    const removed = selectedUsers.find((u) => u.id === id);
    const newSelectedUsers = selectedUsers.filter((u) => u.id !== id);
    setSelectedUsers(newSelectedUsers);
    if (removed && users.every((u) => u.id !== removed.id)) {
      setUsers([...users, removed]);
    }
  };

  const handleInputFocus = () => {
    if (disabled) return;
    setIsOpen(true);
    if (organizationId && users.length === 0 && !loading) {
      fetchInitialUsers();
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <div
        className={`
          w-full min-h-[48px] px-4 py-3 rounded-xl border transition-all duration-200 flex flex-wrap gap-2 items-center
          text-gray-900 dark:text-white 
          bg-white dark:bg-gray-800 
          ${error 
            ? "border-red-300 dark:border-red-600" 
            : "border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500"
          }
          ${disabled ? "opacity-50 cursor-not-allowed bg-gray-50 dark:bg-gray-700" : ""}
        `}
      >
        {selectedUsers.map((user) => (
          <div
            key={user.id}
            className="flex items-center gap-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 px-2 py-1 rounded-full text-sm font-medium"
          >
            {user.firstName} {user.lastName}
            {!disabled && (
              <button onClick={() => removeUser(user.id)} className="ml-1 hover:text-red-600">
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        ))}
        {!disabled ? (
          <input
            type="text"
            className="flex-1 bg-transparent outline-none placeholder-gray-400 dark:placeholder-gray-500 min-w-[200px]"
            placeholder={selectedUsers.length === 0 ? placeholder : ""}
            value={searchQuery}
            onChange={handleInputChange}
            onFocus={handleInputFocus}
          />
        ) : (
          selectedUsers.length === 0 && <span className="text-gray-400 dark:text-gray-500">Select organization first...</span>
        )}
      </div>

      {error && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{error}</p>}
      {fetchError && !error && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{fetchError}</p>}

      {isOpen && !disabled && (
        <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl shadow-lg max-h-60 overflow-y-auto">
          {loading ? (
            <div className="p-4 flex items-center justify-center">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
              <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">Searching users...</span>
            </div>
          ) : !organizationId ? (
            <div className="p-4 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Please select an organization to load users
              </p>
            </div>
          ) : users.length > 0 ? (
            <div className="py-1">
              {users.map((user) => (
                <button
                  key={user.id}
                  className="w-full px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-3 transition-colors"
                  onClick={() => handleUserSelect(user)}
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-sm font-medium">
                    {(user.firstName.charAt(0) + user.lastName.charAt(0)).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {user.firstName} {user.lastName}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                      {user.email}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="p-4 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {searchQuery ? `No users found for "${searchQuery}"` : "No users available"}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Common UI Components
const Label: React.FC<{ children: React.ReactNode; htmlFor?: string; required?: boolean }> = ({
  children,
  htmlFor,
  required = false,
}) => (
  <label
    htmlFor={htmlFor}
    className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
  >
    {children}
    {required && <span className="text-red-500 ml-1">*</span>}
  </label>
);

const Input: React.FC<{
  id?: string;
  type?: string;
  placeholder?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  disabled?: boolean;
  error?: string;
  className?: string;
  min?: string;
}> = ({ id, type = "text", placeholder, value, onChange, disabled = false, error, className = "", min }) => (
  <div>
    {type === "textarea" ? (
      <textarea
        id={id}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        disabled={disabled}
        className={`
          w-full px-4 py-3 rounded-xl border transition-all duration-200 
          text-gray-900 dark:text-white 
          bg-white dark:bg-gray-800 
          placeholder-gray-400 dark:placeholder-gray-500
          focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
          disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-50 dark:disabled:bg-gray-700
          ${error
            ? "border-red-300 dark:border-red-600 focus:ring-red-500"
            : "border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500"
          }
          ${className}
        `}
      />
    ) : (
      <input
        id={id}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        disabled={disabled}
        min={min}
        className={`
          w-full px-4 py-3 rounded-xl border transition-all duration-200 
          text-gray-900 dark:text-white 
          bg-white dark:bg-gray-800 
          placeholder-gray-400 dark:placeholder-gray-500
          focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
          disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-50 dark:disabled:bg-gray-700
          ${error
            ? "border-red-300 dark:border-red-600 focus:ring-red-500"
            : "border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500"
          }
          ${className}
        `}
      />
    )}
    {error && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{error}</p>}
  </div>
);

const Select: React.FC<{
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  disabled?: boolean;
  options: readonly { value: string; label: string }[];
  error?: string;
}> = ({ value, onChange, disabled = false, options, error }) => (
  <div>
    <select
      value={value}
      onChange={onChange}
      disabled={disabled}
      className={`
        w-full px-4 py-3 rounded-xl border transition-all duration-200
        bg-white dark:bg-gray-800 
        text-gray-900 dark:text-white 
        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
        hover:border-gray-400 dark:hover:border-gray-500
        disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-50 dark:disabled:bg-gray-700
        ${error
          ? "border-red-300 dark:border-red-600 focus:ring-red-500"
          : "border-gray-300 dark:border-gray-600"
        }
      `}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
    {error && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{error}</p>}
  </div>
);

const Button: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "primary" | "secondary";
  size?: "sm" | "md" | "lg";
  type?: "button" | "submit";
  className?: string;
}> = ({
  children,
  onClick,
  disabled = false,
  variant = "primary",
  size = "md",
  type = "button",
  className = "",
}) => {
  const baseClasses =
    "inline-flex items-center justify-center font-medium rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed";

  const variants = {
    primary:
      "bg-blue-600 hover:bg-blue-700 text-white focus:ring-blue-500 shadow-lg hover:shadow-xl",
    secondary:
      "bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 focus:ring-gray-500",
  };

  const sizes = {
    sm: "px-4 py-2 text-sm",
    md: "px-6 py-3 text-sm",
    lg: "px-8 py-4 text-base",
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${baseClasses} ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
    </button>
  );
};

const Modal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}> = ({ isOpen, onClose, children, className = "" }) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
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
      <div
        className={`
          relative w-full max-h-[90vh] overflow-y-auto mx-4
          bg-white dark:bg-gray-900 
          rounded-2xl shadow-2xl
          border border-gray-200 dark:border-gray-700
          transform transition-all duration-300 scale-100
          animate-in zoom-in-95 duration-200
          ${className}
        `}
      >
        {children}
      </div>
    </div>
  ); 
};

// Main Meeting Modal Component
export default function MeetingModal({ isOpen, onClose, mode, meeting, onSuccess, loading = false }: MeetingModalProps) {
  const api = useApi();
  const { user: loggedInUser } = useUser();
  const { organization, membership } = useOrganization();
  const { selectedDepartment: contextDepartment } = useDepartment();

  const [formData, setFormData] = useState<MeetingFormData>({
    title: "",
    description: "",
    departmentId: "",
    memberEmails: [],
    startDateTime: "",
    endDateTime: "",
    type: MeetingType.online,
    meetingPlatform: MeetingPlatform.zoom,
    link: "",
    venue: "",
    maxAttendees: "",
    status: EventStatus.scheduled,
  });

  const [meetingLevel, setMeetingLevel] = useState<"organization" | "department">("organization");
  const [saveLoading, setSaveLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [selectedDepartment, setSelectedDepartment] = useState<Department | null>(null);
  const [selectedMembers, setSelectedMembers] = useState<User[]>([]);
  
  const deptDropdownResetRef = useRef<{ reset: () => void }>(null);

  // Determine if user is a viewer
  const isViewer = membership?.role === 'org:viewer';

  // Override mode for org:viewer to always be view
  const effectiveMode = isViewer ? 'view' : mode;

  // Determine if department selection is read-only
  const isMemberRole = membership?.role === 'org:member';
  const isDepartmentReadOnly = isMemberRole && meetingLevel === "department" && effectiveMode !== 'view';

  // Update department when meeting level changes
  useEffect(() => {
    if (effectiveMode !== 'view' && meetingLevel === "department" && isMemberRole && contextDepartment && !contextDepartment.isFallback) {
      setFormData((prev) => ({
        ...prev,
        departmentId: contextDepartment.id,
      }));
      setSelectedDepartment({
        id: contextDepartment.id,
        name: contextDepartment.name,
        organizationId: organization?.id || '',
      });
    } else if (meetingLevel === "organization") {
      setFormData((prev) => ({
        ...prev,
        departmentId: "",
      }));
      setSelectedDepartment(null);
      if (deptDropdownResetRef.current) {
        deptDropdownResetRef.current.reset();
      }
    }
  }, [meetingLevel, contextDepartment, isMemberRole, effectiveMode, organization?.id]);

  const createMeeting = async (api: ReturnType<typeof useApi>, meetingData: Partial<Meeting> & { memberEmails?: string[] }): Promise<Meeting> => {
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      throw new Error('Backend URL not configured');
    }

    const payload = {
      ...meetingData,
      organizationId: organization?.id,
      createdById: loggedInUser?.id,
      createdByUserId: loggedInUser?.id,
    };

    // Remove status from payload for create
    delete payload.status;

    console.log("Creating meeting with data:", payload);
    const response = await api.post(`${backendUrl}/api/meeting/create`, payload);
    return response.data.meeting;
  };

  const updateMeeting = async (api: ReturnType<typeof useApi>, id: string, meetingData: Partial<Meeting> & { memberEmails?: string[] }): Promise<Meeting> => {
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      throw new Error('Backend URL not configured');
    }

    const payload = {
      ...meetingData,
      organizationId: organization?.id,
      createdById: loggedInUser?.id,
      createdByUserId: loggedInUser?.id,
    };

    console.log("Updating meeting with data:", payload);
    const response = await api.put(`${backendUrl}/api/meeting/update/${id}`, payload);
    return response.data.meeting;
  };

  const handleMembersChange = useCallback((emails: string[], users: User[]) => {
    const currentEmails = [...formData.memberEmails].sort();
    const newEmails = [...emails].sort();
    
    if (JSON.stringify(currentEmails) !== JSON.stringify(newEmails)) {
      setFormData((prev) => ({ ...prev, memberEmails: emails }));
      setSelectedMembers(users);
    }
  }, [formData.memberEmails]);

  // Debug effect to log datetime values
  useEffect(() => {
    if (meeting && isOpen) {
      console.log('Meeting datetime values:', {
        originalStart: meeting.startDateTime,
        originalEnd: meeting.endDateTime,
        formattedStart: formatDateTimeForInput(meeting.startDateTime),
        formattedEnd: formatDateTimeForInput(meeting.endDateTime || "")
      });
    }
  }, [meeting, isOpen]);

  useEffect(() => {
    if (effectiveMode === "add") {
      setFormData({
        title: "",
        description: "",
        departmentId: "",
        memberEmails: [],
        startDateTime: "",
        endDateTime: "",
        type: MeetingType.online,
        meetingPlatform: MeetingPlatform.zoom,
        link: "",
        venue: "",
        maxAttendees: "",
      });
      setSelectedDepartment(null);
      setSelectedMembers([]);
      setMeetingLevel("organization");
    } else if (meeting && (effectiveMode === "edit" || effectiveMode === "view")) {
      const formattedStartDateTime = formatDateTimeForInput(meeting.startDateTime);
      const formattedEndDateTime = formatDateTimeForInput(meeting.endDateTime || "");

      console.log('Setting form data:', {
        originalStart: meeting.startDateTime,
        formattedStart: formattedStartDateTime,
        originalEnd: meeting.endDateTime,
        formattedEnd: formattedEndDateTime
      });

      setFormData({
        title: meeting.title,
        description: meeting.description || "",
        departmentId: meeting.departmentId || "",
        memberEmails: meeting.members?.map(m => m.email) || [],
        startDateTime: formattedStartDateTime,
        endDateTime: formattedEndDateTime,
        type: meeting.type,
        meetingPlatform: meeting.meetingPlatform,
        link: meeting.link || "",
        venue: meeting.venue || "",
        maxAttendees: meeting.maxAttendees?.toString() || "",
        status: meeting.status,
      });
      setSelectedDepartment(meeting.department ? {
        id: meeting.department.id,
        name: meeting.department.name,
        organizationId: meeting.organizationId
      } : null);
      setSelectedMembers(meeting.members.map(member => ({
        id: member.id,
        email: member.email,
        firstName: member.email.split('@')[0],
        lastName: ""
      })));
      setMeetingLevel(meeting.departmentId ? "department" : "organization");
    }
    setErrors({});
  }, [meeting, effectiveMode, isOpen]);

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      departmentId: "",
      memberEmails: [],
      startDateTime: "",
      endDateTime: "",
      type: MeetingType.online,
      meetingPlatform: MeetingPlatform.zoom,
      link: "",
      venue: "",
      maxAttendees: "",
    });
    setSelectedDepartment(null);
    setSelectedMembers([]);
    setMeetingLevel("organization");
    setErrors({});
    if (deptDropdownResetRef.current) {
      deptDropdownResetRef.current.reset();
    }
  };

  useEffect(() => {
    if (!isOpen) {
      resetForm();
    }
  }, [isOpen]);

  const handleInputChange = (field: keyof MeetingFormData) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const value = e.target.value;
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    if (field === "startDateTime" || field === "endDateTime") {
      const now = new Date();
      const selectedDate = new Date(value);

      if (field === "startDateTime" && value && effectiveMode === "add" && selectedDate <= now) {
        setErrors((prev) => ({
          ...prev,
          startDateTime: "Start date and time must be in the future",
        }));
      } else if (field === "endDateTime" && value && formData.startDateTime) {
        const startDate = new Date(formData.startDateTime);
        if (selectedDate <= startDate) {
          setErrors((prev) => ({
            ...prev,
            endDateTime: "End time must be after start time",
          }));
        } else if (effectiveMode === "add" && selectedDate <= now) {
          setErrors((prev) => ({
            ...prev,
            endDateTime: "End date and time must be in the future",
          }));
        } else {
          setErrors((prev) => ({
            ...prev,
            endDateTime: undefined,
          }));
        }
      } else {
        setErrors((prev) => ({
          ...prev,
          [field]: undefined,
        }));
      }
    } else if (field === "status" && !value) {
      setErrors((prev) => ({
        ...prev,
        status: "Status is required",
      }));
    } else if (errors[field as keyof FormErrors]) {
      setErrors((prev) => ({
        ...prev,
        [field as keyof FormErrors]: undefined,
      }));
    }
  };

  const handleDepartmentSelect = (deptId: string, dept: Department) => {
    setFormData(prev => ({ ...prev, departmentId: deptId }));
    setSelectedDepartment(dept.id ? dept : null);
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};
    const now = new Date();

    if (!formData.title.trim()) {
      newErrors.title = "Meeting title is required";
    }

    if (!formData.startDateTime) {
      newErrors.startDateTime = "Start date and time is required";
    } else if (effectiveMode === "add") {
      const startDate = new Date(formData.startDateTime);
      if (startDate <= now) {
        newErrors.startDateTime = "Start date and time must be in the future";
      }
    }

    if (formData.endDateTime && formData.startDateTime) {
      const startDate = new Date(formData.startDateTime);
      const endDate = new Date(formData.endDateTime);
      if (endDate <= startDate) {
        newErrors.endDateTime = "End time must be after start time";
      } else if (effectiveMode === "add" && endDate <= now) {
        newErrors.endDateTime = "End date and time must be in the future";
      }
    }

    if (formData.type === MeetingType.online && !formData.link.trim()) {
      newErrors.link = "Meeting link is required for online meetings";
    }

    if (formData.type === MeetingType.offline && !formData.venue.trim()) {
      newErrors.venue = "Venue is required for offline meetings";
    }

    if (formData.maxAttendees && parseInt(formData.maxAttendees) <= 0) {
      newErrors.maxAttendees = "Max attendees must be greater than 0";
    }

    if (effectiveMode === "edit" && !formData.status) {
      newErrors.status = "Status is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    try {
      setSaveLoading(true);

      const meetingData: Partial<Meeting> & { memberEmails?: string[] } = {
        title: formData.title.trim(),
        description: formData.description.trim() || undefined,
        departmentId: formData.departmentId || undefined,
        memberEmails: formData.memberEmails,
        startDateTime: formatInputDateTimeToISO(formData.startDateTime),
        endDateTime: formData.endDateTime ? formatInputDateTimeToISO(formData.endDateTime) : undefined,
        type: formData.type,
        meetingPlatform: formData.meetingPlatform,
        link: formData.link.trim() || undefined,
        venue: formData.venue.trim() || undefined,
        maxAttendees: formData.maxAttendees ? parseInt(formData.maxAttendees) : undefined,
      };

      if (effectiveMode === "edit") {
        meetingData.status = formData.status;
      }

      console.log('Saving meeting data:', {
        formStart: formData.startDateTime,
        formEnd: formData.endDateTime,
        isoStart: formatInputDateTimeToISO(formData.startDateTime),
        isoEnd: formatInputDateTimeToISO(formData.endDateTime)
      });

      if (effectiveMode === "edit" && meeting) {
        await updateMeeting(api, meeting.id, meetingData);
        toast.success(`Successfully updated ${formData.title}!`);
      } else {
        await createMeeting(api, meetingData);
        toast.success(`Successfully created ${formData.title}!`);
      }

      setSaveLoading(false);
      onSuccess?.();
      onClose();
      
    } catch (error: any) {
      console.error('Error saving meeting:', error);
      const errorMessage = error.response?.data?.message || error.response?.data?.error || error.message || 'Failed to save meeting';
      setErrors({ submit: errorMessage });
      toast.error(errorMessage);
      setSaveLoading(false);
    }
  };

  const getModalConfig = () => {
    switch (effectiveMode) {
      case "add":
        return {
          title: "Schedule New Meeting",
          icon: <Plus className="w-5 h-5" />,
          description: "Create a new meeting",
        };
      case "edit":
        return {
          title: "Edit Meeting",
          icon: <Settings className="w-5 h-5" />,
          description: `Update ${meeting?.title || "meeting"} details`,
        };
      case "view":
        return {
          title: "Meeting Details",
          icon: <Calendar className="w-5 h-5" />,
          description: `View ${meeting?.title || "meeting"} details`,
        };
      default:
        return {
          title: "Meeting",
          icon: <Calendar className="w-5 h-5" />,
          description: "",
        };
    }
  };

  const config = getModalConfig();
  const isReadOnly = effectiveMode === "view";

  const meetingTypeOptions = [
    { value: MeetingType.online, label: "Online" },
    { value: MeetingType.offline, label: "Offline" },
    { value: MeetingType.hybrid, label: "Hybrid" },
  ];

  const meetingPlatformOptions = [
    { value: MeetingPlatform.zoom, label: "Zoom" },
    { value: MeetingPlatform.teams, label: "Microsoft Teams" },
    { value: MeetingPlatform.meet, label: "Google Meet" },
    { value: MeetingPlatform.other, label: "Other" },
  ];

  const statusOptions = [
    { value: EventStatus.scheduled, label: "Scheduled" },
    { value: EventStatus.in_progress, label: "In Progress" },
    { value: EventStatus.completed, label: "Completed" },
    { value: EventStatus.cancelled, label: "Cancelled" },
  ];

  const meetingLevelOptions = [
    { value: "organization", label: "Organization Level" },
    { value: "department", label: "Department Level" },
  ];

  const getStatusColor = (status: EventStatus) => {
    switch (status) {
      case EventStatus.scheduled:
        return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
      case EventStatus.in_progress:
        return "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400";
      case EventStatus.completed:
        return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
      case EventStatus.cancelled:
        return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";
      default:
        return "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400";
    }
  };

  const getMeetingTypeIcon = (type: MeetingType) => {
    switch (type) {
      case MeetingType.online:
        return <LinkIcon className="w-4 h-4" />;
      case MeetingType.offline:
        return <MapPin className="w-4 h-4" />;
      case MeetingType.hybrid:
        return <Users className="w-4 h-4" />;
      default:
        return <Calendar className="w-4 h-4" />;
    }
  };

  return (
    <>
      <Toaster />
      <Modal isOpen={isOpen} onClose={onClose} className="max-w-6xl">
        <div className="p-6 lg:p-8">
          <div className="flex items-center justify-between mb-6 pb-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 text-white shadow-lg">
                {config.icon}
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{config.title}</h2>
                {config.description && (
                  <p className="text-gray-500 dark:text-gray-400 mt-1">{config.description}</p>
                )}
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {effectiveMode === "view" && meeting && (
            <div className="mb-8">
              <div className="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
                <div className="mb-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{meeting.title}</h3>
                      {meeting.description && (
                        <p className="text-gray-600 dark:text-gray-400 mb-4">{meeting.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-flex items-center px-3 py-1.5 rounded-xl text-sm font-medium ${getStatusColor(meeting.status)}`}
                      >
                        {meeting.status.replace('_', ' ').toUpperCase()}
                      </span>
                      <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm font-medium bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300">
                        {getMeetingTypeIcon(meeting.type)}
                        {meeting.type.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                    <Clock className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Start Time</p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {formatDateTimeForDisplay(meeting.startDateTime)}
                    </p>
                  </div>
                  {meeting.endDateTime && (
                    <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                      <Clock className="w-6 h-6 text-purple-500 mx-auto mb-2" />
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">End Time</p>
                      <p className="text-lg font-semibold text-gray-900 dark:text-white">
                        {formatDateTimeForDisplay(meeting.endDateTime)}
                      </p>
                    </div>
                  )}
                  <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                    <Users className="w-6 h-6 text-green-500 mx-auto mb-2" />
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Platform</p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {meetingPlatformOptions.find(p => p.value === meeting.meetingPlatform)?.label || meeting.meetingPlatform}
                    </p>
                  </div>
                  {meeting.maxAttendees && (
                    <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                      <Users className="w-6 h-6 text-orange-500 mx-auto mb-2" />
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Max Attendees</p>
                      <p className="text-lg font-semibold text-gray-900 dark:text-white">
                        {meeting.maxAttendees}
                      </p>
                    </div>
                  )}
                  {meeting.link && (
                    <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                      <LinkIcon className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Meeting Link</p>
                      <a 
                        href={meeting.link} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-lg font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        Join Meeting
                      </a>
                    </div>
                  )}
                  {meeting.venue && (
                    <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                      <MapPin className="w-6 h-6 text-red-500 mx-auto mb-2" />
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Venue</p>
                      <p className="text-lg font-semibold text-gray-900 dark:text-white">
                        {meeting.venue}
                      </p>
                    </div>
                  )}
                  {meeting.members && meeting.members.length > 0 && (
                    <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                      <Users className="w-6 h-6 text-purple-500 mx-auto mb-2" />
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Invited Members</p>
                      <div className="flex flex-wrap gap-2 mt-2 justify-center">
                        {meeting.members.map((member) => (
                          <span
                            key={member.id}
                            className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                          >
                            {member.email}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {meeting.department && (
                    <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                      <Users className="w-6 h-6 text-teal-500 mx-auto mb-2" />
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Department</p>
                      <p className="text-lg font-semibold text-gray-900 dark:text-white">
                        {meeting.department.name}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="lg:col-span-2">
                <Label htmlFor="title" required={!isReadOnly}>
                  Meeting Title
                </Label>
                <Input
                  id="title"
                  type="text"
                  placeholder="Enter meeting title"
                  value={formData.title}
                  onChange={handleInputChange("title")}
                  disabled={isReadOnly || saveLoading}
                  error={errors.title}
                />
              </div>

              <div>
                <Label htmlFor="meetingLevel" required={!isReadOnly}>
                  Meeting Level
                </Label>
                <Select
                  value={meetingLevel}
                  onChange={(e) => setMeetingLevel(e.target.value as "organization" | "department")}
                  disabled={isReadOnly || saveLoading}
                  options={meetingLevelOptions}
                />
              </div>

              <div>
                <Label htmlFor="departmentId">
                  Department (Optional)
                </Label>
                {isReadOnly ? (
                  <Input
                    id="departmentId"
                    type="text"
                    placeholder="Department"
                    value={selectedDepartment?.name || "None (Organization-wide)"}
                    onChange={() => {}}
                    disabled={true}
                  />
                ) : meetingLevel === "organization" ? (
                  <Input
                    id="departmentId"
                    type="text"
                    placeholder="Department"
                    value="None (Organization-wide)"
                    onChange={() => {}}
                    disabled={true}
                  />
                ) : isDepartmentReadOnly ? (
                  <Input
                    id="departmentId"
                    type="text"
                    placeholder="Department"
                    value={contextDepartment?.name || "None (No Department)"}
                    onChange={() => {}}
                    disabled={true}
                  />
                ) : (
                  <DepartmentDropdown
                    value={formData.departmentId}
                    onChange={handleDepartmentSelect}
                    disabled={saveLoading}
                    organizationId={organization?.id || ""}
                    selectedDeptName={selectedDepartment?.name}
                    onReset={deptDropdownResetRef}
                  />
                )}
              </div>

              <div className="lg:col-span-2">
                <Label htmlFor="memberEmails">
                  Invite Members (Optional)
                </Label>
                <MultiUserSelector
                  organizationId={organization?.id || ""}
                  value={formData.memberEmails}
                  onChange={handleMembersChange}
                  disabled={isReadOnly || saveLoading}
                  initialUsers={selectedMembers}
                />
              </div>

              <div>
                <Label htmlFor="startDateTime" required={!isReadOnly}>
                  Start Date & Time
                </Label>
                <Input
                  id="startDateTime"
                  type="datetime-local"
                  placeholder="Select start date and time"
                  value={formData.startDateTime}
                  onChange={handleInputChange("startDateTime")}
                  disabled={isReadOnly || saveLoading}
                  error={errors.startDateTime}
                  min={effectiveMode === "add" ? new Date().toISOString().slice(0, 16) : undefined}
                />
                {formData.startDateTime && (
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Displaying: {formData.startDateTime}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="endDateTime">
                  End Date & Time (Optional)
                </Label>
                <Input
                  id="endDateTime"
                  type="datetime-local"
                  placeholder="Select end date and time"
                  value={formData.endDateTime}
                  onChange={handleInputChange("endDateTime")}
                  disabled={isReadOnly || saveLoading}
                  error={errors.endDateTime}
                  min={formData.startDateTime || (effectiveMode === "add" ? new Date().toISOString().slice(0, 16) : undefined)}
                />
                {formData.endDateTime && (
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Displaying: {formData.endDateTime}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="type" required={!isReadOnly}>
                  Meeting Type
                </Label>
                <Select
                  value={formData.type}
                  onChange={handleInputChange("type")}
                  disabled={isReadOnly || saveLoading}
                  options={meetingTypeOptions}
                />
              </div>

              <div>
                <Label htmlFor="meetingPlatform" required={!isReadOnly}>
                  Meeting Platform
                </Label>
                <Select
                  value={formData.meetingPlatform}
                  onChange={handleInputChange("meetingPlatform")}
                  disabled={isReadOnly || saveLoading}
                  options={meetingPlatformOptions}
                />
              </div>

              {(formData.type === MeetingType.online || formData.type === MeetingType.hybrid) && (
                <div>
                  <Label htmlFor="link" required={!isReadOnly && formData.type === MeetingType.online}>
                    Meeting Link
                  </Label>
                  <Input
                    id="link"
                    type="text"
                    placeholder="Enter meeting link"
                    value={formData.link}
                    onChange={handleInputChange("link")}
                    disabled={isReadOnly || saveLoading}
                    error={errors.link}
                  />
                </div>
              )}

              {(formData.type === MeetingType.offline || formData.type === MeetingType.hybrid) && (
                <div>
                  <Label htmlFor="venue" required={!isReadOnly && formData.type === MeetingType.offline}>
                    Venue
                  </Label>
                  <Input
                    id="venue"
                    type="text"
                    placeholder="Enter venue details"
                    value={formData.venue}
                    onChange={handleInputChange("venue")}
                    disabled={isReadOnly || saveLoading}
                    error={errors.venue}
                  />
                </div>
              )}

              <div>
                <Label htmlFor="maxAttendees">
                  Max Attendees (Optional)
                </Label>
                <Input
                  id="maxAttendees"
                  type="number"
                  placeholder="Enter maximum attendees"
                  value={formData.maxAttendees}
                  onChange={handleInputChange("maxAttendees")}
                  disabled={isReadOnly || saveLoading}
                  error={errors.maxAttendees}
                  min="1"
                />
              </div>

              {effectiveMode === "edit" && (
                <div>
                  <Label htmlFor="status" required>
                    Status
                  </Label>
                  <Select
                    value={formData.status || EventStatus.scheduled}
                    onChange={handleInputChange("status")}
                    disabled={isReadOnly || saveLoading}
                    options={statusOptions}
                    error={errors.status}
                  />
                </div>
              )}

              <div className="lg:col-span-2">
                <Label htmlFor="description">
                  Description (Optional)
                </Label>
                <Input
                  id="description"
                  type="textarea"
                  placeholder="Enter meeting description"
                  value={formData.description}
                  onChange={handleInputChange("description")}
                  disabled={isReadOnly || saveLoading}
                  className="min-h-[100px]"
                />
              </div>
            </div>

            {errors.submit && (
              <div className="p-4 bg-red-100 dark:bg-red-900/30 rounded-xl border border-red-300 dark:border-red-600">
                <p className="text-sm text-red-600 dark:text-red-400">{errors.submit}</p>
              </div>
            )}

            {effectiveMode !== "view" && (
              <div className="flex justify-end gap-4 mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
                <Button
                  variant="secondary"
                  onClick={onClose}
                  disabled={saveLoading}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={handleSave}
                  disabled={saveLoading}
                  type="submit"
                >
                  {saveLoading ? (
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Saving...
                    </div>
                  ) : effectiveMode === "edit" ? (
                    "Update Meeting"
                  ) : (
                    "Create Meeting"
                  )}
                </Button>
              </div>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
}