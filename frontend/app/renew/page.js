'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import axios from 'axios';
import Link from 'next/link';
import {
  CheckCircleIcon,
  SparklesIcon,
  RocketLaunchIcon,
  ShieldCheckIcon,
  ArrowUpTrayIcon,
  XMarkIcon,
  QrCodeIcon,
  ExclamationTriangleIcon,
  BuildingOfficeIcon,
  ClockIcon
} from '@heroicons/react/24/outline';

export default function RenewalPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const workspaceId = searchParams.get('workspaceId');
  
  const [workspace, setWorkspace] = useState(null);
  const [subscriptionInfo, setSubscriptionInfo] = useState(null);
  const [packages, setPackages] = useState(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(1); // 1: Package selection, 2: Payment, 3: Enter Key, 4: Success
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [qrCode, setQrCode] = useState(null);
  const [loadingQR, setLoadingQR] = useState(false);
  const [email, setEmail] = useState('');
  const [slipFile, setSlipFile] = useState(null);
  const [slipPreview, setSlipPreview] = useState(null);
  const [productKey, setProductKey] = useState('');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    if (!workspaceId) {
      router.push('/dashboard');
      return;
    }
    fetchData();
  }, [workspaceId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Fetch workspace info
      const workspaceRes = await axios.get(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/workspaces/${workspaceId}`
      );
      setWorkspace(workspaceRes.data.workspace);

      // Fetch subscription info
      const subRes = await axios.get(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/workspaces/${workspaceId}/subscription`
      );
      setSubscriptionInfo(subRes.data);

      // Fetch packages
      const packagesRes = await axios.get(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/orders/packages`
      );
      setPackages(packagesRes.data.packages);

    } catch (err) {
      console.error('Error fetching data:', err);
      setError('ไม่สามารถโหลดข้อมูลได้');
    } finally {
      setLoading(false);
    }
  };

  const handlePackageSelect = async (packageType) => {
    setSelectedPackage(packageType);
    setStep(2);

    // Fetch QR Code
    try {
      setLoadingQR(true);
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/orders/qr/${packageType}`
      );
      setQrCode(response.data);
    } catch (err) {
      console.error('Error fetching QR code:', err);
    } finally {
      setLoadingQR(false);
    }
  };

  const handleSlipSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSlipFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setSlipPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePurchaseSubmit = async (e) => {
    e.preventDefault();

    if (!email || !slipFile) {
      setError('กรุณากรอก Email และอัปโหลดสลิป');
      return;
    }

    try {
      setProcessing(true);
      setError(null);

      const formData = new FormData();
      formData.append('email', email);
      formData.append('package', selectedPackage);
      formData.append('slip', slipFile);

      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/orders/create`,
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' }
        }
      );

      // Move to Enter Key step with the received key
      setProductKey(response.data.productKey);
      setStep(3);
      setSuccess('ซื้อสำเร็จ! กรุณานำ Product Key ไปต่ออายุ');

    } catch (err) {
      console.error('Error creating order:', err);
      setError(err.response?.data?.error || 'เกิดข้อผิดพลาดในการดำเนินการ');
    } finally {
      setProcessing(false);
    }
  };

  const handleRenewSubmit = async (e) => {
    e.preventDefault();

    if (!productKey) {
      setError('กรุณากรอก Product Key');
      return;
    }

    try {
      setProcessing(true);
      setError(null);

      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/workspaces/${workspaceId}/renew`,
        { productKey: productKey.trim() }
      );

      setSuccess(`ต่ออายุสำเร็จ! เพิ่มเวลา ${response.data.daysAdded} วัน`);
      setStep(4);

    } catch (err) {
      console.error('Error renewing workspace:', err);
      setError(err.response?.data?.error || 'ไม่สามารถต่ออายุได้ กรุณาตรวจสอบ Product Key');
    } finally {
      setProcessing(false);
    }
  };

  const getPackageIcon = (plan) => {
    switch (plan) {
      case 'pro':
        return <RocketLaunchIcon className="w-12 h-12" />;
      case 'enterprise':
        return <ShieldCheckIcon className="w-12 h-12" />;
      default:
        return <SparklesIcon className="w-12 h-12" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return 'text-green-400';
      case 'expiring_soon':
        return 'text-yellow-400';
      case 'grace_period':
        return 'text-orange-400';
      case 'expired':
        return 'text-red-400';
      default:
        return 'text-gray-400';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-discord-darker flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="min-h-screen bg-discord-darker flex items-center justify-center">
        <div className="text-center">
          <ExclamationTriangleIcon className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Workspace not found</h1>
          <Link href="/dashboard" className="text-blue-400 hover:text-blue-300">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-discord-darker py-12 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Back Button */}
        <div className="mb-6">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-discord-gray hover:text-white transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Dashboard
          </Link>
        </div>

        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-white mb-4">
            🔄 ต่ออายุ License
          </h1>
          <p className="text-discord-gray text-lg mb-6">
            ต่ออายุ License สำหรับ Workspace: <span className="text-white font-semibold">{workspace.workspaceName}</span>
          </p>

          {/* Current Status */}
          {subscriptionInfo && (
            <div className="inline-block bg-discord-dark rounded-lg px-6 py-4 border-2 border-gray-700">
              <div className="flex items-center gap-4">
                <BuildingOfficeIcon className="w-6 h-6 text-discord-blurple" />
                <div className="text-left">
                  <p className="text-sm text-discord-gray">Current Plan</p>
                  <p className="text-lg font-bold text-white capitalize">{subscriptionInfo.subscription.plan}</p>
                </div>
                <div className="text-left">
                  <p className="text-sm text-discord-gray">Status</p>
                  <p className={`text-lg font-semibold ${getStatusColor(subscriptionInfo.statusInfo.status)}`}>
                    {subscriptionInfo.statusInfo.message}
                  </p>
                </div>
                <div className="text-left">
                  <p className="text-sm text-discord-gray">Expires</p>
                  <p className="text-lg font-semibold text-white">
                    {new Date(subscriptionInfo.subscription.expiresAt).toLocaleDateString('th-TH')}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Steps Indicator */}
        <div className="mb-12">
          <div className="flex justify-center items-center gap-4">
            {[1, 2, 3, 4].map((s) => (
              <div key={s} className="flex items-center">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                  step >= s ? 'bg-discord-blurple text-white' : 'bg-gray-700 text-gray-400'
                }`}>
                  {s}
                </div>
                {s < 4 && <div className={`w-16 h-1 ${step > s ? 'bg-discord-blurple' : 'bg-gray-700'}`} />}
              </div>
            ))}
          </div>
          <div className="flex justify-center gap-4 mt-2">
            <span className={`text-sm ${step >= 1 ? 'text-white' : 'text-gray-500'}`}>เลือก Package</span>
            <span className={`text-sm ${step >= 2 ? 'text-white' : 'text-gray-500'}`}>ชำระเงิน</span>
            <span className={`text-sm ${step >= 3 ? 'text-white' : 'text-gray-500'}`}>ใส่ Key</span>
            <span className={`text-sm ${step >= 4 ? 'text-white' : 'text-gray-500'}`}>เสร็จสิ้น</span>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-500/10 border border-red-500 rounded-lg p-4">
            <p className="text-red-400 text-center">{error}</p>
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="mb-6 bg-green-500/10 border border-green-500 rounded-lg p-4">
            <p className="text-green-400 text-center">{success}</p>
          </div>
        )}

        {/* Step 1: Package Selection */}
        {step === 1 && packages && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {Object.entries(packages).filter(([key]) => key !== 'trial').map(([key, pkg]) => (
              <div
                key={key}
                className="bg-discord-dark rounded-lg p-8 border-2 border-gray-700 hover:border-discord-blurple transition-all cursor-pointer transform hover:scale-105"
                onClick={() => handlePackageSelect(key)}
              >
                <div className="text-center">
                  <div className="text-discord-blurple mb-4">{getPackageIcon(key)}</div>
                  <h3 className="text-2xl font-bold text-white capitalize mb-2">{pkg.name}</h3>
                  <div className="text-4xl font-bold text-discord-blurple mb-4">
                    ฿{pkg.price}
                  </div>
                  <p className="text-discord-gray text-sm mb-6">{pkg.durationDays} วัน</p>
                  <ul className="text-left space-y-2 mb-6">
                    <li className="flex items-center gap-2 text-discord-gray">
                      <CheckCircleIcon className="w-5 h-5 text-green-500" />
                      {pkg.maxUsers === -1 ? 'Unlimited users' : `สูงสุด ${pkg.maxUsers} users`}
                    </li>
                    <li className="flex items-center gap-2 text-discord-gray">
                      <CheckCircleIcon className="w-5 h-5 text-green-500" />
                      {pkg.maxTicketsPerMonth === -1 ? 'Unlimited tickets/month' : `${pkg.maxTicketsPerMonth} tickets/month`}
                    </li>
                  </ul>
                  <button className="w-full bg-discord-blurple hover:bg-blue-600 text-white font-semibold py-3 rounded-lg transition-colors">
                    เลือก
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Step 2: Payment (QR + Slip Upload) */}
        {step === 2 && (
          <div className="max-w-2xl mx-auto bg-discord-dark rounded-lg p-8">
            <h2 className="text-2xl font-bold text-white mb-6 text-center">
              ชำระเงิน {packages[selectedPackage]?.price} บาท
            </h2>

            {/* QR Code */}
            {qrCode && (
              <div className="mb-8 text-center">
                <p className="text-discord-gray mb-4">สแกน QR Code เพื่อชำระเงิน</p>
                <img
                  src={qrCode.qrCode}
                  alt="PromptPay QR"
                  className="mx-auto max-w-xs border-4 border-white rounded-lg"
                />
              </div>
            )}

            {/* Upload Form */}
            <form onSubmit={handlePurchaseSubmit} className="space-y-6">
              <div>
                <label className="block text-white font-medium mb-2">Email *</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-gray-800 text-white px-4 py-3 rounded-lg outline-none focus:ring-2 focus:ring-discord-blurple"
                  required
                  placeholder="your@email.com"
                />
              </div>

              <div>
                <label className="block text-white font-medium mb-2">อัปโหลดสลิปโอนเงิน *</label>
                {slipPreview ? (
                  <div className="relative">
                    <img src={slipPreview} alt="Slip Preview" className="w-full rounded-lg" />
                    <button
                      type="button"
                      onClick={() => {
                        setSlipFile(null);
                        setSlipPreview(null);
                      }}
                      className="absolute top-2 right-2 bg-red-600 hover:bg-red-700 text-white p-2 rounded-full"
                    >
                      <XMarkIcon className="w-5 h-5" />
                    </button>
                  </div>
                ) : (
                  <label className="block w-full border-2 border-dashed border-gray-600 hover:border-discord-blurple rounded-lg p-8 text-center cursor-pointer transition-colors">
                    <ArrowUpTrayIcon className="w-12 h-12 text-gray-500 mx-auto mb-2" />
                    <p className="text-discord-gray">คลิกเพื่ออัปโหลดสลิป</p>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleSlipSelect}
                      className="hidden"
                      required
                    />
                  </label>
                )}
              </div>

              <div className="flex gap-4">
                <Link
                  href="/dashboard"
                  className="flex-1 bg-gray-800 hover:bg-gray-700 text-gray-300 font-semibold py-3 rounded-lg transition-colors text-center"
                >
                  ยกเลิก
                </Link>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 rounded-lg transition-colors"
                >
                  ย้อนกลับ
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="flex-1 bg-discord-blurple hover:bg-blue-600 text-white font-semibold py-3 rounded-lg transition-colors disabled:opacity-50"
                >
                  {processing ? 'กำลังดำเนินการ...' : 'ส่งข้อมูล'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Step 3: Enter Product Key */}
        {step === 3 && (
          <div className="max-w-2xl mx-auto bg-discord-dark rounded-lg p-8">
            <h2 className="text-2xl font-bold text-white mb-6 text-center">
              ใส่ Product Key เพื่อต่ออายุ
            </h2>

            <form onSubmit={handleRenewSubmit} className="space-y-6">
              <div>
                <label className="block text-white font-medium mb-2">Product Key *</label>
                <input
                  type="text"
                  value={productKey}
                  onChange={(e) => setProductKey(e.target.value)}
                  className="w-full bg-gray-800 text-white px-4 py-3 rounded-lg outline-none focus:ring-2 focus:ring-discord-blurple font-mono text-center text-lg"
                  required
                  placeholder="XXXX-XXXX-XXXX-XXXX"
                />
                <p className="text-sm text-discord-gray mt-2">
                  กรณีที่ซื้อผ่านระบบ Product Key จะถูกส่งไปที่ Email ที่ระบุ
                </p>
                <p className="text-sm text-yellow-400 mt-2">
                  💡 หากคุณมี Product Key อยู่แล้ว ใส่เพื่อต่ออายุทันที!
                </p>
              </div>

              <div className="flex gap-4">
                <Link
                  href="/dashboard"
                  className="flex-1 bg-gray-800 hover:bg-gray-700 text-gray-300 font-semibold py-3 rounded-lg transition-colors text-center"
                >
                  ยกเลิก
                </Link>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 rounded-lg transition-colors"
                >
                  ซื้อ Package ใหม่
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg transition-colors disabled:opacity-50"
                >
                  {processing ? 'กำลังต่ออายุ...' : 'ต่ออายุเลย!'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Step 4: Success */}
        {step === 4 && (
          <div className="max-w-2xl mx-auto bg-discord-dark rounded-lg p-8 text-center">
            <CheckCircleIcon className="w-20 h-20 text-green-500 mx-auto mb-6" />
            <h2 className="text-3xl font-bold text-white mb-4">ต่ออายุสำเร็จ! 🎉</h2>
            <p className="text-discord-gray text-lg mb-8">{success}</p>
            <Link
              href="/dashboard"
              className="inline-block bg-discord-blurple hover:bg-blue-600 text-white font-semibold px-8 py-3 rounded-lg transition-colors"
            >
              กลับไปยัง Dashboard
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
