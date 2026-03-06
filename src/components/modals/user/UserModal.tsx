"use client";

import React, { useState, useEffect } from "react";
import { User, Mail, Shield, Clock, Users, UserPlus, Edit3, Eye, X, Camera, Briefcase, FileText } from "lucide-react";
import { OrgRole } from "@/utils/permissions";

// User interface
interface User {
  id: string;
  email: string;
  userName: string;
  firstName?: string;
  lastName?: string;
  avatar?: string;
  orgId?: string;
  orgRole?: OrgRole;
  designation?: string; // New field
  about?: string; // New field
  createdAt: Date;
  updatedAt: string;
  remainingGenerationsLimit?: number;
  generationsLimitLastUpdatedAt?: string;
  banned?: boolean;
  locked?: boolean;
  lastSignInAt?: number;
  twoFactorEnabled?: boolean;
}

// Modal mode type
type ModalMode = "add" | "edit" | "view";

// Props interface
interface UserModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: ModalMode;
  user?: User | null;
  onSave: (userData: Partial<User>) => Promise<void>;
  loading?: boolean;
}

// Form data interface - Updated with new fields
interface UserFormData {
  firstName: string;
  lastName: string;
  avatar: string;
  userName: string;
  email: string;
  orgRole: string;
  designation: string; // New field
  about: string; // New field
  remainingGenerationsLimit: string;
}

// Form errors interface - Updated with new fields
interface FormErrors {
  firstName?: string;
  lastName?: string;
  avatar?: string;
  userName?: string;
  email?: string;
  orgRole?: string;
  designation?: string; // New field
  about?: string; // New field
  remainingGenerationsLimit?: string;
}

// URL validation function
const isValidUrl = (url: string): boolean => {
  if (!url.trim()) return true;
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

// Image URL validation function
const isValidImageUrl = (url: string): boolean => {
  if (!url.trim()) return true;
   
  if (!isValidUrl(url)) return false;

  const imageExtensions = /\.(jpg|jpeg|png|gif|webp|svg|avif|heic|ico)$/i;

  if (imageExtensions.test(url)) return true;

  if (url.startsWith("data:image/")) return true;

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

// Textarea Component - New component for about field
const Textarea: React.FC<{
  placeholder?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  disabled?: boolean;
  error?: string;
  className?: string;
  id?: string;
  rows?: number;
}> = ({ 
  placeholder, 
  value, 
  onChange, 
  disabled = false, 
  error, 
  className = "", 
  id,
  rows = 4
}) => (
  <div>
    <textarea
      id={id}
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      disabled={disabled}
      rows={rows}
      className={`
        w-full px-4 py-3 rounded-xl border transition-all duration-200 
        text-gray-900 dark:text-white 
        bg-white dark:bg-gray-800 
        placeholder-gray-400 dark:placeholder-gray-500
        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
        disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-50 dark:disabled:bg-gray-700
        resize-vertical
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

// Avatar Preview Component
const AvatarPreview: React.FC<{ src: string; alt: string; fallback: string }> = ({ 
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

export default function UserModal({
  isOpen,
  onClose,
  mode,
  user,
  onSave,
  loading = false
}: UserModalProps) {
  const [formData, setFormData] = useState<UserFormData>({
    firstName: "",
    lastName: "",
    avatar: "",
    userName: "",
    email: "",
    orgRole: "member",
    designation: "", // New field
    about: "", // New field
    remainingGenerationsLimit: "10"
  });

  const [saveLoading, setSaveLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  // Initialize form data when modal opens
  useEffect(() => {
    if (!isOpen) {
      setSaveLoading(false);
      setErrors({});
      return;
    }

    if (mode === "add") {
      setFormData({
        firstName: "",
        lastName: "",
        avatar: "",
        userName: "",
        email: "",
        orgRole: "member",
        designation: "", // New field
        about: "", // New field
        remainingGenerationsLimit: "10"
      });
    } else if (user && (mode === "edit" || mode === "view")) {
      setFormData({
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        avatar: user.avatar || "",
        userName: user.userName || "",
        email: user.email || "",
        orgRole: user.orgRole || "member",
        designation: user.designation || "", // New field
        about: user.about || "", // New field
        remainingGenerationsLimit: user.remainingGenerationsLimit?.toString() || "10"
      });
    }
    
    setSaveLoading(false);
    setErrors({});
  }, [isOpen, mode, user?.id]);

  const handleInputChange = (field: keyof UserFormData) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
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

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.firstName.trim()) {
      newErrors.firstName = "First name is required";
    }
    if (!formData.lastName.trim()) {
      newErrors.lastName = "Last name is required";
    }

    // Avatar URL validation
    if (formData.avatar.trim() && !isValidImageUrl(formData.avatar)) {
      newErrors.avatar = "Please provide a valid image URL";
    }

    if (!formData.userName.trim()) {
      newErrors.userName = "Username is required";
    } else if (!/^[a-zA-Z0-9_]+$/.test(formData.userName)) {
      newErrors.userName = "Only letters, numbers, and underscores allowed";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Invalid email";
    }

    if (!formData.orgRole) {
      newErrors.orgRole = "Role is required";
    }

    // Designation validation (optional but length check if provided)
    if (formData.designation.trim() && formData.designation.length > 100) {
      newErrors.designation = "Designation must be less than 100 characters";
    }

    // About validation (optional but length check if provided)
    if (formData.about.trim() && formData.about.length > 500) {
      newErrors.about = "About section must be less than 500 characters";
    }

    if (!formData.remainingGenerationsLimit.trim()) {
      newErrors.remainingGenerationsLimit = "Generation limit is required";
    } else if (
      isNaN(Number(formData.remainingGenerationsLimit)) ||
      Number(formData.remainingGenerationsLimit) < 0
    ) {
      newErrors.remainingGenerationsLimit =
        "Generation limit must be a positive number";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    try {
      setSaveLoading(true);

      const userData: Partial<User> = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        avatar: formData.avatar.trim() || undefined,
        userName: formData.userName.trim(),
        email: formData.email.trim(),
        orgRole: formData.orgRole as OrgRole,
        designation: formData.designation.trim() || undefined, // New field
        about: formData.about.trim() || undefined, // New field
        remainingGenerationsLimit: Number(formData.remainingGenerationsLimit)
      };

      if (mode === "edit" && user) {
        userData.id = user.id;
      }

      await onSave(userData);
      setSaveLoading(false);
      
    } catch (error) {
      console.error(error);
      setSaveLoading(false);
    }
  };

  // Helper functions
  const getUserFullName = (user: User): string => {
    const firstName = user.firstName || '';
    const lastName = user.lastName || '';
    return `${firstName} ${lastName}`.trim() || user.userName || 'Unknown User';
  };

  const getUserAvatar = (user: User): string => {
    return user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(getUserFullName(user))}&background=random`;
  };

  const getRoleDisplay = (role: string): string => {
    return role.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const getUserStatus = (user: User): string => {
    if (user.banned) return "Banned";
    if (user.locked) return "Locked";
    if (user.remainingGenerationsLimit === undefined || user.remainingGenerationsLimit === null) {
      return "Pending";
    }
    if (user.remainingGenerationsLimit > 0) {
      return "Active";
    }
    return "Inactive";
  };

  // Modal title and icon based on mode
  const getModalConfig = () => {
    switch (mode) {
      case "add":
        return {
          title: "Add New User",
          icon: <UserPlus className="w-5 h-5" />,
          description: "Create a new user account to your platform."
        };
      case "edit":
        return {
          title: "Edit User",
          icon: <Edit3 className="w-5 h-5" />,
          description: `Update ${user ? getUserFullName(user) : 'user'}'s information`
        };
      case "view":
        return {
          title: "User Details",
          icon: <Eye className="w-5 h-5" />,
          description: `View ${user ? getUserFullName(user) : 'user'}'s information`
        };
      default:
        return {
          title: "User",
          icon: <User className="w-5 h-5" />,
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

        {/* View Mode - Enhanced User Card with new fields */}
        {mode === "view" && user && (
          <div className="mb-8">
            <div className="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-6 mb-6">
                <div className="w-20 h-20 overflow-hidden rounded-2xl flex-shrink-0 shadow-lg">
                  <img
                    src={getUserAvatar(user)}
                    alt={getUserFullName(user)}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">
                    {getUserFullName(user)}
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400">@{user.userName}</p>
                  {user.designation && (
                    <p className="text-blue-600 dark:text-blue-400 font-medium flex items-center gap-1 mt-1">
                      <Briefcase className="w-4 h-4" />
                      {user.designation}
                    </p>
                  )}
                  <p className="text-gray-500 dark:text-gray-400 text-sm mt-2">Id : {user.id}</p>
                  <div className="flex items-center gap-3 mt-3">
                    <span className={`inline-flex items-center px-3 py-1.5 rounded-xl text-sm font-medium ${
                      getUserStatus(user) === "Active" 
                        ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                        : getUserStatus(user) === "Banned" || getUserStatus(user) === "Locked"
                        ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                        : "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                    }`}>
                      {getUserStatus(user)}
                    </span>
                    {user.twoFactorEnabled && (
                      <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-sm font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                        <Shield className="w-4 h-4 mr-1" />
                        2FA Enabled
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* About section - New */}
              {user.about && (
                <div className="mb-6 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                  <div className="flex items-center gap-2 mb-3">
                    <FileText className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                    <h4 className="font-semibold text-gray-900 dark:text-white">About</h4>
                  </div>
                  <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                    {user.about}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                  <Users className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Role</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">
                    {getRoleDisplay(user.orgRole || "member")}
                  </p>
                </div>
                <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                  <Shield className="w-6 h-6 text-green-500 mx-auto mb-2" />
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Generation Limit</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">
                    {user.remainingGenerationsLimit ?? "∞"}
                  </p>
                </div>
                <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                  <Clock className="w-6 h-6 text-purple-500 mx-auto mb-2" />
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Joined</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">
                    {new Date(user.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </p>
                </div>
                <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600">
                  <User className="w-6 h-6 text-orange-500 mx-auto mb-2" />
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Last Sign In</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">
                    {user.lastSignInAt 
                      ? new Date(user.lastSignInAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric'
                        })
                      : "Never"
                    }
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Form Fields - Updated with new fields */}
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* First Name */}
            <div>
              <Label htmlFor="firstName" required={!isReadOnly}>
                First Name
              </Label>
              <Input
                id="firstName"
                type="text"
                placeholder="Enter first name"
                value={formData.firstName}
                onChange={handleInputChange("firstName")}
                disabled={isReadOnly}
                error={errors.firstName}
              />
            </div>

            {/* Last Name */}
            <div>
              <Label htmlFor="lastName" required={!isReadOnly}>
                Last Name
              </Label>
              <Input
                id="lastName"
                type="text"
                placeholder="Enter last name"
                value={formData.lastName}
                onChange={handleInputChange("lastName")}
                disabled={isReadOnly}
                error={errors.lastName}
              />
            </div>

            {/* Username */}
            <div>
              <Label htmlFor="userName" required={!isReadOnly}>
                Username
              </Label>
              <Input
                id="userName"
                type="text"
                placeholder="Enter username"
                value={formData.userName}
                onChange={handleInputChange("userName")}
                disabled={isReadOnly || mode === "edit"}
                error={errors.userName}
              />
              {mode === "edit" && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  Username cannot be changed after creation
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <Label htmlFor="email" required={!isReadOnly}>
                Email Address
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter email address"
                value={formData.email}
                onChange={handleInputChange("email")}
                disabled={isReadOnly || mode === "edit"}
                error={errors.email}
              />
            </div>

            {/* Designation - New field */}
            <div>
              <Label htmlFor="designation">
                Designation
              </Label>
              <Input
                id="designation"
                type="text"
                placeholder="Enter designation (optional)"
                value={formData.designation}
                onChange={handleInputChange("designation")}
                disabled={isReadOnly}
                error={errors.designation}
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                Job title, role, or position (optional)
              </p>
            </div>

            {/* Generation Limit */}
            <div>
              <Label htmlFor="generationLimit">
                Generation Limit
              </Label>
              <Input
                id="generationLimit"
                type="number"
                placeholder="Enter generation limit"
                value={formData.remainingGenerationsLimit}
                onChange={handleInputChange("remainingGenerationsLimit")}
                disabled={isReadOnly}
                error={errors.remainingGenerationsLimit}
                min="0"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                Number of AI generations allowed
              </p>
            </div>

            {/* Avatar URL with Preview */}
            <div className="lg:col-span-2">
              <Label htmlFor="avatar">
                Avatar URL
              </Label>
              <div className="flex gap-4">
                <div className="flex-1">
                  <Input
                    id="avatar"
                    type="url"
                    placeholder="Enter avatar image URL (optional)"
                    value={formData.avatar}
                    onChange={handleInputChange("avatar")}
                    disabled={isReadOnly}
                    error={errors.avatar}
                  />
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                    Leave empty to use auto-generated avatar
                  </p>
                </div>
                <div className="flex-shrink-0">
                  <AvatarPreview 
                    src={formData.avatar} 
                    alt="Avatar preview" 
                    fallback={`${formData.firstName} ${formData.lastName}`.trim()}
                  />
                </div>
              </div>
            </div>

            {/* About - New field */}
            <div className="lg:col-span-2">
              <Label htmlFor="about">
                About
              </Label>
              <Textarea
                id="about"
                placeholder="Tell us about this user (optional)"
                value={formData.about}
                onChange={handleInputChange("about")}
                disabled={isReadOnly}
                error={errors.about}
                rows={4}
              />
              <div className="flex justify-between items-center mt-2">
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Brief description or bio (optional)
                </p>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {formData.about.length}/500
                </span>
              </div>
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
                : (mode === "add" ? "Create User" : "Save Changes")
              }
            </Button>
          )}
        </div>
      </div> 
    </Modal>
  );
}