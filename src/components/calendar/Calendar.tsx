"use client";
import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import {
  EventInput,
  DateSelectArg,
  EventClickArg,
  EventContentArg,
} from "@fullcalendar/core";
import { useModal } from "@/hooks/useModal";
import EventModal from "@/components/modals/event/EventModal";
import MeetingModal from "@/components/modals/meeting/MeetingModal";
import { useApi } from "@/utils/api";
import { useUser, useOrganization } from "@clerk/nextjs";
import { useDepartment } from "@/context/DepartmentContext";
import { Modal } from "../ui/modal";
import { Plus, CalendarPlus, Video, ChevronDown, Loader2 } from "lucide-react";

interface CalendarEvent extends EventInput {
  extendedProps: {
    calendar: string;
    type: "meeting" | "event";
    originalData?: any;
  };
}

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

enum EventStatus {
  scheduled = "scheduled",
  in_progress = "in_progress",
  completed = "completed",
  cancelled = "cancelled"
}

interface Event {
  id: string;
  organizationId: string;
  departmentId?: string;
  createdById: string;
  title: string;
  description?: string;
  additionalLinks: string[];
  venue?: string;
  startDateTime: string;
  endDateTime?: string;
  maxAttendees?: number;
  isAllDay: boolean;
  isRecurring: boolean;
  status: EventStatus;
  createdAt: string;
  updatedAt: string;
  organization: { id: string; name: string };
  department?: { id: string; name: string };
  createdBy: { id: string; email: string };
  members: { id: string; email: string }[];
}

// Cache interface
interface CacheEntry {
  data: CalendarEvent[];
  timestamp: number;
}


const EventContent: React.FC<{ eventInfo: EventContentArg }> = ({ eventInfo }) => {
  const colorClass = `fc-bg-${eventInfo.event.extendedProps.calendar.toLowerCase()}`;
  const eventType = eventInfo.event.extendedProps.type;

  const fullTitle = eventInfo.event.title;
  const parts = fullTitle.split(' | ');
  const actualTitle = parts.length > 1 ? parts[1] : fullTitle;

  const truncatedTitle = actualTitle.length > 10 ? actualTitle.substring(0, 10) + '...' : actualTitle;

  const getColorScheme = () => {
    switch (eventInfo.event.extendedProps.calendar) {
      case "Primary": return { 
        bg: "bg-blue-100 dark:bg-blue-900/30", 
        border: "border-blue-300 dark:border-blue-700", 
        text: "text-blue-800 dark:text-blue-200", 
        hoverBg: "hover:bg-blue-200 dark:hover:bg-blue-900/50",
        icon: "📘" 
      };
      case "Success": return { 
        bg: "bg-green-100 dark:bg-green-900/30", 
        border: "border-green-300 dark:border-green-700", 
        text: "text-green-800 dark:text-green-200", 
        hoverBg: "hover:bg-green-200 dark:hover:bg-green-900/50",
        icon: "📗" 
      };
      case "Warning": return { 
        bg: "bg-amber-100 dark:bg-amber-900/30", 
        border: "border-amber-300 dark:border-amber-700", 
        text: "text-amber-800 dark:text-amber-200", 
        hoverBg: "hover:bg-amber-200 dark:hover:bg-amber-900/50",
        icon: "📙" 
      };
      case "Danger": return { 
        bg: "bg-red-100 dark:bg-red-900/30", 
        border: "border-red-300 dark:border-red-700", 
        text: "text-red-800 dark:text-red-200", 
        hoverBg: "hover:bg-red-200 dark:hover:bg-red-900/50",
        icon: "📕" 
      };
      default: return { 
        bg: "bg-gray-100 dark:bg-gray-900/30", 
        border: "border-gray-300 dark:border-gray-700", 
        text: "text-gray-800 dark:text-gray-200", 
        hoverBg: "hover:bg-gray-200 dark:hover:bg-gray-900/50",
        icon: "📓" 
      };
    }
  };

  const colors = getColorScheme();
  const typeIcon = eventType === "meeting" ? '🎥' : '🎉';
  const typeLabel = eventType === "meeting" ? 'Meeting' : 'Event';

  return (
    <div 
      className={`group relative ${colors.bg} ${colors.border} ${colors.hoverBg} border-l-4 rounded-md px-2.5 py-2 cursor-pointer shadow-sm hover:shadow-lg transition-all duration-200 overflow-visible min-h-[44px]`}
    >
      <div 
        className="hidden group-hover:flex absolute z-[10000] -left-[26px] bottom-full mb-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-2xl py-3 px-4 min-w-[280px] max-w-sm flex-col gap-2 isolate"
      >
        <div 
          className="absolute left-4 w-4 h-4 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 transform rotate-45 -bottom-2 border-r border-b" 
        />
        
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-2">
            <span className="text-lg">{typeIcon}</span>
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${colors.bg} ${colors.text}`}>
              {typeLabel}
            </span>
          </div>
        </div>
        
        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">Title</span>
          <span className="text-sm font-semibold text-gray-900 dark:text-white break-words leading-snug">
            {actualTitle}
          </span>
        </div>
        
        {eventInfo.timeText && (
          <div className="flex items-center gap-2 pt-1">
            <div className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 px-2.5 py-1.5 rounded-md">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="font-medium">{eventInfo.timeText}</span>
            </div>
          </div>
        )}
        
        <div className="flex items-center gap-2 pt-1 border-t border-gray-100 dark:border-gray-700">
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {eventInfo.event.extendedProps.calendar === "Primary" || eventInfo.event.extendedProps.calendar === "Success" 
              ? "🏢 Organization Level" 
              : "🏛️ Department Level"}
          </span>
        </div>
      </div>
      
      <div className="flex items-center gap-2 w-full">
        <span className="flex-shrink-0 text-base leading-none">{typeIcon}</span>
        <span className={`${colors.text} text-sm font-semibold truncate flex-1 leading-tight`}>
          {truncatedTitle}
        </span>
      </div>
      
      {eventInfo.timeText && (
        <div className={`flex items-center gap-1 mt-1 ${colors.text} opacity-75`}>
          <svg className="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="text-xs font-medium truncate">{eventInfo.timeText}</span>
        </div>
      )}
    </div>
  );
};

const Calendar: React.FC = () => {
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [filteredEvents, setFilteredEvents] = useState<CalendarEvent[]>([]);
  const [dateEventsMap, setDateEventsMap] = useState<Map<string, CalendarEvent[]>>(new Map());
  const [selectedDateEvents, setSelectedDateEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentVisibleDate, setCurrentVisibleDate] = useState<Date | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  
  // Cache with 5 minute TTL
  const cacheRef = useRef<Map<string, CacheEntry>>(new Map());
  const CACHE_TTL = 5 * 60 * 1000; // 5 minutes
  const pendingRequestsRef = useRef<Map<string, Promise<CalendarEvent[]>>>(new Map());
  const fetchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  const calendarRef = useRef<FullCalendar>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { isOpen: isEventModalOpen, openModal: openEventModal, closeModal: closeEventModal } = useModal();
  const { isOpen: isMeetingModalOpen, openModal: openMeetingModal, closeModal: closeMeetingModal } = useModal();
  const { isOpen: isEventsModalOpen, openModal: openEventsModal, closeModal: closeEventsModal } = useModal();

  const api = useApi();
  const { user } = useUser();
  const { organization, membership } = useOrganization();
  const { selectedDepartment: contextDepartment } = useDepartment();

  const userRole = membership?.role || 'org:member';
  const isAdmin = userRole === 'org:super_admin' || userRole === 'org:admin';
  const canAddEvents = ['org:super_admin', 'org:admin', 'org:member'].includes(userRole);
  const contextDepartmentId = contextDepartment && !contextDepartment.isFallback ? contextDepartment.id : undefined;

  const normalizeDate = useCallback((dateStr: string): string => {
    const date = new Date(dateStr);
    return new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      date.getHours(),
      date.getMinutes(),
      date.getSeconds()
    ).toISOString();
  }, []);

  const getLocalDateStr = useCallback((dt: Date): string => {
    const year = dt.getFullYear();
    const month = (dt.getMonth() + 1).toString().padStart(2, '0');
    const day = dt.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, []);

  const getMonthDateRange = useCallback((date: Date = new Date()) => {
    const targetDate = new Date(date);
    const firstDay = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1, 0, 0, 0, 0);
    const lastDay = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0, 23, 59, 59, 999);
    
    return {
      from: firstDay.toISOString(),
      to: lastDay.toISOString(),
      key: `${targetDate.getFullYear()}-${targetDate.getMonth()}`
    };
  }, []);

  const getCacheKey = useCallback((date: Date, orgId: string, deptId?: string) => {
    const { key } = getMonthDateRange(date);
    return `${orgId}-${deptId || 'no-dept'}-${key}`;
  }, [getMonthDateRange]);

  const isCacheValid = useCallback((entry: CacheEntry): boolean => {
    return Date.now() - entry.timestamp < CACHE_TTL;
  }, [CACHE_TTL]);

  const buildDateEventsMap = useCallback((eventsList: CalendarEvent[]): Map<string, CalendarEvent[]> => {
    const map = new Map<string, CalendarEvent[]>();
    
    eventsList.forEach(event => {
      if (event.start) {
        const dt = new Date(event.start as string);
        const eventDate = getLocalDateStr(dt);
        if (!map.has(eventDate)) {
          map.set(eventDate, []);
        }
        map.get(eventDate)!.push(event);
      }
    });
    
    setDateEventsMap(map);
    return map;
  }, [getLocalDateStr]);

  const fetchMeetingsByOrg = useCallback(async (orgId: string, from: string, to: string): Promise<Meeting[]> => {
    try {
      const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
      const response = await api.get(
        `${backendUrl}/api/meeting/fetch-by-date-range/organization/${orgId}?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&page=1&limit=100`
      );
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching org meetings:', error);
      return [];
    }
  }, [api]);

  const fetchEventsByOrg = useCallback(async (orgId: string, from: string, to: string): Promise<Event[]> => {
    try {
      const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
      const response = await api.get(
        `${backendUrl}/api/event/fetch-by-date-range/organization/${orgId}?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&page=1&limit=100`
      );
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching org events:', error);
      return [];
    }
  }, [api]);

  const fetchAllDepartmentMeetings = useCallback(async (orgId: string, from: string, to: string): Promise<Meeting[]> => {
    try {
      const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
      const response = await api.get(
        `${backendUrl}/api/meeting/fetch-by-date-range/all-departments/${orgId}?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&page=1&limit=100`
      );
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching all dept meetings:', error);
      return [];
    }
  }, [api]);

  const fetchAllDepartmentEvents = useCallback(async (orgId: string, from: string, to: string): Promise<Event[]> => {
    try {
      const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
      const response = await api.get(
        `${backendUrl}/api/event/fetch-by-date-range/all-departments/${orgId}?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&page=1&limit=100`
      );
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching all dept events:', error);
      return [];
    }
  }, [api]);

  const fetchDepartmentMeetings = useCallback(async (deptId: string, orgId: string, from: string, to: string): Promise<Meeting[]> => {
    try {
      const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
      const response = await api.get(
        `${backendUrl}/api/meeting/fetch-by-date-range/department/${deptId}?organizationId=${orgId}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&page=1&limit=100`
      );
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching dept meetings:', error);
      return [];
    }
  }, [api]);

  const fetchDepartmentEvents = useCallback(async (deptId: string, orgId: string, from: string, to: string): Promise<Event[]> => {
    try {
      const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
      const response = await api.get(
        `${backendUrl}/api/event/fetch-by-date-range/department/${deptId}?organizationId=${orgId}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&page=1&limit=100`
      );
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching dept events:', error);
      return [];
    }
  }, [api]);

  const fetchCalendarDataForMonth = useCallback(async (date: Date): Promise<CalendarEvent[]> => {
    if (!organization?.id) return [];
    
    const cacheKey = getCacheKey(date, organization.id, contextDepartmentId);
    
    // Check cache first
    const cachedEntry = cacheRef.current.get(cacheKey);
    if (cachedEntry && isCacheValid(cachedEntry)) {
      return cachedEntry.data;
    }
    
    // Check if there's already a pending request for this cache key
    const pendingRequest = pendingRequestsRef.current.get(cacheKey);
    if (pendingRequest) {
      return pendingRequest;
    }
    
    const { from, to } = getMonthDateRange(date);
    
    const fetchPromise = (async () => {
      try {
        const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
        if (!backendUrl) {
          console.error('Backend URL not configured');
          return [];
        }

        // Fetch all data in parallel
        const promises = [
          fetchMeetingsByOrg(organization.id, from, to),
          fetchEventsByOrg(organization.id, from, to)
        ];

        if (isAdmin) {
          promises.push(
            fetchAllDepartmentMeetings(organization.id, from, to),
            fetchAllDepartmentEvents(organization.id, from, to)
          );
        } else if (contextDepartmentId) {
          promises.push(
            fetchDepartmentMeetings(contextDepartmentId, organization.id, from, to),
            fetchDepartmentEvents(contextDepartmentId, organization.id, from, to)
          );
        }

        const results = await Promise.all(promises);
        
        const orgMeetings = results[0] as Meeting[];
        const orgEvents = results[1] as Event[];
        const deptMeetings = (results[2] as Meeting[]) || [];
        const deptEvents = (results[3] as Event[]) || [];

        const calendarEvents: CalendarEvent[] = [
          ...orgMeetings.map(meeting => ({
            id: `meeting-org-${meeting.id}`,
            title: `Meeting | ${meeting.title}`,
            start: normalizeDate(meeting.startDateTime),
            end: meeting.endDateTime ? normalizeDate(meeting.endDateTime) : normalizeDate(meeting.startDateTime),
            allDay: false,
            extendedProps: {
              calendar: "Primary",
              type: "meeting" as const,
              originalData: meeting
            }
          })),
          ...orgEvents.map(event => ({
            id: `event-org-${event.id}`,
            title: `Event | ${event.title}`,
            start: normalizeDate(event.startDateTime),
            end: event.endDateTime ? normalizeDate(event.endDateTime) : normalizeDate(event.startDateTime),
            allDay: event.isAllDay || false,
            extendedProps: {
              calendar: "Success",
              type: "event" as const,
              originalData: event
            }
          })),
          ...deptMeetings.map(meeting => ({
            id: `meeting-dept-${meeting.id}`,
            title: `Meeting | ${meeting.title}`,
            start: normalizeDate(meeting.startDateTime),
            end: meeting.endDateTime ? normalizeDate(meeting.endDateTime) : normalizeDate(meeting.startDateTime),
            allDay: false,
            extendedProps: {
              calendar: "Warning",
              type: "meeting" as const,
              originalData: meeting
            }
          })),
          ...deptEvents.map(event => ({
            id: `event-dept-${event.id}`,
            title: `Event | ${event.title}`,
            start: normalizeDate(event.startDateTime),
            end: event.endDateTime ? normalizeDate(event.endDateTime) : normalizeDate(event.startDateTime),
            allDay: event.isAllDay || false,
            extendedProps: {
              calendar: "Danger",
              type: "event" as const,
              originalData: event
            }
          }))
        ];

        // Cache the result
        cacheRef.current.set(cacheKey, {
          data: calendarEvents,
          timestamp: Date.now()
        });

        return calendarEvents;
      } catch (error) {
        console.error('Error fetching calendar data:', error);
        return [];
      } finally {
        pendingRequestsRef.current.delete(cacheKey);
      }
    })();
    
    pendingRequestsRef.current.set(cacheKey, fetchPromise);
    return fetchPromise;
  }, [organization?.id, contextDepartmentId, isAdmin, userRole, getCacheKey, isCacheValid, getMonthDateRange, normalizeDate, fetchMeetingsByOrg, fetchEventsByOrg, fetchAllDepartmentMeetings, fetchAllDepartmentEvents, fetchDepartmentMeetings, fetchDepartmentEvents]);

  const fetchCalendarData = useCallback(async (date: Date = new Date()) => {
    if (!organization?.id) return;
    
    setIsLoading(true);
    
    try {
      // Fetch current month
      const currentMonthEvents = await fetchCalendarDataForMonth(date);
      
      // Prefetch adjacent months in background
      const prevMonth = new Date(date.getFullYear(), date.getMonth() - 1, 1);
      const nextMonth = new Date(date.getFullYear(), date.getMonth() + 1, 1);
      
      // Don't await these - let them load in background
      fetchCalendarDataForMonth(prevMonth).catch(console.error);
      fetchCalendarDataForMonth(nextMonth).catch(console.error);
      
      // Update UI with current month data
      const eventsMap = buildDateEventsMap(currentMonthEvents);
      const filtered = currentMonthEvents.filter(event => {
        if (!event.start) return false;
        const dt = new Date(event.start as string);
        const dateStr = getLocalDateStr(dt);
        return eventsMap.get(dateStr)?.length === 1;
      });
      
      setEvents(currentMonthEvents);
      setFilteredEvents(filtered);
    } catch (error) {
      console.error('Error in fetchCalendarData:', error);
    } finally {
      setIsLoading(false);
    }
  }, [organization?.id, fetchCalendarDataForMonth, buildDateEventsMap, getLocalDateStr]);

  // Debounced fetch to prevent rapid consecutive calls
  const debouncedFetchCalendarData = useCallback((date: Date) => {
    if (fetchTimeoutRef.current) {
      clearTimeout(fetchTimeoutRef.current);
    }
    
    fetchTimeoutRef.current = setTimeout(() => {
      fetchCalendarData(date);
    }, 150);
  }, [fetchCalendarData]);

  useEffect(() => {
    if (organization?.id) {
      fetchCalendarData();
    }
  }, [organization?.id, contextDepartmentId, userRole]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      if (fetchTimeoutRef.current) {
        clearTimeout(fetchTimeoutRef.current);
      }
    };
  }, []);

  const handleEventClick = useCallback((clickInfo: EventClickArg) => {
    const fcEvent = clickInfo.event;
    const fullEvent = events.find(e => e.id === fcEvent.id);
    
    if (!fullEvent) {
      console.error('Event not found in state:', fcEvent.id);
      return;
    }
    
    setSelectedEvent(fullEvent);
    
    const eventType = fullEvent.extendedProps?.type;
    
    if (eventType === "event") {
      openEventModal();
    } else if (eventType === "meeting") {
      openMeetingModal();
    }
  }, [events, openEventModal, openMeetingModal]);

  const handleDateClick = useCallback((arg: any) => {
    const dateStr = getLocalDateStr(arg.date);
    const eventsForDate = dateEventsMap.get(dateStr) || [];
    
    if (eventsForDate.length > 1) {
      setSelectedDateEvents(eventsForDate);
      openEventsModal();
    } else if (eventsForDate.length === 1) {
      const event = eventsForDate[0];
      setSelectedEvent(event);
      if (event.extendedProps.type === "event") {
        openEventModal();
      } else if (event.extendedProps.type === "meeting") {
        openMeetingModal();
      }
    }
  }, [dateEventsMap, getLocalDateStr, openEventsModal, openEventModal, openMeetingModal]);

  const getEventTypeLabel = useCallback((type: "meeting" | "event") => {
    return type === "meeting" ? "Meeting" : "Event";
  }, []);

  const getEventLevelLabel = useCallback((calendar: string) => {
    switch (calendar) {
      case "Primary": return "Organization Meeting";
      case "Success": return "Organization Event";
      case "Warning": return "Department Meeting";
      case "Danger": return "Department Event";
      default: return "Event";
    }
  }, []);

  const handleAddMeeting = useCallback(() => {
    setSelectedEvent(null);
    setIsDropdownOpen(false);
    openMeetingModal();
  }, [openMeetingModal]);

  const handleAddEvent = useCallback(() => {
    setSelectedEvent(null);
    setIsDropdownOpen(false);
    openEventModal();
  }, [openEventModal]);

  const handleListItemClick = useCallback((event: CalendarEvent) => {
    setSelectedEvent(event);
    closeEventsModal();
    
    setTimeout(() => {
      if (event.extendedProps?.type === "event") {
        openEventModal();
      } else if (event.extendedProps?.type === "meeting") {
        openMeetingModal();
      }
    }, 100);
  }, [closeEventsModal, openEventModal, openMeetingModal]);

  const renderEventContent = useCallback((eventInfo: EventContentArg) => {
    return <EventContent eventInfo={eventInfo} />;
  }, []);

  const invalidateCache = useCallback(() => {
    cacheRef.current.clear();
    pendingRequestsRef.current.clear();
  }, []);

  const handleSuccess = useCallback(() => {
    invalidateCache();
    fetchCalendarData(currentVisibleDate || new Date());
  }, [invalidateCache, fetchCalendarData, currentVisibleDate]);

  return (
    <>
      {canAddEvents && (
        <div className="flex justify-end px-4 pb-2">
          <div className="relative">
            <button
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-[#735AE9] hover:bg-[#6947E0] text-white rounded-lg transition-colors shadow-sm text-sm font-medium"
              title="Add new event or meeting"
            >
              <Plus className="w-4 h-4 flex-shrink-0" />
              <span>Add</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
            </button>
            
            {isDropdownOpen && (
              <div 
                ref={dropdownRef}
                className="absolute top-full mt-2 right-0 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50 w-48"
              >
                <button
                  onClick={handleAddMeeting}
                  className="w-full flex items-center gap-2 text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors rounded-t-lg"
                >
                  <Video className="w-4 h-4" />
                  Add Meeting
                </button>
                <button
                  onClick={handleAddEvent}
                  className="w-full flex items-center gap-2 text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors rounded-b-lg"
                >
                  <CalendarPlus className="w-4 h-4" />
                  Add Event
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      
      <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] relative">
        {isLoading && (
          <div className="absolute top-4 right-4 z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg px-3 py-2 flex items-center gap-2 border border-gray-200 dark:border-gray-700">
              <Loader2 className="w-4 h-4 animate-spin text-[#735AE9]" />
              <span className="text-sm text-gray-600 dark:text-gray-300">Loading...</span>
            </div>
          </div>
        )}
        
        <div className="custom-calendar relative">
          <FullCalendar
            ref={calendarRef}
            eventOverlap={false}
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
            initialView="dayGridMonth"
            headerToolbar={{
              left: "prev,next",
              center: "title",
              right: "dayGridMonth,timeGridWeek,timeGridDay",
            }}
            events={filteredEvents}
            eventClick={handleEventClick}
            dateClick={handleDateClick}
            eventContent={renderEventContent}
            eventTimeFormat={{
              hour: '2-digit',
              minute: '2-digit',
              meridiem: 'short'
            }}
            datesSet={(dateInfo) => {
              const viewDate = dateInfo.view.currentStart;
              const dateChanged = !currentVisibleDate || 
                currentVisibleDate.getMonth() !== viewDate.getMonth() ||
                currentVisibleDate.getFullYear() !== viewDate.getFullYear();
              
              if (dateChanged) {
                setCurrentVisibleDate(viewDate);
                debouncedFetchCalendarData(viewDate);
              }
            }}
            dayCellContent={(args) => {
              const dateStr = getLocalDateStr(args.date);
              const eventsForDate = dateEventsMap.get(dateStr) || [];
              
              let content = `<div class="fc-daygrid-day-frame">
                <div class="fc-daygrid-day-number">${args.dayNumberText}</div>`;
              
              if (eventsForDate.length > 1) {
                const meetingCount = eventsForDate.filter(event => event.extendedProps.type === 'meeting').length;
                const eventCount = eventsForDate.filter(event => event.extendedProps.type === 'event').length;
                
                const parts = [];
                if (meetingCount > 0) {
                  parts.push(`${meetingCount} Meeting${meetingCount > 1 ? 's' : ''}`);
                }
                if (eventCount > 0) {
                  parts.push(`${eventCount} Event${eventCount > 1 ? 's' : ''}`);
                }
                const displayText = parts.join(', ');
                
                content += `
                  <div class="mt-1">
                    <button class="fc-multiple-events-indicator w-full py-1 px-2 text-xs bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors" onclick="event.stopPropagation();">
                      ${displayText}
                    </button>
                  </div>`;
              }
              
              content += `</div>`;
              
              return { html: content };
            }}
            loading={(isLoading) => {
              // Optional: handle loading state if needed
            }}
          />
        </div>

        <EventModal
          isOpen={isEventModalOpen}
          onClose={closeEventModal}
          mode={selectedEvent ? "view" : "add"}
          event={selectedEvent?.extendedProps?.type === "event" ? selectedEvent.extendedProps.originalData as Event : undefined}
          onSuccess={handleSuccess}
          loading={false}
        />

        <MeetingModal
          isOpen={isMeetingModalOpen}
          onClose={closeMeetingModal}
          mode={selectedEvent ? "view" : "add"}
          meeting={selectedEvent?.extendedProps?.type === "meeting" ? selectedEvent.extendedProps.originalData as Meeting : undefined}
          onSuccess={handleSuccess}
          loading={false}
        />

        <Modal
          isOpen={isEventsModalOpen}
          onClose={closeEventsModal}
          className="max-w-[600px] p-6 lg:p-8"
        >
          <div className="flex flex-col overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h5 className="font-semibold text-gray-800 text-xl dark:text-white/90">
                  Events for {selectedDateEvents[0] ? new Date(selectedDateEvents[0].start as string).toLocaleDateString() : ''}
                </h5>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {selectedDateEvents.length} items scheduled
                </p>
              </div>
              <button
                onClick={closeEventsModal}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-3 max-h-96 overflow-y-auto">
              {selectedDateEvents.map((event, index) => (
                <div
                  key={event.id}
                  className="p-4 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => handleListItemClick(event)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <div className={`w-3 h-3 rounded-full bg-${event.extendedProps.calendar.toLowerCase()}`}></div>
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300 capitalize">
                          {getEventTypeLabel(event.extendedProps.type)}
                        </span>
                        <span className="text-xs px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400">
                          {getEventLevelLabel(event.extendedProps.calendar)}
                        </span>
                      </div>
                      <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                        {event.title}
                      </h3>
                      {event.extendedProps.originalData?.startDateTime && (
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {new Date(event.extendedProps.originalData.startDateTime).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={closeEventsModal}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </Modal>
      </div>
    </>
  );
};

export default Calendar