'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import axios from 'axios';
import Image from 'next/image';
import { formatDistanceToNow } from 'date-fns';
import { DocumentTextIcon } from '@heroicons/react/24/outline';
import ChatInterface from '../../components/ChatInterface';

export default function HistoryPage() {
  const { data: session } = useSession();
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Fetch closed tickets
  const fetchClosedTickets = async (pageNum = 1) => {
    try {
      setLoading(true);
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/tickets/history/list?page=${pageNum}&limit=20`
      );
      setTickets(response.data.tickets);
      setTotalPages(response.data.pagination.totalPages);
      setPage(pageNum);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching closed tickets:', error);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClosedTickets();
  }, []);

  const handleTicketSelect = (ticket) => {
    setSelectedTicket(ticket);
  };

  const getTicketUserAvatar = (ticket) => {
    if (ticket.userAvatar) {
      return `https://cdn.discordapp.com/avatars/${ticket.userId}/${ticket.userAvatar}.png`;
    }
    return 'https://cdn.discordapp.com/embed/avatars/0.png';
  };

  if (loading && tickets.length === 0) {
    return (
      <div className="text-white text-center">
        <div className="text-xl">Loading history...</div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-white mb-2">Ticket History</h1>
        <p className="text-discord-gray">
          View closed tickets and their conversation history
        </p>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Closed Ticket List */}
        <div className="col-span-4">
          <div className="bg-discord-dark rounded-lg overflow-hidden">
            {tickets.length === 0 ? (
              <div className="p-8 text-center text-discord-gray">
                No closed tickets found
              </div>
            ) : (
              <div className="overflow-y-auto max-h-[700px] custom-scrollbar">
                {tickets.map((ticket) => (
                  <button
                    key={ticket._id}
                    onClick={() => handleTicketSelect(ticket)}
                    className={`w-full p-4 border-b border-gray-700 hover:bg-gray-700 transition-colors text-left ${
                      selectedTicket?._id === ticket._id ? 'bg-gray-700' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <Image
                        src={getTicketUserAvatar(ticket)}
                        alt={ticket.username}
                        width={40}
                        height={40}
                        className="rounded-full"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <h3 className="text-white font-semibold truncate">
                            Ticket #{ticket.ticketNumber}
                          </h3>
                          <span className="bg-red-600 text-white text-xs px-2 py-0.5 rounded">
                            CLOSED
                          </span>
                        </div>
                        <p className="text-discord-gray text-sm truncate mb-1">
                          {ticket.username}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-discord-gray">
                          <span>
                            {ticket.totalMessages || 0} messages
                          </span>
                          <span>•</span>
                          <span>
                            Closed {formatDistanceToNow(new Date(ticket.closedAt || ticket.createdAt), { addSuffix: true })}
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="p-4 border-t border-gray-700 flex items-center justify-between">
                <button
                  onClick={() => fetchClosedTickets(page - 1)}
                  disabled={page === 1}
                  className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Previous
                </button>
                <span className="text-discord-gray">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => fetchClosedTickets(page + 1)}
                  disabled={page === totalPages}
                  className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Chat History View (Read-only) */}
        <div className="col-span-8">
          {selectedTicket ? (
            <ChatInterface
              ticket={selectedTicket}
              socket={null}
              session={session}
              onClose={null}
              readOnly={true}
            />
          ) : (
            <div className="bg-discord-dark rounded-lg p-8 text-center">
              <DocumentTextIcon className="w-16 h-16 text-discord-gray mx-auto mb-4" />
              <p className="text-discord-gray text-lg">
                Select a ticket to view its conversation history
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
