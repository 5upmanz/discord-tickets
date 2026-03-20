module.exports = {
  apps: [
    {
      name: 'discord-bot',
      script: './bot/index.js',
      env: {
        NODE_ENV: 'production'
      }
    },
    {
      name: 'backend-api',
      script: './backend/server.js',
      env: {
        NODE_ENV: 'production'
      }
    }
  ]
};
