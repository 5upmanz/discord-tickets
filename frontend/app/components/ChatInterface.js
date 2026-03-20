'use client';

import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import Image from 'next/image';
import { formatDistanceToNow } from 'date-fns';
import {
  LockClosedIcon,
  TrashIcon,
  PaperClipIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline';

export default function ChatInterface({ ticket, socket, session, onClose, readOnly = false }) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [viewImageUrl, setViewImageUrl] = useState(null); // For image modal
  const [deleteConfirmMessageId, setDeleteConfirmMessageId] = useState(null); // For delete confirmation
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);

  // Fetch messages when ticket changes
  useEffect(() => {
    if (ticket) {
      fetchMessages();

      // Join socket room for this ticket
      if (socket) {
        socket.emit('join_ticket', ticket._id);
      }
    }

    return () => {
      // Leave socket room
      if (socket && ticket) {
        socket.emit('leave_ticket', ticket._id);
      }
    };
  }, [ticket?._id, socket]);

  // Listen for new messages via Socket.io
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (data) => {
      if (data.ticketId === ticket._id) {
        // Check if message already exists (prevent duplicates)
        setMessages((prev) => {
          const messageExists = prev.some(
            (msg) => msg._id === data.message._id || msg.messageId === data.message.messageId
          );

          if (messageExists) {
            console.log('⚠️ Message already exists, skipping:', data.message._id);
            return prev;
          }

          console.log('✅ Adding new message:', data.message._id);
          return [...prev, data.message];
        });
      }
    };

    // Listen for message deletions
    const handleMessageDeleted = (data) => {
      if (data.ticketId === ticket._id) {
        console.log('🗑️ Message deleted:', data.messageId);
        setMessages((prev) => prev.filter(msg => msg.messageId !== data.messageId));
      }
    };

    socket.on('new_message', handleNewMessage);
    socket.on('message_deleted', handleMessageDeleted);

    return () => {
      socket.off('new_message', handleNewMessage);
      socket.off('message_deleted', handleMessageDeleted);
    };
  }, [socket, ticket?._id]);

  // Handle paste event for images
  useEffect(() => {
    const handlePaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          e.preventDefault();
          const file = items[i].getAsFile();
          if (file) {
            handleImageSelect(file);
          }
          break;
        }
      }
    };

    const textarea = textareaRef.current;
    if (textarea) {
      textarea.addEventListener('paste', handlePaste);
    }

    return () => {
      if (textarea) {
        textarea.removeEventListener('paste', handlePaste);
      }
    };
  }, []);

  // Auto-scroll to bottom
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchMessages = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/messages/${ticket._id}`
      );
      setMessages(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching messages:', error);
      setLoading(false);
    }
  };

  const handleImageSelect = (file) => {
    if (file && file.type.startsWith('image/')) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    } else {
      alert('Please select an image file');
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      handleImageSelect(file);
    }
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if ((!newMessage.trim() && !imageFile) || sending) return;

    setSending(true);

    try {
      const formData = new FormData();
      formData.append('ticketId', ticket._id);
      formData.append('content', newMessage);
      formData.append('adminId', session.user.discordId);
      formData.append('adminUsername', session.user.name);

      const avatarUrl = session.user.avatar
        ? `https://cdn.discordapp.com/avatars/${session.user.discordId}/${session.user.avatar}.png`
        : null;

      if (avatarUrl) {
        formData.append('adminAvatar', avatarUrl);
      }

      if (imageFile) {
        formData.append('image', imageFile);
      }

      await axios.post(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/webhook/send`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        }
      );

      setNewMessage('');
      clearImage();
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleDeleteMessage = async (messageId) => {
    try {
      await axios.delete(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/messages/${messageId}`
      );
      setDeleteConfirmMessageId(null); // Close modal
    } catch (error) {
      console.error('Error deleting message:', error);
      alert('Failed to delete message');
      setDeleteConfirmMessageId(null);
    }
  };

  const getAvatarUrl = (message) => {
    if (message.authorAvatar) {
      if (message.authorAvatar.startsWith('http')) {
        return message.authorAvatar;
      }
      return `https://cdn.discordapp.com/avatars/${message.authorId}/${message.authorAvatar}.png`;
    }
    return 'https://cdn.discordapp.com/embed/avatars/0.png';
  };

  const getTicketUserAvatar = () => {
    if (ticket.userAvatar) {
      return `https://cdn.discordapp.com/avatars/${ticket.userId}/${ticket.userAvatar}.png`;
    }
    return 'https://cdn.discordapp.com/embed/avatars/0.png';
  };

  // Safe date formatting with fallback
  const formatMessageTime = (createdAt) => {
    try {
      if (!createdAt) return 'just now';
      const date = new Date(createdAt);
      if (isNaN(date.getTime())) return 'just now';
      return formatDistanceToNow(date, { addSuffix: true });
    } catch (error) {
      return 'just now';
    }
  };

  return (
    <div className="bg-discord-dark rounded-lg flex flex-col h-[600px]">
      {/* Header */}
      <div className="p-4 border-b border-gray-700 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Image
            src={getTicketUserAvatar()}
            alt={ticket.username}
            width={40}
            height={40}
            className="rounded-full"
          />
          <div>
            <h3 className="text-white font-semibold">
              Ticket #{ticket.ticketNumber} - {ticket.username}
            </h3>
            <p className="text-discord-gray text-sm">
              {readOnly
                ? `Closed ${formatDistanceToNow(new Date(ticket.closedAt || ticket.createdAt), { addSuffix: true })}`
                : `Created ${formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}`
              }
            </p>
          </div>
        </div>

        {!readOnly && onClose && (
          <button
            onClick={onClose}
            className="bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
          >
            <LockClosedIcon className="w-4 h-4" />
            <span>Close Ticket</span>
          </button>
        )}

        {readOnly && (
          <span className="bg-red-600 text-white text-sm px-4 py-2 rounded-lg font-medium">
            CLOSED
          </span>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
        {loading ? (
          <div className="text-center text-discord-gray">Loading messages...</div>
        ) : messages.length === 0 ? (
          <div className="text-center text-discord-gray">No messages yet</div>
        ) : (
          <div className="space-y-4">
            {messages.map((message, index) => (
              <div key={message._id || index} className="flex gap-3 group">
                <Image
                  src={getAvatarUrl(message)}
                  alt={message.authorUsername}
                  width={40}
                  height={40}
                  className="rounded-full h-10"
                />

                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`font-semibold ${
                      message.isFromAdmin ? 'text-discord-blurple' : 'text-white'
                    }`}>
                      {message.isFromAdmin ? `Admin ${message.authorUsername}` : message.authorUsername}
                    </span>
                    <span className="text-discord-gray text-xs">
                      {formatMessageTime(message.createdAt)}
                    </span>
                    {message.isFromWeb && (
                      <span className="text-xs bg-discord-blurple px-2 py-0.5 rounded text-white">
                        WEB
                      </span>
                    )}
                    {!readOnly && message.isFromAdmin && message.authorId === session?.user?.discordId && (
                      <button
                        onClick={() => setDeleteConfirmMessageId(message.messageId)}
                        className="opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-400 text-xs ml-2 transition-opacity flex items-center gap-1"
                        title="Delete message"
                      >
                        <TrashIcon className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>

                  {message.content && <div className="text-white">{message.content}</div>}

                  {message.attachments && message.attachments.length > 0 && (
                    <div className="mt-2 space-y-2">
                      {message.attachments.map((att, i) => {
                        // Use local URL if available, fallback to Discord CDN URL
                        const imageUrl = att.localUrl || att.url;

                        // Check if it's an image
                        const isImage = imageUrl && (
                          imageUrl.match(/\.(jpg|jpeg|png|gif|webp)$/i) ||
                          att.filename?.match(/\.(jpg|jpeg|png|gif|webp)$/i)
                        );

                        if (isImage) {
                          return (
                            <div key={i} className="max-w-md">
                              <img
                                src={`${process.env.NEXT_PUBLIC_BACKEND_URL}${imageUrl.startsWith('/') ? imageUrl : '/' + imageUrl}`}
                                alt={att.filename || 'Attachment'}
                                className="rounded-lg max-w-full h-auto hover:opacity-80 transition-opacity cursor-pointer"
                                onClick={() => setViewImageUrl(`${process.env.NEXT_PUBLIC_BACKEND_URL}${imageUrl.startsWith('/') ? imageUrl : '/' + imageUrl}`)}
                              />
                            </div>
                          );
                        } else {
                          return (
                            <a
                              key={i}
                              href={imageUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-discord-blurple hover:underline text-sm flex items-center gap-1"
                            >
                              <PaperClipIcon className="w-4 h-4" />
                              <span>{att.filename || 'Attachment'}</span>
                            </a>
                          );
                        }
                      })}
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Image Preview */}
      {!readOnly && imagePreview && (
        <div className="px-4 pb-2">
          <div className="relative inline-block">
            <img
              src={imagePreview}
              alt="Preview"
              className="max-h-32 rounded-lg"
            />
            <button
              onClick={clearImage}
              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-600"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Input */}
      {!readOnly && (
        <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-700">
          <div className="flex gap-2 items-end">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="bg-gray-700 hover:bg-gray-600 text-white px-3 py-2 rounded-lg transition-colors shrink-0"
              title="Attach image"
            >
              <PaperClipIcon className="w-5 h-5" />
            </button>
            <textarea
              ref={textareaRef}
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage(e);
                }
              }}
              placeholder="Type your message or paste an image (Ctrl+V)..."
              disabled={sending}
              rows={1}
              className="flex-1 bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple disabled:opacity-50 resize-none"
            />
            <button
              type="submit"
              disabled={(!newMessage.trim() && !imageFile) || sending}
              className="bg-discord-blurple hover:bg-blue-600 text-white font-medium px-6 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
            >
              {sending ? '...' : 'Send'}
            </button>
          </div>
          <p className="text-xs text-discord-gray mt-2 flex items-center gap-1">
            <InformationCircleIcon className="w-4 h-4" />
            <span>Tip: Paste images with Ctrl+V or click the attach button</span>
          </p>
        </form>
      )}

      {/* Image Viewer Modal */}
      {viewImageUrl && (
        <div
          className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4"
          onClick={() => setViewImageUrl(null)}
        >
          <div className="relative max-w-7xl max-h-full">
            <button
              onClick={() => setViewImageUrl(null)}
              className="absolute -top-10 right-0 text-white text-2xl hover:text-gray-300 bg-red-600 hover:bg-red-700 w-10 h-10 rounded-full flex items-center justify-center transition-colors"
            >
              ×
            </button>
            <img
              src={viewImageUrl}
              alt="Full size"
              className="max-w-full max-h-[90vh] w-auto h-auto rounded-lg object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmMessageId && (
        <div
          className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center p-4"
          onClick={() => setDeleteConfirmMessageId(null)}
        >
          <div
            className="bg-discord-dark rounded-lg p-6 max-w-md w-full border border-gray-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-4">
              <ExclamationTriangleIcon className="w-8 h-8 text-yellow-500" />
              <h3 className="text-xl font-bold text-white">ลบข้อความ</h3>
            </div>
            <p className="text-discord-gray mb-6">
              คุณแน่ใจหรือไม่ที่จะลบข้อความนี้? การดำเนินการนี้ไม่สามารถย้อนกลับได้
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setDeleteConfirmMessageId(null)}
                className="bg-gray-700 hover:bg-gray-600 text-white font-medium px-4 py-2 rounded-lg transition-colors"
              >
                ยกเลิก
              </button>
              <button
                onClick={() => handleDeleteMessage(deleteConfirmMessageId)}
                className="bg-red-600 hover:bg-red-700 text-white font-medium px-4 py-2 rounded-lg transition-colors"
              >
                ลบ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
