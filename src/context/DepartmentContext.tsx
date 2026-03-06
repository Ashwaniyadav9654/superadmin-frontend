"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useUser, useOrganization } from '@clerk/nextjs';
import { useAuth } from "@clerk/nextjs";

// Types
interface Department {
  id: string;
  name: string;
  description?: string;
  parentId?: string;
  parent?: {
    id: string;
    name: string;
  };
  memberCount: number;
  userRole: string;
  joinedAt: string;
  isFallback?: boolean; // Added to identify fallback department
}

interface DepartmentContextType {
  selectedDepartment: Department | null;
  departments: Department[];
  isLoading: boolean;
  error: string | null;
  setSelectedDepartment: (department: Department | null) => void;
  refreshDepartments: () => Promise<void>;
}

// Create Context
const DepartmentContext = createContext<DepartmentContextType | undefined>(undefined);

// Provider Props
interface DepartmentProviderProps {
  children: ReactNode;
}

// Department Provider Component
export const DepartmentProvider: React.FC<DepartmentProviderProps> = ({ children }) => {
  const [selectedDepartment, setSelectedDepartment] = useState<Department | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { user, isLoaded: userLoaded } = useUser();
  const { organization, isLoaded: orgLoaded, membership } = useOrganization();
  const { getToken } = useAuth();

  // Fallback department when no departments are found
  const fallbackDepartment: Department = {
    id: 'fallback-no-department',
    name: 'No Department Assigned',
    description: 'Please wait for an admin to add you to a department.',
    memberCount: 0,
    userRole: 'none',
    joinedAt: new Date().toISOString(),
    isFallback: true,
  };

  // Function to fetch departments
  const fetchDepartments = async () => {
    if (!user?.id || !organization?.id || !userLoaded || !orgLoaded) {
      return;
    }

    // Don't fetch departments for super_admin
    if (membership?.role === 'org:super_admin') {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const token = await getToken();
      const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL;
      if (!backendUrl) {
        throw new Error('Backend URL not configured');
      }

      const response = await fetch(
        `${backendUrl}/api/department/fetch-user-departments/${user.id}?organizationId=${organization.id}&page=1&limit=100`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache',
            'Expires': '0',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch departments: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('Fetch Departments Response:', data.data);
      
      if (data.data) {
        const fetchedDepartments = data.data;
        // Set fallback department if no departments are returned
        setDepartments(fetchedDepartments.length > 0 ? fetchedDepartments : [fallbackDepartment]);
        
        // Auto-select first department if none selected, but not the fallback
        if (!selectedDepartment && fetchedDepartments.length > 0) {
          setSelectedDepartment(fetchedDepartments[0]);
        } else if (!selectedDepartment && fetchedDepartments.length === 0) {
          setSelectedDepartment(fallbackDepartment);
        }
      }
    } catch (err) {
      console.error('Error fetching departments:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch departments');
      setDepartments([fallbackDepartment]); // Set fallback on error
      setSelectedDepartment(fallbackDepartment);
    } finally {
      setIsLoading(false);
    }
  };

  // Refresh departments function
  const refreshDepartments = async () => {
    await fetchDepartments();
  };

  // Fetch departments when user/org changes
  useEffect(() => {
    fetchDepartments();
  }, [user?.id, organization?.id, userLoaded, orgLoaded, membership?.role]);

  // Clear selected department when organization changes
  useEffect(() => {
    setSelectedDepartment(null);
    setDepartments([]);
  }, [organization?.id]);

  const value: DepartmentContextType = {
    selectedDepartment,
    departments,
    isLoading,
    error,
    setSelectedDepartment,
    refreshDepartments,
  };

  return (
    <DepartmentContext.Provider value={value}>
      {children}
    </DepartmentContext.Provider>
  );
};

// Custom hook to use Department Context
export const useDepartment = (): DepartmentContextType => {
  const context = useContext(DepartmentContext);
  
  if (context === undefined) {
    throw new Error('useDepartment must be used within a DepartmentProvider');
  }
  
  return context;
};

// Helper hook to get formatted role
export const useFormattedRole = (role?: string): string => {
  if (!role || role === 'none') return 'Member';
  
  return role
    .replace(/^org:/, '') // remove prefix "org:"
    .split('_') // split by underscore
    .map(word => word.charAt(0).toUpperCase() + word.slice(1)) // capitalize each part
    .join(' '); // join back with space
};