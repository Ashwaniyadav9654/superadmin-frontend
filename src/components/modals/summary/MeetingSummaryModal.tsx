import React, { useState, useEffect, useRef } from "react";
import { Calendar, Plus, X, Settings, ChevronDown, Users, Clock } from "lucide-react";
import toast, { Toaster } from 'react-hot-toast';
import { useApi } from "@/utils/api";
import { useUser, useOrganization } from "@clerk/nextjs";
import { useDepartment } from "../../../context/DepartmentContext";

interface MeetingSummary {
  id: string;
  organizationId: string;
  departmentId: string;
  meetingId?: string | null;
  createdById?: string;
  title: string;
  summary: string;
  meetingDate: string;
  attendees?: { id?: string; email: string }[] | null;
  actionItems?: { id?: string; content: string; assignedTo?: string }[] | null;
  createdAt: string;
  updatedAt: string;
  createdByUserId?: string;
  organization: Organization;
  department: Department;
  meeting?: Meeting | null;
  createdBy?: User | null;
}

interface Meeting {
  id: string;
  title: string;
  organizationId: string;
  departmentId?: string | null;
  startDateTime: string;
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

type ModalMode = "add" | "edit" | "view";

interface MeetingSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: ModalMode;
  summary?: MeetingSummary | null;
  onSuccess?: () => void;
  loading?: boolean;
}

interface MeetingSummaryFormData {
  title: string;
  summary: string;
  departmentId: string;
  meetingId?: string | null;
  attendees: { id?: string; email: string }[];
  actionItems: { id?: string; content: string; assignedTo?: string }[];
}

interface FormErrors {
  title?: string;
  summary?: string;
  submit?: string;
  attendees?: string;
}

// API functions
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

const fetchMeetingsByOrganization = async (api: ReturnType<typeof useApi>, organizationId: string, page: number = 1, limit: number = 10): Promise<{ data: Meeting[]; total: number }> => {
  const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
  if (!backendUrl) {
    throw new Error('Backend URL not configured');
  }

  try {
    const response = await api.get(`${backendUrl}/api/meeting/by-organization/${organizationId}?page=${page}&limit=${limit}`);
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

const fetchMeetingsByDepartment = async (api: ReturnType<typeof useApi>, departmentId: string, organizationId: string, page: number = 1, limit: number = 10): Promise<{ data: Meeting[]; total: number }> => {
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

const fetchMeetingsByAllDepartments = async (api: ReturnType<typeof useApi>, organizationId: string, page: number = 1, limit: number = 10): Promise<{ data: Meeting[]; total: number }> => {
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

const fetchMeeting = async (api: ReturnType<typeof useApi>, meetingId: string, organizationId: string): Promise<Meeting> => {
  const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
  if (!backendUrl) {
    throw new Error('Backend URL not configured');
  }

  try {
    const response = await api.get(`${backendUrl}/api/meeting/fetch/${meetingId}?organizationId=${organizationId}`);
    const data = response.data;
    return {
      id: data.id,
      title: data.title,
      organizationId: data.organizationId,
      departmentId: data.departmentId,
      startDateTime: data.startDateTime,
    };
  } catch (error) {
    console.error('Error fetching meeting details:', error);
    throw error;
  }
};

const fetchDepartmentMembers = async (api: ReturnType<typeof useApi>, departmentId: string, organizationId: string, page: number = 1, limit: number = 10): Promise<{ data: User[]; total: number }> => {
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
}> = ({ value, onChange, disabled = false, error, placeholder = "Search and select department...", organizationId, selectedDeptName, onReset }) => {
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

  const [displayValue, setDisplayValue] = useState(selectedDeptName || "");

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
                    Organization-wide summary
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

// Meeting Dropdown Component
const MeetingDropdown: React.FC<{
  value: string;
  onChange: (meetingId: string, meeting: Meeting, startDateTime?: string) => void;
  disabled?: boolean;
  error?: string;
  placeholder?: string;
  organizationId: string;
  selectedMeetingTitle?: string;
  onReset?: React.RefObject<{ reset: () => void } | null>;
  summaryLevel: "organization" | "department";
  userRole: string;
  contextDepartmentId?: string;
}> = ({ value, onChange, disabled = false, error, placeholder = "Search and select meeting (optional)...", organizationId, selectedMeetingTitle, onReset, summaryLevel, userRole, contextDepartmentId }) => {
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

  const fetchMeetingsBasedOnLevel = async () => {
    if (!organizationId) return;

    try {
      setLoading(true);
      let result: { data: Meeting[]; total: number };

      if(summaryLevel === "organization"){
          result = await fetchMeetingsByOrganization(api, organizationId, 1, 20);
      } else if (summaryLevel === "department"){
        if(userRole === "org:super_admin" || userRole === "org:admin" ){
          result = await fetchMeetingsByAllDepartments(api, organizationId, 1, 20);
        }else if(userRole === "org:member" && contextDepartmentId){
          result = await fetchMeetingsByDepartment(api, contextDepartmentId, organizationId, 1, 20);
        } else {
        result = { data: [], total: 0 };
      }
      } else {
        result = { data: [], total: 0 };
      }
      // if (userRole === "org:super_admin" || userRole === "org:admin") {
      //   result = await fetchMeetingsByAllDepartments(api, organizationId, 1, 20);
      // } else if (summaryLevel === "organization") {
      //   result = await fetchMeetingsByOrganization(api, organizationId, 1, 20);
      // } else if (summaryLevel === "department" && contextDepartmentId) {
      //   result = await fetchMeetingsByDepartment(api, contextDepartmentId, organizationId, 1, 20);
      // } else {
      //   result = { data: [], total: 0 };
      // }

      const meetingsWithDetails: Meeting[] = [];
      for (const meeting of result.data) {
        try {
          const details = await fetchMeeting(api, meeting.id, organizationId);
          meetingsWithDetails.push(details);
        } catch (error) {
          console.error(`Error fetching details for meeting ${meeting.id}:`, error);
          meetingsWithDetails.push({
            id: meeting.id,
            title: meeting.title,
            organizationId: meeting.organizationId,
            departmentId: meeting.departmentId,
            startDateTime: meeting.startDateTime || '',
          });
        }
      }

      setMeetings(meetingsWithDetails);
    } catch (error) {
      console.error('Error fetching meetings:', error);
      setMeetings([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch meetings when summaryLevel, userRole, contextDepartmentId, or organizationId changes
  useEffect(() => {
    if (organizationId && !disabled) {
      fetchMeetingsBasedOnLevel();
      setDisplayValue(""); // Reset display value
      onChange("", {} as Meeting); // Clear selected meeting
    }
  }, [summaryLevel, userRole, contextDepartmentId, organizationId]);

  const handleMeetingSelect = (meeting: Meeting | null) => {
    if (meeting) {
      setDisplayValue(meeting.title);
      onChange(meeting.id, meeting, meeting.startDateTime);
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

// Department User Dropdown Component
const DepartmentUserDropdown: React.FC<{
  value: string;
  onChange: (userId: string, user: User) => void;
  disabled?: boolean;
  error?: string;
  placeholder?: string;
  selectedUserName?: string;
  organizationId: string;
  departmentId: string;
  onReset?: React.RefObject<{ reset: () => void } | null>;
}> = ({ value, onChange, disabled = false, error, placeholder = "Search and select user...", selectedUserName, organizationId, departmentId, onReset }) => {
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

  const fetchInitialUsers = async () => {
    if (!organizationId || !departmentId) return;
    
    try {
      setLoading(true);
      const result = await fetchDepartmentMembers(api, departmentId, organizationId, 1, 20);
      setUsers(result.data);
    } catch (error) {
      console.error('Error fetching department users:', error);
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
    if (users.length === 0 && organizationId && departmentId) {
      fetchInitialUsers();
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="relative">
        <input
          type="text"
          placeholder={organizationId && departmentId ? placeholder : "Select organization and department first..."}
          value={displayValue}
          onFocus={handleInputFocus}
          readOnly
          disabled={disabled || !organizationId || !departmentId}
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

      {isOpen && organizationId && departmentId && (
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
                    Unassigned action item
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
  max?: string;
}> = ({ id, type = "text", placeholder, value, onChange, disabled = false, error, className = "", min, max }) => (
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
        max={max}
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

// Main Meeting Summary Modal Component
export default function MeetingSummaryModal({ isOpen, onClose, mode, summary, onSuccess, loading = false }: MeetingSummaryModalProps) {
  const api = useApi();
  const { user: loggedInUser } = useUser();
  const { organization, membership } = useOrganization();
  const { selectedDepartment: contextDepartment } = useDepartment();

  const [formData, setFormData] = useState<MeetingSummaryFormData>({
    title: "",
    summary: "",
    departmentId: "",
    meetingId: null,
    attendees: [],
    actionItems: [],
  });

  const [summaryLevel, setSummaryLevel] = useState<"organization" | "department">("organization");
  const [saveLoading, setSaveLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [selectedDepartment, setSelectedDepartment] = useState<Department | null>(null);
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);
  const [newAttendeeEmail, setNewAttendeeEmail] = useState("");
  const [newActionItem, setNewActionItem] = useState("");
  const [newActionItemAssignedTo, setNewActionItemAssignedTo] = useState("");
  const [newActionItemAssignedToUser, setNewActionItemAssignedToUser] = useState<User | null>(null);
  
  const deptDropdownResetRef = useRef<{ reset: () => void }>(null);
  const meetingDropdownResetRef = useRef<{ reset: () => void }>(null);
  const actionItemUserResetRef = useRef<{ reset: () => void }>(null);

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

  // Handle summary level and department changes
  useEffect(() => {
    if (effectiveMode !== 'view') {
      if (summaryLevel === "organization") {
        setFormData(prev => ({
          ...prev,
          departmentId: "",
          meetingId: null,
        }));
        setSelectedDepartment(null);
        setSelectedMeeting(null);
        if (deptDropdownResetRef.current) {
          deptDropdownResetRef.current.reset();
        }
        if (meetingDropdownResetRef.current) {
          meetingDropdownResetRef.current.reset();
        }
      } else if (summaryLevel === "department") {
        setFormData(prev => ({
          ...prev,
          meetingId: null,
          departmentId: isMemberRole && contextDepartmentId ? contextDepartmentId : prev.departmentId,
        }));
        setSelectedMeeting(null);
        if (meetingDropdownResetRef.current) {
          meetingDropdownResetRef.current.reset();
        }
        if (isMemberRole && contextDepartmentId) {
          setSelectedDepartment({
            id: contextDepartmentId,
            name: contextDepartment?.name || '',
            organizationId: organization?.id || '',
          });
        }
      }
    }
  }, [summaryLevel, contextDepartmentId, isMemberRole, effectiveMode, organization?.id, contextDepartment]);

  // Update department when a meeting with department is selected
  useEffect(() => {
    if (selectedMeeting?.departmentId && effectiveMode !== 'view') {
      setFormData(prev => ({
        ...prev,
        departmentId: selectedMeeting.departmentId!,
      }));
      setSelectedDepartment({
        id: selectedMeeting.departmentId,
        name: selectedMeeting.departmentId ? "From Meeting" : "None (Organization-wide)",
        organizationId: organization?.id || '',
      });
      if (summaryLevel === "organization") {
        setSummaryLevel("department");
      }
    } else if (!selectedMeeting?.departmentId && effectiveMode !== 'view' && summaryLevel === "department" && isAdmin) {
      setFormData(prev => ({
        ...prev,
        departmentId: "",
      }));
      setSelectedDepartment(null);
      if (deptDropdownResetRef.current) {
        deptDropdownResetRef.current.reset();
      }
    }
  }, [selectedMeeting, effectiveMode, summaryLevel, organization?.id, isAdmin]);

  const handleMeetingSelect = (meetingId: string, meeting: Meeting, startDateTime?: string) => {
    setFormData(prev => ({
      ...prev,
      meetingId: meetingId || null,
      departmentId: meeting.departmentId || prev.departmentId,
    }));
    setSelectedMeeting(meetingId ? meeting : null);
  };

  const createMeetingSummary = async (api: ReturnType<typeof useApi>, summaryData: Partial<MeetingSummary>): Promise<MeetingSummary> => {
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      throw new Error('Backend URL not configured');
    }

    const payload = {
      ...summaryData,
      organizationId: organization?.id,
      createdById: loggedInUser?.id,
      createdByUserId: loggedInUser?.id,
    };

    const response = await api.post(`${backendUrl}/api/summary/create`, payload);
    return response.data.summary;
  };

  const updateMeetingSummary = async (api: ReturnType<typeof useApi>, id: string, summaryData: Partial<MeetingSummary>): Promise<MeetingSummary> => {
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      throw new Error('Backend URL not configured');
    }

    const payload = {
      ...summaryData,
      organizationId: organization?.id,
      createdById: loggedInUser?.id,
      createdByUserId: loggedInUser?.id,
    };

    const response = await api.put(`${backendUrl}/api/summary/update/${id}`, payload);
    return response.data.summary;
  };

  useEffect(() => {
    if (effectiveMode === "add") {
      setFormData({
        title: "",
        summary: "",
        departmentId: "",
        meetingId: null,
        attendees: [],
        actionItems: [],
      });
      setSelectedDepartment(null);
      setSelectedMeeting(null);
      setNewAttendeeEmail("");
      setNewActionItem("");
      setNewActionItemAssignedTo("");
      setNewActionItemAssignedToUser(null);
      setSummaryLevel("organization");
    } else if (summary && (effectiveMode === "edit" || effectiveMode === "view")) {
      setFormData({
        title: summary.title,
        summary: summary.summary || "",
        departmentId: summary.departmentId || "",
        meetingId: summary.meetingId || null,
        attendees: summary.attendees || [],
        actionItems: summary.actionItems || [],
      });
      setSelectedDepartment(summary.department ? {
        id: summary.department.id,
        name: summary.department.name,
        organizationId: summary.organizationId
      } : null);
      setSelectedMeeting(summary.meeting ? {
        id: summary.meeting.id,
        title: summary.meeting.title,
        organizationId: summary.meeting.organizationId,
        departmentId: summary.departmentId,
        startDateTime: summary.meetingDate
      } : null);
      setSummaryLevel(summary.departmentId ? "department" : "organization");
    }
    setErrors({});
  }, [summary, effectiveMode, isOpen]);

  const resetForm = () => {
    setFormData({
      title: "",
      summary: "",
      departmentId: "",
      meetingId: null,
      attendees: [],
      actionItems: [],
    });
    setSelectedDepartment(null);
    setSelectedMeeting(null);
    setNewAttendeeEmail("");
    setNewActionItem("");
    setNewActionItemAssignedTo("");
    setNewActionItemAssignedToUser(null);
    setSummaryLevel("organization");
    setErrors({});
    if (deptDropdownResetRef.current) {
      deptDropdownResetRef.current.reset();
    }
    if (meetingDropdownResetRef.current) {
      meetingDropdownResetRef.current.reset();
    }
    if (actionItemUserResetRef.current) {
      actionItemUserResetRef.current.reset();
    }
  };

  useEffect(() => {
    if (!isOpen) {
      resetForm();
    }
  }, [isOpen]);

  const handleInputChange = (field: keyof MeetingSummaryFormData) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: e.target.value,
    }));
    if (errors[field as keyof FormErrors]) {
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

  const handleActionItemUserChange = (userId: string, user: User) => {
    setNewActionItemAssignedTo(userId);
    setNewActionItemAssignedToUser(userId ? user : null);
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = "Summary title is required";
    }

    if (!formData.summary.trim()) {
      newErrors.summary = "Summary content is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleAddAttendee = () => {
    if (!newAttendeeEmail.trim()) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newAttendeeEmail)) {
      setErrors({ ...errors, attendees: "Invalid email format" });
      return;
    }
    setFormData({
      ...formData,
      attendees: [...formData.attendees, { email: newAttendeeEmail }],
    });
    setNewAttendeeEmail("");
    setErrors({ ...errors, attendees: undefined });
  };

  const handleRemoveAttendee = (index: number) => {
    setFormData({
      ...formData,
      attendees: formData.attendees.filter((_, i) => i !== index),
    });
  };

  const handleAddActionItem = () => {
    if (!newActionItem.trim()) return;
    setFormData({
      ...formData,
      actionItems: [
        ...formData.actionItems,
        {
          content: newActionItem,
          ...(newActionItemAssignedTo && { assignedTo: newActionItemAssignedTo }),
        },
      ],
    });
    setNewActionItem("");
    setNewActionItemAssignedTo("");
    setNewActionItemAssignedToUser(null);
    if (actionItemUserResetRef.current) actionItemUserResetRef.current.reset();
  };

  const handleRemoveActionItem = (index: number) => {
    setFormData({
      ...formData,
      actionItems: formData.actionItems.filter((_, i) => i !== index),
    });
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    try {
      setSaveLoading(true);

      const meetingDate = selectedMeeting?.startDateTime
        ? new Date(selectedMeeting.startDateTime).toISOString()
        : new Date().toISOString();

      const summaryData: Partial<MeetingSummary> = {
        title: formData.title.trim(),
        summary: formData.summary.trim(),
        departmentId: summaryLevel === "department" ? formData.departmentId : undefined,
        meetingId: formData.meetingId || undefined,
        meetingDate,
        attendees: formData.attendees.length > 0 ? formData.attendees : undefined,
        actionItems: formData.actionItems.length > 0 ? formData.actionItems : undefined,
      };

      if (effectiveMode === "edit" && summary) {
        await updateMeetingSummary(api, summary.id, summaryData);
        toast.success(`Successfully updated ${formData.title}!`);
      } else {
        await createMeetingSummary(api, summaryData);
        toast.success(`Successfully created ${formData.title}!`);
      }

      setSaveLoading(false);
      onSuccess?.();
      onClose();
      
    } catch (error: any) {
      console.error('Error saving meeting summary:', error);
      const errorMessage = error.response?.data?.error || error.message || 'Failed to save meeting summary';
      setErrors({ submit: errorMessage });
      toast.error(errorMessage);
      setSaveLoading(false);
    }
  };

  const getModalConfig = () => {
    switch (effectiveMode) {
      case "add":
        return {
          title: "Create Meeting Summary",
          icon: <Plus className="w-5 h-5" />,
          description: "Create a new meeting summary",
        };
      case "edit":
        return {
          title: "Edit Meeting Summary",
          icon: <Settings className="w-5 h-5" />,
          description: `Update ${summary?.title || "meeting summary"} details`,
        };
      case "view":
        return {
          title: "Meeting Summary Details",
          icon: <Calendar className="w-5 h-5" />,
          description: `View ${summary?.title || "meeting summary"} details`,
        };
      default:
        return {
          title: "Meeting Summary",
          icon: <Calendar className="w-5 h-5" />,
          description: "",
        };
    }
  };

  const config = getModalConfig();
  const isReadOnly = effectiveMode === "view";

  const summaryLevelOptions = [
    { value: "organization", label: "Organization Level" },
    { value: "department", label: "Department Level" },
  ];

  return (
    <>
      <Toaster />
      <Modal isOpen={isOpen} onClose={onClose} className="max-w-4xl">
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

          {effectiveMode === "view" && summary && (
            <div className="mb-8">
              <div className="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
                <div className="mb-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{summary.title}</h3>
                      {summary.summary && (
                        <p className="text-gray-600 dark:text-gray-400 mb-4 whitespace-pre-wrap">{summary.summary}</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                    <Clock className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Meeting Date</p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {new Date(summary.meetingDate).toLocaleDateString()}
                    </p>
                  </div>
                  {summary.meeting && (
                    <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                      <Calendar className="w-6 h-6 text-purple-500 mx-auto mb-2" />
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Linked Meeting</p>
                      <p className="text-lg font-semibold text-gray-900 dark:text-white">
                        {summary.meeting.title}
                      </p>
                    </div>
                  )}
                  {summary.department && (
                    <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                      <Users className="w-6 h-6 text-teal-500 mx-auto mb-2" />
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Department</p>
                      <p className="text-lg font-semibold text-gray-900 dark:text-white">
                        {summary.department.name}
                      </p>
                    </div>
                  )}
                  {summary.attendees && summary.attendees.length > 0 && (
                    <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                      <Users className="w-6 h-6 text-orange-500 mx-auto mb-2" />
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Attendees</p>
                      <div className="flex flex-wrap gap-2 mt-2 justify-center">
                        {summary.attendees.map((attendee, index) => (
                          <span
                            key={index}
                            className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                          >
                            {attendee.email}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {summary.actionItems && summary.actionItems.length > 0 && (
                    <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                      <Users className="w-6 h-6 text-green-500 mx-auto mb-2" />
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Action Items</p>
                      <div className="flex flex-col gap-2 mt-2">
                        {summary.actionItems.map((item, index) => (
                          <div key={index} className="text-left">
                            <p className="text-sm font-medium text-gray-900 dark:text-white">
                              {item.content}
                            </p>
                            {item.assignedTo && (
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                Assigned to: {item.assignedTo}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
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
                  Summary Title
                </Label>
                <Input
                  id="title"
                  type="text"
                  placeholder="Enter summary title"
                  value={formData.title}
                  onChange={handleInputChange("title")}
                  disabled={isReadOnly || saveLoading}
                  error={errors.title}
                />
              </div>

              <div>
                <Label htmlFor="summaryLevel" required={!isReadOnly}>
                  Summary Level
                </Label>
                <select
                  value={summaryLevel}
                  onChange={(e) => setSummaryLevel(e.target.value as "organization" | "department")}
                  disabled={isReadOnly || saveLoading}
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

              {!isAdmin && (
                <div>
                  <Label htmlFor="departmentId">
                    Department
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
                      value={formData.departmentId}
                      onChange={handleDepartmentSelect}
                      disabled={saveLoading}
                      organizationId={organization?.id || ""}
                      selectedDeptName={selectedDepartment?.name}
                      onReset={deptDropdownResetRef}
                    />
                  )}
                </div>
              )}

              <div>
                <Label htmlFor="meetingId">
                  Meeting (Optional)
                </Label>
                {isReadOnly ? (
                  <Input
                    id="meetingId"
                    type="text"
                    placeholder="Meeting"
                    value={selectedMeeting?.title || "None (No Meeting)"}
                    onChange={() => {}}
                    disabled={true}
                  />
                ) : (
                  <MeetingDropdown
                    value={formData.meetingId || ""}
                    onChange={handleMeetingSelect}
                    disabled={saveLoading || !organization?.id}
                    organizationId={organization?.id || ""}
                    selectedMeetingTitle={selectedMeeting?.title}
                    onReset={meetingDropdownResetRef}
                    summaryLevel={summaryLevel}
                    userRole={userRole}
                    contextDepartmentId={contextDepartmentId}
                  />
                )}
              </div>

              <div className="lg:col-span-2">
                <Label htmlFor="summary" required={!isReadOnly}>
                  Summary Content
                </Label>
                <Input
                  id="summary"
                  type="textarea"
                  placeholder="Enter meeting summary"
                  value={formData.summary}
                  onChange={handleInputChange("summary")}
                  disabled={isReadOnly || saveLoading}
                  error={errors.summary}
                  className="min-h-[150px]"
                />
              </div>

              <div className="lg:col-span-2">
                <Label>Attendees (Optional)</Label>
                <div className="flex gap-2 mb-2">
                  <Input
                    placeholder="Enter attendee email"
                    value={newAttendeeEmail}
                    onChange={(e) => setNewAttendeeEmail(e.target.value)}
                    disabled={isReadOnly || saveLoading}
                    error={errors.attendees}
                  />
                  {!isReadOnly && (
                    <Button
                      onClick={handleAddAttendee}
                      disabled={saveLoading || !newAttendeeEmail.trim()}
                      variant="secondary"
                      size="md"
                    >
                      <Plus className="w-4 h-4 mr-1" /> Add
                    </Button>
                  )}
                </div>
                {formData.attendees.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {formData.attendees.map((attendee, index) => (
                      <div key={index} className="flex items-center justify-between bg-gray-100 dark:bg-gray-800 rounded-xl p-3">
                        <span className="text-sm text-gray-900 dark:text-white truncate">{attendee.email}</span>
                        {!isReadOnly && (
                          <button
                            type="button"
                            onClick={() => handleRemoveAttendee(index)}
                            className="text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-2">
                <Label>Action Items (Optional)</Label>
                <div className="space-y-2">
                  {!isReadOnly && (
                    <div className="flex gap-2">
                      <Input
                        placeholder="Enter action item"
                        value={newActionItem}
                        onChange={(e) => setNewActionItem(e.target.value)}
                        disabled={saveLoading}
                      />
                      <DepartmentUserDropdown
                        value={newActionItemAssignedTo}
                        onChange={handleActionItemUserChange}
                        disabled={saveLoading || !organization?.id || !formData.departmentId}
                        placeholder="Assign to (optional)"
                        organizationId={organization?.id || ""}
                        departmentId={formData.departmentId}
                        selectedUserName={newActionItemAssignedToUser ? `${newActionItemAssignedToUser.firstName || ''} ${newActionItemAssignedToUser.lastName || ''}`.trim() : ""}
                        onReset={actionItemUserResetRef}
                      />
                      <Button
                        onClick={handleAddActionItem}
                        disabled={saveLoading || !newActionItem.trim()}
                        variant="secondary"
                        size="md"
                      >
                        <Plus className="w-4 h-4 mr-1" /> Add
                      </Button>
                    </div>
                  )}
                  {formData.actionItems.length > 0 && (
                    <div className="mt-2 space-y-2">
                      {formData.actionItems.map((item, index) => (
                        <div key={index} className="flex items-center justify-between bg-gray-100 dark:bg-gray-800 rounded-xl p-3">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-gray-900 dark:text-white truncate">{item.content}</p>
                            {item.assignedTo && (
                              <p className="text-xs text-gray-500 dark:text-gray-400">Assigned to: {item.assignedTo}</p>
                            )}
                          </div>
                          {!isReadOnly && (
                            <button
                              type="button"
                              onClick={() => handleRemoveActionItem(index)}
                              className="text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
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
                    "Update Summary"
                  ) : (
                    "Create Summary"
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
