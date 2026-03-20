// Export all models and configurations
const User = require('./models/User');
const Ticket = require('./models/Ticket');
const Message = require('./models/Message');
const BotSettings = require('./models/BotSettings');
const Workspace = require('./models/Workspace');
const ProductKey = require('./models/ProductKey');
const Order = require('./models/Order');
const connectDB = require('./config/database');

module.exports = {
  User,
  Ticket,
  Message,
  BotSettings,
  Workspace,
  ProductKey,
  Order,
  connectDB
};
