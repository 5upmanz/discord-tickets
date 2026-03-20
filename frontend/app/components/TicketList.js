'use client';

import Image from 'next/image';
import { formatDistanceToNow } from 'date-fns';
import { CheckCircleIcon, ChatBubbleLeftIcon } from '@heroicons/react/24/outline';

export default function TicketList({ tickets, selectedTicket, onSelectTicket }) {
  const getAvatarUrl = (ticket) => {
    if (ticket.userAvatar) {
      return `https://cdn.discordapp.com/avatars/${ticket.userId}/${ticket.userAvatar}.png`;
    }
    return 'https://cdn.discordapp.com/embed/avatars/0.png';
  };

  if (tickets.length === 0) {
    return (
      <div className="bg-discord-dark rounded-lg p-8 text-center">
        <CheckCircleIcon className="w-16 h-16 text-green-500 mx-auto mb-4" />
        <p className="text-discord-gray">No open tickets!</p>
      </div>
    );
  }

  return (
    <div className="bg-discord-dark rounded-lg overflow-hidden">
      <div className="p-4 border-b border-gray-700">
        <h2 className="text-white font-semibold">Tickets</h2>
      </div>

      <div className="max-h-[600px] overflow-y-auto custom-scrollbar">
        {tickets.map((ticket) => (
          <button
            key={ticket._id}
            onClick={() => onSelectTicket(ticket)}
            className={`w-full p-4 border-b border-gray-700 hover:bg-gray-700 transition-colors text-left ${
              selectedTicket?._id === ticket._id ? 'bg-gray-700' : ''
            }`}
          >
            <div className="flex items-start gap-3">
              <Image
                src={getAvatarUrl(ticket)}
                alt={ticket.username}
                width={40}
                height={40}
                className="rounded-full"
              />

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-white font-medium truncate">
                    {ticket.username}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-discord-blurple text-sm">
                      #{ticket.ticketNumber}
                    </span>
                    {ticket.unreadCount > 0 && (
                      <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full min-w-[20px] text-center">
                        {ticket.unreadCount}
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-discord-gray text-sm">
                  {formatDistanceToNow(new Date(ticket.lastMessageAt || ticket.createdAt), { addSuffix: true })}
                </div>

                {ticket.totalMessages > 0 && (
                  <div className="text-discord-gray text-xs mt-1 flex items-center gap-1">
                    <ChatBubbleLeftIcon className="w-3 h-3" />
                    <span>{ticket.totalMessages} message{ticket.totalMessages !== 1 ? 's' : ''}</span>
                  </div>
                )}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
