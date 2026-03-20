const express = require('express');
const router = express.Router();
const { Ticket, Message } = require('../../shared');

/**
 * GET /api/tickets - Get all tickets
 * Query params: status (open/closed), userId
 */
router.get('/', async (req, res) => {
  try {
    const { status, userId } = req.query;
    const query = {};

    if (status) query.status = status;
    if (userId) query.userId = userId;

    const tickets = await Ticket.find(query)
      .sort({ createdAt: -1 })
      .lean();

    res.json(tickets);
  } catch (error) {
    console.error('Error fetching tickets:', error);
    res.status(500).json({ error: 'Failed to fetch tickets' });
  }
});

/**
 * GET /api/tickets/:id - Get single ticket
 */
router.get('/:id', async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id).lean();

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    res.json(ticket);
  } catch (error) {
    console.error('Error fetching ticket:', error);
    res.status(500).json({ error: 'Failed to fetch ticket' });
  }
});

/**
 * PATCH /api/tickets/:id/mark-read - Mark ticket as read (reset unreadCount)
 */
router.patch('/:id/mark-read', async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    ticket.unreadCount = 0;
    await ticket.save();

    res.json({ message: 'Ticket marked as read', ticket });
  } catch (error) {
    console.error('Error marking ticket as read:', error);
    res.status(500).json({ error: 'Failed to mark ticket as read' });
  }
});

/**
 * POST /api/tickets/:id/close - Close a ticket
 */
router.post('/:id/close', async (req, res) => {
  try {
    const { adminId } = req.body;
    const ticket = await Ticket.findById(req.params.id);

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    if (ticket.status === 'closed') {
      return res.status(400).json({ error: 'Ticket already closed' });
    }

    // Emit socket event to bot to close the ticket
    const io = req.app.get('io');
    io.emit('close_ticket_request', {
      channelId: ticket.channelId,
      adminId: adminId
    });

    res.json({ message: 'Ticket close request sent', ticket });
  } catch (error) {
    console.error('Error closing ticket:', error);
    res.status(500).json({ error: 'Failed to close ticket' });
  }
});

/**
 * GET /api/tickets/stats/overview - Get ticket statistics
 */
router.get('/stats/overview', async (req, res) => {
  try {
    const totalTickets = await Ticket.countDocuments();
    const openTickets = await Ticket.countDocuments({ status: 'open' });
    const closedTickets = await Ticket.countDocuments({ status: 'closed' });

    // Average response time (simplified calculation)
    const tickets = await Ticket.find({ status: 'closed' })
      .select('createdAt closedAt')
      .limit(100)
      .lean();

    let avgResponseTime = 0;
    if (tickets.length > 0) {
      const totalTime = tickets.reduce((sum, ticket) => {
        const diff = new Date(ticket.closedAt) - new Date(ticket.createdAt);
        return sum + diff;
      }, 0);
      avgResponseTime = Math.round(totalTime / tickets.length / 1000 / 60); // in minutes
    }

    res.json({
      totalTickets,
      openTickets,
      closedTickets,
      avgResponseTime
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

/**
 * GET /api/tickets/history - Get closed tickets history
 * Returns closed tickets sorted by closedAt date with message count
 */
router.get('/history/list', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const tickets = await Ticket.find({ status: 'closed' })
      .sort({ closedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await Ticket.countDocuments({ status: 'closed' });

    res.json({
      tickets,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching ticket history:', error);
    res.status(500).json({ error: 'Failed to fetch ticket history' });
  }
});

/**
 * GET /api/tickets/public/:token - Get ticket by access token (PUBLIC)
 * Allows ticket owner to view their ticket history via unique link
 */
router.get('/public/:token', async (req, res) => {
  try {
    const { token } = req.params;

    // Find ticket by access token
    const ticket = await Ticket.findOne({
      accessToken: token,
      status: 'closed' // Only allow access to closed tickets
    }).lean();

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found or invalid access link' });
    }

    // Get messages for this ticket
    const messages = await Message.find({ ticketId: ticket._id })
      .sort({ timestamp: 1 })
      .lean();

    res.json({
      ticket,
      messages
    });
  } catch (error) {
    console.error('Error fetching ticket by token:', error);
    res.status(500).json({ error: 'Failed to fetch ticket' });
  }
});

/**
 * POST /api/tickets/reopen/:token - Reopen a closed ticket (PUBLIC)
 * Allows ticket owner to reopen their closed ticket
 * Creates a new channel with all previous messages
 */
router.post('/reopen/:token', async (req, res) => {
  try {
    const { token } = req.params;

    // Find ticket by access token
    const ticket = await Ticket.findOne({
      accessToken: token,
      status: 'closed'
    });

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found or invalid access link' });
    }

    // Get all messages from the closed ticket
    const messages = await Message.find({ ticketId: ticket._id })
      .sort({ createdAt: 1 })
      .lean();

    // Emit socket event to bot to reopen the ticket
    const io = req.app.get('io');
    io.emit('reopen_ticket_request', {
      ticketId: ticket._id.toString(),
      ticket: ticket,
      messages: messages
    });

    res.json({
      message: 'Ticket reopen request sent. A new channel will be created shortly.',
      ticketNumber: ticket.ticketNumber
    });
  } catch (error) {
    console.error('Error reopening ticket:', error);
    res.status(500).json({ error: 'Failed to reopen ticket' });
  }
});

module.exports = router;
