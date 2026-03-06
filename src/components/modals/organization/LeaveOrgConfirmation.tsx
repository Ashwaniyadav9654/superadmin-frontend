'use client';
import React, { useState, useEffect } from 'react';
import { useApi } from '@/utils/api';
import toast from 'react-hot-toast';
import { LogOut } from 'lucide-react';

// Leave Organization Confirmation Modal Props Interface
interface LeaveOrgConfirmationProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm?: () => void | Promise<void>;
  isLoading?: boolean;
  for?: string;
  id?: string;
  itemName?: string;
  itemDescription?: string;
  onSuccess?: (response?: any) => void;
}

export const LeaveOrgConfirmation: React.FC<LeaveOrgConfirmationProps> = ({
  isOpen,
  onClose,
  onConfirm,
  isLoading: externalLoading = false,
  for: endpointType, 
  id: recordId,
  itemName,
  itemDescription,
  onSuccess, 
}) => {
  const api = useApi();
  const [internalLoading, setInternalLoading] = useState(false);
  const [confirmText, setConfirmText] = useState('');

  // Reset confirm text when modal opens
  useEffect(() => {
    if (isOpen) {
      setConfirmText('');
      setInternalLoading(false);
    }
  }, [isOpen]);

  const isLoading = externalLoading || internalLoading;
  const displayName = itemName || 'Unknown Item';
  const displayDescription = itemDescription || '';

  // Main leave organization handler
  const handleLeaveOrganization = async () => {
    console.log('handleLeaveOrganization called with:', { endpointType, recordId, onConfirm });
    
    // Method 1: API-based leave organization (preferred)
    if (endpointType && recordId) {
      console.log(`Proceeding to leave ${endpointType} with ID: ${recordId}`);
      try {
        setInternalLoading(true);
        
        const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL;
        if (!backendUrl) {
          throw new Error('Backend URL not configured');
        }

        const endpoint = `${backendUrl}/api/organization/leave-org/${recordId}`;
        console.log('Making API call to:', endpoint);
        
        const response = await api.put(endpoint);
        console.log('API response received:', response);

        if (response) {
          // Show success toast
          toast.success(`Successfully left ${itemName || endpointType}!`, {
            duration: 3000,
            position: 'top-right',
            style: {
              background: '#dcfce7',
              color: '#15803d',
              border: '1px solid #bbf7d0',
            },
          });

          // Reset loading state
          setInternalLoading(false);
          
          // Close modal immediately
          onClose();
          
          // Call success callback immediately
          if (onSuccess) {
            console.log('Calling onSuccess with response:', response.data);
            onSuccess(response.data);
          }
        } else {
          throw new Error('No response received from server');
        }
      } catch (error) {
        console.error(`Error leaving ${endpointType}:`, error);
        const errorMessage = error instanceof Error ? error.message : `Failed to leave ${endpointType}`;
        
        toast.error(`Error: ${errorMessage}`, {
          duration: 4000,
          position: 'top-right',
          style: {
            background: '#fee2e2',
            color: '#dc2626',
            border: '1px solid #fecaca',
          },
        });
        
        setInternalLoading(false);
      }
    } 
    // Method 2: Custom callback-based leave (fallback)
    else if (onConfirm) { 
      console.log('Proceeding with onConfirm callback');
      try {
        setInternalLoading(true);
        await onConfirm();
        
        toast.success(`Successfully left ${itemName || 'Item'}!`, {
          duration: 3000,
          position: 'top-right',
          style: {
            background: '#dcfce7',
            color: '#15803d',
            border: '1px solid #bbf7d0',
          },
        });
        
        // Reset loading state
        setInternalLoading(false);
        
        // Close modal immediately
        onClose();
        
        // Call success callback immediately
        if (onSuccess) {
          onSuccess();
        }
        
      } catch (error) {
        console.error('Error in onConfirm:', error);
        toast.error('Failed to leave item', {
          duration: 4000,
          position: 'top-right',
          style: {
            background: '#fee2e2',
            color: '#dc2626',
            border: '1px solid #fecaca',
          },
        });
        setInternalLoading(false);
      }
    } else {
      console.error('No valid leave method provided (neither endpointType+recordId nor onConfirm)');
      toast.error('Configuration error: No leave method available', {
        duration: 4000,
        position: 'top-right',
        style: {
          background: '#fee2e2',
          color: '#dc2626',
          border: '1px solid #fecaca',
        },
      });
    }
  };

  // Handle backdrop click to close modal
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && !isLoading) {
      onClose();
    }
  };

  // Handle keyboard events
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isLoading) {
        onClose();
      }
      if (event.key === 'Enter' && confirmText === 'LEAVE' && !isLoading) {
        handleLeaveOrganization();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, confirmText, isLoading]);

  // Don't render if modal is not open
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[10001] flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={handleBackdropClick}
    >
      <div className="relative w-full max-w-md mx-4 bg-white rounded-2xl shadow-2xl dark:bg-gray-900 animate-in zoom-in-95 duration-200 border border-gray-200 dark:border-gray-700">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div
              className={`flex items-center justify-center w-12 h-12 rounded-2xl transition-colors ${
                isLoading
                  ? 'bg-blue-100 dark:bg-blue-900/20'
                  : 'bg-red-100 dark:bg-red-900/20'
              }`}
            >
              {isLoading ? (
                <svg
                  className="w-6 h-6 text-blue-600 dark:text-blue-400 animate-spin"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
              ) : (
                <LogOut className="w-6 h-6 text-red-600 dark:text-red-400" />
              )}
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                {isLoading ? 'Leaving...' : 'Leave Organization'}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {isLoading ? 'This action is in progress' : 'This action cannot be undone'}
              </p>
            </div>
          </div>
          
          {/* Close Button */}
          <button
            onClick={onClose}
            disabled={isLoading}
            className={`transition-colors p-2 rounded-xl ${
              isLoading
                ? 'text-gray-300 cursor-not-allowed dark:text-gray-600'
                : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
            aria-label="Close modal"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {isLoading ? (
            /* Loading State */
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-6 h-6">
                <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin dark:border-blue-400"></div>
              </div>
              <p className="text-gray-600 dark:text-gray-300">
                Please wait while you leave the organization...
              </p>
            </div>
          ) : (
            /* Confirmation Form */
            <>
              {/* Organization Info Card */}
              <div className="bg-gradient-to-r from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20 rounded-xl p-4 mb-6 border border-red-200 dark:border-red-800">
                <div className="flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-gray-900 dark:text-white truncate">
                      {displayName}
                    </h4>
                    {displayDescription && (
                      <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                        {displayDescription}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                {/* Confirmation Text */}
                <p className="text-gray-700 dark:text-gray-300 font-medium">
                  Are you absolutely sure you want to leave{' '}
                  <span className="font-semibold text-gray-900 dark:text-white">{displayName}</span>?
                </p>

                {/* Warning Box */}
                <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <svg
                      className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <div>
                      <h5 className="font-semibold text-yellow-800 dark:text-yellow-200 mb-2">
                        This action will permanently:
                      </h5>
                      <ul className="text-sm text-yellow-700 dark:text-yellow-300 space-y-1">
                        <li>• Remove you from this organization</li>
                        <li>• Revoke your access immediately</li>
                        <li>• Cancel any ongoing processes or sessions</li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Confirmation Input Instructions */}
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Please type{' '}
                  <span className="font-mono bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded font-semibold">
                    LEAVE
                  </span>{' '}
                  to confirm this action.
                </p>

                {/* Confirmation Input */}
                <input
                  type="text"
                  placeholder="Type LEAVE to confirm"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value.toUpperCase())}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                  autoComplete="off"
                  disabled={isLoading}
                />
              </div>
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 dark:border-gray-700">
          {/* Cancel Button */}
          <button
            onClick={onClose}
            disabled={isLoading}
            className={`px-6 py-3 text-sm font-medium rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-gray-900 ${
              isLoading
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed dark:bg-gray-700 dark:text-gray-500'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600 focus:ring-gray-500'
            }`}
          >
            Cancel
          </button>

          {/* Leave Button */}
          <button
            id="leave-confirm-btn"
            onClick={handleLeaveOrganization}
            disabled={confirmText !== 'LEAVE' || isLoading}
            className={`px-6 py-3 text-sm font-medium text-white rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-gray-900 flex items-center gap-2 min-w-[140px] justify-center ${
              isLoading
                ? 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 focus:ring-blue-500 cursor-wait'
                : 'bg-red-600 hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-700 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed'
            }`}
          >
            {isLoading ? (
              <>
                <svg
                  className="w-4 h-4 animate-spin"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                <span>Leaving...</span>
              </>
            ) : (
              <>
                <LogOut className="w-4 h-4" />
                <span>Leave Organization</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};