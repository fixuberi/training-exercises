'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  SORT_COLUMNS,
  type ServiceRequestRow,
  type SortColumn,
  type SortOrder,
} from '@/lib/service-request-sort';
import { getCategoryIcon, getPriorityColor, getStatusColor } from '@/lib/utils';
import type { ApiResponse } from '@/types';
import SortableHeader from './_components/SortableHeader';

const COLUMN_LABELS: Record<SortColumn, string> = {
  id: 'ID',
  title: 'Request',
  category: 'Category',
  priority: 'Priority',
  status: 'Status',
  location: 'Location',
};

export default function ServiceRequestsPage() {
  // A new object refetches, even with the same column and order (Retry)
  const [sort, setSort] = useState<{ sortBy: SortColumn; sortOrder: SortOrder }>({
    sortBy: 'priority',
    sortOrder: 'asc',
  });
  const [rows, setRows] = useState<ServiceRequestRow[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function load() {
      try {
        const response = await fetch(`/api/service-requests?${new URLSearchParams(sort)}`, {
          signal,
        });
        const body: ApiResponse<ServiceRequestRow[]> = await response.json();
        if (signal.aborted) return;
        if (!body.success || !body.data) throw new Error(body.error);
        setRows(body.data);
        setFailed(false);
      } catch {
        if (signal.aborted) return;
        // The old rows are not in the order the header now shows
        setRows(null);
        setFailed(true);
      }
    }

    load();
    return () => controller.abort();
  }, [sort]);

  const requestSort = (sortBy: SortColumn, sortOrder: SortOrder) => {
    setFailed(false);
    setSort({ sortBy, sortOrder });
  };

  const handleSort = (column: SortColumn) => {
    const flip = column === sort.sortBy && sort.sortOrder === 'asc';
    requestSort(column, flip ? 'desc' : 'asc');
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-900">🔧 Service Requests</h1>
        {rows && <span className="text-sm text-slate-500">{rows.length} total</span>}
      </div>

      <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              {SORT_COLUMNS.map((column) => (
                <SortableHeader
                  key={column}
                  label={COLUMN_LABELS[column]}
                  order={column === sort.sortBy ? sort.sortOrder : null}
                  onSort={() => handleSort(column)}
                />
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {!rows?.length && (
              <tr>
                <td colSpan={SORT_COLUMNS.length} className="px-4 py-8 text-center text-sm text-slate-500">
                  {failed ? (
                    <div role="alert">
                      <p className="text-red-600">Could not load service requests.</p>
                      <button
                        type="button"
                        onClick={() => requestSort(sort.sortBy, sort.sortOrder)}
                        className="mt-2 text-blue-600 hover:underline"
                      >
                        Retry
                      </button>
                    </div>
                  ) : rows ? (
                    'No service requests'
                  ) : (
                    'Loading service requests...'
                  )}
                </td>
              </tr>
            )}
            {rows?.map((req) => (
              <tr key={req.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <Link href={`/service-requests/${req.id}`} className="text-blue-600 hover:underline text-sm font-mono">
                    {req.id}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <Link href={`/service-requests/${req.id}`} className="text-sm font-medium text-slate-900 hover:text-blue-600">
                    {req.title}
                  </Link>
                </td>
                <td className="px-4 py-3 text-sm text-slate-900">
                  {getCategoryIcon(req.category)} {req.category}
                </td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getPriorityColor(req.priority)}`}>
                    {req.priority}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getStatusColor(req.status)}`}>
                    {req.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-slate-900">{req.location}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
