'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useDepartment, useFormattedRole } from '@/context/DepartmentContext';
import { useOrganization } from '@clerk/nextjs';
import { Boxes, AlertCircle, Building2 } from 'lucide-react';

const DepartmentSwitcher: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { organization, membership, isLoaded } = useOrganization();
  const {
    selectedDepartment,
    departments,
    isLoading,
    error,
    setSelectedDepartment,
    refreshDepartments,
  } = useDepartment();

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Handle department selection
  const handleDepartmentSelect = (department: any | null) => {
    setSelectedDepartment(department);
    setIsOpen(false);
  };

  // Handle refresh
  const handleRefresh = async () => {
    await refreshDepartments();
  };

  // Don't render for super_admin when organization exists
  if (organization && membership?.role === 'org:super_admin') {
    return null;
  }

  // Common button props
  const buttonProps = {
    onClick: () => setIsOpen(!isOpen),
    className:
      'flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl focus:outline-none focus:ring-2 focus:ring-offset-2 transition-colors duration-200',
    'aria-expanded': isOpen,
    'aria-haspopup': true,
    disabled: isLoading,
  };

  // Dropdown arrow
  const renderArrow = () => (
    <svg
      className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
  );

  // Loading spinner
  const renderSpinner = () => (
    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="#724FF1" strokeWidth="4" />
      <path className="opacity-75" fill="#724FF1" d="M4 12a8 8 0 018-8v8H4z" />
    </svg>
  );

  // Render content based on state
  let content;
  if (!isLoaded) {
    // Loading state
    content = (
      <div className="flex items-center px-4 py-1.5 text-sm text-gray-500 dark:text-gray-400">
        {renderSpinner()}
        <span className="ml-2">Loading...</span>
      </div>
    );
  } else if (!organization) {
    // No organization
    content = (
      <div className="relative" ref={dropdownRef}>
        <button
          {...buttonProps}
          className={`${buttonProps.className} text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700 focus:ring-gray-300 dark:focus:ring-offset-gray-900`}
        >
          <AlertCircle className="text-amber-500" strokeWidth={1.4} size={16} />
          <div className="flex flex-col items-start min-w-0">
            <span className="max-w-[140px] truncate font-bold text-gray-600 dark:text-gray-400">
              No Organization
            </span>
            <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
              Join an organization first
            </span>
          </div>
          {renderArrow()}
        </button>
        {isOpen && (
          <div className="absolute right-0 z-[10000] w-80 mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl animate-in slide-in-from-top-1 duration-200">
            <div className="flex items-center justify-between px-4 py-2 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-sm font-bold text-gray-600 dark:text-gray-400">
                Organization Required
              </h3>
            </div>
            <div className="p-4">
              <div className="flex items-start gap-3">
                <Building2 className="w-8 h-8 text-amber-500 flex-shrink-0 mt-1" />
                <div>
                  <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
                    Join an Organization First
                  </h4>
                  <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                    To access departments, you need to be a member of an organization. Please join or
                    create an organization to continue.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  } else if (error) {
    // Error state
    content = (
      <div className="relative" ref={dropdownRef}>
        <button
          {...buttonProps}
          className={`${buttonProps.className} text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 hover:bg-red-100 dark:hover:bg-red-900/30 focus:ring-red-300 dark:focus:ring-offset-gray-900`}
        >
          <AlertCircle className="text-red-500" strokeWidth={1.4} size={16} />
          <div className="flex flex-col items-start min-w-0">
            <span className="max-w-[140px] truncate font-bold">Error Loading</span>
            <span className="text-xs font-medium">Departments unavailable</span>
          </div>
          {renderArrow()}
        </button>
        {isOpen && (
          <div className="absolute right-0 z-[10000] w-80 mt-2 bg-white dark:bg-gray-800 border border-red-200 dark:border-red-800 rounded-xl shadow-xl animate-in slide-in-from-top-1 duration-200">
            <div className="p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-6 h-6 text-red-500 flex-shrink-0" />
                <div className="flex-1">
                  <h4 className="text-sm font-semibold text-red-600 dark:text-red-400 mb-1">
                    Failed to Load Departments
                  </h4>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">
                    There was an error loading your departments. Please try refreshing.
                  </p>
                  <button
                    onClick={handleRefresh}
                    className="px-3 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors duration-200"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Refreshing...' : 'Try Again'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  } else if (departments.length === 0) {
    // No departments
    content = (
      <div className="relative" ref={dropdownRef}>
        <button
          {...buttonProps}
          className={`${buttonProps.className} text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700 focus:ring-gray-300 dark:focus:ring-offset-gray-900`}
        >
          <Boxes className="text-gray-400" strokeWidth={1.4} size={16} />
          <div className="flex flex-col items-start min-w-0">
            <span className="max-w-[140px] truncate font-bold">No Departments</span>
            <span className="text-xs font-medium">None available yet</span>
          </div>
          {renderArrow()}
        </button>
        {isOpen && (
          <div className="absolute right-0 z-[10000] w-80 mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl animate-in slide-in-from-top-1 duration-200">
            <div className="p-4">
              <div className="flex items-start gap-3">
                <Boxes className="w-8 h-8 text-gray-400 flex-shrink-0 mt-1" />
                <div>
                  <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
                    No Departments Available
                  </h4>
                  <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed mb-3">
                    You haven't been assigned to any departments yet. Contact your organization admin
                    to get access to departments.
                  </p>
                  <button
                    onClick={handleRefresh}
                    className="px-3 py-1 text-xs font-medium text-[#724FF1] bg-[#F1E8FF] hover:bg-[#D2BFFF]/30 rounded-lg transition-colors duration-200"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Refreshing...' : 'Refresh'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  } else {
    // Normal department switcher
    content = (
      <div className="relative" ref={dropdownRef}>
        <button
          {...buttonProps}
          className={`${buttonProps.className} text-gray-900 dark:text-white bg-white dark:bg-gray-800 border border-[#D2BFFF] dark:border-[#724FF1]/30 hover:bg-[#F1E8FF] dark:hover:bg-[#724FF1]/10 focus:ring-[#724FF1] dark:focus:ring-offset-gray-900`}
        >
          <Boxes className="text-[#6847e1]" strokeWidth={1.4} />
          <div className="flex flex-col items-start min-w-0">
            <span className="max-w-[140px] truncate font-bold text-gray-900 dark:text-white">
              {selectedDepartment ? selectedDepartment.name : 'Select Department'}
            </span>
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Department</span>
          </div>
          {isLoading ? renderSpinner() : renderArrow()}
        </button>
        {isOpen && (
          <div className="absolute right-0 z-[10000] w-80 mt-2 bg-white dark:bg-gray-800 border border-[#D2BFFF] dark:border-[#724FF1]/30 rounded-xl shadow-xl animate-in slide-in-from-top-1 duration-200 max-h-[320px] overflow-y-auto">
            <div className="flex items-center justify-between px-4 py-2 border-b border-[#F1E8FF] dark:border-[#724FF1]/20">
              <h3 className="text-sm font-bold text-[#724FF1] dark:text-[#D2BFFF]">
                Your Departments
              </h3>
              <button
                onClick={handleRefresh}
                className="p-1 text-[#724FF1] dark:text-[#D2BFFF] hover:bg-[#D2BFFF]/20 dark:hover:bg-[#724FF1]/20 rounded-lg transition-colors duration-200"
                disabled={isLoading}
                aria-label="Refresh departments"
              >
                <svg
                  className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
              </button>
            </div>
            <div className="py-1">
              {departments.map((department) => (
                <button
                  key={department.id}
                  onClick={() => handleDepartmentSelect(department)}
                  className={`w-full flex items-start gap-2 px-4 py-2 text-left transition-colors duration-150 hover:bg-[#F1E8FF] dark:hover:bg-[#724FF1]/10 ${
                    selectedDepartment?.id === department.id
                      ? 'bg-[#F1E8FF] border-l-4 border-[#724FF1] dark:bg-[#724FF1]/20 dark:border-[#D2BFFF]'
                      : ''
                  }`}
                >
                  <div className="flex-shrink-0 mt-0.5">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        selectedDepartment?.id === department.id
                          ? 'bg-[#F1E8FF] dark:bg-[#724FF1]/20'
                          : department.isFallback
                          ? 'bg-gray-100 dark:bg-gray-700'
                          : 'bg-[#F1E8FF]/50 dark:bg-[#724FF1]/10'
                      }`}
                    >
                      <svg
                        className={`w-4 h-4 ${
                          department.isFallback
                            ? 'text-gray-500 dark:text-gray-400'
                            : 'text-[#724FF1] dark:text-[#D2BFFF]'
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                        />
                      </svg>
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p
                        className={`text-sm font-semibold truncate ${
                          department.isFallback
                            ? 'text-gray-500 dark:text-gray-400'
                            : 'text-gray-900 dark:text-white'
                        }`}
                      >
                        {department.name}
                      </p>
                      {selectedDepartment?.id === department.id && (
                        <svg
                          className="w-4 h-4 text-[#724FF1] dark:text-[#D2BFFF] flex-shrink-0"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      )}
                    </div>
                    {!department.isFallback && (
                      <div className="flex items-center justify-between mt-0.5">
                        <span className="text-xs font-medium text-[#724FF1] dark:text-[#D2BFFF]">
                          {useFormattedRole(department.userRole)}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {department.memberCount} {department.memberCount === 1 ? 'member' : 'members'}
                        </span>
                      </div>
                    )}
                    {department.parent && !department.isFallback && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate">
                        Under: {department.parent.name}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
            {selectedDepartment && !selectedDepartment.isFallback && (
              <div className="border-t border-[#F1E8FF] dark:border-[#724FF1]/20">
                <button
                  onClick={() => handleDepartmentSelect(null)}
                  className="w-full px-4 py-2 text-sm font-medium text-[#724FF1] dark:text-[#D2BFFF] hover:bg-[#F1E8FF] dark:hover:bg-[#724FF1]/10 transition-colors duration-150"
                >
                  Clear Department Selection
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return content;
};

export default DepartmentSwitcher;