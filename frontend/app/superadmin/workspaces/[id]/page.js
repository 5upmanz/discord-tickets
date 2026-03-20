'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import axios from 'axios';
import Link from 'next/link';
import {
  BuildingOfficeIcon,
  KeyIcon,
  UserGroupIcon,
  TicketIcon,
  ServerIcon,
  PlayIcon,
  StopIcon,
  PauseIcon,
  TrashIcon,
  CheckCircleIcon,
  XCircleIcon,
  ExclamationCircleIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';

export default function WorkspaceDetail() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const params = useParams();
  const workspaceId = params.id;

  const [workspace, setWorkspace] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    if (status === 'authenticated') {
      fetchWorkspaceData();
    } else if (status === 'unauthenticated') {
      router.push('/');
    }
  }, [status, workspaceId]);

  const fetchWorkspaceData = async () => {
    try {
      setLoading(true);

      // Fetch workspace details
      const workspaceRes = await axios.get(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/workspaces/${workspaceId}`
      );
      setWorkspace(workspaceRes.data.workspace);

      // Fetch workspace stats
      const statsRes = await axios.get(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/workspaces/${workspaceId}/stats`
      );
      setStats(statsRes.data.stats);
    } catch (error) {
      console.error('Error fetching workspace:', error);
      setMessage({ type: 'error', text: 'Failed to load workspace data' });
    } finally {
      setLoading(false);
    }
  };

  const handleSuspend = async () => {
    if (!confirm('Are you sure you want to suspend this workspace? Users will not be able to access it.')) {
      return;
    }

    try {
      setActionLoading(true);
      await axios.post(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/workspaces/${workspaceId}/suspend`
      );
      setMessage({ type: 'success', text: 'Workspace suspended successfully' });
      fetchWorkspaceData();
    } catch (error) {
      console.error('Error suspending workspace:', error);
      setMessage({ type: 'error', text: 'Failed to suspend workspace' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnsuspend = async () => {
    try {
      setActionLoading(true);
      await axios.post(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/workspaces/${workspaceId}/unsuspend`
      );
      setMessage({ type: 'success', text: 'Workspace unsuspended successfully' });
      fetchWorkspaceData();
    } catch (error) {
      console.error('Error unsuspending workspace:', error);
      setMessage({ type: 'error', text: 'Failed to unsuspend workspace' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleStartBot = async () => {
    try {
      setActionLoading(true);
      await axios.post(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/workspaces/${workspaceId}/bot/start`
      );
      setMessage({ type: 'success', text: 'Bot start initiated' });
      setTimeout(fetchWorkspaceData, 2000);
    } catch (error) {
      console.error('Error starting bot:', error);
      setMessage({ type: 'error', text: error.response?.data?.error || 'Failed to start bot' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleStopBot = async () => {
    if (!confirm('Are you sure you want to stop the bot?')) {
      return;
    }

    try {
      setActionLoading(true);
      await axios.post(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/workspaces/${workspaceId}/bot/stop`
      );
      setMessage({ type: 'success', text: 'Bot stopped successfully' });
      fetchWorkspaceData();
    } catch (error) {
      console.error('Error stopping bot:', error);
      setMessage({ type: 'error', text: 'Failed to stop bot' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      setActionLoading(true);
      await axios.delete(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/workspaces/${workspaceId}`
      );
      setMessage({ type: 'success', text: 'Workspace deleted successfully' });
      setTimeout(() => router.push('/superadmin/workspaces'), 2000);
    } catch (error) {
      console.error('Error deleting workspace:', error);
      setMessage({ type: 'error', text: 'Failed to delete workspace' });
      setShowDeleteConfirm(false);
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (workspace) => {
    if (workspace.isSuspended) {
      return (
        <span className="px-3 py-1 rounded text-sm bg-red-600 text-white flex items-center gap-2">
          <XCircleIcon className="w-4 h-4" /> Suspended
        </span>
      );
    }
    if (!workspace.isActive) {
      return (
        <span className="px-3 py-1 rounded text-sm bg-gray-600 text-white flex items-center gap-2">
          <XCircleIcon className="w-4 h-4" /> Inactive
        </span>
      );
    }
    return (
      <span className="px-3 py-1 rounded text-sm bg-green-600 text-white flex items-center gap-2">
        <CheckCircleIcon className="w-4 h-4" /> Active
      </span>
    );
  };

  const getBotStatusBadge = (botStatus) => {
    const configs = {
      running: { color: 'bg-green-600', icon: CheckCircleIcon, text: 'Running' },
      stopped: { color: 'bg-gray-600', icon: StopIcon, text: 'Stopped' },
      error: { color: 'bg-red-600', icon: XCircleIcon, text: 'Error' },
      not_configured: { color: 'bg-yellow-600', icon: ExclamationCircleIcon, text: 'Not Configured' },
      starting: { color: 'bg-blue-600', icon: ArrowPathIcon, text: 'Starting...' }
    };

    const config = configs[botStatus] || configs.stopped;
    const Icon = config.icon;

    return (
      <span className={`px-3 py-1 rounded text-sm ${config.color} text-white flex items-center gap-2`}>
        <Icon className="w-4 h-4" /> {config.text}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-discord-darker flex items-center justify-center">
        <div className="text-white text-xl">Loading workspace...</div>
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="min-h-screen bg-discord-darker flex items-center justify-center">
        <div className="text-center">
          <ExclamationCircleIcon className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <p className="text-white text-xl mb-4">Workspace not found</p>
          <Link
            href="/superadmin/workspaces"
            className="text-discord-blurple hover:text-blue-400"
          >
            Back to Workspaces
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-discord-darker p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Link
            href="/superadmin/workspaces"
            className="text-discord-blurple hover:text-blue-400 mb-4 inline-block"
          >
            ← Back to Workspaces
          </Link>

          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <BuildingOfficeIcon className="w-10 h-10 text-discord-blurple" />
                <h1 className="text-4xl font-bold text-white">{workspace.workspaceName}</h1>
              </div>
              <p className="text-discord-gray">@{workspace.workspaceSlug}</p>
            </div>
            <div className="flex gap-3">
              {getStatusBadge(workspace)}
              {getBotStatusBadge(workspace.botStatus)}
            </div>
          </div>
        </div>

        {/* Message */}
        {message && (
          <div className={`mb-6 rounded-lg p-4 flex items-center gap-3 ${
            message.type === 'success' ? 'bg-green-600/20 border border-green-600' :
            'bg-red-600/20 border border-red-600'
          }`}>
            {message.type === 'success' ? (
              <CheckCircleIcon className="w-6 h-6 text-green-500" />
            ) : (
              <ExclamationCircleIcon className="w-6 h-6 text-red-500" />
            )}
            <p className="text-white">{message.text}</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="bg-discord-dark rounded-lg p-6 mb-6">
          <h2 className="text-xl font-bold text-white mb-4">Actions</h2>
          <div className="flex flex-wrap gap-3">
            {/* Bot Controls */}
            {workspace.botStatus === 'running' ? (
              <button
                onClick={handleStopBot}
                disabled={actionLoading}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                <StopIcon className="w-5 h-5" />
                Stop Bot
              </button>
            ) : (
              <button
                onClick={handleStartBot}
                disabled={actionLoading || workspace.botStatus === 'not_configured'}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                <PlayIcon className="w-5 h-5" />
                Start Bot
              </button>
            )}

            {/* Suspend/Unsuspend */}
            {workspace.isSuspended ? (
              <button
                onClick={handleUnsuspend}
                disabled={actionLoading}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                <CheckCircleIcon className="w-5 h-5" />
                Unsuspend Workspace
              </button>
            ) : (
              <button
                onClick={handleSuspend}
                disabled={actionLoading}
                className="bg-yellow-600 hover:bg-yellow-700 text-white px-4 py-2 rounded transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                <PauseIcon className="w-5 h-5" />
                Suspend Workspace
              </button>
            )}

            {/* Delete */}
            <button
              onClick={() => setShowDeleteConfirm(true)}
              disabled={actionLoading}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded transition-colors disabled:opacity-50 flex items-center gap-2 ml-auto"
            >
              <TrashIcon className="w-5 h-5" />
              Delete Workspace
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Workspace Information */}
          <div className="bg-discord-dark rounded-lg p-6">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <BuildingOfficeIcon className="w-6 h-6" />
              Workspace Information
            </h2>
            <div className="space-y-3 text-sm">
              <div>
                <span className="text-discord-gray">Workspace ID:</span>
                <div className="text-white font-mono">{workspace.workspaceId}</div>
              </div>
              <div>
                <span className="text-discord-gray">Owner:</span>
                <div className="text-white">{workspace.ownerName} ({workspace.ownerId})</div>
              </div>
              <div>
                <span className="text-discord-gray">Product Key:</span>
                <div className="text-white font-mono">{workspace.productKey}</div>
              </div>
              <div>
                <span className="text-discord-gray">Created At:</span>
                <div className="text-white">
                  {new Date(workspace.createdAt).toLocaleString()}
                </div>
              </div>
              <div>
                <span className="text-discord-gray">Activated At:</span>
                <div className="text-white">
                  {workspace.activatedAt ? new Date(workspace.activatedAt).toLocaleString() : 'N/A'}
                </div>
              </div>
            </div>
          </div>

          {/* Subscription Details */}
          <div className="bg-discord-dark rounded-lg p-6">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <KeyIcon className="w-6 h-6" />
              Subscription
            </h2>
            <div className="space-y-3 text-sm">
              <div>
                <span className="text-discord-gray">Plan:</span>
                <div className="mt-1">
                  <span className={`px-3 py-1 rounded text-sm uppercase ${
                    workspace.subscription.plan === 'enterprise' ? 'bg-purple-600' :
                    workspace.subscription.plan === 'pro' ? 'bg-blue-600' :
                    'bg-gray-600'
                  } text-white`}>
                    {workspace.subscription.plan}
                  </span>
                </div>
              </div>
              <div>
                <span className="text-discord-gray">Status:</span>
                <div className="text-white capitalize">{workspace.subscription.status}</div>
              </div>
              <div>
                <span className="text-discord-gray">Max Users:</span>
                <div className="text-white">{workspace.subscription.maxUsers}</div>
              </div>
              <div>
                <span className="text-discord-gray">Max Tickets/Month:</span>
                <div className="text-white">{workspace.subscription.maxTicketsPerMonth}</div>
              </div>
              <div>
                <span className="text-discord-gray">Start Date:</span>
                <div className="text-white">
                  {new Date(workspace.subscription.startDate).toLocaleDateString()}
                </div>
              </div>
              <div>
                <span className="text-discord-gray">Expires At:</span>
                <div className="text-white">
                  {new Date(workspace.subscription.expiresAt).toLocaleDateString()}
                </div>
              </div>
            </div>
          </div>

          {/* Bot Configuration */}
          <div className="bg-discord-dark rounded-lg p-6">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <ServerIcon className="w-6 h-6" />
              Bot Configuration
            </h2>
            <div className="space-y-3 text-sm">
              <div>
                <span className="text-discord-gray">Status:</span>
                <div className="text-white capitalize">{workspace.botStatus.replace('_', ' ')}</div>
              </div>
              <div>
                <span className="text-discord-gray">Discord Bot Token:</span>
                <div className="text-white font-mono">
                  {workspace.botConfig?.discordBotToken ? '••••••••••••••••' : 'Not configured'}
                </div>
              </div>
              <div>
                <span className="text-discord-gray">Discord Client ID:</span>
                <div className="text-white font-mono">
                  {workspace.botConfig?.discordClientId || 'Not configured'}
                </div>
              </div>
              <div>
                <span className="text-discord-gray">Discord Guild ID:</span>
                <div className="text-white font-mono">
                  {workspace.botConfig?.discordGuildId || 'Not configured'}
                </div>
              </div>
              <div>
                <span className="text-discord-gray">Setup Channel ID:</span>
                <div className="text-white font-mono">
                  {workspace.botConfig?.setupChannelId || 'Not configured'}
                </div>
              </div>
            </div>
          </div>

          {/* Statistics */}
          <div className="bg-discord-dark rounded-lg p-6">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <TicketIcon className="w-6 h-6" />
              Statistics
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-700 rounded p-3">
                <div className="text-discord-gray text-xs mb-1">Total Users</div>
                <div className="text-white text-2xl font-bold">{workspace.stats.totalUsers || 0}</div>
              </div>
              <div className="bg-gray-700 rounded p-3">
                <div className="text-discord-gray text-xs mb-1">Total Tickets</div>
                <div className="text-white text-2xl font-bold">{workspace.stats.totalTickets || 0}</div>
              </div>
              <div className="bg-gray-700 rounded p-3">
                <div className="text-discord-gray text-xs mb-1">This Month</div>
                <div className="text-white text-2xl font-bold">{workspace.stats.ticketsThisMonth || 0}</div>
              </div>
              <div className="bg-gray-700 rounded p-3">
                <div className="text-discord-gray text-xs mb-1">Active Tickets</div>
                <div className="text-white text-2xl font-bold">{stats?.activeTickets || 0}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
            <div className="bg-discord-dark rounded-lg p-8 max-w-md">
              <div className="text-center mb-6">
                <TrashIcon className="w-16 h-16 text-red-500 mx-auto mb-4" />
                <h3 className="text-2xl font-bold text-white mb-2">Delete Workspace?</h3>
                <p className="text-discord-gray">
                  This will permanently delete <strong className="text-white">{workspace.workspaceName}</strong> and all associated data including tickets, messages, and users.
                </p>
                <p className="text-red-500 mt-4 font-bold">This action cannot be undone!</p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={actionLoading}
                  className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-3 rounded transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  disabled={actionLoading}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded transition-colors disabled:opacity-50 font-bold"
                >
                  {actionLoading ? 'Deleting...' : 'Delete Forever'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
