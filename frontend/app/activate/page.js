'use client';

import { useState, useEffect } from 'react';
import { useSession, signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  KeyIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  SparklesIcon
} from '@heroicons/react/24/outline';

export default function ActivatePage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [step, setStep] = useState(1); // 1: Login, 2: Enter Key, 3: Setup Workspace, 4: Success
  const [productKey, setProductKey] = useState('');
  const [keyInfo, setKeyInfo] = useState(null);
  const [workspaceName, setWorkspaceName] = useState('');
  const [workspaceSlug, setWorkspaceSlug] = useState('');
  const [slugAvailable, setSlugAvailable] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activatedWorkspace, setActivatedWorkspace] = useState(null);

  // Auto-advance to step 2 after login
  useEffect(() => {
    if (status === 'authenticated' && step === 1) {
      setStep(2);
    }
  }, [status, step]);

  // Auto-generate slug from workspace name
  useEffect(() => {
    if (workspaceName) {
      const slug = workspaceName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      setWorkspaceSlug(slug);
    }
  }, [workspaceName]);

  // Check slug availability
  useEffect(() => {
    const checkSlug = async () => {
      if (workspaceSlug.length >= 3) {
        try {
          const response = await axios.get(
            `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/activate/check-slug/${workspaceSlug}`
          );
          setSlugAvailable(response.data.available);
        } catch (error) {
          console.error('Error checking slug:', error);
        }
      } else {
        setSlugAvailable(null);
      }
    };

    const timer = setTimeout(checkSlug, 500);
    return () => clearTimeout(timer);
  }, [workspaceSlug]);

  const handleValidateKey = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/activate/validate`,
        { productKey: productKey.trim() }
      );

      setKeyInfo(response.data);
      setStep(3);
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid product key');
    } finally {
      setLoading(false);
    }
  };

  const handleActivate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/activate`,
        {
          productKey: productKey.trim(),
          workspaceName,
          workspaceSlug,
          discordId: session.user.discordId,
          username: session.user.name
        }
      );

      setActivatedWorkspace(response.data.workspace);
      setStep(4);

      // Re-login to refresh session with new workspace data
      // This will update needsActivation, workspaceId, globalRole in session
      setTimeout(async () => {
        await signIn('discord', { callbackUrl: '/dashboard' });
      }, 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to activate product key');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-discord-darker via-discord-dark to-discord-darker flex items-center justify-center p-4">
      <div className="max-w-2xl w-full">
        {/* Logo/Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <SparklesIcon className="w-12 h-12 text-discord-blurple" />
            <h1 className="text-4xl font-bold text-white">Ticket System</h1>
          </div>
          <p className="text-discord-gray text-lg">
            Activate your product key to get started
          </p>
        </div>

        {/* Main Card */}
        <div className="bg-discord-dark rounded-xl shadow-2xl overflow-hidden">
          {/* Progress Steps */}
          <div className="bg-gray-800 px-8 py-6">
            <div className="flex items-center justify-between">
              {[1, 2, 3, 4].map((num) => (
                <div key={num} className="flex items-center">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                    step >= num ? 'bg-discord-blurple text-white' : 'bg-gray-700 text-gray-400'
                  }`}>
                    {step > num ? <CheckCircleIcon className="w-6 h-6" /> : num}
                  </div>
                  {num < 4 && (
                    <div className={`w-20 h-1 mx-2 ${
                      step > num ? 'bg-discord-blurple' : 'bg-gray-700'
                    }`} />
                  )}
                </div>
              ))}
            </div>
            <div className="flex justify-between mt-2">
              <span className="text-xs text-discord-gray">Login</span>
              <span className="text-xs text-discord-gray">Key</span>
              <span className="text-xs text-discord-gray">Setup</span>
              <span className="text-xs text-discord-gray">Done</span>
            </div>
          </div>

          <div className="p-8">
            {/* Step 1: Login */}
            {step === 1 && (
              <div className="text-center py-8">
                <KeyIcon className="w-20 h-20 text-discord-blurple mx-auto mb-6" />
                <h2 className="text-2xl font-bold text-white mb-4">
                  Login to Continue
                </h2>
                <p className="text-discord-gray mb-8">
                  Sign in with Discord to activate your product key
                </p>
                <button
                  onClick={() => signIn('discord')}
                  disabled={status === 'loading'}
                  className="bg-discord-blurple hover:bg-blue-600 text-white font-bold py-3 px-8 rounded-lg transition-colors inline-flex items-center gap-2"
                >
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a12.64 12.64 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028a14.09 14.09 0 0 0 1.226-1.994a.076.076 0 0 0-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128a10.2 10.2 0 0 0 .372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/>
                  </svg>
                  Login with Discord
                </button>
              </div>
            )}

            {/* Step 2: Enter Product Key */}
            {step === 2 && (
              <form onSubmit={handleValidateKey} className="space-y-6">
                <div className="text-center mb-6">
                  <h2 className="text-2xl font-bold text-white mb-2">
                    Enter Product Key
                  </h2>
                  <p className="text-discord-gray">
                    Enter the product key you received
                  </p>
                </div>

                {error && (
                  <div className="bg-red-600/20 border border-red-600 rounded-lg p-4 flex items-center gap-3">
                    <ExclamationCircleIcon className="w-6 h-6 text-red-500" />
                    <p className="text-white">{error}</p>
                  </div>
                )}

                <div>
                  <label className="block text-white font-medium mb-2">
                    Product Key
                  </label>
                  <input
                    type="text"
                    value={productKey}
                    onChange={(e) => setProductKey(e.target.value.toUpperCase())}
                    placeholder="TRIAL-XXXX-XXXX-XXXX-XXXX"
                    className="w-full bg-gray-700 text-white px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple font-mono text-lg"
                    required
                    pattern="[A-Z]{3,10}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}"
                  />
                  <p className="text-xs text-discord-gray mt-2">
                    Format: PREFIX-XXXX-XXXX-XXXX-XXXX (e.g., TRIAL, PRO, ENT)
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading || !productKey}
                  className="w-full bg-discord-blurple hover:bg-blue-600 text-white font-bold py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Validating...' : 'Validate Key'}
                </button>
              </form>
            )}

            {/* Step 3: Setup Workspace */}
            {step === 3 && keyInfo && (
              <form onSubmit={handleActivate} className="space-y-6">
                <div className="text-center mb-6">
                  <CheckCircleIcon className="w-16 h-16 text-green-500 mx-auto mb-4" />
                  <h2 className="text-2xl font-bold text-white mb-2">
                    Key Validated!
                  </h2>
                  <div className="inline-block bg-gray-800 rounded-lg px-6 py-3 text-left">
                    <div className="text-sm text-discord-gray">Plan</div>
                    <div className="text-lg font-bold text-white capitalize">{keyInfo.plan}</div>
                    <div className="grid grid-cols-2 gap-4 mt-3 text-sm">
                      <div>
                        <span className="text-discord-gray">Max Users:</span>
                        <span className="text-white ml-2">{keyInfo.maxUsers}</span>
                      </div>
                      <div>
                        <span className="text-discord-gray">Valid Until:</span>
                        <span className="text-white ml-2">
                          {new Date(keyInfo.validUntil).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {error && (
                  <div className="bg-red-600/20 border border-red-600 rounded-lg p-4 flex items-center gap-3">
                    <ExclamationCircleIcon className="w-6 h-6 text-red-500" />
                    <p className="text-white">{error}</p>
                  </div>
                )}

                <div>
                  <label className="block text-white font-medium mb-2">
                    Workspace Name
                  </label>
                  <input
                    type="text"
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    placeholder="My Company"
                    className="w-full bg-gray-700 text-white px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
                    required
                    minLength={3}
                    maxLength={50}
                  />
                </div>

                <div>
                  <label className="block text-white font-medium mb-2">
                    Workspace Slug (URL)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={workspaceSlug}
                      onChange={(e) => setWorkspaceSlug(e.target.value.toLowerCase())}
                      placeholder="my-company"
                      className="flex-1 bg-gray-700 text-white px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple font-mono"
                      required
                      pattern="[a-z0-9-]+"
                      minLength={3}
                      maxLength={30}
                    />
                    {slugAvailable !== null && (
                      <div>
                        {slugAvailable ? (
                          <CheckCircleIcon className="w-6 h-6 text-green-500" />
                        ) : (
                          <ExclamationCircleIcon className="w-6 h-6 text-red-500" />
                        )}
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-discord-gray mt-2">
                    Only lowercase letters, numbers, and hyphens (3-30 characters)
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading || !workspaceName || !workspaceSlug || slugAvailable === false}
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Activating...' : 'Activate Workspace'}
                </button>
              </form>
            )}

            {/* Step 4: Success */}
            {step === 4 && activatedWorkspace && (
              <div className="text-center py-8">
                <div className="mb-6">
                  <div className="w-24 h-24 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CheckCircleIcon className="w-16 h-16 text-white" />
                  </div>
                  <h2 className="text-3xl font-bold text-white mb-2">
                    Welcome to {activatedWorkspace.workspaceName}!
                  </h2>
                  <p className="text-discord-gray mb-6">
                    Your workspace has been activated successfully
                  </p>
                </div>

                <div className="bg-gray-800 rounded-lg p-6 mb-6 text-left">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <div className="text-discord-gray mb-1">Workspace ID</div>
                      <div className="text-white font-mono">{activatedWorkspace.workspaceId}</div>
                    </div>
                    <div>
                      <div className="text-discord-gray mb-1">Plan</div>
                      <div className="text-white font-bold capitalize">{activatedWorkspace.plan}</div>
                    </div>
                    <div>
                      <div className="text-discord-gray mb-1">Slug</div>
                      <div className="text-white font-mono">{activatedWorkspace.workspaceSlug}</div>
                    </div>
                    <div>
                      <div className="text-discord-gray mb-1">Expires</div>
                      <div className="text-white">
                        {new Date(activatedWorkspace.expiresAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                </div>

                <p className="text-discord-gray mb-4">
                  Redirecting to login to refresh session...
                </p>

                <button
                  onClick={() => signIn('discord', { callbackUrl: '/dashboard' })}
                  className="bg-discord-blurple hover:bg-blue-600 text-white font-bold py-3 px-8 rounded-lg transition-colors"
                >
                  Go to Dashboard Now
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-6 text-discord-gray text-sm">
          <p>Need help? Contact support for assistance</p>
        </div>
      </div>
    </div>
  );
}
