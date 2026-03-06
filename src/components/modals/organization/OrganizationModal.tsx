"use client";

import React, { useState, useEffect, useRef } from "react";
import { Building2, Plus, Mail, Shield, Clock, Users, Settings, CreditCard, X, Search, ChevronDown, Camera } from "lucide-react";
import { useApi } from "@/utils/api";
import { OrgRole } from "@/utils/permissions";

// Organization interface
interface Organization {
  id: string;
  name: string;
  slug?: string;
  logo?: string;
  ownerId: string;
  plan: string;
  subscriptionId?: string;
  status: string;
  createdAt: string;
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
  orgId?: string;
  isActive?: boolean;
  isLocked?: boolean;
  orgRole?: OrgRole;
  createdAt?: string;
  updatedAt?: string;
  orgJoinedAt?: string;
  remainingGenerationsLimit?: string;
  generationsLimitLastUpdatedAt?: string;
}

// Modal mode type
type ModalMode = "add" | "edit" | "view";

// Props interface
interface OrganizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: ModalMode;
  organization?: Organization | null;
  onSave: (orgData: Partial<Organization>) => Promise<void>;
  loading?: boolean;
}

// Form data interface
interface OrganizationFormData {
  name: string;
  slug: string;
  logo: string;
  ownerId: string;
  plan: string;
  status: string;
  remainingMeetingsLimit: string;
}

// Form errors interface
interface FormErrors {
  name?: string;
  slug?: string;
  logo?: string;
  ownerId?: string;
  plan?: string;
  status?: string;
  remainingMeetingsLimit?: string;
}

// Plan options
const PLANS = [
  { value: "freemium", label: "Freemium" },
  { value: "essentials", label: "Essentials" },
  { value: "professional", label: "Professional" },
  { value: "enterprise", label: "Enterprise" },
  { value: "ultimate", label: "Ultimate" }
] as const;

// Status options
const STATUSES = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "cancelled", label: "Cancelled" },
  { value: "suspended", label: "Suspended" },
  { value: "pending", label: "Pending" },
  { value: "past_due", label: "Past Due" }
] as const;

// URL validation function
const isValidUrl = (url: string): boolean => {
  if (!url.trim()) return true; // Empty is valid (optional field)
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

// Image URL validation function (generic + handles extensionless CDN URLs)
const isValidImageUrl = (url: string): boolean => {
  if (!url.trim()) return true; // Empty is valid (optional field)
   
  if (!isValidUrl(url)) return false; // Must be a valid URL format

  // Common image file extensions
  const imageExtensions = /\.(jpg|jpeg|png|gif|webp|svg|avif|heic|ico)$/i;

  // Check 1: file extension
  if (imageExtensions.test(url)) return true;

  // Check 2: base64 data URI
  if (url.startsWith("data:image/")) return true;

  // Check 3: extensionless image CDNs (e.g., Clerk, Cloudinary, etc.)
  // Match if URL contains common CDN patterns known to serve images
  const imageCdnPatterns = /(clerk\.com|cloudinary\.com|googleusercontent\.com|fbcdn\.net|twimg\.com)/i;
  if (imageCdnPatterns.test(url)) return true;

  return false;
};



// Label Component
const Label: React.FC<{ children: React.ReactNode; htmlFor?: string; required?: boolean }> = ({ 
  children, 
  htmlFor, 
  required = false 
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
  type?: string;
  placeholder?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean;
  error?: string;
  className?: string;
  min?: string;
  id?: string;
}> = ({ 
  type = "text", 
  placeholder, 
  value, 
  onChange, 
  disabled = false, 
  error, 
  className = "", 
  min,
  id 
}) => (
  <div>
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
    {error && (
      <p className="mt-1 text-sm text-red-600 dark:text-red-400">{error}</p>
    )}
  </div>
);

// Logo Preview Component
const LogoPreview: React.FC<{ src: string; alt: string; fallback: string }> = ({ 
  src, 
  alt, 
  fallback 
}) => {
  const [imgError, setImgError] = useState(false);
  const [imgLoading, setImgLoading] = useState(true);

  useEffect(() => {
    setImgError(false);
    setImgLoading(true);
  }, [src]);

  const handleImageLoad = () => {
    setImgLoading(false);
    setImgError(false);
  };

  const handleImageError = () => {
    setImgLoading(false);
    setImgError(true);
  };

  return (
    <div className="w-16 h-16 rounded-xl overflow-hidden border-2 border-gray-200 dark:border-gray-600 bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
      {src && !imgError ? (
        <img
          src={src}
          alt={alt}
          onLoad={handleImageLoad}
          onError={handleImageError}
          className={`w-full h-full object-cover transition-opacity duration-200 ${
            imgLoading ? 'opacity-0' : 'opacity-100'
          }`}
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-gray-400 to-gray-500 dark:from-gray-600 dark:to-gray-700 flex items-center justify-center">
          {fallback ? (
            <span className="text-white font-semibold text-lg">
              {fallback.charAt(0).toUpperCase()}
            </span>
          ) : (
            <Camera className="w-6 h-6 text-gray-300 dark:text-gray-400" />
          )}
        </div>
      )}
      {imgLoading && src && !imgError && (
        <div className="absolute inset-0 bg-gray-200 dark:bg-gray-700 animate-pulse rounded-xl" />
      )}
    </div>
  );
};



// Select Component
const Select: React.FC<{
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  disabled?: boolean;
  options: readonly { value: string; label: string }[];
  id?: string;
}> = ({ value, onChange, disabled = false, options, id }) => (
  <select
    id={id}
    value={value}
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
      <option key={option.value} value={option.value}>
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
  className = "" 
}) => {
  const baseClasses = "inline-flex items-center justify-center font-medium rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed";
  
  const variants = {
    primary: "bg-blue-600 hover:bg-blue-700 text-white focus:ring-blue-500 shadow-lg hover:shadow-xl",
    secondary: "bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 focus:ring-gray-500"
  };
  
  const sizes = {
    sm: "px-4 py-2 text-sm",
    md: "px-6 py-3 text-sm",
    lg: "px-8 py-4 text-base"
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

export default function OrganizationModal({
  isOpen,
  onClose,
  mode,
  organization,
  onSave,
  loading = false
}: OrganizationModalProps) {
  const [formData, setFormData] = useState<OrganizationFormData>({
    name: "",
    slug: "",
    logo: "",
    ownerId: "",
    plan: "freemium",
    status: "active",
    remainingMeetingsLimit: "3"
  });

  const [saveLoading, setSaveLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const api = useApi();

  useEffect(() => {
    if (mode === "add") {
      setFormData({
        name: "",
        slug: "",
        logo: "",
        ownerId: "",
        plan: "freemium",
        status: "active",
        remainingMeetingsLimit: "3"
      });
      setSelectedUser(null);
    } else if (organization && (mode === "edit" || mode === "view")) {
      setFormData({
        name: organization.name,
        slug: organization.slug || "",
        logo: organization.logo || "",
        ownerId: organization.ownerId,
        plan: organization.plan,
        status: organization.status,
        remainingMeetingsLimit: organization.remainingMeetingsLimit?.toString() || "3"
      });
      // For edit/view mode, we don't have the user details, so we just set the ID
      setSelectedUser({
        id: organization.ownerId,
        userName: organization.ownerId // Using ID as userName for display
      });
    }
    setErrors({});
  }, [organization, mode, isOpen]);

  // Mock API functions (replace with your actual API calls)
const fetchUnorganizedUsers = async (page: number = 1, limit: number = 10): Promise<{ data: User[]; total: number }> => {
  // Replace with actual API call
  const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
  if (!backendUrl) {
    throw new Error('Backend URL not configured');
  }

  try {
    const response = await api.get(`${backendUrl}/core/user/fetch-unorganized?page=${page}&limit=${limit}`);
    const data = await response.data;
    
    // Transform the response to match our User interface
    const users = data.data?.map((item: any) => ({
      id: item.db?.id || item.clerk?.id || '',
      userName: item.db?.userName || item.clerk?.username || '',
      email: item.db?.email || (item.clerk?.emailAddresses?.[0]?.emailAddress || ''),
      firstName: item.db?.firstName || item.clerk?.firstName || '',
      lastName: item.db?.lastName || item.clerk?.lastName || ''
    })) || [];
    
    return { data: users, total: data.meta?.total || 0 };
  } catch (error) {
    console.error('Error fetching unorganized users:', error);
    return { data: [], total: 0 };
  }
};

const searchUnorganizedUsers = async (query: string, page: number = 1, limit: number = 10): Promise<{ data: User[]; total: number }> => {
  // Replace with actual API call
  const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
  if (!backendUrl) {
    throw new Error('Backend URL not configured');
  }

  try {
    const response = await api.get(`${backendUrl}/core/user/search-unorganized?query=${encodeURIComponent(query)}&page=${page}&limit=${limit}`);
    const data = await response.data;
    
    // Transform the response to match our User interface
    const users = data.data?.map((item: any) => ({
      id: item.db?.id || item.clerk?.id || '',
      userName: item.db?.userName || item.clerk?.username || '',
      email: item.db?.email || (item.clerk?.emailAddresses?.[0]?.emailAddress || ''),
      firstName: item.db?.firstName || item.clerk?.firstName || '',
      lastName: item.db?.lastName || item.clerk?.lastName || ''
    })) || [];
    
    return { data: users, total: data.meta?.total || 0 };
  } catch (error) {
    console.error('Error searching unorganized users:', error);
    return { data: [], total: 0 };
  }
};

// User Dropdown Component
const UserDropdown: React.FC<{
  value: string;
  onChange: (userId: string, user: User) => void;
  disabled?: boolean;
  error?: string;
  placeholder?: string;
  selectedUserName?: string;
  allowDirectInput?: boolean;
}> = ({ value, onChange, disabled = false, error, placeholder = "Search and select owner...", selectedUserName, allowDirectInput = true }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [displayValue, setDisplayValue] = useState(selectedUserName || "");
  const [directInputMode, setDirectInputMode] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Update display value when selectedUserName changes
  useEffect(() => {
    if (selectedUserName) {
      setDisplayValue(selectedUserName);
    }
  }, [selectedUserName]);

  // Fetch initial users when dropdown opens
  const fetchInitialUsers = async () => {
    try {
      setLoading(true);
      const result = await fetchUnorganizedUsers(1, 10);
      setUsers(result.data);
    } catch (error) {
      console.error('Error fetching users:', error);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  // Search users as user types
  const searchUsers = async (query: string) => {
    if (!query.trim()) {
      await fetchInitialUsers();
      return;
    }

    try {
      setLoading(true);
      const result = await searchUnorganizedUsers(query, 1, 10);
      setUsers(result.data);
    } catch (error) {
      console.error('Error searching users:', error);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  // Handle input change and search
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    setDisplayValue(query);
    
    // Clear selection if user is typing
    if (query !== selectedUserName) {
      onChange("", {} as User);
    }

    // Debounce search
    const timeoutId = setTimeout(() => {
      searchUsers(query);
    }, 300);

    return () => clearTimeout(timeoutId);
  };

  // Handle user selection
  const handleUserSelect = (user: User) => {
    setDisplayValue(getUserDisplayName(user));
    setSearchQuery("");
    setIsOpen(false);
    onChange(user.id, user);
  };

  // Handle direct input mode
  const handleDirectInput = () => {
    setDirectInputMode(true);
    setDisplayValue("");
    setSearchQuery("");
    setIsOpen(false);
    onChange("", {} as User);
  };

  // Handle input focus
  const handleInputFocus = () => {
    setIsOpen(true);
    if (users.length === 0) {
      fetchInitialUsers();
    }
  };

  // Handle input blur
  const handleInputBlur = () => {
    // If in direct input mode and we have a value, use it as the ownerId
    if (directInputMode && displayValue.trim()) {
      onChange(displayValue.trim(), {
        id: displayValue.trim(),
        userName: displayValue.trim()
      });
    }
  };

  // Get user display name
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
          ref={inputRef}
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

      {/* Dropdown */}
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
                      Enter custom ID
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                      Use a direct owner ID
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
                  Enter custom ID instead
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

  const handleInputChange = (field: keyof OrganizationFormData) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setFormData(prev => ({
      ...prev,
      [field]: e.target.value
    }));

    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: undefined
      }));
    }
  };

  const handleUserSelect = (userId: string, user: User) => {
    setFormData(prev => ({
      ...prev,
      ownerId: userId
    }));
    setSelectedUser(user);

    if (errors.ownerId) {
      setErrors(prev => ({
        ...prev,
        ownerId: undefined
      }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Organization name is required";
    }

    if (!formData.ownerId.trim()) {
      newErrors.ownerId = "Owner is required";
    }

    if (formData.slug && !/^[a-z0-9-]+$/.test(formData.slug)) {
      newErrors.slug = "Slug can only contain lowercase letters, numbers, and hyphens";
    }

    // Logo URL validation
    if (formData.logo.trim() && !isValidImageUrl(formData.logo)) {
      newErrors.logo = "Please provide a valid image URL";
    }

    if (!formData.plan) {
      newErrors.plan = "Plan is required";
    }

    if (!formData.status) {
      newErrors.status = "Status is required";
    }

    if (formData.remainingMeetingsLimit && 
        (isNaN(Number(formData.remainingMeetingsLimit)) || 
         Number(formData.remainingMeetingsLimit) < 0)) {
      newErrors.remainingMeetingsLimit = "Must be a positive number";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    try {
      setSaveLoading(true);

      const orgData: Partial<Organization> = {
        name: formData.name.trim(),
        slug: formData.slug.trim() || undefined,
        logo: formData.logo.trim() || undefined,
        ownerId: formData.ownerId,
        plan: formData.plan,
        status: formData.status,
        remainingMeetingsLimit: formData.remainingMeetingsLimit 
          ? Number(formData.remainingMeetingsLimit)
          : undefined
      };

      if (mode === "edit" && organization) {
        orgData.id = organization.id;
      }

      await onSave(orgData);
      setSaveLoading(false);
    } catch (error) {
      console.error(error);
      setSaveLoading(false);
    }
  };

  // Helper functions
  const getPlanDisplay = (plan: string): string => {
    return plan.charAt(0).toUpperCase() + plan.slice(1);
  };

  const getStatusDisplay = (status: string): string => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const getOrgLogo = (org: Organization | null): string => {
    if (!org) return `https://ui-avatars.com/api/?name=Unknown%20Org&background=random`;
    return org.logo || `https://ui-avatars.com/api/?name=${encodeURIComponent(org.name)}&background=random`;
  };

  // Modal title and icon based on mode
  const getModalConfig = () => {
    switch (mode) {
      case "add":
        return {
          title: "Add New Organization",
          icon: <Plus className="w-5 h-5" />,
          description: "Create a new organization account"
        };
      case "edit":
        return {
          title: "Edit Organization",
          icon: <Settings className="w-5 h-5" />,
          description: `Update ${organization?.name || 'organization'} details`
        };
      case "view":
        return {
          title: "Organization Details",
          icon: <Building2 className="w-5 h-5" />,
          description: `View ${organization?.name || 'organization'} details`
        };
      default:
        return {
          title: "Organization",
          icon: <Building2 className="w-5 h-5" />,
          description: ""
        };
    }
  };

  const config = getModalConfig();
  const isReadOnly = mode === "view";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      className="max-w-4xl"
    >
      <div className="p-6 lg:p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 pb-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg">
              {config.icon}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                {config.title}
              </h2>
              {config.description && (
                <p className="text-gray-500 dark:text-gray-400 mt-1">
                  {config.description}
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

        {/* View Mode - Organization Card */}
        {mode === "view" && organization && (
          <div className="mb-8">
            <div className="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-6 mb-6">
                <div className="w-20 h-20 overflow-hidden rounded-2xl flex-shrink-0 shadow-lg">
                  <img
                    src={getOrgLogo(organization)}
                    alt={organization.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">
                    {organization.name}
                  </h3>
                  {organization.slug && (
                    <p className="text-gray-500 dark:text-gray-400 mb-3">
                      {organization.slug}
                    </p>
                  )}
                  <div className="flex items-center gap-3">
                    <span className={`inline-flex items-center px-3 py-1.5 rounded-xl text-sm font-medium ${
                      organization.status === "active" 
                        ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                        : organization.status === "inactive" || organization.status === "suspended"
                        ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                        : "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                    }`}>
                      {getStatusDisplay(organization.status)}
                    </span>
                    <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-sm font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                      {getPlanDisplay(organization.plan)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                  <Building2 className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Created</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">
                    {new Date(organization.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </p>
                </div>
                <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                  <Clock className="w-6 h-6 text-purple-500 mx-auto mb-2" />
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Last Updated</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">
                    {new Date(organization.updatedAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric'
                    })}
                  </p>
                </div>
                <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                  <Users className="w-6 h-6 text-green-500 mx-auto mb-2" />
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Meetings Left</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">
                    {organization.remainingMeetingsLimit ?? "Unlimited"}
                  </p>
                </div>
                <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                  <CreditCard className="w-6 h-6 text-orange-500 mx-auto mb-2" />
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Subscription</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">
                    {organization.subscriptionId ? "Active" : "None"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Form Fields */}
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Name */}
            <div>
              <Label htmlFor="name" required={!isReadOnly}>
                Organization Name
              </Label>
              <Input
                id="name"
                type="text"
                placeholder="Enter organization name"
                value={formData.name}
                onChange={handleInputChange("name")}
                disabled={isReadOnly}
                error={errors.name}
              />
            </div>

            {/* Owner */}
            <div>
              <Label htmlFor="owner" required={!isReadOnly}>
                Owner
              </Label>
              {isReadOnly ? (
                <Input
                  id="owner"
                  type="text"
                  value={formData.ownerId}
                  onChange={() => {}}
                  disabled={true}
                />
              ) : mode === "edit" ? (
                <Input
                  id="owner"
                  type="text"
                  value={formData.ownerId}
                  onChange={() => {}}
                  disabled={true}
                />
              ) : (
                <UserDropdown
                  value={formData.ownerId}
                  onChange={handleUserSelect}
                  disabled={loading || saveLoading}
                  error={errors.ownerId}
                  placeholder="Search and select owner..."
                  selectedUserName={selectedUser?.userName}
                  allowDirectInput={true}
                />
              )}
            </div>

            {/* Slug */}
            <div>
              <Label htmlFor="slug">
                Slug (Optional)
              </Label>
              <Input
                id="slug"
                type="text"
                placeholder="Enter URL slug"
                value={formData.slug}
                onChange={handleInputChange("slug")}
                disabled={isReadOnly}
                error={errors.slug}
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                Used for organization URL. Only lowercase letters, numbers, and hyphens allowed.
              </p>
            </div>

            {/* Logo URL with Preview */}
            <div>
              <Label htmlFor="logo">
                Logo URL (Optional)
              </Label>
              <div className="flex gap-4">
                <div className="flex-1">
                  <Input
                    id="logo"
                    type="url"
                    placeholder="Enter logo image URL (optional)"
                    value={formData.logo}
                    onChange={handleInputChange("logo")}
                    disabled={isReadOnly}
                    error={errors.logo}
                  />
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                    Leave empty to use auto-generated logo 
                  </p>
                </div>
                <div className="flex-shrink-0">
                  <LogoPreview 
                    src={formData.logo} 
                    alt="Logo preview" 
                    fallback={formData.name}
                  />
                </div>
              </div>
            </div>

            {/* Plan */}
            <div>
              <Label htmlFor="plan" required={!isReadOnly}>
                Plan
              </Label>
              <Select
                id="plan"
                value={formData.plan}
                onChange={handleInputChange("plan")}
                disabled={isReadOnly}
                options={PLANS}
              />
            </div>

            {/* Status */}
            <div>
              <Label htmlFor="status" required={!isReadOnly}>
                Status
              </Label>
              <Select
                id="status"
                value={formData.status}
                onChange={handleInputChange("status")}
                disabled={isReadOnly}
                options={STATUSES}
              />
            </div>

            {/* Meetings Limit */}
            <div className="lg:col-span-2">
              <Label htmlFor="meetingsLimit">
                Meetings Limit
              </Label>
              <Input
                id="meetingsLimit"
                type="number"
                placeholder="Enter meetings limit"
                value={formData.remainingMeetingsLimit}
                onChange={handleInputChange("remainingMeetingsLimit")}
                disabled={isReadOnly}
                error={errors.remainingMeetingsLimit}
                min="0"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                Leave empty for unlimited meetings
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-4 pt-8 mt-8 border-t border-gray-200 dark:border-gray-700">
          <Button 
            variant="secondary"
            onClick={onClose}
            disabled={saveLoading}
          >
            {mode === "view" ? "Close" : "Cancel"}
          </Button>
          
          {!isReadOnly && (
            <Button
              variant="primary"
              onClick={handleSave}
              disabled={saveLoading || loading}
            >
              {saveLoading 
                ? (mode === "add" ? "Creating..." : "Saving...") 
                : (mode === "add" ? "Create Organization" : "Save Changes")
              }
            </Button>
          )}
        </div>
      </div> 
    </Modal>
  );
}