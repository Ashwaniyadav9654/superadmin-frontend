"use client";

import React, { useState, useEffect, useRef } from "react";
import { Building2, Plus, X, ChevronDown, Settings, Search } from "lucide-react";
import axios from "axios";
import toast, { Toaster } from 'react-hot-toast';
import { useApi } from "@/utils/api";
import { useUser, useOrganization } from "@clerk/nextjs";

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
  createdAt: string;
  updatedAt: string;
  remainingMeetingsLimit?: number;
  meetingsLimitLastUpdatedAt?: string;
  settings?: any;
}

// Department interface
interface Department {
  id: string;
  name: string;
  description?: string;
  organizationId: string;
  parentId?: string;
  breadcrumbs: { id: string; name: string }[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  organization: {
    id: string;
    logo: string;
    name: string;
    slug: string;
    plan: string;
    status: string;
  };
}

// Modal mode type
type ModalMode = "add" | "edit" | "view";

// Props interface
interface DepartmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: ModalMode;
  department?: Department | null;
  onSuccess?: () => void;
  loading?: boolean;
}

// Form data interface
interface DepartmentFormData {
  name: string;
  description: string;
  parentId: string;
  isActive: boolean;
}

// Form errors interface
interface FormErrors {
  name?: string;
  submit?: string;
}

// Label Component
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

// Input Component
const Input: React.FC<{
  id?: string;
  type?: string;
  placeholder?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
  disabled?: boolean;
  error?: string;
  className?: string;
}> = ({ id, type = "text", placeholder, value, onChange, disabled = false, error, className = "" }) => (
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

// Select Component
const Select: React.FC<{
  value: string | boolean;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  disabled?: boolean;
  options: readonly { value: string | boolean; label: string }[];
}> = ({ value, onChange, disabled = false, options }) => (
  <select
    value={value.toString()}
    onChange={onChange}
    disabled={disabled}
    className="
      w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 
      bg-white dark:bg-gray-800 
      text-gray-900 dark:text-white 
      focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
      hover:border-gray-400 dark:hover:border-gray-500
      disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-50 dark:disabled:bg-gray-700
      transition-all duration-200
    "
  >
    {options.map((option) => (
      <option key={option.value.toString()} value={option.value.toString()}>
        {option.label}
      </option>
    ))}
  </select>
);

// Button Component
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

// Modal Component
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
}> = ({ value, onChange, disabled = false, error, placeholder = "Search and select parent department...", organizationId, selectedDeptName, onReset }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(false);
  const [displayValue, setDisplayValue] = useState(selectedDeptName || "");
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
    if (selectedDeptName) {
      setDisplayValue(selectedDeptName);
    }
  }, [selectedDeptName]);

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

  const searchDepartmentsByOrg = async (
    organizationId: string,
    query: string,
    page: number = 1,
    limit: number = 10
  ): Promise<{ data: Department[]; total: number }> => {
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      throw new Error('Backend URL not configured');
    }

    try {
      const response = await api.get(
        `${backendUrl}/api/department/search-by-org?organizationId=${organizationId}&query=${encodeURIComponent(query)}&page=${page}&limit=${limit}`
      );
      const data = response.data;
      
      return { 
        data: data.data || [], 
        total: data.meta?.total || data.total || 0 
      };
    } catch (error) {
      console.error('Error searching departments:', error);
      return { data: [], total: 0 };
    }
  };

  const fetchInitialDepartments = async () => {
    if (!organizationId) return;
    
    try {
      setLoading(true);
      const result = await fetchDepartmentsByOrg(organizationId, 1, 10);
      setDepartments(result.data);
    } catch (error) {
      console.error('Error fetching departments:', error);
      setDepartments([]);
    } finally {
      setLoading(false);
    }
  };

  const searchDepts = async (query: string) => {
    if (!organizationId) return;

    if (!query.trim()) {
      await fetchInitialDepartments();
      return;
    }

    try {
      setLoading(true);
      const result = await searchDepartmentsByOrg(organizationId, query, 1, 10);
      setDepartments(result.data);
    } catch (error) {
      console.error('Error searching departments:', error);
      setDepartments([]);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    setDisplayValue(query);
    
    if (query !== selectedDeptName) {
      onChange("", {} as Department);
    }

    const timeoutId = setTimeout(() => {
      searchDepts(query);
    }, 300);

    return () => clearTimeout(timeoutId);
  };

  const handleDeptSelect = (dept: Department) => {
    setDisplayValue(dept.name);
    setSearchQuery("");
    setIsOpen(false);
    onChange(dept.id, dept);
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
          placeholder={organizationId ? placeholder : "No organization available..."}
          value={displayValue}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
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

      {isOpen && organizationId && (
        <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl shadow-lg max-h-60 overflow-y-auto">
          {loading ? (
            <div className="p-4 flex items-center justify-center">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
              <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">Searching departments...</span>
            </div>
          ) : departments.length > 0 ? (
            <div className="py-1">
              <button
                className="w-full px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-3 transition-colors border-b border-gray-200 dark:border-gray-600"
                onClick={() => handleDeptSelect({ id: "", name: "None (Root Department)" } as Department)}
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gray-500 to-gray-600 flex items-center justify-center text-white text-sm font-medium">
                  <X className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                    None (Root Department)
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    No parent department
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
          ) : (
            <div className="p-4 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {searchQuery ? `No departments found for "${searchQuery}"` : "No departments available"}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default function DepartmentModal({ isOpen, onClose, mode, department, onSuccess, loading = false }: DepartmentModalProps) {
  const [formData, setFormData] = useState<DepartmentFormData>({
    name: "",
    description: "",
    parentId: "",
    isActive: true,
  });

  const api = useApi();
  const { user: loggedInUser } = useUser();
  const { organization } = useOrganization();

  const [saveLoading, setSaveLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [selectedDepartment, setSelectedDepartment] = useState<Department | null>(null);
  
  const deptDropdownResetRef = useRef<{ reset: () => void }>(null);
  const organizationId = organization?.id || "";

  // Fetch parent department details when in edit mode
  useEffect(() => {
    if (mode === "add") {
      setFormData({
        name: "",
        description: "",
        parentId: "",
        isActive: true,
      });
      setSelectedDepartment(null);
    } else if (department && (mode === "edit" || mode === "view")) {
      setFormData({
        name: department.name,
        description: department.description || "",
        parentId: department.parentId || "",
        isActive: department.isActive,
      });

      // Fetch parent department if parentId exists
      if (department.parentId && mode === "edit") {
        const fetchParentDepartment = async () => {
          try {
            const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
            if (!backendUrl) {
              throw new Error('Backend URL not configured');
            }
            const response = await api.get(`${backendUrl}/api/department/fetch/${department.parentId}?organizationId=${organizationId}`);
            const parentDept = response.data as Department;
            setSelectedDepartment(parentDept);
          } catch (error) {
            console.error('Error fetching parent department:', error);
            toast.error('Failed to load parent department');
            setSelectedDepartment({ id: department.parentId, name: "Unknown" } as Department);
          }
        };
        fetchParentDepartment();
      } else {
        setSelectedDepartment(null);
      }
    }
    setErrors({});
  }, [department, mode, isOpen, organizationId]);

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      parentId: "",
      isActive: true,
    });
    setSelectedDepartment(null);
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

  const createDepartment = async (deptData: Partial<Department>): Promise<Department> => {
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      throw new Error('Backend URL not configured');
    }

    const response = await api.post(`${backendUrl}/api/department/create`, {
      ...deptData, 
      createdByUserId: loggedInUser?.id || "Unknown",
      organizationId: organizationId
    });
    return response.data.department;
  };

  const updateDepartment = async (id: string, deptData: Partial<Department>): Promise<Department> => {
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      throw new Error('Backend URL not configured');
    }

    const response = await api.put(`${backendUrl}/api/department/update/${id}`, deptData);
    return response.data.department;
  };

  const handleInputChange = (field: keyof DepartmentFormData) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const value = field === "isActive" ? e.target.value === "true" : e.target.value;
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    if (errors[field as keyof FormErrors]) {
      setErrors((prev) => ({
        ...prev,
        [field as keyof FormErrors]: undefined,
      }));
    }
  };

  const handleDepartmentSelect = (deptId: string, dept: Department) => {
    setFormData(prev => ({ ...prev, parentId: deptId }));
    setSelectedDepartment(dept);
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Department name is required";
    }

    if (!organizationId) {
      newErrors.submit = "No organization selected. Please ensure you're in an organization context.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    try {
      setSaveLoading(true);

      const deptData: Partial<Department> = {
        name: formData.name.trim(),
        description: formData.description.trim() || undefined,
        organizationId: organizationId,
        parentId: formData.parentId || undefined,
        isActive: formData.isActive,
      };

      if (mode === "edit" && department) {
        await updateDepartment(department.id, deptData);
        toast.success(`Successfully updated ${formData.name}!`);
      } else {
        await createDepartment(deptData);
        toast.success(`Successfully created ${formData.name}!`);
      }

      setSaveLoading(false);
      onSuccess?.();
      onClose();
      
    } catch (error) {
      console.error('Error saving department:', error);
      const errorMessage = axios.isAxiosError(error) 
        ? error.response?.data?.message || error.response?.data?.error || error.message 
        : 'Failed to save department';
      setErrors({ submit: errorMessage });
      toast.error(errorMessage);
      setSaveLoading(false);
    }
  };

  const getModalConfig = () => {
    switch (mode) {
      case "add":
        return {
          title: "Add New Department",
          icon: <Plus className="w-5 h-5" />,
          description: "Create a new department",
        };
      case "edit":
        return {
          title: "Edit Department",
          icon: <Settings className="w-5 h-5" />,
          description: `Update ${department?.name || "department"} details`,
        };
      case "view":
        return {
          title: "Department Details",
          icon: <Building2 className="w-5 h-5" />,
          description: `View ${department?.name || "department"} details`,
        };
      default:
        return {
          title: "Department",
          icon: <Building2 className="w-5 h-5" />,
          description: "",
        };
    }
  };

  const config = getModalConfig();
  const isReadOnly = mode === "view";

  if (!organizationId && isOpen) {
    return (
      <>
        <Toaster />
        <Modal isOpen={isOpen} onClose={onClose} className="max-w-lg">
          <div className="p-6 text-center">
            <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 mx-auto mb-4">
              <X className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Organization Context</h3>
            <p className="text-gray-500 dark:text-gray-400 mb-4">
              You need to be in an organization context to manage departments. Please select an organization first.
            </p>
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
          </div>
        </Modal>
      </>
    );
  }

  return (
    <>
      <Toaster />
      <Modal isOpen={isOpen} onClose={onClose} className="max-w-4xl">
        <div className="p-6 lg:p-8">
          <div className="flex items-center justify-between mb-6 pb-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg">
                {config.icon}
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{config.title}</h2>
                {config.description && (
                  <p className="text-gray-500 dark:text-gray-400 mt-1">{config.description}</p>
                )}
                {organization && (
                  <p className="text-sm text-blue-600 dark:text-blue-400 mt-1">
                    Organization: {organization.name}
                  </p>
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

          {mode === "view" && department && (
            <div className="mb-8">
              <div className="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
                <div className="mb-6">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">{department.name}</h3>
                  {department.description && (
                    <p className="text-gray-500 dark:text-gray-400 mb-3">{department.description}</p>
                  )}
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex items-center px-3 py-1.5 rounded-xl text-sm font-medium ${
                        department.isActive
                          ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                          : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                      }`}
                    >
                      {department.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                    <Building2 className="w-6 h-6 text-purple-500 mx-auto mb-2" />
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Parent</p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {department.breadcrumbs && department.breadcrumbs.length > 1 
                        ? department.breadcrumbs[department.breadcrumbs.length - 2]?.name 
                        : "None"}
                    </p>
                  </div>
                  <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                    <Building2 className="w-6 h-6 text-green-500 mx-auto mb-2" />
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Created</p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {new Date(department.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="name" required={!isReadOnly}>
                  Department Name
                </Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="Enter department name"
                  value={formData.name}
                  onChange={handleInputChange("name")}
                  disabled={isReadOnly || saveLoading}
                  error={errors.name}
                />
              </div>

              <div className="lg:col-span-2">
                <Label htmlFor="description">
                  Description (Optional)
                </Label>
                <Input
                  id="description"
                  type="textarea"
                  placeholder="Enter department description"
                  value={formData.description}
                  onChange={handleInputChange("description")}
                  disabled={isReadOnly || saveLoading}
                  className="min-h-[100px]"
                />
              </div>

              <div className="lg:col-span-2">
                <Label htmlFor="parentId">
                  Parent Department (Optional)
                </Label>
                {isReadOnly ? (
                  <Input
                    id="parentId"
                    type="text"
                    placeholder="Parent Department"
                    value={selectedDepartment?.name || "None (Root Department)"}
                    onChange={() => {}}
                    disabled={true}
                  />
                ) : (
                  <DepartmentDropdown
                    value={formData.parentId}
                    onChange={handleDepartmentSelect}
                    disabled={saveLoading}
                    organizationId={organizationId}
                    selectedDeptName={selectedDepartment?.name}
                    onReset={deptDropdownResetRef}
                  />
                )}
              </div>

              <div>
                <Label htmlFor="isActive" required={!isReadOnly}>
                  Status
                </Label>
                <Select
                  value={formData.isActive}
                  onChange={handleInputChange("isActive")}
                  disabled={isReadOnly || saveLoading}
                  options={[
                    { value: true, label: "Active" },
                    { value: false, label: "Inactive" },
                  ]}
                />
              </div>
            </div>

            {errors.submit && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
                <p className="text-red-700 dark:text-red-300 text-sm">{errors.submit}</p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-4 pt-8 mt-8 border-t border-gray-200 dark:border-gray-700">
            <Button variant="secondary" onClick={onClose} disabled={saveLoading}>
              {mode === "view" ? "Close" : "Cancel"}
            </Button>

            {!isReadOnly && (
              <Button 
                variant="primary" 
                onClick={handleSave} 
                disabled={saveLoading || loading}
                className="flex items-center gap-2"
              >
                {saveLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    {mode === "add" ? "Creating..." : "Saving..."}
                  </>
                ) : (
                  <>
                    {mode === "add" ? <Plus className="w-4 h-4" /> : <Settings className="w-4 h-4" />}
                    {mode === "add" ? "Create Department" : "Save Changes"}
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
}