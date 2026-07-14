const mineflayer = require('mineflayer');
const express = require('express');
const config = require('./config.json');

let bot = null;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 10;
const RECONNECT_DELAY = 10000;

function createBot()
{
  bot = mineflayer.createBot({
    host: config.serverHost,
    port: config.serverPort,
    username: config.botUsername,
    auth: 'offline',
    version: '1.21.11',
    viewDistance: config.botChunk
  });

  bot.on('spawn', () => {
    reconnectAttempts = 0;
    setTimeout(() => {
      bot.setControlState('sneak', true);
      console.log(`✅ ${config.botUsername} is Ready!`);
    }, 3000);

    setTimeout(movementCycle, 1500);
  });

  bot.on('error', (err) => {
    console.error('⚠️ Error:', err);
  });

  bot.on('end', () => {
    console.log('⛔️ Bot Disconnected! Attempting to reconnect...');
    attemptReconnect();
  });
}

function movementCycle()
{
  if (!bot || !bot.entity)
  {
    return;
  }

  let movementPhase = 0;
  const STEP_INTERVAL = 1500;
  const JUMP_DURATION = 500;

  const cycle = () => {
    if (!bot || !bot.entity)
    {
      return;
    }

    switch (movementPhase)
    {
      case 0:
        bot.setControlState('forward', true);
        bot.setControlState('back', false);
        bot.setControlState('jump', false);
        break;
      case 1:
        bot.setControlState('forward', false);
        bot.setControlState('back', true);
        bot.setControlState('jump', false);
        break;
      case 2:
        bot.setControlState('forward', false);
        bot.setControlState('back', false);
        bot.setControlState('jump', true);
        setTimeout(() => bot.setControlState('jump', false), JUMP_DURATION);
        break;
      case 3:
        bot.setControlState('forward', false);
        bot.setControlState('back', false);
        bot.setControlState('jump', false);
        break;
    }

    movementPhase = (movementPhase + 1) % 4;
    setTimeout(cycle, STEP_INTERVAL);
  };

  cycle();
}

function attemptReconnect()
{
  if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS)
  {
    console.log('❌ Max reconnect attempts reached. Stopping.');
    return;
  }

  reconnectAttempts++;
  console.log(`🔄 Reconnect attempt ${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS} in 10s...`);

  setTimeout(() => {
    createBot();
  }, RECONNECT_DELAY);
}

const app = express();
app.get('/health', (req, res) => {
  const status = bot && bot.entity ? 'alive' : 'reconnecting';
  res.status(200).json({ status: 'ok', botStatus: status });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🌐 Health check running on port ${PORT}`);
});

createBot();
