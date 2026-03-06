"use client";

import React, { useState, useEffect, useRef } from "react";
import { Award, Plus, X, Settings, ChevronDown } from "lucide-react";
import axios from "axios";
import toast, { Toaster } from 'react-hot-toast';
import { useApi } from "@/utils/api";
import { useUser } from "@clerk/nextjs";

interface PerformanceRecord {
  id: string;
  organizationId: string;
  userId: string;
  meetingId?: string | null;
  taskId?: string | null;
  scoreType: string;
  points: number;
  comment?: string | null;
  awardedAt: string;
  user: { id: string; firstName: string; lastName: string; email: string };
  organization: { id: string; name: string };
  meeting?: { id: string; title: string } | null;
  task?: { id: string; title: string } | null;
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
}

interface Task {
  id: string;
  title: string;
}

type ModalMode = "add" | "edit" | "view";

interface PerformanceRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: ModalMode;
  record?: PerformanceRecord | null;
  onSuccess?: () => void;
  loading?: boolean;
}

interface PerformanceRecordFormData {
  organizationId: string;
  userId: string;
  meetingId?: string;
  taskId?: string;
  scoreType: string;
  points: number;
  comment?: string;
  awardedAt: string;
}

interface FormErrors {
  organizationId?: string;
  meetingId?: string;
  userId?: string;
  taskId?: string;
  scoreType?: string;
  points?: string;
  comment?: string;
  awardedAt?: string;
  submit?: string;
}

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
  value: string | number;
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

// Meeting Dropdown Component
const MeetingDropdown: React.FC<{
  value: string;
  onChange: (meetingId: string, meeting: Meeting) => void;
  disabled?: boolean;
  error?: string;
  placeholder?: string;
  organizationId: string;
  selectedMeetingTitle?: string;
  onReset?: React.RefObject<{ reset: () => void } | null>;
}> = ({ value, onChange, disabled = false, error, placeholder = "Search and select meeting (optional)...", organizationId, selectedMeetingTitle, onReset }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [displayValue, setDisplayValue] = useState(selectedMeetingTitle || "");
  const [isTyping, setIsTyping] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const api = useApi();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setIsTyping(false);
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
        setSearchQuery("");
        setIsOpen(false);
        setIsTyping(false);
        setMeetings([]);
      }};
    }
  }, [onReset]);

  useEffect(() => {
    // Refetch meetings whenever organizationId changes
    if (organizationId) {
      fetchInitialMeetings();
    } else {
      setMeetings([]);
      setDisplayValue("");
      setSearchQuery("");
      setIsTyping(false);
      setIsOpen(false);
      setFetchError(null);
    }
  }, [organizationId]);

  const fetchMeetings = async (orgId: string, page: number = 1, limit: number = 10): Promise<{ data: Meeting[]; total: number }> => {
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      throw new Error('Backend URL not configured');
    }

    try {
      const response = await api.get(`${backendUrl}/core/meeting/fetch-many?organizationId=${orgId}&page=${page}&limit=${limit}`);
      const data = response.data;
      
      return { 
        data: data.data || [], 
        total: data.meta?.total || data.total || 0 
      };
    } catch (error) {
      console.error('Error fetching meetings:', error);
      return { data: [], total: 0 };
    }
  };

  const searchMeetings = async (orgId: string, query: string, page: number = 1, limit: number = 10): Promise<{ data: Meeting[]; total: number }> => {
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      throw new Error('Backend URL not configured');
    }

    try {
      const response = await api.get(`${backendUrl}/core/meeting/search?organizationId=${orgId}&query=${encodeURIComponent(query)}&page=${page}&limit=${limit}`);
      const data = response.data;
      
      return { 
        data: data.data || [], 
        total: data.meta?.total || data.total || 0 
      };
    } catch (error) {
      console.error('Error searching meetings:', error);
      return { data: [], total: 0 };
    }
  };

  const fetchInitialMeetings = async () => {
    if (!organizationId) {
      setFetchError("Please select an organization first");
      setMeetings([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setFetchError(null);
      const result = await fetchMeetings(organizationId, 1, 10);
      setMeetings(result.data);
    } catch (error) {
      console.error('Error fetching meetings:', error);
      setFetchError("Failed to load meetings. Please try again.");
      setMeetings([]);
    } finally {
      setLoading(false);
    }
  };

  const searchMeetingsByQuery = async (query: string) => {
    if (!query.trim()) {
      await fetchInitialMeetings();
      return;
    }
    if (!organizationId) {
      setFetchError("Please select an organization first");
      setMeetings([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setFetchError(null);
      const result = await searchMeetings(organizationId, query, 1, 10);
      setMeetings(result.data);
    } catch (error) {
      console.error('Error searching meetings:', error);
      setFetchError("Failed to search meetings. Please try again.");
      setMeetings([]);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    setDisplayValue(query);
    setIsTyping(true);

    if (selectedMeetingTitle && query !== selectedMeetingTitle && query.length > 0) {
      if (!selectedMeetingTitle.toLowerCase().includes(query.toLowerCase())) {
        onChange("", {} as Meeting);
      }
    } else if (!query) {
      onChange("", {} as Meeting);
    }

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      if (query.trim()) {
        searchMeetingsByQuery(query);
      } else {
        fetchInitialMeetings();
      }
    }, 300);
  };

  const handleMeetingSelect = (meeting: Meeting | null) => {
    if (meeting) {
      setDisplayValue(meeting.title);
      onChange(meeting.id, meeting);
    } else {
      setDisplayValue("None (No Meeting)");
      onChange("", {} as Meeting);
    }
    setSearchQuery("");
    setIsTyping(false);
    setIsOpen(false);
  };

  const handleInputFocus = () => {
    setIsOpen(true);
    setIsTyping(true);
    if (organizationId && meetings.length === 0 && !loading) {
      fetchInitialMeetings();
    }
  };

  const handleInputBlur = () => {
    setTimeout(() => {
      setIsTyping(false);
    }, 150);
  };

  const inputDisplayValue = isTyping ? searchQuery : (selectedMeetingTitle || searchQuery);

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="relative">
        <input
          type="text"
          placeholder={organizationId ? placeholder : "Select organization first..."}
          value={inputDisplayValue}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onBlur={handleInputBlur}
          disabled={disabled || !organizationId}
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
      {fetchError && !error && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{fetchError}</p>}

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl shadow-lg max-h-60 overflow-y-auto">
          {loading ? (
            <div className="p-4 flex items-center justify-center">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
              <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">Searching meetings...</span>
            </div>
          ) : !organizationId ? (
            <div className="p-4 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Please select an organization to load meetings
              </p>
            </div>
          ) : meetings.length > 0 ? (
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
                    Not tied to a specific meeting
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
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="p-4 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {searchQuery ? `No meetings found for "${searchQuery}"` : "No meetings available"}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Task Dropdown Component
const TaskDropdown: React.FC<{
  value: string;
  onChange: (taskId: string, task: Task) => void;
  disabled?: boolean;
  error?: string;
  placeholder?: string;
  organizationId: string;
  selectedTaskTitle?: string;
  onReset?: React.RefObject<{ reset: () => void } | null>;
}> = ({ value, onChange, disabled = false, error, placeholder = "Search and select task (optional)...", organizationId, selectedTaskTitle, onReset }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [displayValue, setDisplayValue] = useState(selectedTaskTitle || "");
  const [isTyping, setIsTyping] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const api = useApi();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setIsTyping(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (selectedTaskTitle) {
      setDisplayValue(selectedTaskTitle);
    } else {
      setDisplayValue("");
    }
  }, [selectedTaskTitle]);

  useEffect(() => {
    if (onReset) {
      (onReset as any).current = { reset: () => {
        setDisplayValue("");
        setSearchQuery("");
        setIsOpen(false);
        setIsTyping(false);
        setTasks([]);
      }};
    }
  }, [onReset]);

  useEffect(() => {
    // Refetch tasks whenever organizationId changes
    if (organizationId) {
      fetchInitialTasks();
    } else {
      setTasks([]);
      setDisplayValue("");
      setSearchQuery("");
      setIsTyping(false);
      setIsOpen(false);
      setFetchError(null);
    }
  }, [organizationId]);

  const fetchTasks = async (orgId: string, page: number = 1, limit: number = 10): Promise<{ data: Task[]; total: number }> => {
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      throw new Error('Backend URL not configured');
    }

    try {
      const response = await api.get(`${backendUrl}/core/task/fetch-many?organizationId=${orgId}&page=${page}&limit=${limit}`);
      const data = response.data;
      
      return { 
        data: data.data || [], 
        total: data.meta?.total || data.total || 0 
      };
    } catch (error) {
      console.error('Error fetching tasks:', error);
      return { data: [], total: 0 };
    }
  };

  const searchTasks = async (orgId: string, query: string, page: number = 1, limit: number = 10): Promise<{ data: Task[]; total: number }> => {
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      throw new Error('Backend URL not configured');
    }

    try {
      const response = await api.get(`${backendUrl}/core/task/detailed-search?organizationId=${orgId}&query=${encodeURIComponent(query)}&page=${page}&limit=${limit}`);
      const data = response.data;
      
      return { 
        data: data.data || [], 
        total: data.meta?.total || data.total || 0 
      };
    } catch (error) {
      console.error('Error searching tasks:', error);
      return { data: [], total: 0 };
    }
  };

  const fetchInitialTasks = async () => {
    if (!organizationId) {
      setFetchError("Please select an organization first");
      setTasks([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setFetchError(null);
      const result = await fetchTasks(organizationId, 1, 10);
      setTasks(result.data);
    } catch (error) {
      console.error('Error fetching tasks:', error);
      setFetchError("Failed to load tasks. Please try again.");
      setTasks([]);
    } finally {
      setLoading(false);
    }
  };

  const searchTasksByQuery = async (query: string) => {
    if (!query.trim()) {
      await fetchInitialTasks();
      return;
    }
    if (!organizationId) {
      setFetchError("Please select an organization first");
      setTasks([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setFetchError(null);
      const result = await searchTasks(organizationId, query, 1, 10);
      setTasks(result.data);
    } catch (error) {
      console.error('Error searching tasks:', error);
      setFetchError("Failed to search tasks. Please try again.");
      setTasks([]);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    setDisplayValue(query);
    setIsTyping(true);

    if (selectedTaskTitle && query !== selectedTaskTitle && query.length > 0) {
      if (!selectedTaskTitle.toLowerCase().includes(query.toLowerCase())) {
        onChange("", {} as Task);
      }
    } else if (!query) {
      onChange("", {} as Task);
    }

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      if (query.trim()) {
        searchTasksByQuery(query);
      } else {
        fetchInitialTasks();
      }
    }, 300);
  };

  const handleTaskSelect = (task: Task | null) => {
    if (task) {
      setDisplayValue(task.title);
      onChange(task.id, task);
    } else {
      setDisplayValue("None (No Task)");
      onChange("", {} as Task);
    }
    setSearchQuery("");
    setIsTyping(false);
    setIsOpen(false);
  };

  const handleInputFocus = () => {
    setIsOpen(true);
    setIsTyping(true);
    if (organizationId && tasks.length === 0 && !loading) {
      fetchInitialTasks();
    }
  };

  const handleInputBlur = () => {
    setTimeout(() => {
      setIsTyping(false);
    }, 150);
  };

  const inputDisplayValue = isTyping ? searchQuery : (selectedTaskTitle || searchQuery);

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="relative">
        <input
          type="text"
          placeholder={organizationId ? placeholder : "Select organization first..."}
          value={inputDisplayValue}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onBlur={handleInputBlur}
          disabled={disabled || !organizationId}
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
      {fetchError && !error && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{fetchError}</p>}

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl shadow-lg max-h-60 overflow-y-auto">
          {loading ? (
            <div className="p-4 flex items-center justify-center">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
              <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">Searching tasks...</span>
            </div>
          ) : !organizationId ? (
            <div className="p-4 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Please select an organization to load tasks
              </p>
            </div>
          ) : tasks.length > 0 ? (
            <div className="py-1">
              <button
                className="w-full px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-3 transition-colors border-b border-gray-200 dark:border-gray-600"
                onClick={() => handleTaskSelect(null)}
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gray-500 to-gray-600 flex items-center justify-center text-white text-sm font-medium">
                  <X className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                    None (No Task)
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    Not tied to a specific task
                  </p>
                </div>
              </button>
              {tasks.map((task) => (
                <button
                  key={task.id}
                  className="w-full px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-3 transition-colors"
                  onClick={() => handleTaskSelect(task)}
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-sm font-medium">
                    {task.title.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {task.title}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="p-4 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {searchQuery ? `No tasks found for "${searchQuery}"` : "No tasks available"}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};




export default function PerformanceRecordModal({ isOpen, onClose, mode, record, onSuccess, loading = false }: PerformanceRecordModalProps) {
  const { user } = useUser();
  const [formData, setFormData] = useState<PerformanceRecordFormData>({
    organizationId: "",
    userId: "",
    meetingId: undefined,
    taskId: undefined,
    scoreType: "",
    points: 0,
    comment: "",
    awardedAt: new Date().toISOString().slice(0, 16),
  });

  const api = useApi();

  const [saveLoading, setSaveLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [selectedOrganization, setSelectedOrganization] = useState<Organization | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const orgDropdownResetRef = useRef<{ reset: () => void }>(null);
  const userDropdownResetRef = useRef<{ reset: () => void }>(null);
  const meetingDropdownResetRef = useRef<{ reset: () => void }>(null);
  const taskDropdownResetRef = useRef<{ reset: () => void }>(null);

  const scoreTypes = [
    "attendance",
    "high_quality_completion",
    "early_completion",
    "on_time_completion",
    "missed_deadline",
    "meeting_performance",
  ];

  const formatDateTimeForInput = (dateTime?: string) => {
    if (!dateTime) return "";
    const date = new Date(dateTime);
    return date.toISOString().slice(0, 16);
  };

  useEffect(() => {
    if (mode === "add") {
      setFormData({
        organizationId: "",
        userId: "",
        meetingId: undefined,
        taskId: undefined,
        scoreType: "",
        points: 0,
        comment: "",
        awardedAt: new Date().toISOString().slice(0, 16),
      });
      setSelectedOrganization(null);
      setSelectedUser(null);
      setSelectedMeeting(null);
      setSelectedTask(null);
    } else if (record && (mode === "edit" || mode === "view")) {
      setFormData({
        organizationId: record.organizationId,
        userId: record.userId,
        meetingId: record.meetingId || undefined,
        taskId: record.taskId || undefined,
        scoreType: record.scoreType,
        points: record.points,
        comment: record.comment || "",
        awardedAt: formatDateTimeForInput(record.awardedAt),
      });
      setSelectedOrganization({
        id: record?.organizationId,
        name: record.organization?.name,
        status: "active",
      });
      setSelectedUser({
        id: record.user.id,
        firstName: record.user.firstName,
        lastName: record.user.lastName,
        email: record.user.email,
      });
      setSelectedMeeting(record.meeting ? { id: record.meeting.id, title: record.meeting.title } : null);
      setSelectedTask(record.task ? { id: record.task.id, title: record.task.title } : null);
    }
    setErrors({});
  }, [record, mode, isOpen]);

  const fetchMembers = async (organizationId: string, page: number = 1, limit: number = 10): Promise<{ data: User[]; total: number }> => {
  const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
  if (!backendUrl) {
    throw new Error('Backend URL not configured');
  }

  try {
    const response = await api.get(`${backendUrl}/core/organization/members/${organizationId}?page=${page}&limit=${limit}`);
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

const searchMembers = async (organizationId: string, query: string, page: number = 1, limit: number = 10): Promise<{ data: User[]; total: number }> => {
  const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
  if (!backendUrl) {
    throw new Error('Backend URL not configured');
  }

  try {
    const response = await api.get(`${backendUrl}/core/organization/members/${organizationId}/search?query=${encodeURIComponent(query)}&page=${page}&limit=${limit}`);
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

// Organization Dropdown Component
const OrganizationDropdown: React.FC<{
  value: string;
  onChange: (orgId: string, org: Organization) => void;
  disabled?: boolean;
  error?: string;
  placeholder?: string;
  selectedOrgName?: string;
  onReset?: React.RefObject<{ reset: () => void } | null>;
}> = ({ value, onChange, disabled = false, error, placeholder = "Search and select organization...", selectedOrgName, onReset }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(false);
  const [displayValue, setDisplayValue] = useState(selectedOrgName || "");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const api = useApi();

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
    if (selectedOrgName) {
      setDisplayValue(selectedOrgName);
    }
  }, [selectedOrgName]);

  useEffect(() => {
    if (onReset) {
      const resetDropdown = () => {
        setDisplayValue("");
        setSearchQuery("");
        setIsOpen(false);
      };
      (onReset as any).current = { reset: resetDropdown };
    }
  }, [onReset]);

  function processOrgs(orgs: any[]): Organization[] {
    return orgs.map(org => {
      const { clerk, db, ...rest } = org;
      return { ...rest, ...db };
    });
  }

  const fetchInitialOrganizations = async () => {
    try {
      setLoading(true);
      const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
      const response = await api.get(`${backendUrl}/core/organization/fetch-many?page=1&limit=10`);
      setOrganizations(processOrgs(response.data.data) || []);
    } catch (error) {
      console.error('Error fetching organizations:', error);
      setOrganizations([]);
    } finally {
      setLoading(false);
    }
  };

  const searchOrganizations = async (query: string) => {
    if (!query.trim()) {
      await fetchInitialOrganizations();
      return;
    }

    try {
      setLoading(true);
      const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
      const response = await api.get(`${backendUrl}/core/organization/search?query=${encodeURIComponent(query)}&page=1&limit=10`);
      setOrganizations(processOrgs(response.data.data) || []);
    } catch (error) {
      console.error('Error searching organizations:', error);
      setOrganizations([]);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    setDisplayValue(query);

    if (query !== selectedOrgName) {
      onChange("", {} as Organization);
    }

    const timeoutId = setTimeout(() => {
      searchOrganizations(query);
    }, 300);

    return () => clearTimeout(timeoutId);
  };

  const handleOrgSelect = (org: Organization) => {
    setDisplayValue(org.name);
    setSearchQuery("");
    setIsOpen(false);
    onChange(org.id, org);
  };

  const handleInputFocus = () => {
    setIsOpen(true);
    if (organizations.length === 0) {
      fetchInitialOrganizations();
    }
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
              <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">Searching organizations...</span>
            </div>
          ) : organizations.length > 0 ? (
            <div className="py-1"> 
              {organizations.map((org) => {
                return (
                <button
                  key={org.id}
                  className="w-full px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-3 transition-colors"
                  onClick={() => handleOrgSelect(org)}
                >
                    
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-sm font-medium overflow-hidden">
                    {org.logo ? (
                      <img src={org.logo} alt={org.name} className="w-full h-full object-cover rounded-full" />
                    ) : (
                      org.name?.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {org.name}
                    </p>
                    {org.slug && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                        @{org.slug}
                      </p>
                    )}
                  </div>
                </button>
              )
              })}
            </div>
          ) : (
            <div className="p-4 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {searchQuery ? `No organizations found for "${searchQuery}"` : "No organizations available"}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Fixed FromOrgUserDropdown Component
const FromOrgUserDropdown: React.FC<{
  value: string;
  onChange: (userId: string, user: User) => void;
  disabled?: boolean;
  error?: string;
  placeholder?: string;
  selectedUserName?: string;
  organizationId: string;
  onReset?: React.RefObject<{ reset: () => void } | null>;
}> = ({ value, onChange, disabled = false, error, placeholder = "Search and select user...", selectedUserName, organizationId, onReset }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [displayValue, setDisplayValue] = useState(selectedUserName || "");
  const [isTyping, setIsTyping] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const api = useApi();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setIsTyping(false);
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
      const resetDropdown = () => {
        setDisplayValue("");
        setSearchQuery("");
        setIsOpen(false);
        setIsTyping(false);
      };
      (onReset as any).current = { reset: resetDropdown };
    }
  }, [onReset]);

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
      const result = await fetchMembers(organizationId, 1, 10);
      setUsers(result.data);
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
      const result = await searchMembers(organizationId, query, 1, 10);
      setUsers(result.data);
    } catch (error) {
      console.error('Error searching users:', error);
      setFetchError("Failed to search users. Please try again.");
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    setDisplayValue(query);
    setIsTyping(true);
    
    // Clear selection if user types something different from selected user
    if (selectedUserName && query !== selectedUserName && query.length > 0) {
      if (!selectedUserName.toLowerCase().includes(query.toLowerCase())) {
        onChange("", {} as User);
      }
    } else if (!query) {
      onChange("", {} as User);
    }

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      if (query.trim()) {
        searchUsers(query);
      } else {
        fetchInitialUsers();
      }
    }, 300);
  };

  const handleUserSelect = (user: User) => {
    const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
    setDisplayValue(fullName);
    setSearchQuery("");
    setIsTyping(false);
    setIsOpen(false);
    onChange(user.id, user);
  };

  const handleInputFocus = () => {
    setIsOpen(true);
    setIsTyping(true);
    if (organizationId && users.length === 0 && !loading) {
      fetchInitialUsers();
    }
  };

  const handleInputBlur = () => {
    setTimeout(() => {
      setIsTyping(false);
    }, 150);
  };

  // Display value logic
  const inputDisplayValue = isTyping ? searchQuery : (selectedUserName || searchQuery);

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="relative">
        <input
          type="text"
          placeholder={organizationId ? placeholder : "Select organization first..."}
          value={inputDisplayValue}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onBlur={handleInputBlur}
          disabled={disabled || !organizationId}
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
      {fetchError && !error && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{fetchError}</p>}

      {isOpen && (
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

  const resetForm = () => {
    setFormData({
      organizationId: "",
      userId: "",
      meetingId: undefined,
      taskId: undefined,
      scoreType: "",
      points: 0,
      comment: "",
      awardedAt: new Date().toISOString().slice(0, 16),
    });
    setSelectedOrganization(null);
    setSelectedUser(null);
    setSelectedMeeting(null);
    setSelectedTask(null);
    setErrors({});
    if (orgDropdownResetRef.current) orgDropdownResetRef.current.reset();
    if (userDropdownResetRef.current) userDropdownResetRef.current.reset();
    if (meetingDropdownResetRef.current) meetingDropdownResetRef.current.reset();
    if (taskDropdownResetRef.current) taskDropdownResetRef.current.reset();
  };

  useEffect(() => {
    if (!isOpen) {
      resetForm();
    }
  }, [isOpen]);

  const handleInputChange = (field: keyof PerformanceRecordFormData) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const value = e.target.value;
    setFormData((prev) => ({
      ...prev,
      [field]: field === "points" ? parseInt(value) || 0 : value,
    }));

    if (field === "awardedAt") {
      const selectedDate = new Date(value);
      const now = new Date();
      if (value && (isNaN(selectedDate.getTime()) || selectedDate > now)) {
        setErrors((prev) => ({
          ...prev,
          awardedAt: "Awarded date must be a valid past or present date",
        }));
      } else {
        setErrors((prev) => ({
          ...prev,
          awardedAt: undefined,
        }));
      }
    } else if (errors[field as keyof FormErrors]) {
      setErrors((prev) => ({
        ...prev,
        [field as keyof FormErrors]: undefined,
      }));
    }
  };

  const handleOrganizationSelect = (orgId: string, org: Organization) => {
    setFormData((prev) => ({ ...prev, organizationId: orgId, userId: "", meetingId: undefined, taskId: undefined }));
    setSelectedOrganization(org);
    setSelectedUser(null);
    setSelectedMeeting(null);
    setSelectedTask(null);
    if (userDropdownResetRef.current) userDropdownResetRef.current.reset();
    if (meetingDropdownResetRef.current) meetingDropdownResetRef.current.reset();
    if (taskDropdownResetRef.current) taskDropdownResetRef.current.reset();
    if (errors.organizationId) {
      setErrors((prev) => ({ ...prev, organizationId: undefined }));
    }
  };

  const handleUserSelect = (userId: string, user: User) => {
    setFormData((prev) => ({ ...prev, userId }));
    setSelectedUser(user);
    if (errors.userId) {
      setErrors((prev) => ({ ...prev, userId: undefined }));
    }
  };

  const handleMeetingSelect = (meetingId: string, meeting: Meeting) => {
    setFormData((prev) => ({ ...prev, meetingId, taskId: undefined }));
    setSelectedMeeting(meeting);
    setSelectedTask(null);
    if (taskDropdownResetRef.current) taskDropdownResetRef.current.reset();
    if (errors.meetingId) {
      setErrors((prev) => ({ ...prev, meetingId: undefined }));
    }
  };

  const handleTaskSelect = (taskId: string, task: Task) => {
    setFormData((prev) => ({ ...prev, taskId, meetingId: undefined }));
    setSelectedTask(task);
    setSelectedMeeting(null);
    if (meetingDropdownResetRef.current) meetingDropdownResetRef.current.reset();
    if (errors.taskId) {
      setErrors((prev) => ({ ...prev, taskId: undefined }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};
    const now = new Date();

    if (!formData.organizationId.trim()) {
      newErrors.organizationId = "Organization is required";
    }

    if (!formData.userId.trim()) {
      newErrors.userId = "User is required";
    }

    if (!formData.scoreType) {
      newErrors.scoreType = "Score type is required";
    }

    if (formData.points === undefined || isNaN(formData.points)) {
      newErrors.points = "Points must be a valid number";
    } 

    if (!formData.meetingId && !formData.taskId) {
      newErrors.submit = "Either a meeting or task must be selected";
    }

    if (!formData.awardedAt) {
      newErrors.awardedAt = "Awarded date is required";
    } else {
      const awardedDateTime = new Date(formData.awardedAt);
      if (isNaN(awardedDateTime.getTime()) || awardedDateTime > now) {
        newErrors.awardedAt = "Awarded date must be a valid past or present date";
      }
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

    if (mode === "add" && !user?.id) {
      toast.error("User not authenticated");
      return;
    }

    try {
      setSaveLoading(true);

      const recordData: Partial<PerformanceRecord> = {
        organizationId: formData.organizationId,
        userId: formData.userId,
        scoreType: formData.scoreType,
        points: formData.points,
        meetingId: formData.meetingId || null,
        taskId: formData.taskId || null,
        comment: formData.comment || null,
        awardedAt: new Date(formData.awardedAt).toISOString(),
        ...(mode === "add" && { createdByUserId: user?.id }),
      };

      let updatedRecord: PerformanceRecord;

      if (mode === "add") {
        const response = await api.post(`${backendUrl}/core/performance/create`, recordData);
        updatedRecord = response.data.record;
        toast.success(`Successfully created performance record for ${selectedUser?.firstName} ${selectedUser?.lastName}!`);
      } else if (mode === "edit" && record) {
        const response = await api.put(`${backendUrl}/core/performance/update/${record.id}`, {
          scoreType: formData.scoreType,
          points: formData.points,
          comment: formData.comment || null,
        });
        updatedRecord = response.data.record;
        toast.success(`Successfully updated performance record for ${selectedUser?.firstName} ${selectedUser?.lastName}!`);
      }

      setSaveLoading(false);
      onSuccess?.();
      onClose();
    } catch (error) {
      console.error('Error saving performance record:', error);
      const errorMessage = axios.isAxiosError(error)
        ? error.response?.data?.error || error.message
        : 'Failed to save performance record';
      setErrors({ submit: errorMessage });
      toast.error(errorMessage);
      setSaveLoading(false);
    }
  };

  const getModalConfig = () => {
    switch (mode) {
      case "add":
        return {
          title: "Create New Performance Record",
          icon: <Plus className="w-5 h-5" />,
          description: "Create a new performance record",
        };
      case "edit":
        return {
          title: "Edit Performance Record",
          icon: <Settings className="w-5 h-5" />,
          description: `Update performance record for ${record?.user.firstName} ${record?.user.lastName}`,
        };
      case "view":
        return {
          title: "Performance Record Details",
          icon: <Award className="w-5 h-5" />,
          description: `View performance record for ${record?.user.firstName} ${record?.user.lastName}`,
        };
      default:
        return {
          title: "Performance Record",
          icon: <Award className="w-5 h-5" />,
          description: "",
        };
    }
  };

  const config = getModalConfig();
  const isReadOnly = mode === "view";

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

          {mode === "view" && record && (
            <div className="mb-8">
              <div className="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                      {record.user.firstName} {record.user.lastName} - {record.scoreType.replace('_', ' ')}
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400 mb-4">{record.comment || "No comment provided"}</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Points</p>
                    <p className={`text-lg font-semibold ${record.points >= 0 ? 'text-green-600' : 'text-red-600'} dark:${record.points >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {record.points > 0 ? '+' : ''}{record.points}
                    </p>
                  </div>
                  <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Awarded At</p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {new Date(record.awardedAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Organization</p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {record?.organizationId}
                    </p>
                  </div>
                  <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Meeting/Task</p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {record.meeting?.title || record.task?.title || "N/A"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="organizationId" required={!isReadOnly}>Organization</Label>
                {isReadOnly ? (
                  <Input
                    id="organizationId"
                    type="text"
                    placeholder="Organization"
                    value={selectedOrganization?.name || formData.organizationId}
                    onChange={() => {}}
                    disabled={true}
                  />
                ) : (
                  <OrganizationDropdown
                    value={formData.organizationId}
                    onChange={handleOrganizationSelect}
                    disabled={saveLoading}
                    error={errors.organizationId}
                    selectedOrgName={selectedOrganization?.name}
                    onReset={orgDropdownResetRef}
                  />
                )}
              </div>

              <div>
                <Label htmlFor="userId" required={!isReadOnly}>User</Label>
                {isReadOnly ? (
                  <Input
                    id="userId"
                    type="text"
                    placeholder="User"
                    value={selectedUser ? `${selectedUser.firstName} ${selectedUser.lastName}` : formData.userId}
                    onChange={() => {}}
                    disabled={true}
                  />
                ) : (
                  <FromOrgUserDropdown
                    value={formData.userId}
                    onChange={handleUserSelect}
                    disabled={saveLoading || !formData.organizationId}
                    error={errors.userId}
                    selectedUserName={selectedUser ? `${selectedUser.firstName} ${selectedUser.lastName}` : ""}
                    organizationId={formData.organizationId}
                    onReset={userDropdownResetRef}
                  />
                )}
              </div>

              <div>
                <Label htmlFor="meetingId">Meeting (Optional)</Label>
                {isReadOnly ? (
                  <Input
                    id="meetingId"
                    type="text"
                    placeholder="Meeting"
                    value={selectedMeeting?.title || formData.meetingId || "Not set"}
                    onChange={() => {}}
                    disabled={true}
                  />
                ) : (
                  <MeetingDropdown
                    value={formData.meetingId || ""}
                    onChange={handleMeetingSelect}
                    disabled={saveLoading || !formData.organizationId || !!formData.taskId}
                    error={errors.meetingId}
                    selectedMeetingTitle={selectedMeeting?.title}
                    organizationId={formData.organizationId}
                    onReset={meetingDropdownResetRef}
                  />
                )}
              </div>

              <div>
                <Label htmlFor="taskId">Task (Optional)</Label>
                {isReadOnly ? (
                  <Input
                    id="taskId"
                    type="text"
                    placeholder="Task"
                    value={selectedTask?.title || formData.taskId || "Not set"}
                    onChange={() => {}}
                    disabled={true}
                  />
                ) : (
                  <TaskDropdown
                    value={formData.taskId || ""}
                    onChange={handleTaskSelect}
                    disabled={saveLoading || !formData.organizationId || !!formData.meetingId}
                    error={errors.taskId}
                    selectedTaskTitle={selectedTask?.title}
                    organizationId={formData.organizationId}
                    onReset={taskDropdownResetRef}
                  />
                )}
              </div>

              <div>
                <Label htmlFor="scoreType" required={!isReadOnly}>Score Type</Label>
                {isReadOnly ? (
                  <Input
                    id="scoreType"
                    type="text"
                    placeholder="Score Type"
                    value={formData.scoreType.replace('_', ' ')}
                    onChange={() => {}}
                    disabled={true}
                  />
                ) : (
                  <select
                    id="scoreType"
                    value={formData.scoreType}
                    onChange={handleInputChange("scoreType")}
                    disabled={saveLoading}
                    className={`
                      w-full px-4 py-3 rounded-xl border transition-all duration-200 
                      text-gray-900 dark:text-white 
                      bg-white dark:bg-gray-800 
                      focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                      disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-50 dark:disabled:bg-gray-700
                      ${errors.scoreType
                        ? "border-red-300 dark:border-red-600 focus:ring-red-500"
                        : "border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500"
                      }
                    `}
                  >
                    <option value="">Select Score Type</option>
                    {scoreTypes.map((type) => (
                      <option key={type} value={type}>
                        {type.replaceAll('_', ' ')}
                      </option>
                    ))}
                  </select>
                )}
                {errors.scoreType && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.scoreType}</p>
                )}
              </div>

              <div>
                <Label htmlFor="points" required={!isReadOnly}>Points</Label>
                <Input
                  id="points"
                  type="number"
                  placeholder="Enter points"
                  value={formData.points}
                  onChange={handleInputChange("points")}
                  disabled={isReadOnly || saveLoading}
                  error={errors.points}
                />
              </div>

              <div>
                <Label htmlFor="awardedAt" required={!isReadOnly}>Awarded At</Label>
                <Input
                  id="awardedAt"
                  type="datetime-local"
                  value={formData.awardedAt}
                  onChange={handleInputChange("awardedAt")}
                  disabled={isReadOnly || saveLoading}
                  error={errors.awardedAt}
                  max={new Date().toISOString().slice(0, 16)}
                />
              </div>

              <div className="lg:col-span-2">
                <Label htmlFor="comment">Comment (Optional)</Label>
                <Input
                  id="comment"
                  type="textarea"
                  placeholder="Enter comment"
                  value={formData.comment || ""}
                  onChange={handleInputChange("comment")}
                  disabled={isReadOnly || saveLoading}
                  className="min-h-[100px]"
                  error={errors.comment}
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
                    "Update Record"
                  ) : (
                    "Create Record"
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