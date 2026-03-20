'use client';

import { useState, useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  DocumentTextIcon,
  ArrowPathIcon,
  TrashIcon,
  ArrowDownIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline';

export default function BotLogsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [workspace, setWorkspace] = useState(null);
  const [logs, setLogs] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [message, setMessage] = useState(null);
  const logsEndRef = useRef(null);
  const [lines, setLines] = useState(500);

  useEffect(() => {
    if (status === 'authenticated') {
      fetchWorkspace();
    } else if (status === 'unauthenticated') {
      router.push('/');
    }
  }, [status]);

  useEffect(() => {
    if (workspace) {
      fetchLogs();
    }
  }, [workspace]);

  useEffect(() => {
    let interval;
    if (autoRefresh && workspace) {
      interval = setInterval(() => {
        fetchLogs(true);
      }, 3000); // Refresh every 3 seconds
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoRefresh, workspace]);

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

  const fetchLogs = async (silent = false) => {
    try {
      if (!silent) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/workspaces/${workspace.workspaceId}/bot/logs`,
        { params: { lines } }
      );

      setLogs(response.data.logs);

      // Auto-scroll to bottom if logs updated
      if (silent && autoRefresh) {
        setTimeout(() => {
          logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    } catch (error) {
      console.error('Error fetching logs:', error);
      setMessage({ type: 'error', text: 'ไม่สามารถโหลดบันทึกได้' });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    fetchLogs();
  };

  const handleClearLogs = async () => {
    if (!confirm('คุณแน่ใจหรือไม่ที่จะลบบันทึกทั้งหมด? การกระทำนี้ไม่สามารถย้อนกลับได้')) {
      return;
    }

    try {
      await axios.delete(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/workspaces/${workspace.workspaceId}/bot/logs`
      );
      setMessage({ type: 'success', text: 'ลบบันทึกสำเร็จ' });
      setLogs('');
    } catch (error) {
      console.error('Error clearing logs:', error);
      setMessage({ type: 'error', text: 'ไม่สามารถลบบันทึกได้' });
    }
  };

  const scrollToBottom = () => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  if (loading && !logs) {
    return (
      <div className="min-h-screen bg-discord-darker flex items-center justify-center">
        <div className="text-white text-xl">กำลังโหลดบันทึก...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-discord-darker p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <DocumentTextIcon className="w-10 h-10 text-discord-blurple" />
              <div>
                <h1 className="text-4xl font-bold text-white">บันทึกบอท</h1>
                {workspace && (
                  <p className="text-discord-gray mt-1">
                    {workspace.workspaceName} • {workspace.botStatus}
                  </p>
                )}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className="bg-discord-blurple hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                <ArrowPathIcon className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
                รีเฟรช
              </button>
              <button
                onClick={handleClearLogs}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
              >
                <TrashIcon className="w-5 h-5" />
                ล้างบันทึก
              </button>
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

        {/* Controls */}
        <div className="bg-discord-dark rounded-t-lg p-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-white">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="w-4 h-4 rounded"
              />
              <span className="text-sm">รีเฟรชอัตโนมัติ (3 วินาที)</span>
            </label>

            <div className="flex items-center gap-2">
              <label className="text-white text-sm">จำนวนบรรทัด:</label>
              <select
                value={lines}
                onChange={(e) => {
                  setLines(parseInt(e.target.value));
                  setTimeout(() => fetchLogs(), 100);
                }}
                className="bg-gray-700 text-white px-3 py-1 rounded text-sm focus:outline-none focus:ring-2 focus:ring-discord-blurple"
              >
                <option value="100">100</option>
                <option value="500">500</option>
                <option value="1000">1000</option>
                <option value="5000">5000</option>
              </select>
            </div>
          </div>

          <button
            onClick={scrollToBottom}
            className="text-discord-gray hover:text-white transition-colors flex items-center gap-2 text-sm"
          >
            <ArrowDownIcon className="w-4 h-4" />
            เลื่อนไปด้านล่าง
          </button>
        </div>

        {/* Logs Display */}
        <div className="bg-black rounded-b-lg p-6 max-h-[70vh] overflow-y-auto font-mono text-sm">
          {logs ? (
            <pre className="text-green-400 whitespace-pre-wrap">{logs}</pre>
          ) : (
            <div className="text-gray-500 text-center py-12">
              ไม่มีบันทึก
            </div>
          )}
          <div ref={logsEndRef} />
        </div>

        {/* Info */}
        <div className="mt-4 bg-discord-dark rounded-lg p-4">
          <div className="text-sm text-discord-gray space-y-2">
            <p>
              <strong className="text-white">หมายเหตุ:</strong> บันทึกจะถูกเก็บแยกตาม Workspace และยังคงอยู่แม้บอทจะรีสตาร์ท
            </p>
            <p>
              <strong className="text-white">รีเฟรชอัตโนมัติ:</strong> เมื่อเปิดใช้งาน บันทึกจะรีเฟรชทุก 3 วินาที และเลื่อนไปด้านล่างอัตโนมัติ
            </p>
            <p>
              <strong className="text-white">ล้างบันทึก:</strong> การกระทำนี้จะลบประวัติบันทึกทั้งหมดของ Workspace นี้อย่างถาวร
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
