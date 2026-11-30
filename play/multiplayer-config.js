/* Upload this file beside openttd.js on your WASM website.
 * Replace servers.openttdonline.com with your VPS gateway's real DNS name.
 * game1.local etc. are logical keys; they require no public DNS records.
 */
window.OPENTTD_MULTIPLAYER = {
  servers: [
    { name: 'OpenTTD Online | Temperate', address: 'game1.local:3979', websocket: 'wss://servers.openttdonline.com/game/1' },
    { name: 'OpenTTD Online | Sub-Arctic', address: 'game2.local:3979', websocket: 'wss://servers.openttdonline.com/game/2' },
    { name: 'OpenTTD Online | Sub-Tropical', address: 'game3.local:3979', websocket: 'wss://servers.openttdonline.com/game/3' }
  ]
};
