'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import Link from 'next/link';
import {
  BuildingOfficeIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  ServerIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';

export default function WorkspacesManagement() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [workspaces, setWorkspaces] = useState([]);
  const [filteredWorkspaces, setFilteredWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    status: 'all', // all, active, suspended
    plan: 'all', // all, free, pro, enterprise
    botStatus: 'all' // all, running, stopped, not_configured, error
  });

  useEffect(() => {
    if (status === 'authenticated') {
      fetchWorkspaces();
    } else if (status === 'unauthenticated') {
      router.push('/');
    }
  }, [status]);

  useEffect(() => {
    applyFilters();
  }, [workspaces, searchTerm, filters]);

  const fetchWorkspaces = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/workspaces`
      );
      setWorkspaces(response.data.workspaces || []);
    } catch (error) {
      console.error('Error fetching workspaces:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...workspaces];

    // Search filter
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(w =>
        w.workspaceName.toLowerCase().includes(search) ||
        w.workspaceSlug.toLowerCase().includes(search) ||
        w.workspaceId.toLowerCase().includes(search) ||
        w.ownerName.toLowerCase().includes(search)
      );
    }

    // Status filter
    if (filters.status !== 'all') {
      if (filters.status === 'active') {
        filtered = filtered.filter(w => w.isActive && !w.isSuspended);
      } else if (filters.status === 'suspended') {
        filtered = filtered.filter(w => w.isSuspended);
      }
    }

    // Plan filter
    if (filters.plan !== 'all') {
      filtered = filtered.filter(w => w.subscription.plan === filters.plan);
    }

    // Bot status filter
    if (filters.botStatus !== 'all') {
      filtered = filtered.filter(w => w.botStatus === filters.botStatus);
    }

    setFilteredWorkspaces(filtered);
  };

  const getStatusColor = (workspace) => {
    if (workspace.isSuspended) return 'text-red-500';
    if (!workspace.isActive) return 'text-gray-500';
    return 'text-green-500';
  };

  const getStatusBadge = (workspace) => {
    if (workspace.isSuspended) {
      return <span className="px-2 py-1 rounded text-xs bg-red-600 text-white">Suspended</span>;
    }
    if (!workspace.isActive) {
      return <span className="px-2 py-1 rounded text-xs bg-gray-600 text-white">Inactive</span>;
    }
    return <span className="px-2 py-1 rounded text-xs bg-green-600 text-white">Active</span>;
  };

  const getBotStatusIcon = (status) => {
    switch (status) {
      case 'running':
        return <CheckCircleIcon className="w-5 h-5 text-green-500" />;
      case 'stopped':
        return <XCircleIcon className="w-5 h-5 text-gray-500" />;
      case 'error':
        return <XCircleIcon className="w-5 h-5 text-red-500" />;
      case 'not_configured':
        return <ClockIcon className="w-5 h-5 text-yellow-500" />;
      default:
        return <ClockIcon className="w-5 h-5 text-gray-500" />;
    }
  };

  const getPlanBadge = (plan) => {
    const colors = {
      free: 'bg-gray-600',
      pro: 'bg-blue-600',
      enterprise: 'bg-purple-600'
    };
    return (
      <span className={`px-2 py-1 rounded text-xs ${colors[plan] || 'bg-gray-600'} text-white uppercase`}>
        {plan}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-discord-darker flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-discord-darker p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">Workspaces Management</h1>
              <p className="text-discord-gray">Manage all customer workspaces</p>
            </div>
            <Link
              href="/superadmin"
              className="bg-gray-700 hover:bg-gray-600 text-white px-6 py-3 rounded-lg transition-colors"
            >
              Back to Dashboard
            </Link>
          </div>

          {/* Stats Summary */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
            <div className="bg-discord-dark rounded-lg p-4">
              <div className="text-discord-gray text-sm">Total Workspaces</div>
              <div className="text-white text-2xl font-bold">{workspaces.length}</div>
            </div>
            <div className="bg-discord-dark rounded-lg p-4">
              <div className="text-discord-gray text-sm">Active</div>
              <div className="text-green-500 text-2xl font-bold">
                {workspaces.filter(w => w.isActive && !w.isSuspended).length}
              </div>
            </div>
            <div className="bg-discord-dark rounded-lg p-4">
              <div className="text-discord-gray text-sm">Suspended</div>
              <div className="text-red-500 text-2xl font-bold">
                {workspaces.filter(w => w.isSuspended).length}
              </div>
            </div>
            <div className="bg-discord-dark rounded-lg p-4">
              <div className="text-discord-gray text-sm">Running Bots</div>
              <div className="text-blue-500 text-2xl font-bold">
                {workspaces.filter(w => w.botStatus === 'running').length}
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-discord-dark rounded-lg p-6 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <MagnifyingGlassIcon className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-discord-gray" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by name, slug, ID, or owner..."
                  className="w-full bg-gray-700 text-white pl-10 pr-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
                />
              </div>
            </div>

            {/* Filters */}
            <div className="flex gap-2">
              <select
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                className="bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </select>

              <select
                value={filters.plan}
                onChange={(e) => setFilters({ ...filters, plan: e.target.value })}
                className="bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
              >
                <option value="all">All Plans</option>
                <option value="free">Free</option>
                <option value="pro">Pro</option>
                <option value="enterprise">Enterprise</option>
              </select>

              <select
                value={filters.botStatus}
                onChange={(e) => setFilters({ ...filters, botStatus: e.target.value })}
                className="bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
              >
                <option value="all">All Bot Status</option>
                <option value="running">Running</option>
                <option value="stopped">Stopped</option>
                <option value="not_configured">Not Configured</option>
                <option value="error">Error</option>
              </select>

              <button
                onClick={fetchWorkspaces}
                className="bg-discord-blurple hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
              >
                <ArrowPathIcon className="w-5 h-5" />
                Refresh
              </button>
            </div>
          </div>

          <div className="mt-3 text-sm text-discord-gray">
            Showing {filteredWorkspaces.length} of {workspaces.length} workspaces
          </div>
        </div>

        {/* Workspaces List */}
        {filteredWorkspaces.length === 0 ? (
          <div className="bg-discord-dark rounded-lg p-12 text-center">
            <BuildingOfficeIcon className="w-16 h-16 text-discord-gray mx-auto mb-4" />
            <p className="text-discord-gray text-lg">No workspaces found</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredWorkspaces.map((workspace) => (
              <div
                key={workspace.workspaceId}
                className="bg-discord-dark rounded-lg p-6 hover:bg-gray-800 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <BuildingOfficeIcon className="w-6 h-6 text-discord-blurple" />
                      <h3 className="text-xl font-bold text-white">{workspace.workspaceName}</h3>
                      {getStatusBadge(workspace)}
                      {getPlanBadge(workspace.subscription.plan)}
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-3">
                      <div>
                        <span className="text-discord-gray">Workspace ID:</span>
                        <div className="text-white font-mono text-xs">{workspace.workspaceId}</div>
                      </div>
                      <div>
                        <span className="text-discord-gray">Slug:</span>
                        <div className="text-white font-mono">@{workspace.workspaceSlug}</div>
                      </div>
                      <div>
                        <span className="text-discord-gray">Owner:</span>
                        <div className="text-white">{workspace.ownerName}</div>
                      </div>
                      <div>
                        <span className="text-discord-gray">Created:</span>
                        <div className="text-white">
                          {new Date(workspace.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-discord-gray">Subscription Expires:</span>
                        <div className="text-white">
                          {new Date(workspace.subscription.expiresAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div>
                        <span className="text-discord-gray">Max Users:</span>
                        <div className="text-white">{workspace.subscription.maxUsers}</div>
                      </div>
                      <div>
                        <span className="text-discord-gray">Total Users:</span>
                        <div className="text-white">{workspace.stats.totalUsers || 0}</div>
                      </div>
                      <div>
                        <span className="text-discord-gray">Total Tickets:</span>
                        <div className="text-white">{workspace.stats.totalTickets || 0}</div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-3 ml-6">
                    {/* Bot Status */}
                    <div className="flex items-center gap-2 bg-gray-700 px-3 py-2 rounded">
                      {getBotStatusIcon(workspace.botStatus)}
                      <span className="text-xs text-white capitalize">
                        {workspace.botStatus.replace('_', ' ')}
                      </span>
                    </div>

                    {/* Manage Button */}
                    <Link
                      href={`/superadmin/workspaces/${workspace.workspaceId}`}
                      className="bg-discord-blurple hover:bg-blue-600 text-white px-6 py-2 rounded transition-colors text-sm font-medium"
                    >
                      Manage
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
