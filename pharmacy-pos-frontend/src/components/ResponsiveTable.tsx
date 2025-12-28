import React from 'react';
import { useMobile } from '../hooks/useMobile';

interface Column {
  key: string;
  label: string;
  render?: (value: any, row: any) => React.ReactNode;
  mobilePriority?: boolean; // Whether to show on mobile
  mobileLabel?: string; // Custom label for mobile view
  sortable?: boolean;
  width?: string;
}

interface ResponsiveTableProps {
  columns: Column[];
  data: any[];
  className?: string;
  emptyMessage?: string;
  loading?: boolean;
  onRowClick?: (row: any) => void;
  sortable?: boolean;
  onSort?: (key: string, direction: 'asc' | 'desc') => void;
  sortKey?: string;
  sortDirection?: 'asc' | 'desc';
  mobileCardLayout?: boolean; // Force card layout on mobile
}

const ResponsiveTable: React.FC<ResponsiveTableProps> = ({
  columns,
  data,
  className = '',
  emptyMessage = 'No data available',
  loading = false,
  onRowClick,
  sortable = false,
  onSort,
  sortKey,
  sortDirection,
  mobileCardLayout = true,
}) => {
  const { isMobile, isTablet } = useMobile();
  const mobileColumns = columns.filter(col => col.mobilePriority !== false);

  const handleSort = (key: string) => {
    if (!sortable || !onSort) return;
    
    const newDirection = sortKey === key && sortDirection === 'asc' ? 'desc' : 'asc';
    onSort(key, newDirection);
  };

  const renderSortIcon = (key: string) => {
    if (!sortable) return null;
    
    if (sortKey === key) {
      return (
        <span className="ml-1">
          {sortDirection === 'asc' ? '↑' : '↓'}
        </span>
      );
    }
    return <span className="ml-1 text-gray-400">↕</span>;
  };

  if (loading) {
    return (
      <div className={`${className} mobile-card`}>
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600 dark:text-gray-400">Loading...</span>
        </div>
      </div>
    );
  }

  // Mobile card layout
  if (isMobile && mobileCardLayout) {
    return (
      <div className={className}>
        {data.length === 0 ? (
          <div className="mobile-card">
            <div className="text-center py-8">
              <div className="text-gray-400 dark:text-gray-500 text-4xl mb-4">📋</div>
              <p className="text-gray-500 dark:text-gray-400">{emptyMessage}</p>
            </div>
          </div>
        ) : (
          <div className="mobile-space-y">
            {data.map((row, index) => (
              <div
                key={index}
                onClick={() => onRowClick?.(row)}
                className={`mobile-card cursor-pointer transition-all duration-200 hover:shadow-lg ${
                  onRowClick ? 'hover:bg-gray-50 dark:hover:bg-gray-700' : ''
                }`}
              >
                <div className="mobile-space-y">
                  {mobileColumns.map((column) => (
                    <div key={column.key} className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          {column.mobileLabel || column.label}
                        </p>
                        <div className="mt-1">
                          {column.render ? column.render(row[column.key], row) : (
                            <p className="text-sm text-gray-900 dark:text-white truncate">
                              {row[column.key] || '-'}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Tablet/Desktop table layout
  return (
    <div className={className}>
      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="mobile-table">
          <thead className="mobile-table-header">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={`mobile-table-header-cell ${
                    sortable && column.sortable !== false ? 'cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700' : ''
                  }`}
                  onClick={() => handleSort(column.key)}
                  style={{ width: column.width }}
                >
                  <div className="flex items-center">
                    {column.label}
                    {renderSortIcon(column.key)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="mobile-table-body">
            {data.map((row, index) => (
              <tr
                key={index}
                className={`mobile-table-row ${
                  onRowClick ? 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700' : ''
                }`}
                onClick={() => onRowClick?.(row)}
              >
                {columns.map((column) => (
                  <td key={column.key} className="mobile-table-cell" style={{ width: column.width }}>
                    {column.render ? column.render(row[column.key], row) : (
                      <span className="truncate block">
                        {row[column.key] || '-'}
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Table (horizontal scroll) */}
      <div className="md:hidden overflow-x-auto">
        <table className="mobile-table min-w-full">
          <thead className="mobile-table-header">
            <tr>
              {mobileColumns.map((column) => (
                <th
                  key={column.key}
                  className={`mobile-table-header-cell whitespace-nowrap ${
                    sortable && column.sortable !== false ? 'cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700' : ''
                  }`}
                  onClick={() => handleSort(column.key)}
                  style={{ width: column.width }}
                >
                  <div className="flex items-center">
                    {column.label}
                    {renderSortIcon(column.key)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="mobile-table-body">
            {data.map((row, index) => (
              <tr
                key={index}
                className={`mobile-table-row ${
                  onRowClick ? 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700' : ''
                }`}
                onClick={() => onRowClick?.(row)}
              >
                {mobileColumns.map((column) => (
                  <td key={column.key} className="mobile-table-cell whitespace-nowrap" style={{ width: column.width }}>
                    {column.render ? column.render(row[column.key], row) : (
                      <span className="truncate block">
                        {row[column.key] || '-'}
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data.length === 0 && (
        <div className="mobile-card">
          <div className="text-center py-8">
            <div className="text-gray-400 dark:text-gray-500 text-4xl mb-4">📋</div>
            <p className="text-gray-500 dark:text-gray-400">{emptyMessage}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResponsiveTable; 