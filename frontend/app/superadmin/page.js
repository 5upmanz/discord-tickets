'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import Link from 'next/link';
import {
  BuildingOfficeIcon,
  KeyIcon,
  ChartBarIcon,
  ServerIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon
} from '@heroicons/react/24/outline';

export default function SuperadminDashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [stats, setStats] = useState({
    totalWorkspaces: 0,
    activeWorkspaces: 0,
    suspendedWorkspaces: 0,
    totalKeys: 0,
    unusedKeys: 0,
    activeKeys: 0,
    totalBots: 0,
    runningBots: 0
  });
  const [recentWorkspaces, setRecentWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is superadmin
    if (status === 'authenticated') {
      // TODO: Check globalRole from session
      // For now, allow access
      fetchDashboardData();
    } else if (status === 'unauthenticated') {
      router.push('/');
    }
  }, [status]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch workspaces
      const workspacesRes = await axios.get(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/workspaces`
      );
      const workspaces = workspacesRes.data.workspaces || [];

      // Fetch product keys
      const keysRes = await axios.get(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/product-keys`
      );
      const keys = keysRes.data.keys || [];

      // Calculate stats
      const activeWorkspaces = workspaces.filter(w => w.isActive && !w.isSuspended).length;
      const suspendedWorkspaces = workspaces.filter(w => w.isSuspended).length;
      const unusedKeys = keys.filter(k => k.status === 'unused').length;
      const activeKeys = keys.filter(k => k.status === 'active').length;
      const runningBots = workspaces.filter(w => w.botStatus === 'running').length;

      setStats({
        totalWorkspaces: workspaces.length,
        activeWorkspaces,
        suspendedWorkspaces,
        totalKeys: keys.length,
        unusedKeys,
        activeKeys,
        totalBots: workspaces.length,
        runningBots
      });

      // Get recent workspaces (last 5)
      setRecentWorkspaces(workspaces.slice(0, 5));

      setLoading(false);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setLoading(false);
    }
  };

  const getWorkspaceStatusColor = (workspace) => {
    if (workspace.isSuspended) return 'text-red-500';
    if (!workspace.isActive) return 'text-gray-500';
    return 'text-green-500';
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
          <h1 className="text-4xl font-bold text-white mb-2">Superadmin Dashboard</h1>
          <p className="text-discord-gray">System overview and management</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Total Workspaces */}
          <div className="bg-discord-dark rounded-lg p-6 border-l-4 border-blue-500">
            <div className="flex items-center justify-between mb-4">
              <BuildingOfficeIcon className="w-8 h-8 text-blue-500" />
              <span className="text-3xl font-bold text-white">{stats.totalWorkspaces}</span>
            </div>
            <div className="text-discord-gray text-sm mb-2">Total Workspaces</div>
            <div className="flex gap-4 text-xs">
              <span className="text-green-500">Active: {stats.activeWorkspaces}</span>
              <span className="text-red-500">Suspended: {stats.suspendedWorkspaces}</span>
            </div>
          </div>

          {/* Product Keys */}
          <div className="bg-discord-dark rounded-lg p-6 border-l-4 border-purple-500">
            <div className="flex items-center justify-between mb-4">
              <KeyIcon className="w-8 h-8 text-purple-500" />
              <span className="text-3xl font-bold text-white">{stats.totalKeys}</span>
            </div>
            <div className="text-discord-gray text-sm mb-2">Product Keys</div>
            <div className="flex gap-4 text-xs">
              <span className="text-yellow-500">Unused: {stats.unusedKeys}</span>
              <span className="text-green-500">Active: {stats.activeKeys}</span>
            </div>
          </div>

          {/* Bots Status */}
          <div className="bg-discord-dark rounded-lg p-6 border-l-4 border-green-500">
            <div className="flex items-center justify-between mb-4">
              <ServerIcon className="w-8 h-8 text-green-500" />
              <span className="text-3xl font-bold text-white">{stats.runningBots}/{stats.totalBots}</span>
            </div>
            <div className="text-discord-gray text-sm mb-2">Running Bots</div>
            <div className="text-xs text-discord-gray">
              {((stats.runningBots / stats.totalBots) * 100 || 0).toFixed(0)}% operational
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-discord-dark rounded-lg p-6 border-l-4 border-yellow-500">
            <ChartBarIcon className="w-8 h-8 text-yellow-500 mb-4" />
            <div className="text-discord-gray text-sm mb-4">Quick Actions</div>
            <div className="space-y-2">
              <Link
                href="/superadmin/product-keys"
                className="block text-xs text-blue-400 hover:text-blue-300"
              >
                → Generate Keys
              </Link>
              <Link
                href="/superadmin/workspaces"
                className="block text-xs text-blue-400 hover:text-blue-300"
              >
                → Manage Workspaces
              </Link>
            </div>
          </div>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex gap-4 mb-8">
          <Link
            href="/superadmin/workspaces"
            className="bg-discord-blurple hover:bg-blue-600 text-white font-medium px-6 py-3 rounded-lg transition-colors inline-flex items-center gap-2"
          >
            <BuildingOfficeIcon className="w-5 h-5" />
            Manage Workspaces
          </Link>
          <Link
            href="/superadmin/product-keys"
            className="bg-purple-600 hover:bg-purple-700 text-white font-medium px-6 py-3 rounded-lg transition-colors inline-flex items-center gap-2"
          >
            <KeyIcon className="w-5 h-5" />
            Product Keys
          </Link>
        </div>

        {/* Recent Workspaces */}
        <div className="bg-discord-dark rounded-lg p-6">
          <h2 className="text-2xl font-bold text-white mb-4">Recent Workspaces</h2>
          {recentWorkspaces.length === 0 ? (
            <p className="text-discord-gray text-center py-8">No workspaces yet</p>
          ) : (
            <div className="space-y-4">
              {recentWorkspaces.map((workspace) => (
                <div
                  key={workspace.workspaceId}
                  className="bg-gray-800 rounded-lg p-4 hover:bg-gray-700 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-white font-semibold">{workspace.workspaceName}</h3>
                        <span className="text-xs font-mono text-discord-gray">
                          @{workspace.workspaceSlug}
                        </span>
                        <span className={`text-xs font-medium px-2 py-1 rounded ${
                          workspace.subscription.plan === 'enterprise' ? 'bg-purple-600' :
                          workspace.subscription.plan === 'pro' ? 'bg-blue-600' :
                          'bg-gray-600'
                        } text-white`}>
                          {workspace.subscription.plan.toUpperCase()}
                        </span>
                      </div>
                      <div className="flex gap-4 text-sm text-discord-gray">
                        <span>Owner: {workspace.ownerName}</span>
                        <span>•</span>
                        <span>Created: {new Date(workspace.createdAt).toLocaleDateString()}</span>
                        <span>•</span>
                        <span>Expires: {new Date(workspace.subscription.expiresAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      {/* Workspace Status */}
                      <div className="text-right">
                        <div className={`text-sm font-medium ${getWorkspaceStatusColor(workspace)}`}>
                          {workspace.isSuspended ? 'Suspended' :
                           workspace.isActive ? 'Active' : 'Inactive'}
                        </div>
                      </div>
                      {/* Bot Status */}
                      <div className="flex items-center gap-2">
                        {getBotStatusIcon(workspace.botStatus)}
                        <span className="text-xs text-discord-gray capitalize">
                          {workspace.botStatus.replace('_', ' ')}
                        </span>
                      </div>
                      {/* Actions */}
                      <Link
                        href={`/superadmin/workspaces/${workspace.workspaceId}`}
                        className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded transition-colors"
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
    </div>
  );
}
