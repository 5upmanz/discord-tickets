'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';
import {
  ServerIcon,
  CheckCircleIcon,
  XCircleIcon,
  ExclamationCircleIcon,
  PlayIcon,
  StopIcon,
  EyeIcon,
  EyeSlashIcon,
  ClipboardDocumentListIcon
} from '@heroicons/react/24/outline';

export default function BotConfigPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [workspace, setWorkspace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [showToken, setShowToken] = useState(false);
  const [showSecret, setShowSecret] = useState(false);

  const [formData, setFormData] = useState({
    discordBotToken: '',
    discordClientId: '',
    discordClientSecret: '',
    discordGuildId: '',
    setupChannelId: ''
  });

  useEffect(() => {
    if (status === 'authenticated') {
      fetchWorkspace();
    } else if (status === 'unauthenticated') {
      router.push('/');
    }
  }, [status]);

  const fetchWorkspace = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/workspaces/me`,
        {
          params: { discordId: session.user.discordId }
        }
      );
      const ws = response.data.workspace;
      setWorkspace(ws);

      // Pre-fill form with existing config
      if (ws.botConfig) {
        setFormData({
          discordBotToken: ws.botConfig.discordBotToken || '',
          discordClientId: ws.botConfig.discordClientId || '',
          discordClientSecret: ws.botConfig.discordClientSecret || '',
          discordGuildId: ws.botConfig.discordGuildId || '',
          setupChannelId: ws.botConfig.setupChannelId || ''
        });
      }
    } catch (error) {
      console.error('Error fetching workspace:', error);
      setMessage({ type: 'error', text: 'ไม่สามารถโหลดข้อมูล Workspace ได้' });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();

    // Validation
    if (!formData.discordBotToken || !formData.discordClientId || !formData.discordGuildId) {
      setMessage({ type: 'error', text: 'กรุณากรอกข้อมูลที่จำเป็นให้ครบ' });
      return;
    }

    try {
      setSaving(true);
      setMessage(null);

      await axios.put(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/workspaces/${workspace.workspaceId}/bot-config`,
        formData
      );

      setMessage({ type: 'success', text: 'บันทึกการตั้งค่าบอทสำเร็จ!' });
      fetchWorkspace();
    } catch (error) {
      console.error('Error saving config:', error);
      setMessage({
        type: 'error',
        text: error.response?.data?.error || 'บันทึกการตั้งค่าบอทไม่สำเร็จ'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleStartBot = async () => {
    if (!workspace.botConfig?.discordBotToken) {
      setMessage({ type: 'error', text: 'กรุณาตั้งค่าและบันทึกการตั้งค่าบอทก่อน' });
      return;
    }

    try {
      setActionLoading(true);
      setMessage(null);

      await axios.post(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/workspaces/${workspace.workspaceId}/bot/start`
      );

      setMessage({ type: 'success', text: 'บอทกำลังเริ่มทำงาน... กรุณารอสักครู่' });
      setTimeout(fetchWorkspace, 3000);
    } catch (error) {
      console.error('Error starting bot:', error);
      setMessage({
        type: 'error',
        text: error.response?.data?.error || 'ไม่สามารถเริ่มบอทได้'
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleStopBot = async () => {
    if (!confirm('คุณแน่ใจหรือไม่ที่จะหยุดบอท?')) {
      return;
    }

    try {
      setActionLoading(true);
      setMessage(null);

      await axios.post(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/workspaces/${workspace.workspaceId}/bot/stop`
      );

      setMessage({ type: 'success', text: 'หยุดบอทสำเร็จ' });
      fetchWorkspace();
    } catch (error) {
      console.error('Error stopping bot:', error);
      setMessage({ type: 'error', text: 'ไม่สามารถหยุดบอทได้' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleRestartBot = async () => {
    if (!confirm('คุณแน่ใจหรือไม่ที่จะรีสตาร์ทบอท?')) {
      return;
    }

    try {
      setActionLoading(true);
      setMessage(null);

      await axios.post(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/workspaces/${workspace.workspaceId}/bot/restart`
      );

      setMessage({ type: 'success', text: 'บอทกำลังรีสตาร์ท... กรุณารอสักครู่' });
      setTimeout(fetchWorkspace, 5000);
    } catch (error) {
      console.error('Error restarting bot:', error);
      setMessage({ type: 'error', text: 'ไม่สามารถรีสตาร์ทบอทได้' });
    } finally {
      setActionLoading(false);
    }
  };

  const getBotStatusBadge = () => {
    if (!workspace) return null;

    const configs = {
      running: {
        color: 'bg-green-600',
        icon: CheckCircleIcon,
        text: 'บอทกำลังทำงาน'
      },
      stopped: {
        color: 'bg-gray-600',
        icon: XCircleIcon,
        text: 'บอทหยุดทำงาน'
      },
      error: {
        color: 'bg-red-600',
        icon: XCircleIcon,
        text: 'บอทมีข้อผิดพลาด'
      },
      not_configured: {
        color: 'bg-yellow-600',
        icon: ExclamationCircleIcon,
        text: 'ยังไม่ได้ตั้งค่าบอท'
      },
      starting: {
        color: 'bg-blue-600',
        icon: ServerIcon,
        text: 'บอทกำลังเริ่มทำงาน...'
      }
    };

    const config = configs[workspace.botStatus] || configs.stopped;
    const Icon = config.icon;

    return (
      <div className={`${config.color} rounded-lg p-4 flex items-center gap-3`}>
        <Icon className="w-6 h-6 text-white" />
        <span className="text-white font-medium">{config.text}</span>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-discord-darker flex items-center justify-center">
        <div className="text-white text-xl">กำลังโหลด...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-discord-darker p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <ServerIcon className="w-10 h-10 text-discord-blurple" />
            <h1 className="text-4xl font-bold text-white">ตั้งค่าบอท</h1>
          </div>
          <p className="text-discord-gray">กำหนดค่าการตั้งค่าบอท Discord ของคุณ</p>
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

        {/* Bot Status */}
        <div className="mb-6">
          {getBotStatusBadge()}
        </div>

        {/* Bot Control Buttons */}
        <div className="bg-discord-dark rounded-lg p-6 mb-6">
          <h2 className="text-xl font-bold text-white mb-4">ควบคุมบอท</h2>
          <div className="flex gap-3 flex-wrap">
            {workspace?.botStatus === 'running' ? (
              <>
                <button
                  onClick={handleStopBot}
                  disabled={actionLoading}
                  className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2 font-medium"
                >
                  <StopIcon className="w-5 h-5" />
                  หยุดบอท
                </button>
                <button
                  onClick={handleRestartBot}
                  disabled={actionLoading}
                  className="bg-yellow-600 hover:bg-yellow-700 text-white px-6 py-3 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2 font-medium"
                >
                  <PlayIcon className="w-5 h-5" />
                  รีสตาร์ทบอท
                </button>
                <Link
                  href="/dashboard/bot-logs"
                  className="bg-gray-700 hover:bg-gray-600 text-white px-6 py-3 rounded-lg transition-colors flex items-center gap-2 font-medium"
                >
                  <ClipboardDocumentListIcon className="w-5 h-5" />
                  ดูบันทึก
                </Link>
              </>
            ) : (
              <button
                onClick={handleStartBot}
                disabled={actionLoading || workspace?.botStatus === 'not_configured'}
                className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2 font-medium"
              >
                <PlayIcon className="w-5 h-5" />
                เริ่มบอท
              </button>
            )}
            {workspace?.botStatus === 'not_configured' && (
              <p className="text-yellow-500 flex items-center text-sm">
                <ExclamationCircleIcon className="w-5 h-5 mr-2" />
                กรุณาตั้งค่าและบันทึกการตั้งค่าบอทด้านล่างก่อนเริ่มบอท
              </p>
            )}
          </div>
        </div>

        {/* Configuration Form */}
        <div className="bg-discord-dark rounded-lg p-6">
          <h2 className="text-xl font-bold text-white mb-6">ตั้งค่าบอท Discord</h2>

          {/* Instructions */}
          <div className="bg-blue-600/20 border border-blue-600 rounded-lg p-4 mb-6">
            <h3 className="text-white font-medium mb-2">คำแนะนำการตั้งค่า:</h3>
            <ol className="text-sm text-discord-gray space-y-1 list-decimal list-inside">
              <li>ไปที่ <a href="https://discord.com/developers/applications" target="_blank" className="text-discord-blurple hover:underline">Discord Developer Portal</a></li>
              <li>สร้างแอปพลิเคชันใหม่หรือเลือกที่มีอยู่</li>
              <li>ไปที่ส่วน "Bot" และคัดลอก Token ของบอท</li>
              <li>ไปที่ส่วน "OAuth2" และคัดลอก Client ID และ Client Secret</li>
              <li>คัดลอก Server (Guild) ID และ Channel ID</li>
              <li>กรอกข้อมูลในแบบฟอร์มด้านล่างและกดบันทึก</li>
            </ol>
          </div>

          <form onSubmit={handleSave} className="space-y-6">
            {/* Discord Bot Token */}
            <div>
              <label className="block text-sm font-medium text-white mb-2">
                Discord Bot Token <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showToken ? 'text' : 'password'}
                  value={formData.discordBotToken}
                  onChange={(e) => setFormData({ ...formData, discordBotToken: e.target.value })}
                  placeholder="Bot Token ของคุณ"
                  className="w-full bg-gray-700 text-white px-4 py-3 pr-12 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowToken(!showToken)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-discord-gray hover:text-white"
                >
                  {showToken ? (
                    <EyeSlashIcon className="w-5 h-5" />
                  ) : (
                    <EyeIcon className="w-5 h-5" />
                  )}
                </button>
              </div>
              <p className="text-xs text-discord-gray mt-1">
                พบได้ที่ Discord Developer Portal → แอปของคุณ → Bot → Token
              </p>
            </div>

            {/* Discord Client ID */}
            <div>
              <label className="block text-sm font-medium text-white mb-2">
                Discord Client ID <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.discordClientId}
                onChange={(e) => setFormData({ ...formData, discordClientId: e.target.value })}
                placeholder="Client ID ของแอปพลิเคชัน Discord"
                className="w-full bg-gray-700 text-white px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
                required
              />
              <p className="text-xs text-discord-gray mt-1">
                พบได้ที่ Discord Developer Portal → แอปของคุณ → OAuth2 → Client ID
              </p>
            </div>

            {/* Discord Client Secret */}
            <div>
              <label className="block text-sm font-medium text-white mb-2">
                Discord Client Secret
              </label>
              <div className="relative">
                <input
                  type={showSecret ? 'text' : 'password'}
                  value={formData.discordClientSecret}
                  onChange={(e) => setFormData({ ...formData, discordClientSecret: e.target.value })}
                  placeholder="Client Secret ของแอปพลิเคชัน Discord"
                  className="w-full bg-gray-700 text-white px-4 py-3 pr-12 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
                />
                <button
                  type="button"
                  onClick={() => setShowSecret(!showSecret)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-discord-gray hover:text-white"
                >
                  {showSecret ? (
                    <EyeSlashIcon className="w-5 h-5" />
                  ) : (
                    <EyeIcon className="w-5 h-5" />
                  )}
                </button>
              </div>
              <p className="text-xs text-discord-gray mt-1">
                พบได้ที่ Discord Developer Portal → แอปของคุณ → OAuth2 → Client Secret
              </p>
            </div>

            {/* Discord Guild ID */}
            <div>
              <label className="block text-sm font-medium text-white mb-2">
                Discord Server (Guild) ID <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.discordGuildId}
                onChange={(e) => setFormData({ ...formData, discordGuildId: e.target.value })}
                placeholder="Server ID ของ Discord"
                className="w-full bg-gray-700 text-white px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
                required
              />
              <p className="text-xs text-discord-gray mt-1">
                เปิด Developer Mode ใน Discord → คลิกขวาที่เซิร์ฟเวอร์ → Copy ID
              </p>
            </div>

            {/* Setup Channel ID */}
            <div>
              <label className="block text-sm font-medium text-white mb-2">
                Setup Channel ID
              </label>
              <input
                type="text"
                value={formData.setupChannelId}
                onChange={(e) => setFormData({ ...formData, setupChannelId: e.target.value })}
                placeholder="Channel ID สำหรับคำสั่งตั้งค่า"
                className="w-full bg-gray-700 text-white px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
              />
              <p className="text-xs text-discord-gray mt-1">
                คลิกขวาที่ช่อง → Copy ID (ไม่บังคับ สำหรับคำสั่งตั้งค่า)
              </p>
            </div>

            {/* Save Button */}
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={saving}
                className="bg-discord-blurple hover:bg-blue-600 text-white px-8 py-3 rounded-lg transition-colors disabled:opacity-50 font-medium"
              >
                {saving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}
              </button>
            </div>
          </form>
        </div>

        {/* Help Section */}
        <div className="mt-6 bg-discord-dark rounded-lg p-6">
          <h3 className="text-lg font-bold text-white mb-3">ต้องการความช่วยเหลือ?</h3>
          <div className="text-sm text-discord-gray space-y-2">
            <p>
              <strong className="text-white">หา ID ไม่เจอ?</strong> ตรวจสอบให้แน่ใจว่าเปิด Developer Mode ใน Discord แล้ว:
              User Settings → Advanced → Developer Mode
            </p>
            <p>
              <strong className="text-white">บอทไม่เริ่มทำงาน?</strong> ตรวจสอบว่า:
            </p>
            <ul className="list-disc list-inside ml-4 space-y-1">
              <li>Bot Token ถูกต้องและไม่หมดอายุ</li>
              <li>เชิญบอทเข้าเซิร์ฟเวอร์ Discord พร้อมสิทธิ์ที่เหมาะสมแล้ว</li>
              <li>Guild ID ตรงกับเซิร์ฟเวอร์ Discord ของคุณ</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
