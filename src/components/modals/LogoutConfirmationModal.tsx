"use client";
import React from "react";

interface LogoutConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  userName?: string;
  userEmail?: string;
  isLoading?: boolean;
}

const LogoutConfirmationModal: React.FC<LogoutConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  userName,
  userEmail,
  isLoading = false
}) => {
  if (!isOpen) return null;

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && !isLoading) {
      onClose();
    }
  };

  return (
    <div 
      className="fixed inset-0 z-[10001] flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={handleBackdropClick}
    >
      {/* Fixed width modal - consistent size always */}
      <div className="relative w-full max-w-md mx-4 bg-white rounded-lg shadow-xl dark:bg-gray-800 animate-in zoom-in-95 duration-200">
        {/* Modal Header - consistent styling */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            {/* Icon container - fixed styling, no color change */}
            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/20">
              {isLoading ? (
                <svg
                  className="w-5 h-5 text-red-600 dark:text-red-400 animate-spin"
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
                <svg
                  className="w-5 h-5 text-red-600 dark:text-red-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                  />
                </svg>
              )}
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              {isLoading ? 'Signing Out...' : 'Sign Out'}
            </h3>
          </div>
          
          <button
            onClick={onClose}
            disabled={isLoading}
            className={`transition-colors ${
              isLoading 
                ? 'text-gray-300 cursor-not-allowed dark:text-gray-600' 
                : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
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

        {/* Modal Body - fixed height container to prevent size changes */}
        <div className="p-6 min-h-[100px] flex items-start">
          <div className="w-full">
            {isLoading ? (
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-6 h-6">
                  <div className="w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin dark:border-red-400"></div>
                </div>
                <p className="text-gray-600 dark:text-gray-300">
                  Please wait while we sign you out...
                </p>
              </div>
            ) : (
              <>
                <p className="text-gray-600 dark:text-gray-300">
                  {userName ? (
                    <>
                      Are you sure you want to sign out, <span className="font-medium">{userName}</span>? 
                      You'll need to sign in again to access your account.
                    </>
                  ) : (
                    "Are you sure you want to sign out? You'll need to sign in again to access your account."
                  )}
                </p>
                {userEmail && (
                  <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                    Account: {userEmail}
                  </p>
                )}
              </>
            )}
          </div>
        </div>

        {/* Modal Footer - consistent button styling */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={onClose}
            disabled={isLoading}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-gray-800 ${
              isLoading
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed dark:bg-gray-700 dark:text-gray-500'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600 focus:ring-gray-500'
            }`}
          >
            Cancel
          </button>
          
          {/* Sign Out button - always red, fixed width */}
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-gray-800 flex items-center gap-2 min-w-[120px] justify-center ${
              isLoading
                ? 'bg-red-600 hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600 focus:ring-red-500 cursor-wait opacity-90'
                : 'bg-red-600 hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600 focus:ring-red-500'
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
                <span>Signing Out...</span>
              </>
            ) : (
              'Sign Out'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default LogoutConfirmationModal;