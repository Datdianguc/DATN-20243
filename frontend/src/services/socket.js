// import { io } from 'socket.io-client';

// const SOCKET_URL = 'http://localhost:5000';

// export const socket = io(SOCKET_URL, {
//     autoConnect: true,
//     reconnection: true,
//     reconnectionAttempts: 5,
//     reconnectionDelay: 1000
// });

// export const connectSocket = () => {
//     if (!socket.connected) {
//         socket.connect();
//     }
// };

// export const disconnectSocket = () => {
//     if (socket.connected) {
//         socket.disconnect();
//     }
// };

import io from 'socket.io-client';

const SOCKET_URL = 'http://localhost:5000';
let socket = null;

export const connectSocket = () => {
    if (!socket) {
        socket = io(SOCKET_URL, {
            reconnection: true,
            reconnectionAttempts: Infinity,
            reconnectionDelay: 1000,
            timeout: 20000
        });
    }
    return socket;
};

export const disconnectSocket = () => {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
};

export const getSocket = () => socket;

export default {
    connectSocket,
    disconnectSocket,
    getSocket
};