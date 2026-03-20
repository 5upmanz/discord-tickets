'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import axios from 'axios';
import Image from 'next/image';
import { formatDistanceToNow } from 'date-fns';
import { LockClosedIcon, ExclamationTriangleIcon, ArrowPathIcon, CheckCircleIcon } from '@heroicons/react/24/outline';

export default function PublicTicketPage() {
  const params = useParams();
  const router = useRouter();
  const token = params.token;

  const [ticket, setTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reopening, setReopening] = useState(false);
  const [reopenSuccess, setReopenSuccess] = useState(false);

  useEffect(() => {
    fetchTicketData();
  }, [token]);

  const fetchTicketData = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/tickets/public/${token}`
      );
      setTicket(response.data.ticket);
      setMessages(response.data.messages);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching ticket:', err);
      setError(err.response?.data?.error || 'Failed to load ticket');
      setLoading(false);
    }
  };

  const getTicketUserAvatar = () => {
    if (ticket?.userAvatar) {
      // Check if userAvatar is already a full URL
      if (ticket.userAvatar.startsWith('http')) {
        return ticket.userAvatar;
      }
      // Otherwise, construct the URL from hash
      return `https://cdn.discordapp.com/avatars/${ticket.userId}/${ticket.userAvatar}.png`;
    }
    return 'https://cdn.discordapp.com/embed/avatars/0.png';
  };

  const getMessageAvatar = (msg) => {
    if (msg.authorAvatar) {
      // Check if authorAvatar is already a full URL
      if (msg.authorAvatar.startsWith('http')) {
        return msg.authorAvatar;
      }
      // Otherwise, construct the URL from hash
      return `https://cdn.discordapp.com/avatars/${msg.authorId}/${msg.authorAvatar}.png`;
    }
    return 'https://cdn.discordapp.com/embed/avatars/0.png';
  };

  const handleReopen = async () => {
    try {
      setReopening(true);
      setError(null);

      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/tickets/reopen/${token}`
      );

      console.log('Ticket reopened successfully:', response.data);
      setReopenSuccess(true);

      // Show success message for 3 seconds
      setTimeout(() => {
        setReopenSuccess(false);
      }, 5000);

    } catch (err) {
      console.error('Error reopening ticket:', err);
      setError(err.response?.data?.error || 'Failed to reopen ticket. Please try again.');
    } finally {
      setReopening(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-discord-darker flex items-center justify-center">
        <div className="text-white text-xl">Loading ticket...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-discord-darker flex items-center justify-center">
        <div className="bg-discord-dark rounded-lg p-8 max-w-md text-center">
          <ExclamationTriangleIcon className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Ticket Not Found</h1>
          <p className="text-discord-gray mb-4">{error}</p>
          <p className="text-sm text-discord-gray">
            The ticket access link may be invalid or expired.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-discord-darker">
      {/* Header */}
      <div className="bg-discord-dark border-b border-gray-700 px-6 py-4">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-3">
            <LockClosedIcon className="w-6 h-6 text-discord-gray" />
            <div>
              <h1 className="text-2xl font-bold text-white">
                Ticket #{ticket?.ticketNumber}
              </h1>
              <p className="text-sm text-discord-gray">
                Private ticket history - Read only
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Ticket Info & Messages */}
      <div className="max-w-6xl mx-auto p-6">
        <div className="bg-discord-dark rounded-lg overflow-hidden">
          {/* Ticket Header Info */}
          <div className="p-6 border-b border-gray-700">
            <div className="flex items-start gap-4">
              <Image
                src={getTicketUserAvatar()}
                alt={ticket?.username}
                width={60}
                height={60}
                className="rounded-full"
              />
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h2 className="text-xl font-semibold text-white">
                    {ticket?.username}
                  </h2>
                  <span className="bg-red-600 text-white text-xs px-2 py-1 rounded">
                    CLOSED
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-discord-gray">Created:</span>
                    <span className="text-white ml-2">
                      {ticket && formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                  <div>
                    <span className="text-discord-gray">Closed:</span>
                    <span className="text-white ml-2">
                      {ticket && formatDistanceToNow(new Date(ticket.closedAt), { addSuffix: true })}
                    </span>
                  </div>
                  <div>
                    <span className="text-discord-gray">Total Messages:</span>
                    <span className="text-white ml-2">
                      {ticket?.totalMessages || messages.length}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="p-6 max-h-[600px] overflow-y-auto custom-scrollbar">
            {messages.length === 0 ? (
              <div className="text-center text-discord-gray py-8">
                No messages in this ticket
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((msg) => (
                  <div key={msg._id} className="flex gap-3">
                    <Image
                      src={getMessageAvatar(msg)}
                      alt={msg.authorUsername}
                      width={40}
                      height={40}
                      className="rounded-full"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-white">
                          {msg.authorUsername}
                        </span>
                        {msg.isFromAdmin && (
                          <span className="bg-blue-600 text-white text-xs px-2 py-0.5 rounded">
                            ADMIN
                          </span>
                        )}
                        <span className="text-xs text-discord-gray">
                          {new Date(msg.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <div className="text-discord-gray break-words">
                        {msg.content}
                      </div>
                      {msg.attachments && msg.attachments.length > 0 && (
                        <div className="mt-2 space-y-2">
                          {msg.attachments.map((attachment, idx) => {
                            // Use localUrl if available, otherwise fallback to Discord CDN url
                            const attachmentUrl = attachment.localUrl
                              ? `${process.env.NEXT_PUBLIC_BACKEND_URL}${attachment.localUrl}`
                              : attachment.url;

                            return (
                              <div key={idx}>
                                {attachment.contentType?.startsWith('image/') ? (
                                  <a
                                    href={attachmentUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    <img
                                      src={attachmentUrl}
                                      alt={attachment.filename || attachment.name}
                                      className="max-w-sm rounded cursor-pointer hover:opacity-90"
                                    />
                                  </a>
                                ) : (
                                  <a
                                    href={attachmentUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-400 hover:underline text-sm"
                                  >
                                    📎 {attachment.filename || attachment.name}
                                  </a>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Reopen Ticket Section */}
        {!reopenSuccess && (
          <div className="mt-6 bg-discord-dark rounded-lg p-6 border border-gray-700">
            <div className="flex items-start gap-4">
              <ArrowPathIcon className="w-8 h-8 text-green-400 flex-shrink-0 mt-1" />
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-white mb-2">
                  Need more help with this issue?
                </h3>
                <p className="text-discord-gray mb-4">
                  You can reopen this ticket to continue the conversation. All previous messages will be restored in a new channel.
                </p>
                <button
                  onClick={handleReopen}
                  disabled={reopening}
                  className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-semibold px-6 py-3 rounded-lg transition-colors flex items-center gap-2"
                >
                  {reopening ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      <span>Reopening ticket...</span>
                    </>
                  ) : (
                    <>
                      <ArrowPathIcon className="w-5 h-5" />
                      <span>Reopen this ticket</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Success Message */}
        {reopenSuccess && (
          <div className="mt-6 bg-green-600/20 border border-green-500 rounded-lg p-6">
            <div className="flex items-center gap-3">
              <CheckCircleIcon className="w-8 h-8 text-green-400 flex-shrink-0" />
              <div>
                <h3 className="text-xl font-semibold text-white mb-1">
                  Ticket Reopened Successfully!
                </h3>
                <p className="text-green-200">
                  A new ticket channel has been created in Discord with all your previous messages. Please check your Discord server.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && !reopening && (
          <div className="mt-6 bg-red-600/20 border border-red-500 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <ExclamationTriangleIcon className="w-6 h-6 text-red-400 flex-shrink-0" />
              <p className="text-white">{error}</p>
            </div>
          </div>
        )}

        {/* Footer Note */}
        <div className="mt-6 text-center text-sm text-discord-gray">
          <LockClosedIcon className="w-4 h-4 inline mr-2" />
          This is a private read-only view of your ticket conversation.
        </div>
      </div>
    </div>
  );
}
