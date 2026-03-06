"use client";
import React, { useState, useEffect } from "react";
import { Trash2 } from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import { useApi } from "@/utils/api";
import { useOrganization } from "@clerk/nextjs";



interface User {
  id: string;
  email: string;
  userName: string;
  firstName?: string;
  lastName?: string;
  avatar?: string;
  orgId?: string;
  orgRole?: string;
  createdAt: string;
  updatedAt: string;
  remainingGenerationsLimit?: number;
  generationsLimitLastUpdatedAt?: string;
  banned?: boolean;
  locked?: boolean;
  lastSignInAt?: number;
  twoFactorEnabled?: boolean;
}

interface DeleteConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm?: () => void | Promise<void>;
  user?: User | null;
  isLoading?: boolean;
  // Generic props for reusable delete modal
  for?: string; // endpoint type (e.g., 'user', 'organization', 'project')
  id?: string; // record ID to delete
  itemName?: string; // display name for the item being deleted
  itemDescription?: string; // additional description/details
  onSuccess?: () => void; // callback after successful deletion
}

const DeleteConfirmationModal: React.FC<DeleteConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  user,
  isLoading: externalLoading = false,
  for: endpointType,
  id: recordId,
  itemName,
  itemDescription,
  onSuccess
}) => {

  const api = useApi();
  const { organization } = useOrganization();
  
  // ALL HOOKS MUST BE AT THE TOP - BEFORE ANY CONDITIONAL LOGIC
  const [internalLoading, setInternalLoading] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  
  // Reset confirm text when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setConfirmText("");
    }
  }, [isOpen]);

  // Use external loading state or internal loading state
  const isLoading = externalLoading || internalLoading;

  // Helper function to get user's full name
  const getUserFullName = (user: User | null): string => {
    if (!user) return 'Unknown User';
    const firstName = user.firstName || '';
    const lastName = user.lastName || '';
    return `${firstName} ${lastName}`.trim() || user.userName || 'Unknown User';
  };

  // Helper function to get user's display avatar
  const getUserAvatar = (user: User | null): string => {
    if (!user) return `https://ui-avatars.com/api/?name=Unknown%20User&background=random`;
    return user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(getUserFullName(user))}&background=random`;
  };

  // Determine display name and details
  const displayName = itemName || (user ? getUserFullName(user) : 'Unknown Item');
  const displayDescription = itemDescription || (user ? `@${user.userName} (${user.email})` : '');
  const fullName = user ? getUserFullName(user) : displayName;

  // Handle delete with axios call - MOVED BEFORE RETURN STATEMENT
  const handleDelete = async () => {
    // If using generic props (for + id), make axios call
    if (endpointType && recordId) {
      try {
        setInternalLoading(true);
        
        const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
        if (!backendUrl) {
          throw new Error('Backend URL not configured');
        }

        if (!organization?.id) {
          throw new Error('Organization ID not available');
        }

        // Make DELETE request to the constructed endpoint
        const endpoint = `${backendUrl}/api/${endpointType}/delete/${recordId}?organizationId=${organization.id}`;
        console.log(endpoint);
        const response = await api.delete(endpoint);
        
        console.log(`${endpointType} deleted:`, recordId, response.data);
        
        // Show success message immediately
        toast.success(`${itemName || endpointType} deleted successfully!`);
        
        // Wait for 2 seconds before closing modal and calling success callback
        setTimeout(() => {
          onClose(); // Close the modal
          
          // Call success callback if provided (this will refresh the table)
          if (onSuccess) {
            onSuccess();
          }
          
          // Reset loading state
          setInternalLoading(false);
        }, 2000);
        
      } catch (error) {
        console.error(`Error deleting ${endpointType}:`, error);
        const errorMessage = axios.isAxiosError(error) 
          ? error.response?.data?.message || error.message 
          : `Failed to delete ${endpointType}`;
        toast.error(`Error: ${errorMessage}`);
        setInternalLoading(false); // Reset loading state on error
      }
    }
    // If using legacy onConfirm prop
    else if (onConfirm) {
      try {
        setInternalLoading(true);
        await onConfirm();
        
        // Show success message
        toast.success(`${itemName || 'Item'} deleted successfully!`);
        
        // Wait for 2 seconds before closing modal
        setTimeout(() => {
          onClose();
          setInternalLoading(false);
        }, 2000);
        
      } catch (error) {
        console.error('Error in onConfirm:', error);
        toast.error('Failed to delete item');
        setInternalLoading(false); // Reset loading state on error
      }
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && !isLoading) {
      onClose();
    }
  };

  // CONDITIONAL RENDERING HAPPENS AFTER ALL HOOKS
  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-[10001] flex items-center justify-center bg-black/50 backdrop-blur-sm z-99999"
      onClick={handleBackdropClick}
    >
      <div className="relative w-full max-w-md mx-4 bg-white rounded-2xl shadow-2xl dark:bg-gray-900 animate-in zoom-in-95 duration-200 border border-gray-200 dark:border-gray-700">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className={`flex items-center justify-center w-12 h-12 rounded-2xl transition-colors ${
              isLoading 
                ? 'bg-blue-100 dark:bg-blue-900/20' 
                : 'bg-red-100 dark:bg-red-900/20'
            }`}>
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
                <Trash2 className="w-6 h-6 text-red-600 dark:text-red-400" />
              )}
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                {isLoading ? 'Deleting...' : 'Delete'}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {isLoading ? 'This action is in progress' : 'This action cannot be undone'}
              </p>
            </div>
          </div>
          
          <button
            onClick={onClose}
            disabled={isLoading}
            className={`transition-colors p-2 rounded-xl ${
              isLoading 
                ? 'text-gray-300 cursor-not-allowed dark:text-gray-600' 
                : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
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
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-6 h-6">
                <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin dark:border-blue-400"></div>
              </div>
              <p className="text-gray-600 dark:text-gray-300">
                Please wait while we delete the {endpointType || 'item'}...
              </p>
            </div>
          ) : (
            <>
              {/* Item Info Card */}
              {(user || itemName) && (
                <div className="bg-gradient-to-r from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20 rounded-xl p-4 mb-6 border border-red-200 dark:border-red-800">
                  <div className="flex items-center gap-4">
                    {user && (
                      <div className="w-12 h-12 overflow-hidden rounded-xl flex-shrink-0">
                        <img
                          src={getUserAvatar(user)}
                          alt={fullName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-gray-900 dark:text-white truncate">
                        {displayName}
                      </h4>
                      {user && (
                        <>
                          <p className="text-sm text-gray-600 dark:text-gray-300 truncate">
                            @{user.userName}
                          </p>
                          <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                            {user.email}
                          </p>
                        </>
                      )}
                      {displayDescription && !user && (
                        <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                          {displayDescription}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Warning Message */}
              <div className="space-y-4">
                <p className="text-gray-700 dark:text-gray-300 font-medium">
                  Are you absolutely sure you want to delete <span className="font-semibold text-gray-900 dark:text-white">{displayName}</span>?
                </p>
                
                <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <svg className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    <div>
                      <h5 className="font-semibold text-yellow-800 dark:text-yellow-200 mb-2">
                        This action will permanently:
                      </h5>
                      <ul className="text-sm text-yellow-700 dark:text-yellow-300 space-y-1">
                        {user ? (
                          <>
                            <li>• Remove the user from your organization</li>
                            <li>• Delete all their account data and settings</li>
                            <li>• Revoke their access immediately</li>
                            <li>• Cancel any ongoing processes or sessions</li>
                          </>
                        ) : (
                          <>
                            <li>• Delete this {endpointType || 'item'} permanently</li>
                            <li>• Remove all associated data</li>
                            <li>• This action cannot be undone</li>
                          </>
                        )}
                      </ul>
                    </div>
                  </div>
                </div>

                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Please type <span className="font-mono bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded font-semibold">DELETE</span> to confirm this action.
                </p>
                
                <input
                  type="text"
                  placeholder="Type DELETE to confirm"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                />
              </div>
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 dark:border-gray-700">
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
          <button
            id="delete-confirm-btn"
            onClick={handleDelete}
            disabled={confirmText !== 'DELETE' || isLoading}
            className={`px-6 py-3 text-sm font-medium text-white rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-gray-900 flex items-center gap-2 min-w-[120px] justify-center ${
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
                <span>Deleting...</span>
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4" />
                <span>Delete {user ? 'User' : (endpointType ? endpointType.charAt(0).toUpperCase() + endpointType.slice(1) : 'Item')}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteConfirmationModal;