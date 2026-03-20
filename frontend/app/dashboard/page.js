'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { ChatBubbleLeftIcon } from '@heroicons/react/24/outline';
import TicketList from '../components/TicketList';
import ChatInterface from '../components/ChatInterface';

export default function Dashboard() {
  const { data: session } = useSession();
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [socket, setSocket] = useState(null);
  const [loading, setLoading] = useState(true);

  // Connect to Socket.io
  useEffect(() => {
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001';
    const newSocket = io(socketUrl);

    newSocket.on('connect', () => {
      console.log('✅ Connected to Socket.io');
    });

    // Listen for new tickets
    newSocket.on('ticket_created', (data) => {
      console.log('🎫 New ticket created:', data);
      fetchTickets();
    });

    // ⚠️ CRITICAL: Listen for new messages for real-time updates
    newSocket.on('new_message', (data) => {
      console.log('💬 New message received:', data);

      setTickets(prevTickets => {
        return prevTickets.map(ticket => {
          if (ticket._id === data.ticketId) {
            // If this ticket is NOT currently selected, increment unread count
            const isSelected = selectedTicket && selectedTicket._id === data.ticketId;

            return {
              ...ticket,
              unreadCount: isSelected ? 0 : (ticket.unreadCount || 0) + 1,
              lastMessageAt: new Date().toISOString(),
              totalMessages: ticket.totalMessages + 1
            };
          }
          return ticket;
        }).sort((a, b) => {
          // Sort by lastMessageAt descending (newest first)
          return new Date(b.lastMessageAt || b.createdAt) - new Date(a.lastMessageAt || a.createdAt);
        });
      });
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [selectedTicket]);

  // Fetch tickets
  const fetchTickets = async () => {
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/tickets?status=open`
      );

      // Sort by lastMessageAt descending (newest first)
      const sortedTickets = response.data.sort((a, b) => {
        return new Date(b.lastMessageAt || b.createdAt) - new Date(a.lastMessageAt || a.createdAt);
      });

      setTickets(sortedTickets);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching tickets:', error);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  // Handle ticket selection
  const handleTicketSelect = async (ticket) => {
    setSelectedTicket(ticket);

    // Reset unread count when ticket is selected
    if (ticket.unreadCount > 0) {
      try {
        await axios.patch(
          `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/tickets/${ticket._id}/mark-read`
        );

        // Update local state
        setTickets(prevTickets =>
          prevTickets.map(t =>
            t._id === ticket._id ? { ...t, unreadCount: 0 } : t
          )
        );
      } catch (error) {
        console.error('Error marking ticket as read:', error);
      }
    }
  };

  // Handle ticket close
  const handleTicketClose = async (ticketId) => {
    try {
      await axios.post(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/tickets/${ticketId}/close`,
        { adminId: session?.user?.discordId }
      );

      // Remove from list
      setTickets(tickets.filter(t => t._id !== ticketId));
      setSelectedTicket(null);
    } catch (error) {
      console.error('Error closing ticket:', error);
    }
  };

  if (loading) {
    return (
      <div className="text-white text-center">
        <div className="text-xl">Loading tickets...</div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-white mb-2">Active Tickets</h1>
        <p className="text-discord-gray">
          {tickets.length} open ticket{tickets.length !== 1 ? 's' : ''}
        </p>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Ticket List */}
        <div className="col-span-4">
          <TicketList
            tickets={tickets}
            selectedTicket={selectedTicket}
            onSelectTicket={handleTicketSelect}
          />
        </div>

        {/* Chat Interface */}
        <div className="col-span-8">
          {selectedTicket ? (
            <ChatInterface
              ticket={selectedTicket}
              socket={socket}
              session={session}
              onClose={() => handleTicketClose(selectedTicket._id)}
            />
          ) : (
            <div className="bg-discord-dark rounded-lg p-8 text-center">
              <ChatBubbleLeftIcon className="w-16 h-16 text-discord-gray mx-auto mb-4" />
              <p className="text-discord-gray text-lg">
                Select a ticket to view the conversation
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
