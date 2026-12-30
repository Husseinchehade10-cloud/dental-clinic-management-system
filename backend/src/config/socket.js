let _io = null;

const initIO = (httpServer) => {
  const { Server } = require('socket.io');
  _io = new Server(httpServer, { cors: { origin: '*', methods: ['GET', 'POST'] } });
  return _io;
};

const getIO = () => _io;

module.exports = { initIO, getIO };