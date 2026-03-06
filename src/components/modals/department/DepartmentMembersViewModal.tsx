"use client";

import React, { useState, useEffect } from "react";
import { Users, X, Search } from "lucide-react";
import { useApi } from "@/utils/api";
import { useUserPermissions } from "@/utils/useUserPermissions";
import toast from "react-hot-toast";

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

// Department Member interface
interface DepartmentMember {
  id: string;
  userName: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  deptRole: string;
  deptJoinedAt?: string;
}

// Props interface
interface DepartmentMembersViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  department: Department | null;
}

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

export default function DepartmentMembersViewModal({
  isOpen,
  onClose,
  department,
}: DepartmentMembersViewModalProps) {
  const api = useApi();
  const { hasPermission } = useUserPermissions();
  const [loading, setLoading] = useState(false);
  const [members, setMembers] = useState<DepartmentMember[]>([]);
  const [totalMembers, setTotalMembers] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const membersPerPage = 10;

  // Fetch members when modal opens
  useEffect(() => {
    if (department && isOpen) {
      fetchMembers(1);
    }
  }, [department, isOpen]);

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setCurrentPage(1);
      setSearchQuery("");
      setMembers([]);
      setTotalMembers(0);
    }
  }, [isOpen]);

  // API function to fetch department members
  const fetchDepartmentMembers = async (
    departmentId: string,
    organizationId: string,
    page: number = 1,
    limit: number = 10
  ): Promise<{ data: DepartmentMember[]; total: number }> => {
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      throw new Error("Backend URL not configured");
    }

    try {
      const response = await api.get(
        `${backendUrl}/api/department/fetch-members/${departmentId}?organizationId=${organizationId}&page=${page}&limit=${limit}`
      );

      const members = response.data.data.map((item: any) => ({
        id: item.id,
        userName: item.user.userName || "",
        email: item.user.email || "",
        firstName: item.user.firstName || "",
        lastName: item.user.lastName || "",
        deptRole: item.role || "member",
        deptJoinedAt: item.joinedAt || "",
      }));

      const total = response.data.pagination?.total || response.data.total || 0;

      return {
        data: members,
        total: total,
      };
    } catch (error) {
      console.error("Error fetching department members:", error);
      return { data: [], total: 0 };
    }
  };

  const searchDepartmentMembers = async (
    departmentId: string,
    organizationId: string,
    query: string,
    page: number = 1,
    limit: number = 10
  ): Promise<{ data: DepartmentMember[]; total: number }> => {
    const backendUrl = process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || process.env.ALIGNAI_BACKEND_URL;
    if (!backendUrl) {
      throw new Error("Backend URL not configured");
    }

    try {
      const response = await api.get(
        `${backendUrl}/api/department/search-members/${departmentId}?organizationId=${organizationId}&query=${encodeURIComponent(
          query
        )}&page=${page}&limit=${limit}`
      );

      const members = response.data.data.map((item: any) => ({
        id: item.id,
        userName: item.user.userName || "",
        email: item.user.email || "",
        firstName: item.user.firstName || "",
        lastName: item.user.lastName || "",
        deptRole: item.role || "member",
        deptJoinedAt: item.joinedAt || "",
      }));

      const total = response.data.pagination?.total || response.data.total || 0;

      return {
        data: members,
        total: total,
      };
    } catch (error) {
      console.error("Error searching department members:", error);
      return { data: [], total: 0 };
    }
  };

  const fetchMembers = async (page: number = 1) => {
    if (!department) return;

    if (!hasPermission("users", "view_in_org")) {
      toast.error("You do not have permission to view users.");
      return;
    }

    try {
      setLoading(true);
      const result = searchQuery.trim()
        ? await searchDepartmentMembers(department.id, department.organizationId, searchQuery, page, membersPerPage)
        : await fetchDepartmentMembers(department.id, department.organizationId, page, membersPerPage);

      setMembers(result.data);
      setTotalMembers(result.total);
      setCurrentPage(page);
    } catch (error) {
      console.error("Error fetching members:", error);
      setMembers([]);
      setTotalMembers(0);
      toast.error("Failed to fetch department members");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (query: string) => {
    if (!department) return;

    setSearchQuery(query);

    const timeoutId = setTimeout(async () => {
      try {
        setLoading(true);
        const result = query.trim()
          ? await searchDepartmentMembers(department.id, department.organizationId, query, 1, membersPerPage)
          : await fetchDepartmentMembers(department.id, department.organizationId, 1, membersPerPage);

        setMembers(result.data);
        setTotalMembers(result.total);
        setCurrentPage(1);
      } catch (error) {
        console.error("Error searching members:", error);
        setMembers([]);
        setTotalMembers(0);
        toast.error("Failed to search department members");
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  };

  const getMemberDisplayName = (member: DepartmentMember): string => {
    if (member.firstName && member.lastName) {
      return `${member.firstName} ${member.lastName}`;
    }
    return member.userName || "Unknown User";
  };

  const getRoleColor = (role: string) => {
    switch (role.toLowerCase()) {
      case "manager":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400";
      case "leader":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400";
      case "member":
        return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400";
      case "viewer":
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
    }
  };

  const getRoleLabel = (role: string) => {
    const roles = [
      { value: "manager", label: "Manager" },
      { value: "leader", label: "Leader" },
      { value: "member", label: "Member" },
      { value: "viewer", label: "Viewer" },
    ];
    const roleObj = roles.find((r) => r.value === role);
    return roleObj ? roleObj.label : role.charAt(0).toUpperCase() + role.slice(1);
  };

  const totalPages = Math.ceil(totalMembers / membersPerPage);

  if (!department) return null;

  if (!hasPermission("users", "view_in_org")) {
    return (
      <Modal isOpen={isOpen} onClose={onClose} className="max-w-md">
        <div className="p-6 text-center">
          <Users className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Permission Denied
          </h3>
          <p className="text-gray-500 dark:text-gray-400 mb-6">
            You do not have permission to view members.
          </p>
          <button
            onClick={onClose}
            className="px-6 py-3 text-sm font-medium text-white bg-blue-600 rounded-xl"
          >
            Close
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-6xl">
      <div className="p-6 lg:p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 pb-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Department Members
              </h2>
              <p className="text-gray-500 dark:text-gray-400 mt-1">
                Viewing members of {department.name}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="space-y-6">
          <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <Users className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              <div>
                <h3 className="font-medium text-gray-900 dark:text-gray-100">
                  Department Members
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {totalMembers} member{totalMembers !== 1 ? "s" : ""} in {department.name}
                </p>
              </div>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <input
              type="text"
              placeholder="Search by name or ID..."
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              className="
                w-full px-4 py-3 pl-10 rounded-xl border border-gray-300 dark:border-gray-600
                bg-white dark:bg-gray-800 text-gray-900 dark:text-white
                placeholder-gray-400 dark:placeholder-gray-500
                focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
              "
            />
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-3 text-gray-600 dark:text-gray-400">Loading members...</span>
            </div>
          ) : members.length > 0 ? (
            <>
              {/* Members Table */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-700">
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        Member
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        Username
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        Email
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        Role
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        Joined
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {members.map((member) => (
                      <tr key={member.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-medium">
                              {(member.userName || "U").charAt(0).toUpperCase()}
                            </div>
                            <span className="text-sm font-medium text-gray-900 dark:text-white">
                              {getMemberDisplayName(member)}
                              {member.id === department.organizationId && (
                                <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400">
                                  <Users className="w-3 h-3 mr-1" />
                                  Owner
                                </span>
                              )}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          @{member.userName || "unknown"}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {member.email || "-"}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium ${getRoleColor(
                              member.deptRole || "member"
                            )}`}
                          >
                            {getRoleLabel(member.deptRole || "member")}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {member.deptJoinedAt ? new Date(member.deptJoinedAt).toLocaleDateString() : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-6 py-4">
                  <div className="text-sm text-gray-700 dark:text-gray-300">
                    Showing {((currentPage - 1) * membersPerPage) + 1} to{" "}
                    {Math.min(currentPage * membersPerPage, totalMembers)} of {totalMembers} members
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => fetchMembers(currentPage - 1)}
                      disabled={currentPage === 1 || loading}
                      className="px-3 py-1.5 text-sm border border-gray-300 dark:text-gray-100 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      Previous
                    </button>
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      Page {currentPage} of {totalPages}
                    </span>
                    <button
                      onClick={() => fetchMembers(currentPage + 1)}
                      disabled={currentPage === totalPages || loading}
                      className="px-3 py-1.5 text-sm border border-gray-300 dark:text-gray-100 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-12">
              <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 dark:text-gray-400">No members found in this department</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-4 pt-6 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={onClose}
            className="px-6 py-3 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-xl transition-all duration-200"
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}