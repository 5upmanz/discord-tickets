'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import Link from 'next/link';
import {
  KeyIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  XCircleIcon,
  CheckCircleIcon,
  ClockIcon,
  ArrowPathIcon,
  TrashIcon,
  DocumentDuplicateIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';

export default function ProductKeysManagement() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [keys, setKeys] = useState([]);
  const [filteredKeys, setFilteredKeys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    status: 'all', // all, unused, active, revoked, expired
    plan: 'all' // all, trial, pro, enterprise
  });
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [message, setMessage] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null); // { type: 'revoke'|'delete', key: {...} }

  useEffect(() => {
    if (status === 'authenticated') {
      fetchKeys();
    } else if (status === 'unauthenticated') {
      router.push('/');
    }
  }, [status]);

  useEffect(() => {
    applyFilters();
  }, [keys, searchTerm, filters]);

  const fetchKeys = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/product-keys`
      );
      setKeys(response.data.keys || []);
    } catch (error) {
      console.error('Error fetching keys:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...keys];

    // Search filter
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(k =>
        k.key.toLowerCase().includes(search) ||
        k.activatedBy?.toLowerCase().includes(search) ||
        k.generatedBy?.toLowerCase().includes(search)
      );
    }

    // Status filter
    if (filters.status !== 'all') {
      filtered = filtered.filter(k => k.status === filters.status);
    }

    // Plan filter
    if (filters.plan !== 'all') {
      filtered = filtered.filter(k => k.plan === filters.plan);
    }

    setFilteredKeys(filtered);
  };

  const getStatusBadge = (key) => {
    const now = new Date();
    const validUntil = new Date(key.validUntil);

    if (key.isRevoked) {
      return <span className="px-2 py-1 rounded text-xs bg-red-600 text-white">Revoked</span>;
    }
    if (key.isUsed) {
      if (validUntil < now) {
        return <span className="px-2 py-1 rounded text-xs bg-gray-600 text-white">Expired</span>;
      }
      return <span className="px-2 py-1 rounded text-xs bg-green-600 text-white">Active</span>;
    }
    if (validUntil < now) {
      return <span className="px-2 py-1 rounded text-xs bg-gray-600 text-white">Expired</span>;
    }
    return <span className="px-2 py-1 rounded text-xs bg-blue-600 text-white">Unused</span>;
  };

  const getPlanBadge = (plan) => {
    const colors = {
      trial: 'bg-yellow-600',
      pro: 'bg-blue-600',
      enterprise: 'bg-purple-600'
    };
    return (
      <span className={`px-2 py-1 rounded text-xs ${colors[plan] || 'bg-gray-600'} text-white uppercase`}>
        {plan}
      </span>
    );
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setMessage({ type: 'success', text: 'Copied to clipboard!' });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleRevoke = async (key, deleteWorkspace = false) => {
    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/product-keys/${key.key}/revoke`,
        {
          reason: 'Revoked by superadmin',
          revokedBy: session?.user?.discordId || 'superadmin',
          deleteWorkspace
        }
      );

      let successMsg = 'ระงับ Product Key สำเร็จ';
      if (response.data.deletedWorkspace) {
        successMsg += ` และลบ Workspace "${response.data.deletedWorkspace.workspaceName}" แล้ว`;
      }
      if (response.data.clearedUsersCount > 0) {
        successMsg += ` (ยกเลิก ${response.data.clearedUsersCount} users)`;
      }

      setMessage({ type: 'success', text: successMsg });
      setConfirmModal(null);
      fetchKeys();
    } catch (error) {
      console.error('Error revoking key:', error);
      setMessage({ type: 'error', text: error.response?.data?.error || 'ไม่สามารถระงับ Key ได้' });
      setConfirmModal(null);
    }
  };

  const handleDelete = async (key) => {
    try {
      const response = await axios.delete(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/product-keys/${key.key}`
      );

      let successMsg = 'ลบ Product Key สำเร็จ';
      if (response.data.deletedWorkspace) {
        successMsg += ` และลบ Workspace "${response.data.deletedWorkspace.workspaceName}" แล้ว`;
      }
      if (response.data.clearedUsersCount > 0) {
        successMsg += ` (ยกเลิก ${response.data.clearedUsersCount} users)`;
      }

      setMessage({ type: 'success', text: successMsg });
      setConfirmModal(null);
      fetchKeys();
    } catch (error) {
      console.error('Error deleting key:', error);
      setMessage({ type: 'error', text: error.response?.data?.error || 'ไม่สามารถลบ Key ได้' });
      setConfirmModal(null);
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
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">Product Keys Management</h1>
              <p className="text-discord-gray">Generate and manage product keys</p>
            </div>
            <div className="flex gap-3">
              <Link
                href="/superadmin"
                className="bg-gray-700 hover:bg-gray-600 text-white px-6 py-3 rounded-lg transition-colors"
              >
                Back to Dashboard
              </Link>
              <button
                onClick={() => setShowBulkModal(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition-colors flex items-center gap-2"
              >
                <DocumentDuplicateIcon className="w-5 h-5" />
                Bulk Generate
              </button>
              <button
                onClick={() => setShowGenerateModal(true)}
                className="bg-discord-blurple hover:bg-blue-600 text-white px-6 py-3 rounded-lg transition-colors flex items-center gap-2"
              >
                <PlusIcon className="w-5 h-5" />
                Generate Key
              </button>
            </div>
          </div>

          {/* Stats Summary */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mt-6">
            <div className="bg-discord-dark rounded-lg p-4">
              <div className="text-discord-gray text-sm">Total Keys</div>
              <div className="text-white text-2xl font-bold">{keys.length}</div>
            </div>
            <div className="bg-discord-dark rounded-lg p-4">
              <div className="text-discord-gray text-sm">Unused</div>
              <div className="text-blue-500 text-2xl font-bold">
                {keys.filter(k => !k.isUsed && !k.isRevoked && new Date(k.validUntil) >= new Date()).length}
              </div>
            </div>
            <div className="bg-discord-dark rounded-lg p-4">
              <div className="text-discord-gray text-sm">Active</div>
              <div className="text-green-500 text-2xl font-bold">
                {keys.filter(k => k.isUsed && !k.isRevoked && new Date(k.validUntil) >= new Date()).length}
              </div>
            </div>
            <div className="bg-discord-dark rounded-lg p-4">
              <div className="text-discord-gray text-sm">Expired</div>
              <div className="text-gray-500 text-2xl font-bold">
                {keys.filter(k => new Date(k.validUntil) < new Date()).length}
              </div>
            </div>
            <div className="bg-discord-dark rounded-lg p-4">
              <div className="text-discord-gray text-sm">Revoked</div>
              <div className="text-red-500 text-2xl font-bold">
                {keys.filter(k => k.isRevoked).length}
              </div>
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
              <XCircleIcon className="w-6 h-6 text-red-500" />
            )}
            <p className="text-white">{message.text}</p>
          </div>
        )}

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
                  placeholder="Search by key, activated by, or generated by..."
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
                <option value="unused">Unused</option>
                <option value="active">Active</option>
                <option value="expired">Expired</option>
                <option value="revoked">Revoked</option>
              </select>

              <select
                value={filters.plan}
                onChange={(e) => setFilters({ ...filters, plan: e.target.value })}
                className="bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
              >
                <option value="all">All Plans</option>
                <option value="trial">Trial</option>
                <option value="pro">Pro</option>
                <option value="enterprise">Enterprise</option>
              </select>

              <button
                onClick={fetchKeys}
                className="bg-discord-blurple hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
              >
                <ArrowPathIcon className="w-5 h-5" />
                Refresh
              </button>
            </div>
          </div>

          <div className="mt-3 text-sm text-discord-gray">
            Showing {filteredKeys.length} of {keys.length} keys
          </div>
        </div>

        {/* Keys List */}
        {filteredKeys.length === 0 ? (
          <div className="bg-discord-dark rounded-lg p-12 text-center">
            <KeyIcon className="w-16 h-16 text-discord-gray mx-auto mb-4" />
            <p className="text-discord-gray text-lg">No product keys found</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredKeys.map((key) => (
              <div
                key={key.key}
                className="bg-discord-dark rounded-lg p-6 hover:bg-gray-800 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <button
                        onClick={() => copyToClipboard(key.key)}
                        className="flex items-center gap-2 hover:bg-gray-700 px-3 py-2 rounded transition-colors group"
                      >
                        <KeyIcon className="w-5 h-5 text-discord-blurple" />
                        <span className="text-xl font-mono text-white">{key.key}</span>
                        <DocumentDuplicateIcon className="w-4 h-4 text-discord-gray group-hover:text-white" />
                      </button>
                      {getStatusBadge(key)}
                      {getPlanBadge(key.plan)}
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-discord-gray">Max Users:</span>
                        <div className="text-white">{key.maxUsers}</div>
                      </div>
                      <div>
                        <span className="text-discord-gray">Max Tickets/Month:</span>
                        <div className="text-white">{key.maxTicketsPerMonth}</div>
                      </div>
                      <div>
                        <span className="text-discord-gray">Duration:</span>
                        <div className="text-white">{key.durationDays} days</div>
                      </div>
                      <div>
                        <span className="text-discord-gray">Valid Until:</span>
                        <div className="text-white">
                          {new Date(key.validUntil).toLocaleDateString()}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mt-3">
                      <div>
                        <span className="text-discord-gray">Generated By:</span>
                        <div className="text-white">{key.generatedBy || 'System'}</div>
                      </div>
                      <div>
                        <span className="text-discord-gray">Generated At:</span>
                        <div className="text-white">
                          {new Date(key.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      {key.isUsed && (
                        <>
                          <div>
                            <span className="text-discord-gray">Activated By:</span>
                            <div className="text-white">{key.activatedBy}</div>
                          </div>
                          <div>
                            <span className="text-discord-gray">Activated At:</span>
                            <div className="text-white">
                              {new Date(key.activatedAt).toLocaleDateString()}
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    {key.workspaceId && (
                      <div className="mt-3 text-sm">
                        <span className="text-discord-gray">Workspace:</span>
                        <Link
                          href={`/superadmin/workspaces/${key.workspaceId}`}
                          className="text-discord-blurple hover:text-blue-400 ml-2"
                        >
                          View Workspace →
                        </Link>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 ml-6">
                    {!key.isRevoked && !key.isUsed && (
                      <button
                        onClick={() => setConfirmModal({ type: 'revoke', key })}
                        className="bg-yellow-600 hover:bg-yellow-700 text-white px-4 py-2 rounded transition-colors text-sm flex items-center gap-2"
                      >
                        <XCircleIcon className="w-4 h-4" />
                        Revoke
                      </button>
                    )}
                    <button
                      onClick={() => setConfirmModal({ type: 'delete', key })}
                      className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded transition-colors text-sm flex items-center gap-2"
                    >
                      <TrashIcon className="w-4 h-4" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Generate Modal */}
      {showGenerateModal && (
        <GenerateKeyModal
          onClose={() => setShowGenerateModal(false)}
          onSuccess={() => {
            setShowGenerateModal(false);
            fetchKeys();
            setMessage({ type: 'success', text: 'สร้าง Product Key สำเร็จ!' });
          }}
          generatedBy={session?.user?.discordId || 'superadmin'}
        />
      )}

      {/* Bulk Generate Modal */}
      {showBulkModal && (
        <BulkGenerateModal
          onClose={() => setShowBulkModal(false)}
          onSuccess={(count) => {
            setShowBulkModal(false);
            fetchKeys();
            setMessage({ type: 'success', text: `สร้าง ${count} Product Keys สำเร็จ!` });
          }}
          generatedBy={session?.user?.discordId || 'superadmin'}
        />
      )}

      {/* Confirm Modal */}
      {confirmModal && (
        <ConfirmActionModal
          confirmModal={confirmModal}
          onClose={() => setConfirmModal(null)}
          onRevoke={(key, deleteWorkspace) => handleRevoke(key, deleteWorkspace)}
          onDelete={(key) => handleDelete(key)}
        />
      )}
    </div>
  );
}

// Generate Single Key Modal Component
function GenerateKeyModal({ onClose, onSuccess, generatedBy }) {
  const [formData, setFormData] = useState({
    plan: 'trial',
    maxUsers: -1,
    maxTicketsPerMonth: -1,
    durationDays: 7
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      await axios.post(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/product-keys/generate`,
        { ...formData, generatedBy }
      );
      onSuccess();
    } catch (err) {
      console.error('Error generating key:', err);
      setError(err.response?.data?.error || 'ไม่สามารถสร้าง Key ได้');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-discord-dark rounded-lg p-8 max-w-md w-full">
        <h3 className="text-2xl font-bold text-white mb-6">Generate Product Key</h3>

        {error && (
          <div className="mb-4 bg-red-600/20 border border-red-600 rounded p-3 text-red-500 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-discord-gray mb-2">
              Plan
            </label>
            <select
              value={formData.plan}
              onChange={(e) => {
                const plan = e.target.value;
                const defaults = {
                  trial: { maxUsers: -1, maxTicketsPerMonth: -1, durationDays: 7 },
                  pro: { maxUsers: 50, maxTicketsPerMonth: 300, durationDays: 30 },
                  enterprise: { maxUsers: -1, maxTicketsPerMonth: -1, durationDays: 30 }
                };
                setFormData({ ...formData, plan, ...defaults[plan] });
              }}
              className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
            >
              <option value="trial">Trial (7 days, Free)</option>
              <option value="pro">Pro (30 days, 359 THB)</option>
              <option value="enterprise">Enterprise (30 days, 559 THB)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-discord-gray mb-2">
              Max Users (-1 = unlimited)
            </label>
            <input
              type="number"
              value={formData.maxUsers}
              onChange={(e) => setFormData({ ...formData, maxUsers: parseInt(e.target.value) })}
              className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-discord-gray mb-2">
              Max Tickets/Month (-1 = unlimited)
            </label>
            <input
              type="number"
              value={formData.maxTicketsPerMonth}
              onChange={(e) => setFormData({ ...formData, maxTicketsPerMonth: parseInt(e.target.value) })}
              className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-discord-gray mb-2">
              Duration (days)
            </label>
            <input
              type="number"
              value={formData.durationDays}
              onChange={(e) => setFormData({ ...formData, durationDays: parseInt(e.target.value) })}
              className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
            />
          </div>

          <div className="flex gap-3 mt-6">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-3 rounded transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-discord-blurple hover:bg-blue-600 text-white py-3 rounded transition-colors disabled:opacity-50"
            >
              {loading ? 'Generating...' : 'Generate'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Bulk Generate Modal Component
function BulkGenerateModal({ onClose, onSuccess, generatedBy }) {
  const [formData, setFormData] = useState({
    plan: 'trial',
    maxUsers: -1,
    maxTicketsPerMonth: -1,
    durationDays: 7,
    count: 10
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/product-keys/bulk-generate`,
        { ...formData, generatedBy }
      );
      onSuccess(response.data.keys.length);
    } catch (err) {
      console.error('Error generating keys:', err);
      setError(err.response?.data?.error || 'ไม่สามารถสร้าง Keys ได้');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-discord-dark rounded-lg p-8 max-w-md w-full">
        <h3 className="text-2xl font-bold text-white mb-6">Bulk Generate Product Keys</h3>

        {error && (
          <div className="mb-4 bg-red-600/20 border border-red-600 rounded p-3 text-red-500 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-discord-gray mb-2">
              Number of Keys
            </label>
            <input
              type="number"
              min="1"
              max="100"
              value={formData.count}
              onChange={(e) => setFormData({ ...formData, count: parseInt(e.target.value) })}
              className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
            />
            <p className="text-xs text-discord-gray mt-1">Maximum 100 keys per batch</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-discord-gray mb-2">
              Plan
            </label>
            <select
              value={formData.plan}
              onChange={(e) => {
                const plan = e.target.value;
                const defaults = {
                  trial: { maxUsers: -1, maxTicketsPerMonth: -1, durationDays: 7 },
                  pro: { maxUsers: 50, maxTicketsPerMonth: 300, durationDays: 30 },
                  enterprise: { maxUsers: -1, maxTicketsPerMonth: -1, durationDays: 30 }
                };
                setFormData({ ...formData, plan, ...defaults[plan] });
              }}
              className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
            >
              <option value="trial">Trial (7 days, Free)</option>
              <option value="pro">Pro (30 days, 359 THB)</option>
              <option value="enterprise">Enterprise (30 days, 559 THB)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-discord-gray mb-2">
              Max Users (-1 = unlimited)
            </label>
            <input
              type="number"
              value={formData.maxUsers}
              onChange={(e) => setFormData({ ...formData, maxUsers: parseInt(e.target.value) })}
              className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-discord-gray mb-2">
              Max Tickets/Month (-1 = unlimited)
            </label>
            <input
              type="number"
              value={formData.maxTicketsPerMonth}
              onChange={(e) => setFormData({ ...formData, maxTicketsPerMonth: parseInt(e.target.value) })}
              className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-discord-gray mb-2">
              Duration (days)
            </label>
            <input
              type="number"
              value={formData.durationDays}
              onChange={(e) => setFormData({ ...formData, durationDays: parseInt(e.target.value) })}
              className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
            />
          </div>

          <div className="flex gap-3 mt-6">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-3 rounded transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-discord-blurple hover:bg-blue-600 text-white py-3 rounded transition-colors disabled:opacity-50"
            >
              {loading ? 'Generating...' : 'Generate All'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Confirm Action Modal Component
function ConfirmActionModal({ confirmModal, onClose, onRevoke, onDelete }) {
  const [deleteWorkspace, setDeleteWorkspace] = useState(true);

  const hasWorkspace = confirmModal.key.workspaceId;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-discord-dark rounded-lg p-8 max-w-md w-full mx-4">
        <div className="flex items-center gap-4 mb-6">
          <div className={`p-3 rounded-full ${confirmModal.type === 'delete' ? 'bg-red-600/20' : 'bg-yellow-600/20'}`}>
            <ExclamationTriangleIcon className={`w-8 h-8 ${confirmModal.type === 'delete' ? 'text-red-500' : 'text-yellow-500'}`} />
          </div>
          <div>
            <h3 className="text-xl font-bold text-white">
              {confirmModal.type === 'delete' ? 'ยืนยันการลบ' : 'ยืนยันการระงับ'}
            </h3>
            <p className="text-discord-gray text-sm">
              {confirmModal.type === 'delete'
                ? 'การกระทำนี้ไม่สามารถย้อนกลับได้'
                : 'Key นี้จะไม่สามารถใช้งานได้อีก'}
            </p>
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-4 mb-4">
          <div className="flex items-center gap-2 mb-2">
            <KeyIcon className="w-5 h-5 text-discord-blurple" />
            <span className="text-white font-mono text-sm">{confirmModal.key.key}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <span className="text-discord-gray">Plan:</span>
              <span className="text-white ml-2 uppercase">{confirmModal.key.plan}</span>
            </div>
            <div>
              <span className="text-discord-gray">Status:</span>
              <span className="text-white ml-2">{confirmModal.key.status}</span>
            </div>
          </div>
        </div>

        {/* Workspace Warning */}
        {hasWorkspace && (
          <div className="bg-red-600/10 border border-red-600/50 rounded-lg p-4 mb-4">
            <p className="text-red-400 text-sm font-medium mb-2">
              Key นี้ผูกกับ Workspace อยู่
            </p>
            <p className="text-discord-gray text-xs">
              Workspace ID: {confirmModal.key.workspaceId}
            </p>
            {confirmModal.type === 'delete' && (
              <p className="text-yellow-400 text-xs mt-2">
                * Workspace และข้อมูล Users จะถูกลบด้วย
              </p>
            )}
            {confirmModal.type === 'revoke' && (
              <div className="mt-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={deleteWorkspace}
                    onChange={(e) => setDeleteWorkspace(e.target.checked)}
                    className="w-4 h-4 rounded"
                  />
                  <span className="text-white text-sm">ลบ Workspace และข้อมูล Users ด้วย</span>
                </label>
              </div>
            )}
          </div>
        )}

        <p className="text-white mb-6">
          {confirmModal.type === 'delete'
            ? 'คุณต้องการลบ Product Key นี้หรือไม่?'
            : 'คุณต้องการระงับ Product Key นี้หรือไม่?'}
        </p>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-3 rounded-lg transition-colors font-medium"
          >
            ยกเลิก
          </button>
          <button
            onClick={() => {
              if (confirmModal.type === 'delete') {
                onDelete(confirmModal.key);
              } else {
                onRevoke(confirmModal.key, deleteWorkspace);
              }
            }}
            className={`flex-1 ${
              confirmModal.type === 'delete'
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-yellow-600 hover:bg-yellow-700'
            } text-white py-3 rounded-lg transition-colors font-medium`}
          >
            {confirmModal.type === 'delete' ? 'ลบ' : 'ระงับ'}
          </button>
        </div>
      </div>
    </div>
  );
}
