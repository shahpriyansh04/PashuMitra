const { Server } = require('socket.io');
const corsOptions = require('../config/cors');

/**
 * WebRTC signalling for "Mobile Camera" on the dashboard. The phone and the
 * viewer join the same room; only offers, answers and ICE candidates pass here.
 */
module.exports = function attachCameraSignaling(server) {
  const io = new Server(server, { cors: { origin: corsOptions.origin } });

  io.on('connection', (socket) => {
    socket.on('join-room', (roomId) => {
      socket.join(roomId);
      socket.to(roomId).emit('user-connected', socket.id);
    });
    socket.on('offer', ({ offer, roomId }) => socket.to(roomId).emit('offer', offer));
    socket.on('answer', ({ answer, roomId }) => socket.to(roomId).emit('answer', answer));
    socket.on('ice-candidate', ({ candidate, roomId }) => socket.to(roomId).emit('ice-candidate', candidate));
  });
};
