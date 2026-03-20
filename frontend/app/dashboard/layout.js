'use client';

import { useState, useEffect } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import axios from 'axios';
import {
  TicketIcon,
  DocumentTextIcon,
  ChartBarIcon,
  Cog6ToothIcon,
  UserGroupIcon,
  ServerIcon,
  ShieldCheckIcon,
  BuildingOfficeIcon,
  ClipboardDocumentListIcon
} from '@heroicons/react/24/outline';
import SubscriptionWidget from '../components/SubscriptionWidget';

export default function DashboardLayout({ children }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [workspace, setWorkspace] = useState(null);

  useEffect(() => {
    if (session?.user?.globalRole !== 'superadmin' && session?.user?.workspaceId) {
      fetchWorkspace();
    }
  }, [session]);

  const fetchWorkspace = async () => {
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/workspaces/me`,
        { params: { discordId: session.user.discordId } }
      );
      setWorkspace(response.data.workspace);
    } catch (error) {
      console.error('Error fetching workspace:', error);
    }
  };

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-discord-darker">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (status === 'unauthenticated') {
    router.push('/');
    return null;
  }

  // Redirect users who need activation (except superadmin)
  const isSuperadminUser = session?.user?.globalRole === 'superadmin';
  if (!isSuperadminUser && (session?.user?.needsActivation || !session?.user?.workspaceId)) {
    router.push('/activate');
    return (
      <div className="min-h-screen flex items-center justify-center bg-discord-darker">
        <div className="text-white text-xl">Redirecting to activation...</div>
      </div>
    );
  }

  const globalRole = session?.user?.globalRole || 'workspace-user';
  const isSuperadmin = globalRole === 'superadmin';
  const isWorkspaceAdmin = globalRole === 'workspace-admin';

  // Define all navigation items with role requirements
  const allNavItems = [
    // Superadmin items
    { name: 'Superadmin', href: '/superadmin', icon: ShieldCheckIcon, roles: ['superadmin'] },
    // Workspace items
    { name: 'Active Tickets', href: '/dashboard', icon: TicketIcon, roles: ['workspace-admin', 'workspace-user'] },
    { name: 'History', href: '/dashboard/history', icon: DocumentTextIcon, roles: ['workspace-admin', 'workspace-user'] },
    { name: 'Reports', href: '/dashboard/reports', icon: ChartBarIcon, roles: ['workspace-admin'] },
    { name: 'Bot Settings', href: '/dashboard/settings', icon: Cog6ToothIcon, roles: ['workspace-admin'] },
    { name: 'Bot Config', href: '/dashboard/bot-config', icon: ServerIcon, roles: ['workspace-admin'] },
    { name: 'Bot Logs', href: '/dashboard/bot-logs', icon: ClipboardDocumentListIcon, roles: ['workspace-admin'] },
    { name: 'Members', href: '/dashboard/members', icon: UserGroupIcon, roles: ['workspace-admin'] },
  ];

  // Filter navigation items based on user role
  const navItems = allNavItems.filter(item => item.roles.includes(globalRole));

  const getAvatarUrl = () => {
    if (session?.user?.avatar) {
      return `https://cdn.discordapp.com/avatars/${session.user.discordId}/${session.user.avatar}.png`;
    }
    return `https://cdn.discordapp.com/embed/avatars/0.png`;
  };

  const getRoleBadge = () => {
    if (isSuperadmin) {
      return <span className="text-purple-400 text-sm flex items-center gap-1">
        <ShieldCheckIcon className="w-4 h-4" /> Superadmin
      </span>;
    }
    if (isWorkspaceAdmin) {
      return <span className="text-yellow-400 text-sm flex items-center gap-1">
        👑 Workspace Admin
      </span>;
    }
    return <span className="text-discord-gray text-sm">👤 User</span>;
  };

  return (
    <div className="min-h-screen bg-discord-darker">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-discord-dark">
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-4 border-b border-gray-700">
            <div className="flex items-center gap-2 mb-2">
              <TicketIcon className="w-6 h-6 text-discord-blurple" />
              <h1 className="text-white text-xl font-bold">Ticket System</h1>
            </div>
            {/* Workspace name for non-superadmin */}
            {!isSuperadmin && workspace && (
              <div className="mt-2 flex items-center gap-2 text-sm">
                <BuildingOfficeIcon className="w-4 h-4 text-discord-gray" />
                <span className="text-discord-gray truncate">{workspace.workspaceName}</span>
              </div>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 overflow-y-auto">
            {navItems.map((item) => {
              const IconComponent = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg mb-2 transition-colors ${
                    pathname === item.href
                      ? 'bg-discord-blurple text-white'
                      : 'text-discord-gray hover:bg-gray-700 hover:text-white'
                  }`}
                >
                  <IconComponent className="w-5 h-5" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* Subscription Widget (for workspace users only) */}
          {!isSuperadmin && workspace && (
            <div className="p-4">
              <SubscriptionWidget workspaceId={workspace.workspaceId} />
            </div>
          )}

          {/* User Info */}
          <div className="p-4 border-t border-gray-700">
            <div className="flex items-center gap-3 mb-3">
              <Image
                src={getAvatarUrl()}
                alt="Avatar"
                width={40}
                height={40}
                className="rounded-full"
              />
              <div className="flex-1 min-w-0">
                <p className="text-white font-medium truncate">
                  {session?.user?.name}
                </p>
                <div className="truncate">
                  {getRoleBadge()}
                </div>
              </div>
            </div>
            <button
              onClick={() => signOut()}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64">
        <div className="p-8">
          {children}
        </div>
      </div>
    </div>
  );
}
