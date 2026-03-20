'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import Link from 'next/link';
import {
  CheckCircleIcon,
  SparklesIcon,
  RocketLaunchIcon,
  ShieldCheckIcon,
  ClockIcon,
  EnvelopeIcon,
  ArrowUpTrayIcon,
  XMarkIcon,
  BuildingLibraryIcon,
  CreditCardIcon,
  UserIcon,
  BanknotesIcon,
  QrCodeIcon,
  ExclamationTriangleIcon,
  DevicePhoneMobileIcon,
  CurrencyDollarIcon,
  ExclamationCircleIcon,
  GiftIcon
} from '@heroicons/react/24/outline';
import { CheckCircleIcon as CheckCircleSolidIcon } from '@heroicons/react/24/solid';

export default function PurchasePage() {
  const router = useRouter();
  const [packages, setPackages] = useState(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(1); // 1: Package selection, 2: Upload slip, 3: Processing, 4: Success
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [email, setEmail] = useState('');
  const [slipFile, setSlipFile] = useState(null);
  const [slipPreview, setSlipPreview] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [orderResult, setOrderResult] = useState(null);
  const [qrCode, setQrCode] = useState(null);
  const [loadingQR, setLoadingQR] = useState(false);

  useEffect(() => {
    fetchPackages();
  }, []);

  const fetchPackages = async () => {
    try {
      const response = await axios.get(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/orders/packages`);
      setPackages(response.data.packages);
    } catch (err) {
      console.error('Error fetching packages:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePackageSelect = async (packageType) => {
    setSelectedPackage(packageType);

    // Trial package goes directly to email input (step 5)
    if (packageType === 'trial') {
      setStep(5);
      return;
    }

    setStep(2);

    // Fetch QR Code for paid packages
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

  const handleTrialSubmit = async (e) => {
    e.preventDefault();

    if (!email) {
      setError('กรุณากรอก Email');
      return;
    }

    try {
      setProcessing(true);
      setError(null);
      setStep(3);

      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/orders/trial`,
        { email }
      );

      setOrderResult(response.data);
      setStep(4);

    } catch (err) {
      console.error('Error creating trial:', err);
      setError(err.response?.data?.error || 'เกิดข้อผิดพลาดในการดำเนินการ');
      setStep(5);
    } finally {
      setProcessing(false);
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

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email || !slipFile) {
      setError('กรุณากรอก Email และอัปโหลดสลิป');
      return;
    }

    try {
      setProcessing(true);
      setError(null);
      setStep(3);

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

      setOrderResult(response.data);
      setStep(4);

    } catch (err) {
      console.error('Error creating order:', err);
      setError(err.response?.data?.error || 'เกิดข้อผิดพลาดในการดำเนินการ');
      setStep(2);
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <div className="text-white text-xl">กำลังโหลด...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 py-12 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <Link href="/" className="text-white hover:text-purple-300 inline-block mb-6">
            ← กลับหน้าแรก
          </Link>
          <h1 className="text-5xl font-bold text-white mb-4">
            เลือกแพ็กเกจที่เหมาะกับคุณ
          </h1>
          <p className="text-xl text-purple-200">
            จัดการ Ticket ได้อย่างมีประสิทธิภาพด้วย Discord Bot
          </p>
        </div>

        {/* Step 1: Package Selection */}
        {step === 1 && packages && (
          <div className="space-y-8">
            {/* Trial Package - Full Width */}
            {packages.trial && (
              <div className="max-w-5xl mx-auto bg-gradient-to-r from-green-600/20 to-emerald-600/20 backdrop-blur-lg rounded-2xl p-6 border border-green-400/50 hover:border-green-400 transition-all">
                <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                  <div className="flex items-center gap-4">
                    <GiftIcon className="w-12 h-12 text-green-400" />
                    <div>
                      <h2 className="text-2xl font-bold text-white">{packages.trial.name}</h2>
                      <p className="text-green-200">ทดลองใช้งานฟรี 7 วัน - ทุกฟีเจอร์ไม่จำกัด</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-green-400">ฟรี</div>
                      <div className="text-sm text-green-200">ไม่มีค่าใช้จ่าย</div>
                    </div>
                    <button
                      onClick={() => handlePackageSelect('trial')}
                      className="bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-8 rounded-lg transition-colors"
                    >
                      ทดลองใช้ฟรี
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Paid Packages */}
            <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
              {/* Pro Package */}
              <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 hover:border-purple-400 transition-all hover:scale-105">
                <div className="text-center mb-6">
                  <SparklesIcon className="w-16 h-16 text-purple-400 mx-auto mb-4" />
                  <h2 className="text-3xl font-bold text-white mb-2">{packages.pro.name}</h2>
                  <div className="text-5xl font-bold text-purple-400 mb-2">
                    ฿{packages.pro.price}
                    <span className="text-xl text-purple-200">/เดือน</span>
                  </div>
                </div>

                <ul className="space-y-4 mb-8">
                  {packages.pro.features.map((feature, idx) => (
                    <li key={idx} className="flex items-center gap-3 text-white">
                      <CheckCircleIcon className="w-5 h-5 text-green-400 flex-shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => handlePackageSelect('pro')}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-4 rounded-lg transition-colors"
                >
                  เลือกแพ็กเกจนี้
                </button>
              </div>

              {/* Enterprise Package */}
              <div className="bg-gradient-to-br from-purple-600 to-blue-600 rounded-2xl p-8 border-4 border-yellow-400 hover:scale-105 transition-all relative">
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <span className="bg-yellow-400 text-purple-900 px-6 py-1 rounded-full text-sm font-bold">
                    แนะนำ
                  </span>
                </div>

                <div className="text-center mb-6">
                  <RocketLaunchIcon className="w-16 h-16 text-yellow-300 mx-auto mb-4" />
                  <h2 className="text-3xl font-bold text-white mb-2">{packages.enterprise.name}</h2>
                  <div className="text-5xl font-bold text-white mb-2">
                    ฿{packages.enterprise.price}
                    <span className="text-xl text-purple-200">/เดือน</span>
                  </div>
                </div>

                <ul className="space-y-4 mb-8">
                  {packages.enterprise.features.map((feature, idx) => (
                    <li key={idx} className="flex items-center gap-3 text-white">
                      <CheckCircleIcon className="w-5 h-5 text-yellow-300 flex-shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => handlePackageSelect('enterprise')}
                  className="w-full bg-white text-purple-600 hover:bg-purple-50 font-bold py-4 rounded-lg transition-colors"
                >
                  เลือกแพ็กเกจนี้
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Upload Slip */}
        {step === 2 && selectedPackage && (
          <div className="max-w-4xl mx-auto bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20">
            <h2 className="text-3xl font-bold text-white mb-6 text-center">
              ชำระเงิน {packages[selectedPackage].name} Package
            </h2>

            <div className="grid md:grid-cols-2 gap-6 mb-6">
              {/* Payment Info */}
              <div className="bg-white/5 rounded-lg p-6">
                <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                  <CreditCardIcon className="w-6 h-6 text-purple-400" />
                  ข้อมูลการโอนเงิน
                </h3>
                <div className="space-y-3 text-purple-200">
                  <div className="flex items-center gap-3">
                    {/* TTB Bank Logo */}
                    <img
                      src="https://www.ttbbank.com/global/assets/img/media-img/logottb_download.png"
                      alt="TTB Bank"
                      className="w-10 h-10 object-contain flex-shrink-0"
                    />
                    <div>
                      <span className="text-purple-300 text-sm">ธนาคาร</span>
                      <p className="text-white font-medium">ธนาคารทหารไทยธนชาต (TTB)</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <CreditCardIcon className="w-6 h-6 text-purple-400 flex-shrink-0" />
                    <div>
                      <span className="text-purple-300 text-sm">เลขที่บัญชี</span>
                      <p className="text-white font-medium font-mono">760-2-97867-3</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <UserIcon className="w-6 h-6 text-purple-400 flex-shrink-0" />
                    <div>
                      <span className="text-purple-300 text-sm">ชื่อบัญชี</span>
                      <p className="text-white font-medium">MR.SAKSIT MANEESRI</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 mt-4 pt-4 border-t border-white/10">
                    <BanknotesIcon className="w-8 h-8 text-yellow-300 flex-shrink-0" />
                    <div>
                      <span className="text-purple-300 text-sm">จำนวนเงินที่ต้องโอน</span>
                      <p className="text-2xl font-bold text-yellow-300">฿{packages[selectedPackage].price}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* QR Code */}
              <div className="bg-white/5 rounded-lg p-6 text-center">
                <h3 className="text-xl font-bold text-white mb-4 flex items-center justify-center gap-2">
                  <QrCodeIcon className="w-6 h-6 text-purple-400" />
                  สแกนจ่ายผ่าน PromptPay
                </h3>
                {loadingQR ? (
                  <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-purple-400"></div>
                  </div>
                ) : qrCode ? (
                  <div>
                    <img
                      src={qrCode.qrCode}
                      alt="PromptPay QR Code"
                      className="w-64 h-64 mx-auto bg-white rounded-lg p-2"
                    />
                    <p className="text-purple-200 text-sm mt-3">
                      สแกน QR นี้เพื่อโอนเงิน ฿{qrCode.amount}
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-64 text-red-400">
                    <ExclamationCircleIcon className="w-16 h-16 mb-3" />
                    <p className="font-medium">ไม่สามารถโหลด QR Code ได้</p>
                    <p className="text-sm text-red-300 mt-1">กรุณาโอนเงินตามข้อมูลธนาคาร</p>
                    <button
                      type="button"
                      onClick={() => handlePackageSelect(selectedPackage)}
                      className="mt-3 text-sm text-purple-300 hover:text-white underline"
                    >
                      ลองโหลดใหม่
                    </button>
                  </div>
                )}
              </div>
            </div>

            {error && (
              <div className="bg-red-500/20 border border-red-500 rounded-lg p-4 mb-6 text-white flex items-center gap-3">
                <ExclamationTriangleIcon className="w-6 h-6 text-red-400 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Email Input */}
              <div>
                <label className="block text-white font-medium mb-2">
                  <EnvelopeIcon className="w-5 h-5 inline mr-2" />
                  อีเมลสำหรับรับ Product Key
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@email.com"
                  className="w-full bg-white/10 border border-white/30 rounded-lg px-4 py-3 text-white placeholder-purple-300 focus:outline-none focus:border-purple-400"
                  required
                />
                <p className="text-sm text-purple-200 mt-2">
                  * Product Key จะถูกส่งไปยังอีเมลนี้
                </p>
              </div>

              {/* Slip Upload */}
              <div>
                <label className="block text-white font-medium mb-2">
                  <ArrowUpTrayIcon className="w-5 h-5 inline mr-2" />
                  อัปโหลดสลิปการโอนเงิน
                </label>

                {!slipPreview ? (
                  <label className="block w-full border-2 border-dashed border-white/30 rounded-lg p-8 text-center cursor-pointer hover:border-purple-400 transition-colors">
                    <ArrowUpTrayIcon className="w-16 h-16 text-purple-300 mx-auto mb-4" />
                    <p className="text-white mb-2">คลิกเพื่อเลือกรูปภาพสลิป</p>
                    <p className="text-sm text-purple-200">รองรับ PNG, JPG (สูงสุด 5MB)</p>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/jpg"
                      onChange={handleSlipSelect}
                      className="hidden"
                      required
                    />
                  </label>
                ) : (
                  <div className="relative">
                    <img
                      src={slipPreview}
                      alt="Slip preview"
                      className="w-full rounded-lg border border-white/30"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setSlipFile(null);
                        setSlipPreview(null);
                      }}
                      className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white p-2 rounded-full"
                    >
                      <XMarkIcon className="w-5 h-5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Submit Button */}
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex-1 bg-white/10 hover:bg-white/20 text-white font-bold py-4 rounded-lg transition-colors"
                >
                  ← ย้อนกลับ
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-bold py-4 rounded-lg transition-colors disabled:opacity-50"
                >
                  {processing ? 'กำลังดำเนินการ...' : 'ยืนยันการสั่งซื้อ'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Step 3: Processing */}
        {step === 3 && (
          <div className="max-w-2xl mx-auto bg-white/10 backdrop-blur-lg rounded-2xl p-12 border border-white/20 text-center">
            <div className="animate-spin rounded-full h-20 w-20 border-b-4 border-purple-400 mx-auto mb-6"></div>
            <h2 className="text-3xl font-bold text-white mb-4">
              {selectedPackage === 'trial' ? 'กำลังสร้าง Trial Key...' : 'กำลังตรวจสอบสลิป...'}
            </h2>
            <p className="text-purple-200 mb-4">
              {selectedPackage === 'trial'
                ? 'กรุณารอสักครู่ ระบบกำลังสร้าง Product Key ให้คุณ'
                : 'กรุณารอสักครู่ ระบบกำลังตรวจสอบการชำระเงินของคุณ'}
            </p>
            <div className="text-sm text-purple-300">
              <ClockIcon className="w-5 h-5 inline mr-2" />
              {selectedPackage === 'trial' ? 'ใช้เวลาไม่เกิน 5 วินาที' : 'อาจใช้เวลาประมาณ 10-30 วินาที'}
            </div>
          </div>
        )}

        {/* Step 4: Success */}
        {step === 4 && orderResult && (
          <div className="max-w-2xl mx-auto bg-white/10 backdrop-blur-lg rounded-2xl p-12 border border-white/20 text-center">
            <CheckCircleSolidIcon className="w-24 h-24 text-green-400 mx-auto mb-6" />
            <h2 className="text-4xl font-bold text-white mb-4">
              {selectedPackage === 'trial' ? 'เปิดใช้งาน Trial สำเร็จ!' : 'สั่งซื้อสำเร็จ!'}
            </h2>
            <p className="text-xl text-purple-200 mb-6">
              ขอบคุณที่เลือกใช้บริการของเรา
            </p>

            <div className="bg-white/5 rounded-lg p-6 mb-6">
              <div className="text-sm text-purple-300 mb-2">Order ID</div>
              <div className="text-lg font-mono text-white mb-4">{orderResult.orderId}</div>

              <div className="text-sm text-purple-300 mb-2">Product Key</div>
              <div className="text-2xl font-bold font-mono text-yellow-300 mb-4">
                {orderResult.productKey}
              </div>

              <div className="text-sm text-purple-300 mb-2">Email</div>
              <div className="text-lg text-white">{orderResult.email}</div>

              {selectedPackage === 'trial' && (
                <div className="mt-4 pt-4 border-t border-white/10">
                  <div className="text-sm text-purple-300 mb-2">ระยะเวลาทดลองใช้</div>
                  <div className="text-lg text-green-400 font-medium">7 วัน (Unlimited ทุกฟีเจอร์)</div>
                </div>
              )}
            </div>

            <div className="bg-green-500/20 border border-green-500 rounded-lg p-4 mb-6 text-white flex items-center justify-center gap-2">
              <EnvelopeIcon className="w-5 h-5 text-green-400" />
              Product Key ถูกส่งไปยังอีเมลของคุณแล้ว!
            </div>

            <button
              onClick={() => router.push('/activate')}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-4 rounded-lg transition-colors mb-4"
            >
              เริ่มใช้งานเลย →
            </button>

            <Link
              href="/"
              className="text-purple-300 hover:text-white"
            >
              กลับหน้าแรก
            </Link>
          </div>
        )}

        {/* Step 5: Trial Email Input */}
        {step === 5 && (
          <div className="max-w-xl mx-auto bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-green-400/50">
            <div className="text-center mb-6">
              <GiftIcon className="w-16 h-16 text-green-400 mx-auto mb-4" />
              <h2 className="text-3xl font-bold text-white mb-2">ทดลองใช้งานฟรี</h2>
              <p className="text-purple-200">กรอกอีเมลเพื่อรับ Product Key สำหรับทดลองใช้งาน 7 วัน</p>
            </div>

            {error && (
              <div className="bg-red-500/20 border border-red-500 rounded-lg p-4 mb-6 text-white flex items-center gap-3">
                <ExclamationTriangleIcon className="w-6 h-6 text-red-400 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleTrialSubmit} className="space-y-6">
              <div>
                <label className="block text-white font-medium mb-2">
                  <EnvelopeIcon className="w-5 h-5 inline mr-2" />
                  อีเมลสำหรับรับ Product Key
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@email.com"
                  className="w-full bg-white/10 border border-white/30 rounded-lg px-4 py-3 text-white placeholder-purple-300 focus:outline-none focus:border-green-400"
                  required
                />
                <p className="text-sm text-purple-200 mt-2">
                  * Product Key จะถูกส่งไปยังอีเมลนี้
                </p>
              </div>

              <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 text-green-200 text-sm">
                <div className="flex items-start gap-2">
                  <CheckCircleIcon className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-green-300">สิ่งที่คุณจะได้รับ:</p>
                    <ul className="mt-2 space-y-1">
                      <li>• ทดลองใช้งาน 7 วัน</li>
                      <li>• Unlimited Tickets</li>
                      <li>• Unlimited Users</li>
                      <li>• ทุกฟีเจอร์เปิดใช้งาน</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex-1 bg-white/10 hover:bg-white/20 text-white font-bold py-4 rounded-lg transition-colors"
                >
                  ← ย้อนกลับ
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="flex-1 bg-green-500 hover:bg-green-600 text-white font-bold py-4 rounded-lg transition-colors disabled:opacity-50"
                >
                  {processing ? 'กำลังดำเนินการ...' : 'รับ Trial Key ฟรี'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
