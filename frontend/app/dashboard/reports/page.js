'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import Image from 'next/image';
import { TrophyIcon } from '@heroicons/react/24/solid';

export default function Reports() {
  const [stats, setStats] = useState(null);
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const [statsRes, adminsRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/tickets/stats/overview`),
        axios.get(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/users/stats/admins`)
      ]);

      setStats(statsRes.data);
      setAdmins(adminsRes.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching reports:', error);
      setLoading(false);
    }
  };

  const getAvatarUrl = (admin) => {
    if (admin.avatar) {
      return `https://cdn.discordapp.com/avatars/${admin.discordId}/${admin.avatar}.png`;
    }
    return 'https://cdn.discordapp.com/embed/avatars/0.png';
  };

  if (loading) {
    return (
      <div className="text-white text-center">
        <div className="text-xl">Loading reports...</div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-white mb-6">Reports & Statistics</h1>

      {/* Overview Stats */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        <div className="bg-discord-dark rounded-lg p-6">
          <div className="text-discord-gray text-sm mb-1">Total Tickets</div>
          <div className="text-white text-3xl font-bold">{stats?.totalTickets || 0}</div>
        </div>

        <div className="bg-discord-dark rounded-lg p-6">
          <div className="text-discord-gray text-sm mb-1">Open Tickets</div>
          <div className="text-green-500 text-3xl font-bold">{stats?.openTickets || 0}</div>
        </div>

        <div className="bg-discord-dark rounded-lg p-6">
          <div className="text-discord-gray text-sm mb-1">Closed Tickets</div>
          <div className="text-blue-500 text-3xl font-bold">{stats?.closedTickets || 0}</div>
        </div>

        <div className="bg-discord-dark rounded-lg p-6">
          <div className="text-discord-gray text-sm mb-1">Avg Response Time</div>
          <div className="text-yellow-500 text-3xl font-bold">
            {stats?.avgResponseTime || 0}m
          </div>
        </div>
      </div>

      {/* Admin Leaderboard */}
      <div className="bg-discord-dark rounded-lg p-6">
        <h2 className="text-xl font-bold text-white mb-4">Admin Performance</h2>

        {admins.length === 0 ? (
          <p className="text-discord-gray text-center py-8">No admin data available</p>
        ) : (
          <div className="space-y-3">
            {admins.map((admin, index) => (
              <div
                key={admin.discordId}
                className="flex items-center gap-4 bg-gray-700 rounded-lg p-4 hover:bg-gray-600 transition-colors"
              >
                <div className="text-2xl font-bold text-discord-gray w-8">
                  #{index + 1}
                </div>

                <Image
                  src={getAvatarUrl(admin)}
                  alt={admin.username}
                  width={48}
                  height={48}
                  className="rounded-full"
                />

                <div className="flex-1">
                  <div className="text-white font-medium">{admin.username}</div>
                  <div className="text-discord-gray text-sm">
                    Last active: {new Date(admin.lastLogin).toLocaleDateString()}
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-white text-2xl font-bold">
                    {admin.ticketsResolved}
                  </div>
                  <div className="text-discord-gray text-sm">tickets resolved</div>
                </div>

                {index === 0 && (
                  <TrophyIcon className="w-8 h-8 text-yellow-500" />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
