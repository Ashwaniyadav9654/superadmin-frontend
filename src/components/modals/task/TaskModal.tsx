"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Calendar, Plus, X, ChevronDown, Settings, CheckCircle, Trash2 } from "lucide-react";
import axios from "axios";
import toast, { Toaster } from 'react-hot-toast';
import { useApi } from "@/utils/api";
import { useUser, useOrganization } from "@clerk/nextjs";
import { useDepartment } from "@/context/DepartmentContext";

interface TaskPayload {
  title: string;
  description?: string;
  organizationId: string;
  departmentId?: string;
  meetingId?: string;
  eventId?: string;
  assignedToId: string;
  reportToId?: string;
  status: TaskStatus;
  priority: Priority;
  highQualityCompletion?: boolean;
  deadline?: string;
  completedAt?: string;
  subtasks?: { content: string }[];
}

// Task interfaces based on Prisma model
interface Task {
  id: string;
  organizationId: string;
  departmentId?: string;
  meetingId?: string;
  eventId?: string;
  createdByUserId: string;
  title: string;
  description?: string;
  assignedToId: string;
  reportToId?: string;
  status: TaskStatus;
  priority: Priority;
  highQualityCompletion?: boolean;
  deadline?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
  organization: { id: string; name: string };
  department?: { id: string; name: string, organizationId: string };
  assignedTo: { id: string; email: string; firstName?: string | null; lastName?: string | null };
  reportTo?: { id: string; email: string; firstName?: string | null; lastName?: string | null };
  subtasks: Subtask[];
}

interface Subtask {
  id: string;
  taskId: string;
  content: string;
  isDone: boolean;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

enum TaskStatus {
  todo = "todo",
  in_progress = "in_progress",
  completed = "completed",
  cancelled = "cancelled"
}

enum Priority {
  low = "low",
  medium = "medium",
  high = "high",
  urgent = "urgent"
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

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: ModalMode;
  task?: Task | null;
  onSuccess?: () => void;
  loading?: boolean;
}

interface TaskFormData {
  title: string;
  description: string;
  departmentId: string;
  meetingId: string;
  eventId: string;
  assignedToId: string;
  reportToId: string;
  status: TaskStatus;
  priority: Priority;
  highQualityCompletion: boolean;
  deadline: string;
  completedAt: string;
  subtasks: { id?: string; content: string; isDone: boolean }[];
}

interface Meeting {
  id: string;
  title: string;
  organizationId: string;
  departmentId?: string;
  startDateTime?: string;
}

interface Event {
  id: string;
  title: string;
  organizationId: string;
  departmentId?: string;
  startDateTime?: string;
}

interface MeetingDropdownProps {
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
}

interface EventDropdownProps {
  value: string;
  onChange: (eventId: string, event: Event, startDateTime?: string) => void;
  disabled?: boolean;
  error?: string;
  placeholder?: string;
  organizationId: string;
  selectedEventTitle?: string;
  onReset?: React.RefObject<{ reset: () => void } | null>;
  summaryLevel: "organization" | "department";
  userRole: string;
  contextDepartmentId?: string;
}

interface FormErrors {
  title?: string;
  assignedToId?: string;
  reportToId?: string;
  deadline?: string;
  subtasks?: string;
  submit?: string;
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

const fetchEventsByOrganization = async (api: ReturnType<typeof useApi>, organizationId: string, page: number = 1, limit: number = 10): Promise<{ data: Event[]; total: number }> => {
  const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
  if (!backendUrl) {
    throw new Error('Backend URL not configured');
  }

  try {
    const response = await api.get(`${backendUrl}/api/event/by-organization/${organizationId}?page=${page}&limit=${limit}`);
    const data = response.data;
    
    return { 
      data: data.data || [], 
      total: data.meta?.total || data.total || 0 
    };
  } catch (error) {
    console.error('Error fetching organization events:', error);
    return { data: [], total: 0 };
  }
};

const fetchEventsByDepartment = async (api: ReturnType<typeof useApi>, departmentId: string, organizationId: string, page: number = 1, limit: number = 10): Promise<{ data: Event[]; total: number }> => {
  const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
  if (!backendUrl) {
    throw new Error('Backend URL not configured');
  }

  try {
    const response = await api.get(`${backendUrl}/api/event/by-department/${departmentId}?organizationId=${organizationId}&page=${page}&limit=${limit}`);
    const data = response.data;
    
    return { 
      data: data.data || [], 
      total: data.meta?.total || data.total || 0 
    };
  } catch (error) {
    console.error('Error fetching department events:', error);
    return { data: [], total: 0 };
  }
};


const fetchEventsByAllDepartments = async (api: ReturnType<typeof useApi>, organizationId: string, page: number = 1, limit: number = 10): Promise<{ data: Meeting[]; total: number }> => {
  const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
  if (!backendUrl) {
    throw new Error('Backend URL not configured');
  }

  try {
    const response = await api.get(`${backendUrl}/api/event/by-all-departments/${organizationId}?page=${page}&limit=${limit}`);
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

const fetchEvent = async (api: ReturnType<typeof useApi>, eventId: string, organizationId: string): Promise<Event> => {
  const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
  if (!backendUrl) {
    throw new Error('Backend URL not configured');
  }

  try {
    const response = await api.get(`${backendUrl}/api/event/fetch/${eventId}?organizationId=${organizationId}`);
    const data = response.data;
    return {
      id: data.id,
      title: data.title,
      organizationId: data.organizationId,
      departmentId: data.departmentId,
      startDateTime: data.startDateTime,
    };
  } catch (error) {
    console.error('Error fetching event details:', error);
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

// Meeting Dropdown Component
const MeetingDropdown: React.FC<MeetingDropdownProps> = ({
  value,
  onChange,
  disabled = false,
  error,
  placeholder = "Search and select meeting (optional)...",
  organizationId,
  selectedMeetingTitle,
  onReset,
  summaryLevel,
  userRole,
  contextDepartmentId,
}) => {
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

// Event Dropdown Component
const EventDropdown: React.FC<EventDropdownProps> = ({
  value,
  onChange,
  disabled = false,
  error,
  placeholder = "Search and select event (optional)...",
  organizationId,
  selectedEventTitle,
  onReset,
  summaryLevel,
  userRole,
  contextDepartmentId,
}) => {
  const api = useApi();
  const [isOpen, setIsOpen] = useState(false);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(false);
  const [displayValue, setDisplayValue] = useState(selectedEventTitle || "");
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
    if (selectedEventTitle) {
      setDisplayValue(selectedEventTitle);
    }
  }, [selectedEventTitle]);

  useEffect(() => {
    if (onReset) {
      (onReset as any).current = { reset: () => {
        setDisplayValue("");
        setIsOpen(false);
        setEvents([]);
      }};
    }
  }, [onReset]);

  const fetchEventsBasedOnLevel = async () => {
    if (!organizationId) return;

    try {
      setLoading(true);
      let result: { data: Event[]; total: number };

      if(summaryLevel === "organization"){
          result = await fetchEventsByOrganization(api, organizationId, 1, 20);
      } else if (summaryLevel === "department"){
        if(userRole === "org:super_admin" || userRole === "org:admin" ){
          result = await fetchEventsByAllDepartments(api, organizationId, 1, 20);
        }else if(userRole === "org:member" && contextDepartmentId){
          result = await fetchEventsByDepartment(api, contextDepartmentId, organizationId, 1, 20);
        } else {
        result = { data: [], total: 0 };
      }
      } else {
        result = { data: [], total: 0 };
      }

      const eventsWithDetails: Event[] = [];
      for (const event of result.data) {
        try {
          const details = await fetchEvent(api, event.id, organizationId);
          eventsWithDetails.push(details);
        } catch (error) {
          console.error(`Error fetching details for event ${event.id}:`, error);
          eventsWithDetails.push({
            id: event.id,
            title: event.title,
            organizationId: event.organizationId,
            departmentId: event.departmentId,
            startDateTime: event.startDateTime || '',
          });
        }
      }

      setEvents(eventsWithDetails);
    } catch (error) {
      console.error('Error fetching events:', error);
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch events when summaryLevel, userRole, contextDepartmentId, or organizationId changes
  useEffect(() => {
    if (organizationId && !disabled) {
      fetchEventsBasedOnLevel();
    }
  }, [summaryLevel, userRole, contextDepartmentId, organizationId]);

  const handleEventSelect = (event: Event | null) => {
    if (event) {
      setDisplayValue(event.title);
      onChange(event.id, event, event.startDateTime);
    } else {
      setDisplayValue("None (No Event)");
      onChange("", {} as Event);
    }
    setIsOpen(false);
  };

  const handleInputFocus = () => {
    setIsOpen(true);
    if (events.length === 0 && organizationId) {
      fetchEventsBasedOnLevel();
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
              <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">Loading events...</span>
            </div>
          ) : (
            <div className="py-1">
              <button
                className="w-full px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-3 transition-colors border-b border-gray-200 dark:border-gray-600"
                onClick={() => handleEventSelect(null)}
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gray-500 to-gray-600 flex items-center justify-center text-white text-sm font-medium">
                  <X className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                    None (No Event)
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    Not linked to a specific event
                  </p>
                </div>
              </button>
              {events.map((event) => (
                <button
                  key={event.id}
                  className="w-full px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-3 transition-colors"
                  onClick={() => handleEventSelect(event)}
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-sm font-medium">
                    {event.title.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {event.title}
                    </p>
                    <div className="flex flex-col text-xs text-gray-500 dark:text-gray-400">
                      {event.startDateTime && (
                        <span className="truncate">
                          {new Date(event.startDateTime).toLocaleDateString()}
                        </span>
                      )}
                      {event.departmentId && (
                        <span className="truncate">
                          Department Event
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
                    Unassigned task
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

// Organization User Dropdown Component
const OrganizationUserDropdown: React.FC<{
  value: string;
  onChange: (userId: string, user: User) => void;
  disabled?: boolean;
  error?: string;
  placeholder?: string;
  selectedUserName?: string;
  organizationId: string;
  onReset?: React.RefObject<{ reset: () => void } | null>;
}> = ({ value, onChange, disabled = false, error, placeholder = "Search and select user...", selectedUserName, organizationId, onReset }) => {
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
    if (!organizationId) return;
    
    try {
      setLoading(true);
      const result = await fetchMembers(api, organizationId, 1, 20);
      setUsers(result.data);
    } catch (error) {
      console.error('Error fetching organization users:', error);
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
                    Unassigned task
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

export default function TaskModal({ isOpen, onClose, mode, task, onSuccess, loading = false }: TaskModalProps) {
  const api = useApi();
  const { user: loggedInUser } = useUser();
  const { organization, membership } = useOrganization();
  const { selectedDepartment: contextDepartment } = useDepartment();

  const [formData, setFormData] = useState<TaskFormData>({
    title: "",
    description: "",
    departmentId: "",
    meetingId: "",
    eventId: "",
    assignedToId: "",
    reportToId: "",
    status: TaskStatus.todo,
    priority: Priority.medium,
    highQualityCompletion: false,
    deadline: "",
    completedAt: "",
    subtasks: [],
  });

  const [summaryLevel, setSummaryLevel] = useState<"organization" | "department">("organization");
  const [saveLoading, setSaveLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [selectedDepartment, setSelectedDepartment] = useState<Department | null>(null);
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [selectedAssignedTo, setSelectedAssignedTo] = useState<User | null>(null);
  const [selectedReportTo, setSelectedReportTo] = useState<User | null>(null);
  const [newSubtaskContent, setNewSubtaskContent] = useState("");

  const meetingResetRef = useRef<{ reset: () => void } | null>(null);
  const eventResetRef = useRef<{ reset: () => void } | null>(null);
  const assignedToDropdownResetRef = useRef<{ reset: () => void }>(null);
  const reportToDropdownResetRef = useRef<{ reset: () => void }>(null);

  // Determine user role and permissions
  const userRole = membership?.role || 'org:member';
  const isAdmin = userRole === 'org:super_admin' || userRole === 'org:admin';
  const isReportTo = task?.reportToId === loggedInUser?.id;
  const isCreator = task?.createdByUserId === loggedInUser?.id;
  const canEditHighQualityCompletion = mode === "edit" && (isAdmin || isReportTo || isCreator);

  // Get context department ID
  const contextDepartmentId = contextDepartment && !contextDepartment.isFallback ? contextDepartment.id : undefined;

  const isDisabled = mode === "view" || saveLoading || loading;

  const formatDateTimeForInput = (dateTime?: string) => {
    if (!dateTime) return "";
    const date = new Date(dateTime);
    return date.toISOString().slice(0, 16);
  };

  // Handle summary level changes
  useEffect(() => {
    if (mode !== 'view') {
      if (summaryLevel === "organization") {
        setFormData(prev => ({
          ...prev,
          departmentId: "",
          meetingId: "",
          eventId: "",
        }));
        setSelectedDepartment(null);
        setSelectedMeeting(null);
        setSelectedEvent(null);
        if (meetingResetRef.current) {
          meetingResetRef.current.reset();
        }
        if (eventResetRef.current) {
          eventResetRef.current.reset();
        }
      } else if (summaryLevel === "department") {
        setFormData(prev => ({
          ...prev,
          meetingId: "",
          eventId: "",
          departmentId: contextDepartmentId || prev.departmentId,
        }));
        setSelectedMeeting(null);
        setSelectedEvent(null);
        if (meetingResetRef.current) {
          meetingResetRef.current.reset();
        }
        if (eventResetRef.current) {
          eventResetRef.current.reset();
        }
        if (contextDepartmentId) {
          // Fetch department details
          const fetchDepartmentDetails = async () => {
            try {
              const result = await fetchDepartmentsByOrg(api, organization?.id || '', 1, 100);
              const dept = result.data.find(d => d.id === contextDepartmentId);
              if (dept) {
                setSelectedDepartment(dept);
              }
            } catch (error) {
              console.error('Error fetching department details:', error);
            }
          };
          fetchDepartmentDetails();
        }
      }
    }
  }, [summaryLevel, contextDepartmentId, mode, organization?.id]);

  // Update department when a meeting/event with department is selected
  useEffect(() => {
    if ((selectedMeeting?.departmentId || selectedEvent?.departmentId) && mode !== 'view') {
      const departmentId = selectedMeeting?.departmentId || selectedEvent?.departmentId;
      setFormData(prev => ({
        ...prev,
        departmentId: departmentId!,
      }));
      if (summaryLevel === "organization") {
        setSummaryLevel("department");
      }
      
      // Fetch department details
      const fetchDepartmentDetails = async () => {
        try {
          const result = await fetchDepartmentsByOrg(api, organization?.id || '', 1, 100);
          const dept = result.data.find(d => d.id === departmentId);
          if (dept) {
            setSelectedDepartment(dept);
          }
        } catch (error) {
          console.error('Error fetching department details:', error);
        }
      };
      fetchDepartmentDetails();
    }
  }, [selectedMeeting, selectedEvent, mode, summaryLevel, organization?.id]);

  const handleMeetingSelect = (meetingId: string, meeting: Meeting, startDateTime?: string) => {
    setFormData(prev => ({
      ...prev,
      meetingId: meetingId || "",
      departmentId: meeting.departmentId || prev.departmentId,
    }));
    setSelectedMeeting(meetingId ? meeting : null);
  };

  const handleEventSelect = (eventId: string, event: Event, startDateTime?: string) => {
    setFormData(prev => ({
      ...prev,
      eventId: eventId || "",
      departmentId: event.departmentId || prev.departmentId,
    }));
    setSelectedEvent(eventId ? event : null);
  };

  const handleAssignedToSelect = (userId: string, user: User) => {
    setFormData(prev => ({ ...prev, assignedToId: userId }));
    setSelectedAssignedTo(user);
    if (errors.assignedToId) {
      setErrors(prev => ({ ...prev, assignedToId: undefined }));
    }
  };

  const handleReportToSelect = (userId: string, user: User) => {
    setFormData(prev => ({ ...prev, reportToId: userId }));
    setSelectedReportTo(user);
    if (errors.reportToId) {
      setErrors(prev => ({ ...prev, reportToId: undefined }));
    }
  };

  // Fetch meeting and event details when in edit/view mode
  useEffect(() => {
    const fetchMeetingAndEventDetails = async () => {
      if (task && (mode === "edit" || mode === "view") && organization?.id) {
        try {
          // Fetch meeting details if meetingId exists
          if (task.meetingId) {
            const meetingDetails = await fetchMeeting(api, task.meetingId, organization.id);
            setSelectedMeeting(meetingDetails);
            setSummaryLevel("department");
          }
          
          // Fetch event details if eventId exists
          if (task.eventId) {
            const eventDetails = await fetchEvent(api, task.eventId, organization.id);
            setSelectedEvent(eventDetails);
          }
        } catch (error) {
          console.error('Error fetching meeting/event details:', error);
        }
      }
    };

    if (isOpen && task) {
      fetchMeetingAndEventDetails();
    }
  }, [task, mode, organization?.id, isOpen]);

  useEffect(() => {
    if (mode === "add") {
      setFormData({
        title: "",
        description: "",
        departmentId: "",
        meetingId: "",
        eventId: "",
        assignedToId: "",
        reportToId: "",
        status: TaskStatus.todo,
        priority: Priority.medium,
        highQualityCompletion: false,
        deadline: "",
        completedAt: "",
        subtasks: [],
      });
      setSelectedDepartment(null);
      setSelectedMeeting(null);
      setSelectedEvent(null);
      setSelectedAssignedTo(null);
      setSelectedReportTo(null);
      setNewSubtaskContent("");
      setSummaryLevel("organization");
    } else if (task && (mode === "edit" || mode === "view")) {
      setFormData({
        title: task.title,
        description: task.description || "",
        departmentId: task.departmentId || "",
        meetingId: task.meetingId || "",
        eventId: task.eventId || "",
        assignedToId: task.assignedToId,
        reportToId: task.reportToId || "",
        status: task.status,
        priority: task.priority,
        highQualityCompletion: task.highQualityCompletion || false,
        deadline: formatDateTimeForInput(task.deadline),
        completedAt: formatDateTimeForInput(task.completedAt),
        subtasks: task.subtasks.map(subtask => ({
          id: subtask.id,
          content: subtask.content,
          isDone: subtask.isDone,
        })),
      });
      
      if (task.department) {
        setSelectedDepartment(task.department);
        setSummaryLevel("department");
      } else {
        setSummaryLevel("organization");
      }
      
      setSelectedAssignedTo({
        id: task.assignedTo.id,
        email: task.assignedTo.email,
        firstName: task.assignedTo.firstName!,
        lastName: task.assignedTo.lastName! 
      });
      
      setSelectedReportTo(task.reportTo ? {
        id: task.reportTo.id,
        email: task.reportTo.email,
        firstName: task.reportTo.firstName!,
        lastName: task.reportTo.lastName!
      } : null);
      
      setNewSubtaskContent("");
    }
    setErrors({});
  }, [task, mode, isOpen]);

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      departmentId: "",
      meetingId: "",
      eventId: "",
      assignedToId: "",
      reportToId: "",
      status: TaskStatus.todo,
      priority: Priority.medium,
      highQualityCompletion: false,
      deadline: "",
      completedAt: "",
      subtasks: [],
    });
    setSelectedDepartment(null);
    setSelectedMeeting(null);
    setSelectedEvent(null);
    setSelectedAssignedTo(null);
    setSelectedReportTo(null);
    setNewSubtaskContent("");
    setSummaryLevel("organization");
    setErrors({});
    if (meetingResetRef.current) meetingResetRef.current.reset();
    if (eventResetRef.current) eventResetRef.current.reset();
    if (assignedToDropdownResetRef.current) assignedToDropdownResetRef.current.reset();
    if (reportToDropdownResetRef.current) reportToDropdownResetRef.current.reset();
    setSaveLoading(false);
  };

  useEffect(() => {
    if (!isOpen) {
      resetForm();
    }
  }, [isOpen]);

  const handleInputChange = (field: keyof TaskFormData) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const value = e.target.value;
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    if (field === "deadline") {
      const now = new Date();
      const selectedDate = new Date(value);
      if (value && mode === "add" && selectedDate <= now) {
        setErrors((prev) => ({
          ...prev,
          deadline: "Deadline must be in the future",
        }));
      } else {
        setErrors((prev) => ({
          ...prev,
          deadline: undefined,
        }));
      }
    } else if (errors[field as keyof FormErrors]) {
      setErrors((prev) => ({
        ...prev,
        [field as keyof FormErrors]: undefined,
      }));
    }
  };

  const handleSubtaskChange = (index: number, field: 'content' | 'isDone', value: string | boolean) => {
    setFormData(prev => ({
      ...prev,
      subtasks: prev.subtasks.map((subtask, i) =>
        i === index ? { ...subtask, [field]: value } : subtask
      ),
    }));
  };

  const addSubtask = () => {
    if (!newSubtaskContent.trim()) {
      setErrors(prev => ({ ...prev, subtasks: "Subtask content cannot be empty" }));
      return;
    }
    setFormData(prev => ({
      ...prev,
      subtasks: [...prev.subtasks, { content: newSubtaskContent.trim(), isDone: false }],
    }));
    setNewSubtaskContent("");
    setErrors(prev => ({ ...prev, subtasks: undefined }));
  };

  const removeSubtask = (index: number) => {
    setFormData(prev => ({
      ...prev,
      subtasks: prev.subtasks.filter((_, i) => i !== index),
    }));
  };

 const validateForm = (): boolean => {
  const newErrors: FormErrors = {};
  const now = new Date();

  if (!formData.title.trim()) {
    newErrors.title = "Task title is required";
  }

  if (!formData.assignedToId.trim()) {
    newErrors.assignedToId = "Assignee is required";
  }

  // Check if assignedToId and reportToId are the same
  if (formData.assignedToId && formData.reportToId && formData.assignedToId === formData.reportToId) {
    newErrors.reportToId = "Report To cannot be the same as Assigned To";
    toast.error("Report To cannot be the same as Assigned To");
  }

  if (formData.deadline) {
    const deadlineDate = new Date(formData.deadline);
    if (mode === "add" && deadlineDate <= now) {
      newErrors.deadline = "Deadline must be in the future";
    }
  }

  if (formData.subtasks.some(subtask => !subtask.content.trim())) {
    newErrors.subtasks = "All subtasks must have non-empty content";
  }

  setErrors(newErrors);
  return Object.keys(newErrors).length === 0;
};

  const handleSave = async () => {
    if (!validateForm()) return;

    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      toast.error("Backend URL not configured");
      return;
    }

    try {
      setSaveLoading(true);

      const taskData: TaskPayload = {
        title: formData.title.trim(),
        description: formData.description.trim() || undefined,
        organizationId: organization?.id || '',
        departmentId: summaryLevel === "department" ? formData.departmentId : undefined,
        meetingId: formData.meetingId || undefined,
        eventId: formData.eventId || undefined,
        assignedToId: formData.assignedToId,
        reportToId: formData.reportToId || undefined,
        status: formData.status,
        priority: formData.priority,
        highQualityCompletion: formData.highQualityCompletion,
        deadline: formData.deadline ? new Date(formData.deadline).toISOString() : undefined,
        completedAt: formData.status === TaskStatus.completed ? (formData.completedAt ? new Date(formData.completedAt).toISOString() : new Date().toISOString()) : undefined,
        subtasks: formData.subtasks.map(subtask => ({ content: subtask.content })),
      };

      let updatedTask: Task;

      if (mode === "add") {
        const response = await api.post(`${backendUrl}/api/task/create`, {
          ...taskData, 
          createdByUserId: loggedInUser?.id 
        });
        updatedTask = response.data.task;
        toast.success(`Successfully created ${formData.title}!`);
      } else if (mode === "edit" && task) {
        // Handle subtasks for edit mode
        const currentSubtasks = task.subtasks;
        const newSubtasks = formData.subtasks;

        // Update or add subtasks
        for (const subtask of newSubtasks) {
          if (subtask.id) {
            // Update existing subtask
            const existingSubtask = currentSubtasks.find(s => s.id === subtask.id);
            if (existingSubtask && existingSubtask.isDone !== subtask.isDone) {
              await api.put(`${backendUrl}/api/task/${task.id}/subtask/${subtask.id}/toggle`, { isDone: subtask.isDone });
            }
            if (existingSubtask && existingSubtask.content !== subtask.content) {
              await api.put(`${backendUrl}/api/task/${task.id}/subtask/${subtask.id}`, { content: subtask.content });
            }
          } else {
            // Add new subtask
            await api.post(`${backendUrl}/api/task/${task.id}/subtask`, { content: subtask.content });
          }
        }

        // Delete removed subtasks
        const removedSubtasks = currentSubtasks.filter(cs => !newSubtasks.some(ns => ns.id === cs.id));
        for (const subtask of removedSubtasks) {
          await api.delete(`${backendUrl}/api/task/${task.id}/subtask/${subtask.id}`);
        }

        // Update task
        const updateResponse = await api.put(`${backendUrl}/api/task/update/${task.id}`, taskData);
        updatedTask = updateResponse.data.task;
        toast.success(`Successfully updated ${formData.title}!`);
      }

      setSaveLoading(false);
      onSuccess?.();
      onClose();
    } catch (error) {
      console.error('Error saving task:', error);
      const errorMessage = axios.isAxiosError(error) 
        ? error.response?.data?.message || error.response?.data?.error || error.message 
        : 'Failed to save task';
      setErrors({ submit: errorMessage });
      toast.error(errorMessage);
      setSaveLoading(false);
    }
  };

  const getModalConfig = () => {
    switch (mode) {
      case "add":
        return {
          title: "Create New Task",
          icon: <Plus className="w-5 h-5" />,
          description: "Create a new task",
        };
      case "edit":
        return {
          title: "Edit Task",
          icon: <Settings className="w-5 h-5" />,
          description: `Update ${task?.title || "task"} details`,
        };
      case "view":
        return {
          title: "Task Details",
          icon: <Calendar className="w-5 h-5" />,
          description: `View ${task?.title || "task"} details`,
        };
      default:
        return {
          title: "Task",
          icon: <Calendar className="w-5 h-5" />,
          description: "",
        };
    }
  };

  const config = getModalConfig();
  const isReadOnly = mode === "view";

  const taskStatusOptions = [
    { value: TaskStatus.todo, label: "To Do" },
    { value: TaskStatus.in_progress, label: "In Progress" },
    { value: TaskStatus.completed, label: "Completed" },
    { value: TaskStatus.cancelled, label: "Cancelled" },
  ];

  const priorityOptions = [
    { value: Priority.low, label: "Low" },
    { value: Priority.medium, label: "Medium" },
    { value: Priority.high, label: "High" },
    { value: Priority.urgent, label: "Urgent" },
  ];

  const summaryLevelOptions = [
    { value: "organization", label: "Organization Level" },
    { value: "department", label: "Department Level" },
  ];

  const getStatusColor = (status: TaskStatus) => {
    switch (status) {
      case TaskStatus.todo:
        return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
      case TaskStatus.in_progress:
        return "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400";
      case TaskStatus.completed:
        return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
      case TaskStatus.cancelled:
        return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";
      default:
        return "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400";
    }
  };

  const getPriorityColor = (priority: Priority) => {
    switch (priority) {
      case Priority.low:
        return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
      case Priority.medium:
        return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
      case Priority.high:
        return "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400";
      case Priority.urgent:
        return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";
      default:
        return "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400";
    }
  };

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

          {mode === "view" && task && (
            <div className="mb-8">
              <div className="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{task.title}</h3>
                    {task.description && (
                      <p className="text-gray-600 dark:text-gray-400 mb-4">{task.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`inline-flex items-center px-3 py-1.5 rounded-xl text-sm font-medium ${getStatusColor(task.status)}`}>
                      {task.status.replace('_', ' ').toUpperCase()}
                    </span>
                    <span className={`inline-flex items-center px-3 py-1.5 rounded-xl text-sm font-medium ${getPriorityColor(task.priority)}`}>
                      {task.priority.toUpperCase()}
                    </span>
                    {task.highQualityCompletion && (
                      <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm font-medium bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300">
                        High Quality
                      </span>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Assigned To</p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {task.assignedTo.email}
                    </p>
                  </div>
                  {task.reportTo && (
                    <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Report To</p>
                      <p className="text-lg font-semibold text-gray-900 dark:text-white">
                        {task.reportTo.email}
                      </p>
                    </div>
                  )}
                  {task.deadline && (
                    <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Deadline</p>
                      <p className="text-lg font-semibold text-gray-900 dark:text-white">
                        {new Date(task.deadline).toLocaleString()}
                      </p>
                    </div>
                  )}
                  {task.completedAt && (
                    <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Completed At</p>
                      <p className="text-lg font-semibold text-gray-900 dark:text-white">
                        {new Date(task.completedAt).toLocaleString()}
                      </p>
                    </div>
                  )}
                  {task.subtasks && task.subtasks.length > 0 && (
                    <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Subtasks</p>
                      <div className="flex flex-col gap-2 mt-2">
                        {task.subtasks.map((subtask) => (
                          <div key={subtask.id} className="flex items-center gap-2">
                            <CheckCircle className={`w-4 h-4 ${subtask.isDone ? "text-green-500" : "text-gray-400"}`} />
                            <span className="text-sm text-gray-600 dark:text-gray-300 truncate">{subtask.content}</span>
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
                <Label htmlFor="title" required={!isReadOnly}>Task Title</Label>
                <Input
                  id="title"
                  type="text"
                  placeholder="Enter task title"
                  value={formData.title}
                  onChange={handleInputChange("title")}
                  disabled={isReadOnly || saveLoading}
                  error={errors.title}
                />
              </div>

              <div>
                <Label htmlFor="summaryLevel" required={!isReadOnly}>
                  Task Level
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

              <div>
                <Label htmlFor="meetingId">Meeting (Optional)</Label>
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
                    value={formData.meetingId}
                    onChange={handleMeetingSelect}
                    disabled={saveLoading || !organization?.id}
                    organizationId={organization?.id || ""}
                    selectedMeetingTitle={selectedMeeting?.title}
                    onReset={meetingResetRef}
                    summaryLevel={summaryLevel}
                    userRole={userRole}
                    contextDepartmentId={contextDepartmentId}
                  />
                )}
              </div>

              <div>
                <Label htmlFor="eventId">Event (Optional)</Label>
                {isReadOnly ? (
                  <Input
                    id="eventId"
                    type="text"
                    placeholder="Event"
                    value={selectedEvent?.title || "None (No Event)"}
                    onChange={() => {}}
                    disabled={true}
                  />
                ) : (
                  <EventDropdown
                    value={formData.eventId}
                    onChange={handleEventSelect}
                    disabled={saveLoading || !organization?.id}
                    organizationId={organization?.id || ""}
                    selectedEventTitle={selectedEvent?.title}
                    onReset={eventResetRef}
                    summaryLevel={summaryLevel}
                    userRole={userRole}
                    contextDepartmentId={contextDepartmentId}
                  />
                )}
              </div>

              <div>
                <Label htmlFor="assignedToId" required={!isReadOnly}>Assigned To</Label>
                {isReadOnly ? (
                  <Input
                    id="assignedToId"
                    type="text"
                    placeholder="Assignee"
                    value={selectedAssignedTo?.email || formData.assignedToId}
                    onChange={() => {}}
                    disabled={true}
                  />
                ) : (
                  summaryLevel === "department" && formData.departmentId ? 
                  <DepartmentUserDropdown
                    value={formData.assignedToId}
                    onChange={handleAssignedToSelect}
                    disabled={saveLoading}
                    error={errors.assignedToId}
                    selectedUserName={selectedAssignedTo ? `${selectedAssignedTo.firstName || ''} ${selectedAssignedTo.lastName || ''}`.trim() : ""}
                    organizationId={organization?.id || ""}
                    departmentId={formData.departmentId}
                    onReset={assignedToDropdownResetRef}
                  /> : 
                  <OrganizationUserDropdown
                    value={formData.assignedToId}
                    onChange={handleAssignedToSelect}
                    disabled={saveLoading}
                    error={errors.assignedToId}
                    selectedUserName={selectedAssignedTo ? `${selectedAssignedTo.firstName || ''} ${selectedAssignedTo.lastName || ''}`.trim() : ""}
                    organizationId={organization?.id || ""}
                    onReset={assignedToDropdownResetRef}
                  />
                )}
              </div>

              <div>
                <Label htmlFor="reportToId">Report To (Optional)</Label>
                {isReadOnly ? (
                  <Input
                    id="reportToId"
                    type="text"
                    placeholder="Report To"
                    value={selectedReportTo?.email || formData.reportToId || "Not set"}
                    onChange={() => {}}
                    disabled={true}
                  />
                ) : (
                  summaryLevel === "department" && formData.departmentId ? 
                  <DepartmentUserDropdown
                    value={formData.reportToId}
                    onChange={handleReportToSelect}
                    disabled={saveLoading}
                    error={errors.reportToId}
                    selectedUserName={selectedReportTo ? `${selectedReportTo.firstName || ''} ${selectedReportTo.lastName || ''}`.trim() : ""}
                    organizationId={organization?.id || ""}
                    departmentId={formData.departmentId}
                    onReset={reportToDropdownResetRef}
                  /> : 
                  <OrganizationUserDropdown
                    value={formData.reportToId}
                    onChange={handleReportToSelect}
                    disabled={saveLoading}
                    error={errors.reportToId}
                    selectedUserName={selectedReportTo ? `${selectedReportTo.firstName || ''} ${selectedReportTo.lastName || ''}`.trim() : ""}
                    organizationId={organization?.id || ""}
                    onReset={reportToDropdownResetRef}
                  />
                )}
              </div>

              <div>
                <Label htmlFor="status" required={!isReadOnly}>Status</Label>
                <Select
                  value={formData.status}
                  onChange={handleInputChange("status")}
                  disabled={isReadOnly || saveLoading}
                  options={taskStatusOptions}
                />
              </div>

              <div>
                <Label htmlFor="priority" required={!isReadOnly}>Priority</Label>
                <Select
                  value={formData.priority}
                  onChange={handleInputChange("priority")}
                  disabled={isReadOnly || saveLoading}
                  options={priorityOptions}
                />
              </div>

              {/* High Quality Completion - Only show in edit mode for admins or reportTo */}
              {canEditHighQualityCompletion && (
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="highQualityCompletion"
                    checked={formData.highQualityCompletion}
                    onChange={(e) => setFormData(prev => ({ ...prev, highQualityCompletion: e.target.checked }))}
                    disabled={isReadOnly || saveLoading}
                    className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                  />
                  <label htmlFor="highQualityCompletion" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    High Quality Completion
                  </label>
                </div>
              )}

              <div>
                <Label htmlFor="deadline">Deadline (Optional)</Label>
                <Input
                  id="deadline"
                  type="datetime-local"
                  value={formData.deadline}
                  onChange={handleInputChange("deadline")}
                  disabled={isReadOnly || saveLoading}
                  error={errors.deadline}
                  min={new Date().toISOString().slice(0, 16)}
                />
              </div>

              <div className="lg:col-span-2">
                <Label htmlFor="subtasks">Subtasks (Optional)</Label>
                <div className="space-y-2">
                  {formData.subtasks.map((subtask, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={subtask.isDone}
                        onChange={(e) => handleSubtaskChange(index, "isDone", e.target.checked)}
                        disabled={isReadOnly || saveLoading}
                        className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                      />
                      <Input
                        type="text"
                        value={subtask.content}
                        onChange={(e) => handleSubtaskChange(index, "content", e.target.value)}
                        disabled={isReadOnly || saveLoading}
                        className="flex-1"
                      />
                      {!isReadOnly && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => removeSubtask(index)}
                          disabled={saveLoading}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                  {!isReadOnly && (
                    <div className="flex items-center gap-2">
                      <Input
                        type="text"
                        placeholder="Add new subtask..."
                        value={newSubtaskContent}
                        onChange={(e) => setNewSubtaskContent(e.target.value)}
                        disabled={saveLoading}
                        className="flex-1"
                      />
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={addSubtask}
                        disabled={saveLoading}
                      >
                        Add
                      </Button>
                    </div>
                  )}
                  {errors.subtasks && (
                    <p className="text-sm text-red-600 dark:text-red-400">{errors.subtasks}</p>
                  )}
                </div>
              </div>

              <div className="lg:col-span-2">
                <Label htmlFor="description">Description (Optional)</Label>
                <Input
                  id="description"
                  type="textarea"
                  placeholder="Enter task description"
                  value={formData.description}
                  onChange={handleInputChange("description")}
                  disabled={isReadOnly || saveLoading}
                  className="min-h-[120px]"
                />
              </div>
            </div>

            {errors.submit && (
              <div className="lg:col-span-2">
                <p className="text-sm text-red-600 dark:text-red-400">{errors.submit}</p>
              </div>
            )}

            {!isReadOnly && (
              <div className="flex justify-end gap-4 mt-8">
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
                  disabled={saveLoading || loading}
                  type="submit"
                >
                  {saveLoading ? (
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Saving...
                    </div>
                  ) : mode === "edit" ? (
                    "Update Task"
                  ) : (
                    "Create Task"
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