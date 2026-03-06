"use client";

import React, { useState, useEffect, useRef } from "react";
import { FileText, Plus, X, Settings, ChevronDown } from "lucide-react";
import axios from "axios";
import toast, { Toaster } from "react-hot-toast";
import { useApi } from "@/utils/api";
import { useUser, useOrganization } from "@clerk/nextjs";
import { useDepartment } from "../../../context/DepartmentContext";

interface GeneratedContent {
  id: string; 
  organizationId: string;
  departmentId?: string | null;
  meetingId?: string | null;
  createdForId: string;
  type: ContentType;
  content: string;
  subject?: string | null;
  recipientEmail?: string | null;
  metadata?: any;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  organization: { id: string; name: string };
  department?: { id: string; name: string } | null;
  meeting?: { id: string; title: string } | null;
  createdFor: { id: string; email: string };
}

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

interface Meeting {
  id: string;
  title: string;
  organizationId: string;
  departmentId?: string | null;
  startDateTime: string;
}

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

enum ContentType {
  EMAIL = "email",
  DOCUMENT = "document",
  REPORT = "report",
  OTHER = "other",
}

type ModalMode = "add" | "edit" | "view";

interface GeneratedContentModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: ModalMode;
  content?: GeneratedContent | null;
  onSuccess?: () => void;
  loading?: boolean;
}

interface GeneratedContentFormData {
  organizationId: string;
  departmentId?: string;
  meetingId?: string;
  createdForId: string;
  type: ContentType;
  content: string;
  subject?: string;
  recipientEmail?: string;
  metadata?: any;
  isArchived: boolean;
}

interface FormErrors {
  organizationId?: string;
  departmentId?: string;
  meetingId?: string;
  createdForId?: string;
  type?: string;
  content?: string;
  subject?: string;
  recipientEmail?: string;
  submit?: string;
}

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
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
  disabled?: boolean;
  error?: string;
  className?: string;
  name?: string;
}> = ({ id, type = "text", placeholder, value, onChange, disabled = false, error, className = "", name }) => (
  <div>
    {type === "textarea" ? (
      <textarea
        id={id}
        name={name}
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
        name={name}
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
    )}
    {error && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{error}</p>}
  </div>
);

const Select: React.FC<{
  id?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  disabled?: boolean;
  error?: string;
  className?: string;
  children: React.ReactNode;
  name?: string;
}> = ({ id, value, onChange, disabled = false, error, className = "", children, name }) => (
  <div>
    <select
      id={id}
      value={value}
      onChange={onChange}
      disabled={disabled}
      name={name}
      className={`
        w-full px-4 py-3 rounded-xl border transition-all duration-200 
        text-gray-900 dark:text-white 
        bg-white dark:bg-gray-800 
        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
        disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-50 dark:disabled:bg-gray-700
        ${error
          ? "border-red-300 dark:border-red-600 focus:ring-red-500"
          : "border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500"
        }
        ${className}
      `}
    >
      {children}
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

// Department Dropdown Component with RBAC
const DepartmentDropdown: React.FC<{
  value: string;
  onChange: (deptId: string, dept: Department) => void;
  disabled?: boolean;
  error?: string;
  placeholder?: string;
  organizationId: string;
  selectedDeptName?: string;
  onReset?: React.RefObject<{ reset: () => void } | null>;
  userRole: string;
  contextDepartmentId?: string;
  summaryLevel: "organization" | "department";
}> = ({ value, onChange, disabled = false, error, placeholder = "Search and select department...", organizationId, selectedDeptName, onReset, userRole, contextDepartmentId, summaryLevel }) => {
  const api = useApi();
  const [isOpen, setIsOpen] = useState(false);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(false);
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
      (onReset as any).current = { reset: () => {
        setDisplayValue("");
        setIsOpen(false);
      }};
    }
  }, [onReset]);

  const fetchDepartmentsByOrg = async (organizationId: string, page: number = 1, limit: number = 10): Promise<{ data: Department[]; total: number }> => {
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

  const fetchInitialDepartments = async () => {
    if (!organizationId) return;
    
    try {
      setLoading(true);
      const result = await fetchDepartmentsByOrg(organizationId, 1, 20);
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

  const [displayValue, setDisplayValue] = useState(selectedDeptName || "");

  // Determine if department selection should be read-only for members
  const isMemberRole = userRole === 'org:member';
  const isDepartmentReadOnly = isMemberRole && summaryLevel === "department" && !disabled;

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="relative">
        <input
          type="text"
          placeholder={organizationId ? placeholder : "Select organization first..."}
          value={displayValue}
          onFocus={handleInputFocus}
          readOnly
          disabled={disabled || !organizationId || isDepartmentReadOnly}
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

      {isOpen && organizationId && !isDepartmentReadOnly && (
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
                    Organization-wide content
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

// Enhanced Meeting Dropdown Component with proper edit mode handling
const MeetingDropdown: React.FC<{
  value: string;
  onChange: (meetingId: string, meeting: Meeting) => void;
  disabled?: boolean;
  error?: string;
  placeholder?: string;
  organizationId: string;
  selectedMeetingTitle?: string;
  onReset?: React.RefObject<{ reset: () => void } | null>;
  summaryLevel: "organization" | "department";
  userRole: string;
  contextDepartmentId?: string;
  currentDepartmentId?: string; // Add this for edit mode
}> = ({ value, onChange, disabled = false, error, placeholder = "Search and select meeting (optional)...", organizationId, selectedMeetingTitle, onReset, summaryLevel, userRole, contextDepartmentId, currentDepartmentId }) => {
  const api = useApi();
  const [isOpen, setIsOpen] = useState(false);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(false);
  const [displayValue, setDisplayValue] = useState(selectedMeetingTitle || "");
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
    if (selectedMeetingTitle) {
      setDisplayValue(selectedMeetingTitle);
    } else {
      setDisplayValue("");
    }
  }, [selectedMeetingTitle]);

  useEffect(() => {
    if (onReset) {
      (onReset as any).current = { reset: () => {
        setDisplayValue("");
        setIsOpen(false);
        setMeetings([]);
      }};
    }
  }, [onReset]);

  const fetchMeetingsByOrganization = async (orgId: string, page: number = 1, limit: number = 10): Promise<{ data: Meeting[]; total: number }> => {
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      throw new Error('Backend URL not configured');
    }

    try {
      const response = await api.get(`${backendUrl}/api/meeting/by-organization/${orgId}?page=${page}&limit=${limit}`);
      const data = response.data;
      
      return { 
        data: data.data || [], 
        total: data.meta?.total || data.total || 0 
      };
    } catch (error) {
      console.error('Error fetching organization meetings:', error);
      return { data: [], total: 0 };
    }
  };

  const fetchMeetingsByDepartment = async (departmentId: string, organizationId: string, page: number = 1, limit: number = 10): Promise<{ data: Meeting[]; total: number }> => {
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      throw new Error('Backend URL not configured');
    }

    try {
      const response = await api.get(`${backendUrl}/api/meeting/by-department/${departmentId}?organizationId=${organizationId}&page=${page}&limit=${limit}`);
      const data = response.data;
      
      return { 
        data: data.data || [], 
        total: data.meta?.total || data.total || 0 
      };
    } catch (error) {
      console.error('Error fetching department meetings:', error);
      return { data: [], total: 0 };
    }
  };

  const fetchMeetingsByAllDepartments = async (organizationId: string, page: number = 1, limit: number = 10): Promise<{ data: Meeting[]; total: number }> => {
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      throw new Error('Backend URL not configured');
    }

    try {
      const response = await api.get(`${backendUrl}/api/meeting/by-all-departments/${organizationId}?page=${page}&limit=${limit}`);
      const data = response.data;
      
      return { 
        data: data.data || [], 
        total: data.meta?.total || data.total || 0 
      };
    } catch (error) {
      console.error('Error fetching all department meetings:', error);
      return { data: [], total: 0 };
    }
  };

  // Enhanced meeting fetching with edit mode support
  const fetchMeetingsBasedOnLevel = async () => {
    if (!organizationId) return;

    try {
      setLoading(true);
      let result: { data: Meeting[]; total: number };

      // For edit mode, we need to consider the current content's department
      const effectiveDepartmentId = currentDepartmentId || contextDepartmentId;

      if (summaryLevel === "organization") {
        result = await fetchMeetingsByOrganization(organizationId, 1, 20);
      } else if (summaryLevel === "department") {
        if (userRole === "org:super_admin" || userRole === "org:admin") {
          result = await fetchMeetingsByAllDepartments(organizationId, 1, 20);
        } else if (userRole === "org:member" && effectiveDepartmentId) {
          result = await fetchMeetingsByDepartment(effectiveDepartmentId, organizationId, 1, 20);
        } else {
          result = { data: [], total: 0 };
        }
      } else {
        result = { data: [], total: 0 };
      }

      setMeetings(result.data);
    } catch (error) {
      console.error('Error fetching meetings:', error);
      setMeetings([]);
    } finally {
      setLoading(false);
    }
  };

  // Enhanced useEffect to handle both level changes and edit mode
  useEffect(() => {
    if (organizationId && !disabled) {
      fetchMeetingsBasedOnLevel();
    }
  }, [summaryLevel, userRole, contextDepartmentId, organizationId, currentDepartmentId]);

  const handleMeetingSelect = (meeting: Meeting | null) => {
    if (meeting) {
      setDisplayValue(meeting.title);
      onChange(meeting.id, meeting);
    } else {
      setDisplayValue("None (No Meeting)");
      onChange("", {} as Meeting);
    }
    setIsOpen(false);
  };

  const handleInputFocus = () => {
    setIsOpen(true);
    if (meetings.length === 0 && organizationId) {
      fetchMeetingsBasedOnLevel();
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
              <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">Loading meetings...</span>
            </div>
          ) : (
            <div className="py-1">
              <button
                className="w-full px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-3 transition-colors border-b border-gray-200 dark:border-gray-600"
                onClick={() => handleMeetingSelect(null)}
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gray-500 to-gray-600 flex items-center justify-center text-white text-sm font-medium">
                  <X className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                    None (No Meeting)
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    Not linked to a specific meeting
                  </p>
                </div>
              </button>
              {meetings.map((meeting) => (
                <button
                  key={meeting.id}
                  className="w-full px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-3 transition-colors"
                  onClick={() => handleMeetingSelect(meeting)}
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-sm font-medium">
                    {meeting.title.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {meeting.title}
                    </p>
                    <div className="flex flex-col text-xs text-gray-500 dark:text-gray-400">
                      {meeting.startDateTime && (
                        <span className="truncate">
                          {new Date(meeting.startDateTime).toLocaleDateString()}
                        </span>
                      )}
                      {meeting.departmentId && (
                        <span className="truncate">
                          Department Meeting
                        </span>
                      )}
                    </div>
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

// User Dropdown Component with RBAC
const UserDropdown: React.FC<{
  value: string;
  onChange: (userId: string, user: User) => void;
  disabled?: boolean;
  error?: string;
  placeholder?: string;
  selectedUserName?: string;
  organizationId: string;
  departmentId?: string;
  onReset?: React.RefObject<{ reset: () => void } | null>;
  summaryLevel: "organization" | "department";
}> = ({ value, onChange, disabled = false, error, placeholder = "Search and select user...", selectedUserName, organizationId, departmentId, onReset, summaryLevel }) => {
  const api = useApi();
  const [isOpen, setIsOpen] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [displayValue, setDisplayValue] = useState(selectedUserName || "");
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
    if (selectedUserName) {
      setDisplayValue(selectedUserName);
    }
  }, [selectedUserName]);

  useEffect(() => {
    if (onReset) {
      (onReset as any).current = { reset: () => {
        setDisplayValue("");
        setIsOpen(false);
      }};
    }
  }, [onReset]);

  const fetchOrganizationMembers = async (organizationId: string, page: number = 1, limit: number = 10): Promise<{ data: User[]; total: number }> => {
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
      console.error('Error fetching organization members:', error);
      return { data: [], total: 0 };
    }
  };

  const fetchDepartmentMembers = async (departmentId: string, organizationId: string, page: number = 1, limit: number = 10): Promise<{ data: User[]; total: number }> => {
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      throw new Error('Backend URL not configured');
    }

    try {
      const response = await api.get(`${backendUrl}/api/department/fetch-members/${departmentId}?organizationId=${organizationId}&page=${page}&limit=${limit}`);
      const data = response.data;
      
      const sanitizedData = (data.data || []).map((member: any) => ({
        id: member.user?.id || member.id,
        email: member.user?.email || member.email,
        firstName: member.user?.firstName || member.firstName || '',
        lastName: member.user?.lastName || member.lastName || ''
      }));
      
      return { 
        data: sanitizedData, 
        total: data.pagination?.total || data.total || 0 
      };
    } catch (error) {
      console.error('Error fetching department members:', error);
      return { data: [], total: 0 };
    }
  };

  const fetchInitialUsers = async () => {
    if (!organizationId) return;
    
    try {
      setLoading(true);
      let result: { data: User[]; total: number };

      if (summaryLevel === "organization" || !departmentId) {
        result = await fetchOrganizationMembers(organizationId, 1, 20);
      } else {
        result = await fetchDepartmentMembers(departmentId, organizationId, 1, 20);
      }

      setUsers(result.data);
    } catch (error) {
      console.error('Error fetching users:', error);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleUserSelect = (user: User | null) => {
    if (user) {
      const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
      setDisplayValue(fullName);
      onChange(user.id, user);
    } else {
      setDisplayValue("None (No User)");
      onChange("", {} as User);
    }
    setIsOpen(false);
  };

  const handleInputFocus = () => {
    setIsOpen(true);
    if (users.length === 0 && organizationId) {
      fetchInitialUsers();
    }
  };

  const getPlaceholder = () => {
    if (!organizationId) return "Select organization first...";
    if (summaryLevel === "department" && !departmentId) return "Select department first...";
    return placeholder;
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="relative">
        <input
          type="text"
          placeholder={getPlaceholder()}
          value={displayValue}
          onFocus={handleInputFocus}
          readOnly
          disabled={disabled || !organizationId || (summaryLevel === "department" && !departmentId)}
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
              <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">Loading users...</span>
            </div>
          ) : (
            <div className="py-1">
              <button
                className="w-full px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-3 transition-colors border-b border-gray-200 dark:border-gray-600"
                onClick={() => handleUserSelect(null)}
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gray-500 to-gray-600 flex items-center justify-center text-white text-sm font-medium">
                  <X className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                    None (No User)
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    Unassigned content
                  </p>
                </div>
              </button>
              {users.map((user) => (
                <button
                  key={user.id}
                  className="w-full px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-3 transition-colors"
                  onClick={() => handleUserSelect(user)}
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-sm font-medium">
                    {((user.firstName?.charAt(0) || '') + (user.lastName?.charAt(0) || '')).toUpperCase() || 'U'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {user.firstName || ''} {user.lastName || ''}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                      {user.email}
                    </p>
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

// Main Generated Content Modal Component with enhanced edit mode handling
const GeneratedContentModal: React.FC<GeneratedContentModalProps> = ({
  isOpen,
  onClose,
  mode,
  content,
  onSuccess,
  loading = false,
}) => {
  const api = useApi();
  const { user: loggedInUser } = useUser();
  const { organization, membership } = useOrganization();
  const { selectedDepartment: contextDepartment } = useDepartment();

  const [formData, setFormData] = useState<GeneratedContentFormData>({
    organizationId: "",
    departmentId: "",
    meetingId: "",
    createdForId: "",
    type: ContentType.EMAIL,
    content: "",
    subject: "",
    recipientEmail: "",
    metadata: {},
    isArchived: false,
  });

  const [summaryLevel, setSummaryLevel] = useState<"organization" | "department">("organization");
  const [saveLoading, setSaveLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [selectedOrgName, setSelectedOrgName] = useState("");
  const [selectedDeptName, setSelectedDeptName] = useState("");
  const [selectedMeetingTitle, setSelectedMeetingTitle] = useState("");
  const [selectedUserName, setSelectedUserName] = useState("");

  const deptDropdownResetRef = useRef<{ reset: () => void }>(null);
  const meetingDropdownResetRef = useRef<{ reset: () => void }>(null);
  const userDropdownResetRef = useRef<{ reset: () => void }>(null);

  // Determine if user is a viewer
  const isViewer = membership?.role === 'org:viewer';

  // Override mode for org:viewer to always be view
  const effectiveMode = isViewer ? 'view' : mode;

  // Determine user role
  const userRole = membership?.role || 'org:member';

  // Determine if user is admin or super_admin
  const isAdmin = userRole === 'org:super_admin' || userRole === 'org:admin';

  // Determine if department selection is read-only
  const isMemberRole = userRole === 'org:member';
  const isDepartmentReadOnly = isMemberRole && summaryLevel === "department" && effectiveMode !== 'view';

  // Get context department ID
  const contextDepartmentId = contextDepartment && !contextDepartment.isFallback ? contextDepartment.id : undefined;

  // Enhanced edit mode population
  useEffect(() => {
    if (content && effectiveMode !== "add") {
      // Determine the correct level based on departmentId
      const contentLevel = content.departmentId ? "department" : "organization";
      
      setFormData({
        organizationId: content.organizationId || "",
        departmentId: content.departmentId || "",
        meetingId: content.meetingId || "",
        createdForId: content.createdForId || "",
        type: content.type || ContentType.EMAIL,
        content: content.content || "",
        subject: content.subject || "",
        recipientEmail: content.recipientEmail || "",
        metadata: content.metadata || {},
        isArchived: content.isArchived || false,
      });
      
      setSelectedOrgName(content.organization?.name || "");
      setSelectedDeptName(content.department?.name || "");
      setSelectedMeetingTitle(content.meeting?.title || "");
      setSelectedUserName(content.createdFor?.email || "");
      setSummaryLevel(contentLevel);
      
      console.log('Edit mode populated:', {
        contentLevel,
        departmentId: content.departmentId,
        meetingId: content.meetingId,
        meetingTitle: content.meeting?.title
      });
    } else if (effectiveMode === "add") {
      // Set default organization from context
      setFormData(prev => ({
        ...prev,
        organizationId: organization?.id || "",
      }));
      setSelectedOrgName(organization?.name || "");
      setSummaryLevel("organization");
    }
  }, [content, effectiveMode, organization]);

  // Enhanced level change handler
  useEffect(() => {
    if (effectiveMode !== 'view') {
      if (summaryLevel === "organization") {
        setFormData(prev => ({
          ...prev,
          departmentId: "",
          meetingId: "",
          createdForId: "",
        }));
        setSelectedDeptName("");
        setSelectedMeetingTitle("");
        setSelectedUserName("");
        if (deptDropdownResetRef.current) {
          deptDropdownResetRef.current.reset();
        }
        if (meetingDropdownResetRef.current) {
          meetingDropdownResetRef.current.reset();
        }
        if (userDropdownResetRef.current) {
          userDropdownResetRef.current.reset();
        }
      } else if (summaryLevel === "department") {
        setFormData(prev => ({
          ...prev,
          meetingId: "",
          createdForId: "",
          departmentId: isMemberRole && contextDepartmentId ? contextDepartmentId : prev.departmentId,
        }));
        setSelectedMeetingTitle("");
        setSelectedUserName("");
        if (meetingDropdownResetRef.current) {
          meetingDropdownResetRef.current.reset();
        }
        if (userDropdownResetRef.current) {
          userDropdownResetRef.current.reset();
        }
        if (isMemberRole && contextDepartmentId) {
          setSelectedDeptName(contextDepartment?.name || '');
        }
      }
    }
  }, [summaryLevel, contextDepartmentId, isMemberRole, effectiveMode, contextDepartment]);


  const resetForm = () => {
    setFormData({
      organizationId: organization?.id || "",
      departmentId: "",
      meetingId: "",
      createdForId: "",
      type: ContentType.EMAIL,
      content: "",
      subject: "",
      recipientEmail: "",
      metadata: {},
      isArchived: false,
    });
    setErrors({});
    setSelectedOrgName(organization?.name || "");
    setSelectedDeptName("");
    setSelectedMeetingTitle("");
    setSelectedUserName("");
    setSummaryLevel("organization");
    if (deptDropdownResetRef.current) deptDropdownResetRef.current.reset();
    if (meetingDropdownResetRef.current) meetingDropdownResetRef.current.reset();
    if (userDropdownResetRef.current) userDropdownResetRef.current.reset();
  };

  const validateForm = () => {
    const newErrors: FormErrors = {};
    if (!formData.organizationId) {
      newErrors.organizationId = "Organization is required";
    }
    if (!formData.createdForId) {
      newErrors.createdForId = "Created for user is required";
    }
    if (!formData.type) {
      newErrors.type = "Content type is required";
    }
    if (!formData.content.trim()) {
      newErrors.content = "Content is required";
    }
    if (formData.type === ContentType.EMAIL) {
      if (!formData.subject?.trim()) {
        newErrors.subject = "Subject is required for email";
      }
      if (!formData.recipientEmail?.trim()) {
        newErrors.recipientEmail = "Recipient email is required for email";
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.recipientEmail)) {
        newErrors.recipientEmail = "Invalid email format";
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (effectiveMode === "view") {
      onClose();
      return;
    }

    if (!validateForm()) {
      return;
    }

    setSaveLoading(true);
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      toast.error("Backend URL not configured");
      setSaveLoading(false);
      return;
    }

    try {
      const payload = {
        ...formData,
        departmentId: summaryLevel === "department" ? formData.departmentId : null,
        meetingId: formData.meetingId || null,
        subject: formData.subject || null,
        recipientEmail: formData.recipientEmail || null,
        createdByUserId: loggedInUser?.id,
      };

      if (effectiveMode === "add") {
        await api.post(`${backendUrl}/api/generated-content/create`, payload);
        toast.success("Content created successfully!", {
          duration: 4000,
          position: "top-right",
        });
      } else if (effectiveMode === "edit" && content?.id) {
        await api.put(`${backendUrl}/api/generated-content/update/${content.id}`, payload);
        toast.success("Content updated successfully!", {
          duration: 4000,
          position: "top-right",
        });
      }

      resetForm();
      onSuccess?.();
      onClose();
    } catch (error) {
      console.error("Error submitting content:", error);
      const errorMessage = axios.isAxiosError(error)
        ? error.response?.data?.error || error.message
        : "Failed to save content";
      setErrors({ submit: errorMessage });
      toast.error(errorMessage, {
        duration: 4000,
        position: "top-right",
      });
    } finally {
      setSaveLoading(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleDeptChange = (deptId: string, dept: Department) => {
    setFormData((prev) => ({
      ...prev,
      departmentId: deptId,
      createdForId: "",
    }));
    setSelectedDeptName(dept.name || "");
    setSelectedUserName("");
    if (userDropdownResetRef.current) userDropdownResetRef.current.reset();
    setErrors((prev) => ({ ...prev, departmentId: undefined, createdForId: undefined }));
  };

  const handleMeetingChange = (meetingId: string, meeting: Meeting) => {

    if(meeting.departmentId && summaryLevel === "organization") {
      setSummaryLevel("department");
    }
    setFormData((prev) => ({
      ...prev,
      meetingId: meetingId,
    }));

    setSelectedMeetingTitle(meeting.title || "");
    setErrors((prev) => ({ ...prev, meetingId: undefined }));
  };

  const handleUserChange = (userId: string, user: User) => {
    setFormData((prev) => ({
      ...prev,
      createdForId: userId,
    }));
    setSelectedUserName(user.email || "");
    setErrors((prev) => ({ ...prev, createdForId: undefined }));
  };

  const getModalConfig = () => {
    switch (effectiveMode) {
      case "add":
        return {
          title: "Create New Content",
          icon: <Plus className="w-5 h-5" />,
          description: "Create new generated content",
        };
      case "edit":
        return {
          title: "Edit Content",
          icon: <Settings className="w-5 h-5" />,
          description: `Update ${content?.type || "content"} details`,
        };
      case "view":
        return {
          title: "Content Details",
          icon: <FileText className="w-5 h-5" />,
          description: `View ${content?.type || "content"} details`,
        };
      default:
        return {
          title: "Generated Content",
          icon: <FileText className="w-5 h-5" />,
          description: "",
        };
    }
  };

  const config = getModalConfig();
  const isReadOnly = effectiveMode === "view";
  const isDisabled = isReadOnly || saveLoading || loading;

  const summaryLevelOptions = [
    { value: "organization", label: "Organization Level" },
    { value: "department", label: "Department Level" },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-2xl">
      <Toaster />
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white shadow-sm">
              {config.icon}
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                {config.title}
              </h2>
              {config.description && (
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {config.description}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label htmlFor="summaryLevel" required={!isReadOnly}>
              Content Level
            </Label>
            <select
              value={summaryLevel}
              onChange={(e) => setSummaryLevel(e.target.value as "organization" | "department")}
              disabled={isDisabled}
              className={`
                w-full px-4 py-3 rounded-xl border transition-all duration-200
                bg-white dark:bg-gray-800 
                text-gray-900 dark:text-white 
                focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                hover:border-gray-400 dark:hover:border-gray-500
                disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-50 dark:disabled:bg-gray-700
                border-gray-300 dark:border-gray-600
              `}
            >
              {summaryLevelOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="organizationId" required>
              Organization
            </Label>
            {isReadOnly ? (
              <Input
                id="organizationId"
                type="text"
                placeholder="Organization"
                value={selectedOrgName}
                onChange={() => {}}
                disabled={true}
              />
            ) : (
              <Input
                id="organizationId"
                type="text"
                placeholder="Organization"
                value={selectedOrgName}
                onChange={() => {}}
                disabled={true}
              />
            )}
          </div>

          <div>
            <Label htmlFor="departmentId">
              Department {summaryLevel === "department" && !isDepartmentReadOnly && "(required)"}
            </Label>
            {isReadOnly ? (
              <Input
                id="departmentId"
                type="text"
                placeholder="Department"
                value={selectedDeptName || "None (Organization-wide)"}
                onChange={() => {}}
                disabled={true}
              />
            ) : summaryLevel === "organization" ? (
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
                value={formData.departmentId as string}
                onChange={handleDeptChange}
                disabled={isDisabled}
                organizationId={formData.organizationId}
                selectedDeptName={selectedDeptName}
                onReset={deptDropdownResetRef}
                userRole={userRole}
                contextDepartmentId={contextDepartmentId}
                summaryLevel={summaryLevel}
              />
            )}
          </div>

          <div>
            <Label htmlFor="meetingId">
              Meeting (Optional)
            </Label>
            {isReadOnly ? (
              <Input
                id="meetingId"
                type="text"
                placeholder="Meeting"
                value={selectedMeetingTitle || "None (No Meeting)"}
                onChange={() => {}}
                disabled={true}
              />
            ) : (
              <MeetingDropdown
                value={formData.meetingId || ""}
                onChange={handleMeetingChange}
                disabled={isDisabled || !formData.organizationId}
                organizationId={formData.organizationId}
                selectedMeetingTitle={selectedMeetingTitle}
                onReset={meetingDropdownResetRef}
                summaryLevel={summaryLevel}
                userRole={userRole}
                contextDepartmentId={contextDepartmentId}
                currentDepartmentId={formData.departmentId} // Pass current department for edit mode
              />
            )}
          </div>

          <div>
            <Label htmlFor="createdForId" required>
              Created For
            </Label>
            {isReadOnly ? (
              <Input
                id="createdForId"
                type="text"
                placeholder="Created For"
                value={selectedUserName}
                onChange={() => {}}
                disabled={true}
              />
            ) : (
              <UserDropdown
                value={formData.createdForId}
                onChange={handleUserChange}
                disabled={isDisabled || !formData.organizationId}
                organizationId={formData.organizationId}
                departmentId={formData.departmentId}
                selectedUserName={selectedUserName}
                onReset={userDropdownResetRef}
                summaryLevel={summaryLevel}
              />
            )}
          </div>

          <div>
            <Label htmlFor="type" required>
              Content Type
            </Label>
            <Select
              id="type"
              name="type"
              value={formData.type}
              onChange={handleInputChange}
              disabled={isDisabled}
              error={errors.type}
            >
              {Object.values(ContentType).map((type) => (
                <option key={type} value={type}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </option>
              ))}
            </Select>
          </div>

          {formData.type === ContentType.EMAIL && (
            <>
              <div>
                <Label htmlFor="subject" required>
                  Subject
                </Label>
                <Input
                  id="subject"
                  name="subject"
                  placeholder="Enter email subject..."
                  value={formData.subject || ""}
                  onChange={handleInputChange}
                  disabled={isDisabled}
                  error={errors.subject}
                />
              </div>
              <div>
                <Label htmlFor="recipientEmail" required>
                  Recipient Email
                </Label>
                <Input
                  id="recipientEmail"
                  name="recipientEmail"
                  type="email"
                  placeholder="Enter recipient email..."
                  value={formData.recipientEmail || ""}
                  onChange={handleInputChange}
                  disabled={isDisabled}
                  error={errors.recipientEmail}
                />
              </div>
            </>
          )}

          <div>
            <Label htmlFor="content" required>
              Content
            </Label>
            <Input
              id="content"
              name="content"
              type="textarea"
              placeholder="Enter content..."
              value={formData.content}
              onChange={handleInputChange}
              disabled={isDisabled}
              error={errors.content}
              className="min-h-[150px]"
            />
          </div>

          {effectiveMode !== "view" && (
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isArchived"
                name="isArchived"
                checked={formData.isArchived}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    isArchived: e.target.checked,
                  }))
                }
                disabled={isDisabled}
                className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600"
              />
              <Label htmlFor="isArchived">Archive Content</Label>
            </div>
          )}

          {errors.submit && (
            <div className="p-4 bg-red-100 dark:bg-red-900/30 rounded-xl border border-red-300 dark:border-red-600">
              <p className="text-sm text-red-600 dark:text-red-400">{errors.submit}</p>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-6 border-t border-gray-200 dark:border-gray-700">
            <Button
              variant="secondary"
              onClick={onClose}
              disabled={saveLoading || loading}
            >
              {effectiveMode === "view" ? "Close" : "Cancel"}
            </Button>
            {effectiveMode !== "view" && (
              <Button
                type="submit"
                variant="primary"
                disabled={saveLoading || loading}
              >
                {saveLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>{effectiveMode === "add" ? "Creating..." : "Updating..."}</span>
                  </div>
                ) : effectiveMode === "add" ? (
                  "Create Content"
                ) : (
                  "Update Content"
                )}
              </Button>
            )}
          </div>
        </form>
      </div>
    </Modal>
  );
};

export default GeneratedContentModal;