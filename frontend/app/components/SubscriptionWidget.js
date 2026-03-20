'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import Link from 'next/link';
import {
  ExclamationTriangleIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  SparklesIcon,
  RocketLaunchIcon,
  ShieldCheckIcon,
  ArrowPathIcon,
  ArrowUpIcon
} from '@heroicons/react/24/outline';

export default function SubscriptionWidget({ workspaceId }) {
  const router = useRouter();
  const [subscriptionInfo, setSubscriptionInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (workspaceId) {
      fetchSubscriptionInfo();
    }
  }, [workspaceId]);

  const fetchSubscriptionInfo = async () => {
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/workspaces/${workspaceId}/subscription`
      );
      setSubscriptionInfo(response.data);
    } catch (error) {
      console.error('Error fetching subscription:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !subscriptionInfo) {
    return null;
  }

  const { subscription, statusInfo, daysUntilExpiration, remainingGraceDays, needsRenewal } = subscriptionInfo;

  // Get plan icon and color
  const getPlanDetails = () => {
    switch (subscription.plan) {
      case 'trial':
        return { 
          icon: <SparklesIcon className="w-5 h-5" />,
          color: 'text-blue-400'
        };
      case 'pro':
        return { 
          icon: <RocketLaunchIcon className="w-5 h-5" />,
          color: 'text-purple-400'
        };
      case 'enterprise':
        return { 
          icon: <ShieldCheckIcon className="w-5 h-5" />,
          color: 'text-amber-400'
        };
      default:
        return { 
          icon: <CheckCircleIcon className="w-5 h-5" />,
          color: 'text-gray-400'
        };
    }
  };

  // Get status styling
  const getStatusStyle = () => {
    switch (statusInfo.status) {
      case 'active':
        return {
          bg: 'bg-gray-800/50',
          border: 'border-gray-700',
          statusBg: 'bg-emerald-500/10',
          statusText: 'text-emerald-400',
          statusIcon: <CheckCircleIcon className="w-5 h-5" />
        };
      case 'expiring_soon':
        return {
          bg: 'bg-gray-800/50',
          border: 'border-amber-500/30',
          statusBg: 'bg-amber-500/10',
          statusText: 'text-amber-400',
          statusIcon: <ClockIcon className="w-5 h-5" />
        };
      case 'grace_period':
        return {
          bg: 'bg-gray-800/50',
          border: 'border-orange-500/40',
          statusBg: 'bg-orange-500/10',
          statusText: 'text-orange-400',
          statusIcon: <ExclamationTriangleIcon className="w-5 h-5" />
        };
      case 'expired':
      case 'suspended':
        return {
          bg: 'bg-gray-800/50',
          border: 'border-red-500/40',
          statusBg: 'bg-red-500/10',
          statusText: 'text-red-400',
          statusIcon: <XCircleIcon className="w-5 h-5" />
        };
      default:
        return {
          bg: 'bg-gray-800/50',
          border: 'border-gray-700',
          statusBg: 'bg-gray-500/10',
          statusText: 'text-gray-400',
          statusIcon: <ClockIcon className="w-5 h-5" />
        };
    }
  };

  const planDetails = getPlanDetails();
  const statusStyle = getStatusStyle();

  return (
    <div className={`rounded-xl border ${statusStyle.border} ${statusStyle.bg} backdrop-blur-sm overflow-hidden`}>
      {/* Header */}
      <div className="p-4 border-b border-gray-700/50">
        <div className="flex items-center gap-2 mb-2">
          <span className={planDetails.color}>{planDetails.icon}</span>
          <h3 className="text-base font-semibold text-white capitalize">
            {subscription.plan} Plan
          </h3>
        </div>
        
        {/* Status Badge */}
        <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full ${statusStyle.statusBg}`}>
          <span className={statusStyle.statusText}>{statusStyle.statusIcon}</span>
          <span className={`text-xs font-medium ${statusStyle.statusText}`}>
            {statusInfo.message}
          </span>
        </div>
      </div>

      {/* Details */}
      <div className="p-4 space-y-3">
        {/* Expiration Info */}
        <div className="space-y-2">
          <div className="flex justify-between items-center text-sm">
            <span className="text-gray-400">Expires</span>
            <span className="text-white font-medium">
              {new Date(subscription.expiresAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
              })}
            </span>
          </div>
          
          {daysUntilExpiration > 0 && (
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-400">Days Left</span>
              <span className="text-white font-semibold">
                {daysUntilExpiration} day{daysUntilExpiration !== 1 ? 's' : ''}
              </span>
            </div>
          )}
          
          {remainingGraceDays !== null && remainingGraceDays > 0 && (
            <div className="flex justify-between items-center text-sm">
              <span className="text-orange-400">Grace Period</span>
              <span className="text-orange-300 font-semibold">
                {remainingGraceDays} day{remainingGraceDays !== 1 ? 's' : ''}
              </span>
            </div>
          )}
        </div>

        {/* Limits */}
        <div className="pt-3 border-t border-gray-700/50 space-y-2">
          <div className="flex justify-between items-center text-sm">
            <span className="text-gray-400">Max Users</span>
            <span className="text-white font-medium">
              {subscription.maxUsers === -1 ? 'Unlimited' : subscription.maxUsers}
            </span>
          </div>
          <div className="flex justify-between items-center text-sm">
            <span className="text-gray-400">Tickets/Month</span>
            <span className="text-white font-medium">
              {subscription.maxTicketsPerMonth === -1 ? 'Unlimited' : subscription.maxTicketsPerMonth}
            </span>
          </div>
        </div>
      </div>

      {/* Action Button */}
      <div className="p-4 pt-0">
        {needsRenewal && statusInfo.canUseBot && (
          <Link
            href={`/renew?workspaceId=${workspaceId}`}
            className="flex items-center justify-center gap-2 w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium py-2.5 rounded-lg transition-all shadow-lg shadow-blue-500/20 hover:shadow-blue-500/40"
          >
            <ArrowPathIcon className="w-4 h-4" />
            Renew License
          </Link>
        )}

        {statusInfo.status === 'expired' && (
          <Link
            href={`/renew?workspaceId=${workspaceId}`}
            className="flex items-center justify-center gap-2 w-full bg-red-600 hover:bg-red-700 text-white font-medium py-2.5 rounded-lg transition-all shadow-lg shadow-red-500/20 animate-pulse"
          >
            <ExclamationTriangleIcon className="w-4 h-4" />
            Renew Now - Bot Stopped
          </Link>
        )}

        {statusInfo.status === 'active' && !needsRenewal && (
          <Link
            href={`/renew?workspaceId=${workspaceId}`}
            className="flex items-center justify-center gap-2 w-full bg-gray-700/50 hover:bg-gray-700 text-gray-300 hover:text-white font-medium py-2.5 rounded-lg transition-all"
          >
            <ArrowUpIcon className="w-4 h-4" />
            Upgrade Plan
          </Link>
        )}
      </div>
    </div>
  );
}
