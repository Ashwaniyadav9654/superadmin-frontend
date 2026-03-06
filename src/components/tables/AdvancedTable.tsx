import ReactDOM from 'react-dom';
import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  ChevronDown,
  ChevronUp,
  Eye,
  Edit,
  Trash2,
  MoreHorizontal,
  Plus,
  User as UserIcon,
  Archive,
  ArchiveRestore,
} from 'lucide-react';
import { useUserPermissions } from '../../utils/useUserPermissions';
import type { User } from '../../utils/permissions';
import { useOrganization } from '@clerk/nextjs';

// Helper function to format width
const formatWidth = (width?: string | number): string => {
  if (typeof width === 'number') {
    return `${width}px`;
  }
  return width || 'auto';
};

// Table Components
type TableProps = {
  children: React.ReactNode;
  className?: string;
};

type TableCellProps = {
  children: React.ReactNode;
  className?: string;
  isHeader?: boolean;
};

const Table = ({ children, className = '' }: TableProps) => (
  <table className={`w-full ${className}`}>{children}</table>
);

const TableHeader = ({ children, className = '' }: TableProps) => (
  <thead className={className}>{children}</thead>
);

const TableBody = ({ children, className = '' }: TableProps) => (
  <tbody className={className}>{children}</tbody>
);

const TableRow = ({ children, className = '' }: TableProps) => (
  <tr className={className}>{children}</tr>
);

const TableCell = ({
  children,
  className = '',
  isHeader = false,
  style,
}: TableCellProps & { style?: React.CSSProperties }) => {
  const Tag = isHeader ? 'th' : 'td';
  return (
    <Tag className={className} style={style}>
      {children}
    </Tag>
  );
};

// Badge Component
type BadgeProps = {
  children: React.ReactNode;
  color?: 'success' | 'warning' | 'error' | 'default';
  size?: 'sm' | 'md';
};

const Badge = ({ children, color = 'default', size = 'md' }: BadgeProps) => {
  const colorClasses = {
    success: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
    warning: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
    error: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
    default: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
  } as const;

  const sizeClasses = {
    sm: 'px-2 py-1 text-xs',
    md: 'px-3 py-1 text-sm',
  } as const;

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium ${colorClasses[color]} ${sizeClasses[size]}`}
    >
      {children}
    </span>
  );
};

// Pagination Component
const Pagination = ({
  currentPage,
  totalPages,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) => {
  const getVisiblePages = () => {
    const maxVisible = 3;
    let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages, start + maxVisible - 1);

    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }

    const pages = [];
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  };

  const visiblePages = getVisiblePages();
  const showLeftEllipsis = visiblePages[0] > 1;
  const showRightEllipsis = visiblePages[visiblePages.length - 1] < totalPages;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between mt-6 gap-4">
      <div className="text-sm text-gray-700 dark:text-gray-300">
        Page {currentPage} of {totalPages}
      </div>
      <div className="flex items-center flex-wrap gap-2">
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="flex items-center h-10 justify-center rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-white/[0.03] text-sm"
        >
          Previous
        </button>
        <div className="flex items-center gap-2">
          {showLeftEllipsis && (
            <>
              <button
                onClick={() => onPageChange(1)}
                className="flex w-10 items-center justify-center h-10 rounded-lg text-sm font-medium hover:bg-blue-500/[0.08] hover:text-blue-500 dark:hover:text-blue-500 text-gray-700 dark:text-gray-400"
              >
                1
              </button>
              <span className="px-2 text-gray-500">...</span>
            </>
          )}
          {visiblePages.map((page) => (
            <button
              key={page}
              onClick={() => onPageChange(page)}
              className={`px-4 py-2 rounded ${
                currentPage === page
                  ? 'bg-blue-500 text-white'
                  : 'text-gray-700 dark:text-gray-400'
              } flex w-10 items-center justify-center h-10 rounded-lg text-sm font-medium hover:bg-blue-500/[0.08] hover:text-blue-500 dark:hover:text-blue-500`}
            >
              {page}
            </button>
          ))}
          {showRightEllipsis && (
            <>
              <span className="px-2 text-gray-500">...</span>
              <button
                onClick={() => onPageChange(totalPages)}
                className="flex w-10 items-center justify-center h-10 rounded-lg text-sm font-medium hover:bg-blue-500/[0.08] hover:text-blue-500 dark:hover:text-blue-500 text-gray-700 dark:text-gray-400"
              >
                {totalPages}
              </button>
            </>
          )}
        </div>
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="flex items-center justify-center rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-gray-700 shadow-sm text-sm hover:bg-gray-50 h-10 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-white/[0.03]"
        >
          Next
        </button>
      </div>
    </div>
  );
};

// Action Dropdown Component
const ActionDropdown = ({
  onView,
  onEdit,
  onDelete,
  onManageMembers,
  onShowMembers,
  onArchive,
  onUnarchive,
  row,
  type,
  forModel,
  canView,
  canEdit,
  canDelete,
  canManageMembers,
  canShowMembers,
  canArchive,
  canUnarchive,
}: {
  onView: (row: any) => void;
  onEdit: (row: any) => void;
  onDelete: (row: any) => void;
  onManageMembers?: (row: any) => void;
  onShowMembers?: (row: any) => void;
  onArchive?: (row: any) => void;
  onUnarchive?: (row: any) => void;
  row: any;
  type: 'default' | 'group' | 'user';
  forModel?: string;
  canView: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canManageMembers?: boolean;
  canShowMembers?: boolean;
  canArchive?: boolean;
  canUnarchive?: boolean;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });
  const buttonRef = React.useRef<HTMLButtonElement>(null);

  const handleToggle = () => {
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setDropdownPosition({
        top: rect.bottom + window.scrollY + 4,
        left: rect.right + window.scrollX - 160, // 160 = dropdown width
      });
    }
    setIsOpen(!isOpen);
  };

  useEffect(() => {
    const handleScrollOrResize = () => {
      if (buttonRef.current && isOpen) {
        const rect = buttonRef.current.getBoundingClientRect();
        setDropdownPosition({
          top: rect.bottom + window.scrollY + 4,
          left: rect.right + window.scrollX - 160,
        });
      }
    };

    if (isOpen) {
      window.addEventListener('scroll', handleScrollOrResize, true);
      window.addEventListener('resize', handleScrollOrResize, true);
    }

    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize, true);
    };
  }, [isOpen]);

  // Check if content is archived (for generated-content model)
  const isArchived = forModel === 'generated-content' && row.isArchived;

  // Only show the dropdown if at least one action is permitted
  const hasAnyAction =
    canView ||
    canEdit ||
    canDelete ||
    (type === 'group' && (canManageMembers || canShowMembers)) ||
    (forModel === 'generated-content' && (canArchive || canUnarchive));

  if (!hasAnyAction) {
    return null; // Hide the action column if no actions are permitted
  }

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        onClick={handleToggle}
        className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
      >
        <MoreHorizontal className="w-4 h-4 text-gray-500" />
      </button>

      {isOpen &&
        typeof window !== 'undefined' &&
        ReactDOM.createPortal(
          <>
            <div
              className="fixed inset-0 z-[99998]"
              onClick={() => setIsOpen(false)}
            />
            <div
              className="absolute z-[99999] w-48 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-1"
              style={{ top: dropdownPosition.top, left: dropdownPosition.left, position: 'absolute' }}
            >
              {canView && (
                <button
                  onClick={() => {
                    onView(row);
                    setIsOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  <Eye className="w-4 h-4" />
                  View
                </button>
              )}
              {canEdit && (
                <button
                  onClick={() => {
                    onEdit(row);
                    setIsOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  <Edit className="w-4 h-4" />
                  Edit
                </button>
              )}
              
              {/* Archive/Unarchive Actions for Generated Content */}
              {forModel === 'generated-content' && (
                <>
                  {!isArchived && canArchive && onArchive && (
                    <button
                      onClick={() => {
                        onArchive(row);
                        setIsOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-yellow-600 dark:text-yellow-400 hover:bg-yellow-50 dark:hover:bg-yellow-900/20"
                    >
                      <Archive className="w-4 h-4" />
                      Archive
                    </button>
                  )}
                  {isArchived && canUnarchive && onUnarchive && (
                    <button
                      onClick={() => {
                        onUnarchive(row);
                        setIsOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20"
                    >
                      <ArchiveRestore className="w-4 h-4" />
                      Unarchive
                    </button>
                  )}
                </>
              )}

              {type === 'group' && canManageMembers && onManageMembers && (
                <button
                  onClick={() => {
                    onManageMembers(row);
                    setIsOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                >
                  <UserIcon className="w-4 h-4" />
                  Manage Members
                </button>
              )}
              {type === 'group' && canShowMembers && onShowMembers && (
                <button
                  onClick={() => {
                    onShowMembers(row);
                    setIsOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                >
                  <UserIcon className="w-4 h-4" />
                  Show users
                </button>
              )}
              {canDelete && (
                <button
                  onClick={() => {
                    onDelete(row);
                    setIsOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              )}
            </div>
          </>,
          document.body
        )}
    </div>
  );
};

// Column Configuration Type 
type ColumnConfig = {
  key: string;
  title: string;
  sortable?: boolean;
  searchable?: boolean;
  width?: string | number;
  minWidth?: string | number;
  maxWidth?: string | number;
  render?: (value: any, row: any, serialNo?: number) => React.ReactNode;
};

// Action Configuration Type
type ActionConfig = {
  onView: (row: any) => void;
  onEdit: (row: any) => void;
  onDelete: (row: any) => void;
  onManageMembers?: (row: any) => void;
  onShowMembers?: (row: any) => void;
  onArchive?: (row: any) => void;
  onUnarchive?: (row: any) => void;
};

// Add More Button Configuration Type
type AddMoreConfig = {
  onAddMore: () => void;
  buttonText?: string;
  buttonVariant?: 'primary' | 'secondary' | 'outline';
  buttonSize?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
  loadingText?: string;
};

// Enhanced Table Component Props
type EnhancedTableProps = {
  data?: any[];
  columns?: ColumnConfig[];
  actions?: ActionConfig;
  addMoreConfig?: AddMoreConfig;
  searchPlaceholder?: string;
  itemsPerPage?: number;
  totalItems?: number;
  currentPage?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
  onSearch?: (searchTerm: string) => void;
  title?: string;
  type?: 'default' | 'group' | 'user';
  hideAddMoreButton?: boolean;
  forModel?: string;
  organizationId?: string;
};

export const EnhancedTableComponent = ({
  data = [],
  columns,
  actions,
  addMoreConfig,
  searchPlaceholder = 'Search...',
  itemsPerPage = 10,
  totalItems,
  currentPage = 1,
  totalPages,
  onPageChange,
  onSearch,
  title = 'Data Table',
  type = 'default',
  hideAddMoreButton = false, 
  forModel,
  organizationId,
}: EnhancedTableProps) => {
  const [isClient, setIsClient] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: '', direction: 'asc' });

  // Use the user permissions and organization hooks
  const { user, isLoading, hasPermission } = useUserPermissions();
  const { membership } = useOrganization();

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Helper function to get nested object values
  const getNestedValue = (obj: any, path: string) => {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  };

  // Generate default data for users
  const generateDefaultData = () => {
    const roles = ['super_admin', 'admin', 'member', 'viewer'];
    const names = [
      'Lindsey Curtis',
      'Kaiya George',
      'Zain Geidt',
      'Abram Schleifer',
      'Carla George',
      'John Smith',
      'Emma Wilson',
      'Michael Brown',
      'Sarah Davis',
      'David Miller',
      'Lisa Anderson',
      'James Taylor',
      'Maria Garcia',
      'Robert Johnson',
      'Jennifer Lee',
    ];

    const seededRandom = (seed: number) => {
      const x = Math.sin(seed) * 10000;
      return x - Math.floor(x);
    };

    return Array.from({ length: 25 }, (_, i) => ({
      id: `user${i + 1}`,
      email: `${names[i % names.length].toLowerCase().replace(' ', '.')}@example.com`,
      userName: names[i % names.length].toLowerCase().replace(' ', ''),
      firstName: names[i % names.length].split(' ')[0],
      lastName: names[i % names.length].split(' ')[1] || '',
      orgId: organizationId || 'org123',
      orgRole: roles[i % roles.length],
      isActive: true,
      isLocked: false,
      createdAt: new Date(),
    } as User));
  };

  // Generate default columns for users
  const generateDefaultColumns = (): ColumnConfig[] => [
    {
      key: 'userName',
      title: 'Username',
      sortable: true,
      searchable: true,
    },
    {
      key: 'email',
      title: 'Email',
      sortable: true,
      searchable: true,
    },
    {
      key: 'firstName',
      title: 'First Name',
      sortable: true,
      searchable: true,
    },
    {
      key: 'lastName',
      title: 'Last Name',
      sortable: true,
      searchable: true,
    },
    {
      key: 'orgRole',
      title: 'Role',
      sortable: true,
      render: (value) => (
        <Badge
          size="sm"
          color={
            value === 'super_admin' || value === 'admin'
              ? 'success'
              : value === 'member'
              ? 'warning'
              : 'default'
          }
        >
          {value}
        </Badge>
      ),
    },
  ];

  // Generate default actions
  const generateDefaultActions = (): ActionConfig => ({
    onView: (row) => {
      if (hasPermission('users', 'view_profile', row)) {
        alert(`Viewing details for ${row.userName}`);
      } else {
        alert('You do not have permission to view this user.');
      }
    },
    onEdit: (row) => {
      if (hasPermission('users', 'update_others', row)) {
        alert(`Editing ${row.userName}`);
      } else {
        alert('You do not have permission to edit this user.');
      }
    },
    onDelete: (row) => {
      if (hasPermission('users', 'remove', row)) {
        if (window.confirm(`Are you sure you want to delete ${row.userName}?`)) {
          alert(`Deleted ${row.userName}`);
        }
      } else {
        alert('You do not have permission to delete this user.');
      }
    },
    ...(type === 'group' && {
      onManageMembers: (row) => {
        if (hasPermission('departments', 'manage_members', row)) {
          alert(`Managing members for group ${row.name}`);
        } else {
          alert('You do not have permission to manage members.');
        }
      },
      onShowMembers: (row) => {
        if (hasPermission('departments', 'view_members', row)) {
          alert(`Viewing members for group ${row.name}`);
        } else {
          alert('You do not have permission to view members.');
        }
      },
    }),
  });

  // Generate default add more config
  const generateDefaultAddMoreConfig = (): AddMoreConfig => ({
    onAddMore: () => {
      const resource = type === 'group' ? 'departments' : 'users';
      const action = type === 'group' ? 'create' : 'invite';
      if (hasPermission(resource, action)) {
        alert(`Adding new ${type === 'group' ? 'group' : type === 'user' ? 'user' : 'item'}...`);
      } else {
        alert(`You do not have permission to create a new ${type === 'group' ? 'group' : 'user'}.`);
      }
    },
    buttonText: `Add ${type === 'group' ? 'Group' : type === 'user' ? 'User' : 'Item'}`,
    buttonVariant: 'primary',
    buttonSize: 'md',
    icon: <Plus className="w-4 h-4" />,
    disabled: !hasPermission(type === 'group' ? 'departments' : 'users', type === 'group' ? 'create' : 'invite'),
    loading: false,
    loadingText: 'Adding...',
  });

  // Use provided data/columns/actions or fall back to defaults
  const tableData = data || generateDefaultData();
  const tableColumns = columns || generateDefaultColumns();
  const tableActions = actions || generateDefaultActions();
  const tableAddMoreConfig = addMoreConfig || generateDefaultAddMoreConfig();

  // Add Serial Number column as the first column
  const serialNoColumn: ColumnConfig = {
    key: 'serialNo',
    title: 'S. No.',
    sortable: false,
    searchable: false,
    width: '40px',
    minWidth: '40px',
    render: (value, row, serialNo) => (
      <span className="text-sm text-gray-600 dark:text-gray-300">{serialNo}</span>
    ),
  };

  // Combine serial number column with provided/default columns
  const allColumns = [serialNoColumn, ...tableColumns];

  // Filtering and searching
  const filteredData = useMemo(() => {
    if (!isClient || tableData.length === 0) return [];

    if (onSearch) {
      // If onSearch is provided, assume server-side filtering - no local filter
      return tableData;
    }

    // Otherwise, local filtering
    return tableData.filter((item) => {
      if (!searchTerm) return true;

      return tableColumns.some((column) => {
        if (column.searchable === false) return false;

        const value = getNestedValue(item, column.key);
        return String(value).toLowerCase().includes(searchTerm.toLowerCase());
      });
    });
  }, [tableData, searchTerm, tableColumns, isClient, onSearch]);

  // Sorting
  const sortedData = useMemo(() => {
    if (!sortConfig.key || filteredData.length === 0) return filteredData;

    return [...filteredData].sort((a, b) => {
      const aValue = getNestedValue(a, sortConfig.key);
      const bValue = getNestedValue(b, sortConfig.key);

      // Handle different data types
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        const comparison = aValue.toLowerCase().localeCompare(bValue.toLowerCase());
        return sortConfig.direction === 'asc' ? comparison : -comparison;
      }

      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortConfig.direction === 'asc' ? aValue - bValue : bValue - aValue;
      }

      // For arrays (like team.images), sort by length
      if (Array.isArray(aValue) && Array.isArray(bValue)) {
        return sortConfig.direction === 'asc'
          ? aValue.length - bValue.length
          : bValue.length - aValue.length;
      }

      return 0;
    });
  }, [filteredData, sortConfig]);

  // Use external pagination if provided, otherwise calculate internally
  const effectiveTotalItems = totalItems !== undefined ? totalItems : sortedData.length;
  const effectiveTotalPages =
    totalPages !== undefined ? totalPages : Math.ceil(sortedData.length / itemsPerPage);
  const effectiveCurrentPage = currentPage;
  const effectivePaginatedData =
    totalPages !== undefined
      ? sortedData // Use the full sorted data when pagination is controlled externally
      : sortedData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleSort = (key: string) => {
    const column = tableColumns.find((col) => col.key === key);
    if (!column?.sortable) return;

    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
    // Reset to first page on sort
    if (onPageChange) {
      onPageChange(1);
    }
  };

  // Default cell renderer
  const renderCell = (column: ColumnConfig, row: any, index: number) => {
    const value = getNestedValue(row, column.key);
    // Calculate serial number based on index and pagination
    const serialNo = totalPages !== undefined ? (currentPage - 1) * itemsPerPage + index + 1 : index + 1;

    if (column.render) {
      return column.render(value, row, serialNo);
    }

    return String(value || '');
  };

  if (!isClient || isLoading) {
    return (
      <div className="p-6 bg-white dark:bg-gray-900 min-h-screen">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">{title}</h1>
          <div className="flex justify-center items-center h-64">
            <div className="text-gray-500 dark:text-gray-400">Loading...</div>
          </div>
        </div>
      </div>
    );
  }

  // Determine resource type based on 'type' prop
  const resourceType = type === 'group' ? 'departments' : type === 'user' ? 'users' : 'meetings';

  // Check if user has view permission for the resource
  const canViewAny = hasPermission(resourceType, resourceType === 'users' ? 'view_in_org' : 'view');

  if (!canViewAny) {
    return (
      <div className="p-6 bg-white dark:bg-gray-900 min-h-screen">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">{title}</h1>
          <div className="text-gray-500 dark:text-gray-400">
            You do not have permission to view {resourceType}.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-6 rounded-2xl bg-white dark:bg-gray-900 min-h-fit">
      <div className="max-w-7xl mx-auto">
        {/* Controls */}
        <div className="mb-6 space-y-4">
          {/* Searchbar and Add More Button */}
          <div className="flex flex-col sm:flex-row justify-between gap-4">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder={searchPlaceholder}
                value={searchTerm}
                onChange={(e) => {
                  const newTerm = e.target.value;
                  setSearchTerm(newTerm);
                  if (onPageChange) {
                    onPageChange(1); // Reset to first page on search
                  }
                  if (onSearch) {
                    onSearch(newTerm); // Trigger server-side search if provided
                  }
                }}
                className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-800 dark:border-gray-700 dark:text-white text-sm"
              />
            </div>

            {/* Add More Button */}
            {forModel !== 'generated-content' && !hideAddMoreButton && (
              <button
                onClick={tableAddMoreConfig.onAddMore}
                disabled={tableAddMoreConfig.disabled || tableAddMoreConfig.loading}
                className={`
                  inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-200 flex-shrink-0
                  ${
                    tableAddMoreConfig.buttonVariant === 'primary'
                      ? 'bg-[#735AE9] text-white hover:bg-[#6249d2] disabled:bg-[#a798f0] dark:bg-[#735AE9] dark:hover:bg-[#6249d2] dark:disabled:bg-[#a798f0] shadow-sm hover:shadow-md'
                      : tableAddMoreConfig.buttonVariant === 'secondary'
                      ? 'bg-gray-600 text-white hover:bg-gray-700 disabled:bg-gray-300 dark:bg-gray-500 dark:hover:bg-gray-600 dark:disabled:bg-gray-300 shadow-sm hover:shadow-md'
                      : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:bg-gray-100 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 dark:disabled:bg-gray-700 shadow-sm hover:shadow-md'
                  }
                  ${
                    tableAddMoreConfig.buttonSize === 'sm'
                      ? 'px-3 py-1.5 text-xs sm:px-3 sm:py-2 sm:text-sm h-8 sm:h-9'
                      : tableAddMoreConfig.buttonSize === 'lg'
                      ? 'px-4 py-2 text-sm sm:px-6 sm:py-3 sm:text-base h-10 sm:h-12'
                      : 'px-3 py-2 text-xs sm:px-4 sm:py-2.5 sm:text-sm h-9 sm:h-10'
                  }
                  disabled:opacity-50 disabled:cursor-not-allowed
                  w-full sm:w-auto min-w-[120px] sm:min-w-[140px]
                `}
              >
                {tableAddMoreConfig.loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin flex-shrink-0" />
                    <span className="truncate">{tableAddMoreConfig.loadingText || 'Adding...'}</span>
                  </>
                ) : (
                  <>
                    {tableAddMoreConfig.icon && (
                      <span className="flex-shrink-0">{tableAddMoreConfig.icon}</span>
                    )}
                    <span className="truncate">{tableAddMoreConfig.buttonText || 'Add More'}</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Results Info */}
          <div className="text-sm text-gray-600 dark:text-gray-400">
            Showing {effectivePaginatedData.length} of {effectiveTotalItems} results
          </div>
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-white/[0.05] dark:bg-white/[0.03]">
          <div className="max-w-full overflow-x-auto">
            <div className="relative overflow-visible w-full">
              <Table>
                <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
                  <TableRow>
                    {allColumns.map((column) => (
                      <TableCell
                        key={column.key}
                        isHeader
                        className="px-3 sm:px-5 py-3 font-medium text-gray-500 text-start text-xs dark:text-gray-400"
                        style={{
                          width: formatWidth(column.width),
                          minWidth: formatWidth(column.minWidth),
                          maxWidth: formatWidth(column.maxWidth),
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <span className="truncate">{column.title}</span>
                          {column.sortable !== false && (
                            <div className="flex items-center gap-1 ml-2 flex-shrink-0">
                              <button
                                onClick={() => handleSort(column.key)}
                                className={`p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 ${
                                  sortConfig.key === column.key && sortConfig.direction === 'asc'
                                    ? 'text-blue-500'
                                    : 'text-gray-400'
                                }`}
                                title="Sort ascending"
                              >
                                <ChevronUp className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => {
                                  setSortConfig({ key: column.key, direction: 'desc' });
                                  if (onPageChange) {
                                    onPageChange(1);
                                  }
                                }}
                                className={`p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 ${
                                  sortConfig.key === column.key && sortConfig.direction === 'desc'
                                    ? 'text-blue-500'
                                    : 'text-gray-400'
                                }`}
                                title="Sort descending"
                              >
                                <ChevronDown className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      </TableCell>
                    ))}
                    <TableCell
                      isHeader
                      className="px-3 sm:px-5 py-3 font-medium text-gray-500 text-start text-xs dark:text-gray-400"
                      style={{ width: '80px', minWidth: '80px' }}
                    >
                      Actions
                    </TableCell>
                  </TableRow>
                </TableHeader>

                <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                  {effectivePaginatedData.map((row, index) => {
                    // Determine permissions for edit and delete based on type
                    let canView = false;
                    let canEdit = false;
                    let canDelete = false;
                    let canArchive = false;
                    let canUnarchive = false;

                    if (type === 'default') {
                      // For meetings: Allow view for all with 'meetings.view' permission
                      canView = hasPermission('meetings', 'view', row);

                      // Manual permission check for edit and delete
                      const isAdminOrSuperAdmin =
                        membership?.role === 'org:admin' || membership?.role === 'org:super_admin';
                      const isOwner = user?.id && row.createdByUserId === user.id;

                      // Admins and super admins can always edit/delete
                      // Members can edit/delete if they are the creator
                      canEdit = isAdminOrSuperAdmin || (membership?.role === 'org:member' && isOwner) as boolean;
                      canDelete = isAdminOrSuperAdmin || (membership?.role === 'org:member' && isOwner) as boolean;

                      // For generated-content model, check archive permissions
                      if (forModel === 'generated-content') {
                        // Archive/unarchive permissions follow the same rules as edit/delete
                        canArchive = !row.isArchived && canEdit;
                        canUnarchive = row.isArchived && canEdit;
                      }
                    } else {
                      // For 'user' or 'group' types, use hasPermission
                      canView = hasPermission(
                        type === 'group' ? 'departments' : 'users',
                        type === 'group' ? 'view' : 'view_in_org',
                        row
                      );
                      canEdit = hasPermission(
                        type === 'group' ? 'departments' : 'users',
                        type === 'group' ? 'update' : 'update_others',
                        row
                      );
                      canDelete = hasPermission(
                        type === 'group' ? 'departments' : 'users',
                        type === 'group' ? 'delete' : 'remove',
                        row
                      );
                    }

                    return (
                      <TableRow
                        key={row.id || index}
                        className="hover:bg-gray-50 dark:hover:bg-white/[0.02]"
                      >
                        {allColumns.map((column) => (
                          <TableCell
                            key={column.key}
                            className="px-3 sm:px-5 py-3 sm:py-4 text-start text-sm dark:text-gray-400"
                            style={{
                              width: formatWidth(column.width),
                              minWidth: formatWidth(column.minWidth),
                              maxWidth: formatWidth(column.maxWidth),
                            }}
                          >
                            <div className="truncate">{renderCell(column, row, index)}</div>
                          </TableCell>
                        ))}
                        <TableCell
                          className="px-3 sm:px-5 py-3 sm:py-4 text-start"
                          style={{ width: '80px', minWidth: '80px' }}
                        >
                          <ActionDropdown
                            onView={tableActions.onView}
                            onEdit={tableActions.onEdit}
                            onDelete={tableActions.onDelete}
                            onManageMembers={tableActions.onManageMembers}
                            onShowMembers={tableActions.onShowMembers}
                            onArchive={tableActions.onArchive}
                            onUnarchive={tableActions.onUnarchive}
                            row={row}
                            type={type}
                            forModel={forModel}
                            canView={canView}
                            canEdit={canEdit}
                            canDelete={canDelete}
                            canManageMembers={
                              type === 'group' && hasPermission('departments', 'manage_members', row)
                            }
                            canShowMembers={
                              type === 'group' && hasPermission('departments', 'view_members', row)
                            }
                            canArchive={canArchive}
                            canUnarchive={canUnarchive}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>

        {/* Pagination */}
        {effectiveTotalPages > 1 && onPageChange && (
          <Pagination
            currentPage={effectiveCurrentPage}
            totalPages={effectiveTotalPages}
            onPageChange={onPageChange}
          />
        )}
      </div>
    </div>
  );
};

// Example Usage
export default function ExampleUsage() {
  const [currentPage, setCurrentPage] = useState(1);

  const handleAddUser = () => {
    alert('Adding new user...');
  };

  return (
    <div className="space-y-8 min-h-screen bg-gray-50 dark:bg-gray-900">
      <EnhancedTableComponent
        type="user"
        title="User Management Table"
        searchPlaceholder="Search users..."
        itemsPerPage={5}
        currentPage={currentPage}
        onPageChange={setCurrentPage}
        organizationId="org123"
        addMoreConfig={{
          onAddMore: handleAddUser,
          buttonText: 'Add User',
          buttonVariant: 'primary',
          buttonSize: 'md',
          icon: <Plus className="w-4 h-4" />,
          disabled: false,
          loading: false,
        }}
      />
    </div>
  );
};