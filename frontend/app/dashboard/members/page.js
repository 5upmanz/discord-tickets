'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import axios from 'axios';
import Image from 'next/image';
import {
  UserGroupIcon,
  PlusIcon,
  PencilIcon,
  TrashIcon,
  CheckCircleIcon,
  XCircleIcon,
  ShieldCheckIcon,
  UserIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline';

export default function MembersPage() {
  const { data: session } = useSession();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [discordIdStatus, setDiscordIdStatus] = useState(null);
  const [checkingDiscordId, setCheckingDiscordId] = useState(false);
  const [formData, setFormData] = useState({
    discordId: '',
    username: '',
    role: 'user',
    isActive: true
  });

  useEffect(() => {
    if (session?.user?.discordId) {
      fetchMembers();
    }
  }, [session]);

  // Check Discord ID availability when typing
  useEffect(() => {
    const checkDiscordId = async () => {
      if (formData.discordId.length >= 17) {
        setCheckingDiscordId(true);
        try {
          const response = await axios.post(
            `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/members/check-discord`,
            {
              discordId: formData.discordId,
              workspaceId: session?.user?.workspaceId
            }
          );
          setDiscordIdStatus(response.data);
        } catch (error) {
          console.error('Error checking Discord ID:', error);
          setDiscordIdStatus(null);
        } finally {
          setCheckingDiscordId(false);
        }
      } else {
        setDiscordIdStatus(null);
      }
    };

    const timer = setTimeout(checkDiscordId, 500);
    return () => clearTimeout(timer);
  }, [formData.discordId, session?.user?.workspaceId]);

  const fetchMembers = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/members`,
        {
          params: { discordId: session?.user?.discordId }
        }
      );
      setMembers(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching members:', error);
      setLoading(false);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();

    // Check if Discord ID is available
    if (discordIdStatus && !discordIdStatus.available) {
      alert(discordIdStatus.message);
      return;
    }

    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/members`,
        {
          ...formData,
          adminDiscordId: session?.user?.discordId
        }
      );

      // Show success message
      alert(response.data.message || 'เพิ่มสมาชิกสำเร็จ');

      setShowAddModal(false);
      setFormData({ discordId: '', username: '', role: 'user', isActive: true });
      setDiscordIdStatus(null);
      fetchMembers();
    } catch (error) {
      console.error('Error adding member:', error);
      alert(error.response?.data?.error || 'Failed to add member');
    }
  };

  const handleEditMember = async (e) => {
    e.preventDefault();
    try {
      await axios.put(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/members/${selectedMember._id}`,
        {
          role: formData.role,
          isActive: formData.isActive,
          username: formData.username,
          adminDiscordId: session?.user?.discordId
        }
      );
      setShowEditModal(false);
      setSelectedMember(null);
      fetchMembers();
    } catch (error) {
      console.error('Error updating member:', error);
      alert(error.response?.data?.error || 'Failed to update member');
    }
  };

  const handleDeleteMember = async (id) => {
    if (!confirm('คุณต้องการลบสมาชิกนี้ออกจาก Workspace หรือไม่?')) return;

    try {
      await axios.delete(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/members/${id}`,
        {
          params: { discordId: session?.user?.discordId }
        }
      );
      fetchMembers();
    } catch (error) {
      console.error('Error deleting member:', error);
      alert(error.response?.data?.error || 'Failed to delete member');
    }
  };

  const handleToggleActive = async (id) => {
    try {
      await axios.post(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/members/${id}/toggle-active`,
        { adminDiscordId: session?.user?.discordId }
      );
      fetchMembers();
    } catch (error) {
      console.error('Error toggling member status:', error);
      alert(error.response?.data?.error || 'Failed to toggle member status');
    }
  };

  const openEditModal = (member) => {
    setSelectedMember(member);
    setFormData({
      discordId: member.discordId,
      username: member.username,
      role: member.role,
      isActive: member.isActive
    });
    setShowEditModal(true);
  };

  const getMemberAvatar = (member) => {
    if (member.avatar) {
      return `https://cdn.discordapp.com/avatars/${member.discordId}/${member.avatar}.png`;
    }
    return 'https://cdn.discordapp.com/embed/avatars/0.png';
  };

  if (loading) {
    return (
      <div className="text-white text-center">
        <div className="text-xl">Loading members...</div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Members Management</h1>
            <p className="text-discord-gray">
              Manage user access and permissions
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-discord-blurple hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
          >
            <PlusIcon className="w-5 h-5" />
            Add Member
          </button>
        </div>
      </div>

      {/* Members Table */}
      <div className="bg-discord-dark rounded-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-800">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-discord-gray uppercase tracking-wider">
                User
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-discord-gray uppercase tracking-wider">
                Discord ID
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-discord-gray uppercase tracking-wider">
                Role
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-discord-gray uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-discord-gray uppercase tracking-wider">
                Last Login
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-discord-gray uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-700">
            {members.map((member) => (
              <tr key={member._id} className="hover:bg-gray-800 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-3">
                    <Image
                      src={getMemberAvatar(member)}
                      alt={member.username}
                      width={40}
                      height={40}
                      className="rounded-full"
                    />
                    <div>
                      <div className="text-white font-medium">{member.username}</div>
                      <div className="text-xs text-discord-gray">
                        {member.discriminator !== '0' && `#${member.discriminator}`}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="text-discord-gray font-mono text-sm">
                    {member.discordId}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {member.role === 'admin' ? (
                    <span className="inline-flex items-center gap-1 bg-red-600 text-white text-xs px-2 py-1 rounded">
                      <ShieldCheckIcon className="w-4 h-4" />
                      Admin
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 bg-gray-600 text-white text-xs px-2 py-1 rounded">
                      <UserIcon className="w-4 h-4" />
                      User
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {member.isActive ? (
                    <span className="inline-flex items-center gap-1 text-green-500 text-sm">
                      <CheckCircleIcon className="w-5 h-5" />
                      Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-red-500 text-sm">
                      <XCircleIcon className="w-5 h-5" />
                      Inactive
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-discord-gray text-sm">
                  {member.lastLogin ? new Date(member.lastLogin).toLocaleDateString() : 'Never'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={() => handleToggleActive(member._id)}
                      className={`${
                        member.isActive
                          ? 'bg-yellow-600 hover:bg-yellow-700'
                          : 'bg-green-600 hover:bg-green-700'
                      } text-white p-2 rounded transition-colors`}
                      title={member.isActive ? 'Deactivate' : 'Activate'}
                    >
                      {member.isActive ? (
                        <XCircleIcon className="w-4 h-4" />
                      ) : (
                        <CheckCircleIcon className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      onClick={() => openEditModal(member)}
                      className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded transition-colors"
                      title="Edit"
                    >
                      <PencilIcon className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteMember(member._id)}
                      className="bg-red-600 hover:bg-red-700 text-white p-2 rounded transition-colors"
                      title="Delete"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {members.length === 0 && (
          <div className="text-center py-12 text-discord-gray">
            <UserGroupIcon className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p>No members found</p>
          </div>
        )}
      </div>

      {/* Add Member Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-discord-dark rounded-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-2xl font-bold text-white mb-4">Add New Member</h2>
            <form onSubmit={handleAddMember} className="space-y-4">
              <div>
                <label className="block text-discord-gray text-sm mb-2">
                  Discord ID *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={formData.discordId}
                    onChange={(e) => setFormData({ ...formData, discordId: e.target.value })}
                    className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple pr-10"
                    placeholder="123456789012345678"
                  />
                  {checkingDiscordId && (
                    <div className="absolute right-3 top-2.5">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    </div>
                  )}
                  {!checkingDiscordId && discordIdStatus && (
                    <div className="absolute right-3 top-2.5">
                      {discordIdStatus.available ? (
                        <CheckCircleIcon className="w-5 h-5 text-green-500" />
                      ) : (
                        <XCircleIcon className="w-5 h-5 text-red-500" />
                      )}
                    </div>
                  )}
                </div>
                {/* Discord ID Status Message */}
                {discordIdStatus && (
                  <div className={`mt-2 p-3 rounded-lg flex items-start gap-2 ${
                    discordIdStatus.available
                      ? discordIdStatus.status === 'PENDING'
                        ? 'bg-yellow-600/20 border border-yellow-600'
                        : 'bg-green-600/20 border border-green-600'
                      : 'bg-red-600/20 border border-red-600'
                  }`}>
                    {discordIdStatus.available ? (
                      discordIdStatus.status === 'PENDING' ? (
                        <InformationCircleIcon className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                      ) : (
                        <CheckCircleIcon className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                      )
                    ) : (
                      <ExclamationTriangleIcon className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="text-white text-sm">{discordIdStatus.message}</p>
                      {discordIdStatus.user && (
                        <p className="text-discord-gray text-xs mt-1">
                          Username: {discordIdStatus.user.username}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
              <div>
                <label className="block text-discord-gray text-sm mb-2">
                  Username *
                </label>
                <input
                  type="text"
                  required
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
                  placeholder="username"
                />
              </div>
              <div>
                <label className="block text-discord-gray text-sm mb-2">
                  Role
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
                >
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="w-4 h-4"
                />
                <label htmlFor="isActive" className="text-white">
                  Active (can login)
                </label>
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={discordIdStatus && !discordIdStatus.available}
                  className="flex-1 bg-discord-blurple hover:bg-blue-600 text-white py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Add Member
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setFormData({ discordId: '', username: '', role: 'user', isActive: true });
                    setDiscordIdStatus(null);
                  }}
                  className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Member Modal */}
      {showEditModal && selectedMember && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-discord-dark rounded-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-2xl font-bold text-white mb-4">Edit Member</h2>
            <form onSubmit={handleEditMember} className="space-y-4">
              <div>
                <label className="block text-discord-gray text-sm mb-2">
                  Discord ID (Read-only)
                </label>
                <input
                  type="text"
                  disabled
                  value={formData.discordId}
                  className="w-full bg-gray-800 text-discord-gray px-4 py-2 rounded-lg cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-discord-gray text-sm mb-2">
                  Username
                </label>
                <input
                  type="text"
                  required
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
                />
              </div>
              <div>
                <label className="block text-discord-gray text-sm mb-2">
                  Role
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
                >
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="editIsActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="w-4 h-4"
                />
                <label htmlFor="editIsActive" className="text-white">
                  Active (can login)
                </label>
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-discord-blurple hover:bg-blue-600 text-white py-2 rounded-lg transition-colors"
                >
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setSelectedMember(null);
                  }}
                  className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
