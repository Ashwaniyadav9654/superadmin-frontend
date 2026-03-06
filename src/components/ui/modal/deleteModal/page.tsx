 "use client";
import React from "react";
import ComponentCard from "../../../common/ComponentCard";
import Button from "../../../ui/button/Button";
import { Modal } from "../../../ui/modal";
import { useModal } from "@/hooks/useModal";

export default function DeleteConfirmationModal() {
  const { isOpen, openModal, closeModal } = useModal();

  const handleDelete = () => {
    // Handle delete logic here
    console.log("Deleting item...");
    closeModal();
  };

  return (
    <ComponentCard title="Delete Confirmation Modal">
      <Button size="sm" variant="outline" onClick={openModal}>
        Delete Item
      </Button>
      <Modal
        isOpen={isOpen}
        onClose={closeModal}
        showCloseButton={true}
        className="max-w-[507px] p-6 lg:p-10"
      >
        <div className="text-center">
          <div className="mb-4 flex justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
              <svg
                className="h-8 w-8 text-red-600 dark:text-red-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </div>
          </div>
          <h4 className="mb-2 text-2xl font-semibold text-gray-800 dark:text-white/90 sm:text-title-sm">
            Delete Confirmation
          </h4>
          <p className="text-sm leading-6 text-gray-500 dark:text-gray-400">
            Are you sure you want to delete this item? This action cannot be
            undone and will permanently remove the data from your account.
          </p>

          <div className="flex items-center justify-center w-full gap-3 mt-8">
            <Button size="sm" variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button 
              size="sm" 
              className="bg-red-600 hover:bg-red-700 text-white border-red-600 hover:border-red-700" 
              onClick={handleDelete}
            >
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </ComponentCard>
  );
}