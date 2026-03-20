'use client';

import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { XCircleIcon, KeyIcon } from '@heroicons/react/24/outline';

function AuthErrorContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const error = searchParams.get('error');

  // Check if this is a new user who needs to activate
  const isAccessDenied = error === 'AccessDenied';

  return (
    <div className="min-h-screen flex items-center justify-center bg-discord-darker">
      <div className="text-center max-w-md px-4">
        {isAccessDenied ? (
          <>
            <KeyIcon className="w-24 h-24 text-yellow-500 mx-auto mb-4" />
            <h1 className="text-3xl font-bold text-white mb-4">ยังไม่มี Product Key?</h1>
            <p className="text-discord-gray mb-8">
              คุณยังไม่ได้ Activate Product Key กรุณาซื้อหรือขอทดลองใช้งานก่อน
            </p>
            <div className="space-y-4">
              <button
                onClick={() => router.push('/purchase')}
                className="w-full bg-discord-blurple hover:bg-blue-600 text-white font-bold py-3 px-6 rounded-lg transition-colors"
              >
                ซื้อ Product Key
              </button>
              <button
                onClick={() => router.push('/activate')}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-lg transition-colors"
              >
                มี Key แล้ว - Activate เลย
              </button>
              <button
                onClick={() => router.push('/')}
                className="w-full bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-6 rounded-lg transition-colors"
              >
                กลับหน้าแรก
              </button>
            </div>
          </>
        ) : (
          <>
            <XCircleIcon className="w-24 h-24 text-red-500 mx-auto mb-4" />
            <h1 className="text-3xl font-bold text-white mb-4">เกิดข้อผิดพลาด</h1>
            <p className="text-discord-gray mb-8">
              {error === 'Configuration' && 'ระบบมีปัญหาในการตั้งค่า กรุณาติดต่อผู้ดูแลระบบ'}
              {error === 'Verification' && 'ไม่สามารถยืนยันตัวตนได้ กรุณาลองใหม่อีกครั้ง'}
              {!error && 'เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ'}
            </p>
            <button
              onClick={() => router.push('/')}
              className="bg-discord-blurple hover:bg-blue-600 text-white font-bold py-2 px-6 rounded-lg transition-colors"
            >
              กลับหน้าแรก
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function AuthError() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-discord-darker">
        <div className="text-white text-xl">Loading...</div>
      </div>
    }>
      <AuthErrorContent />
    </Suspense>
  );
}
