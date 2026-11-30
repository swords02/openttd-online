/* Loaded before the compiled game; endpoints can change without rebuilding. */
(function () {
  'use strict';
  const raw = window.OPENTTD_MULTIPLAYER;
  const configured = raw && Array.isArray(raw.servers) ? raw.servers : [];
  const servers = [];
  const routes = new Map();
  const panel = document.createElement('details');
  panel.id = 'multiplayer-status';
  panel.style.cssText = 'position:fixed;right:6px;bottom:6px;z-index:10;background:#eee;color:#111;padding:6px;max-width:380px;font:13px sans-serif;cursor:auto';
  const summary = document.createElement('summary');
  summary.textContent = 'Multiplayer servers';
  panel.appendChild(summary);
  const messages = document.createElement('div');
  messages.setAttribute('aria-live', 'polite');
  function status(message) {
    const line = document.createElement('div');
    line.textContent = message;
    messages.appendChild(line);
    while (messages.children.length > 4) messages.firstChild.remove();
  }
  for (const server of configured) {
    try {
    if (!server || !/^[a-z0-9.-]+:[0-9]+$/i.test(server.address) ||
        Number(server.address.split(':')[1]) < 1 || Number(server.address.split(':')[1]) > 65535) {
      throw new Error('Invalid multiplayer address');
    }
    const endpoint = new URL(server.websocket, location.href);
    endpoint.protocol = endpoint.protocol.replace('https:', 'wss:').replace('http:', 'ws:');
    if (!['ws:', 'wss:'].includes(endpoint.protocol) || endpoint.username || endpoint.password ||
        (location.protocol === 'https:' && endpoint.protocol !== 'wss:')) {
      throw new Error('Multiplayer requires a ws:// or wss:// endpoint (WSS on HTTPS)');
    }
    if (routes.has(server.address)) throw new Error('Duplicate multiplayer address');
    routes.set(server.address, endpoint.href);
    servers.push(server);
    const line = document.createElement('div');
    line.textContent = server.name + ' — ' + server.address;
    panel.appendChild(line);
    } catch (error) {
      status('Server configuration error: ' + error.message);
      console.error('Multiplayer configuration:', error);
    }
  }
  panel.appendChild(messages);
  status(servers.length ? 'Open Multiplayer in the game, select a server, then Join.' : 'No servers configured. Check multiplayer-config.js.');
  document.body.appendChild(panel);
  window.openttdMultiplayer = { servers, routes, status };
})();
