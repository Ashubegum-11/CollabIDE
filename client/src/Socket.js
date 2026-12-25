import { io } from "socket.io-client";

export const BACKEND_URL =
  process.env.REACT_APP_BACKEND_URL ||
  "https://collabide-rzjw.onrender.com";

export const initSocket = async () => {

  console.log("Backend URL:", BACKEND_URL);

  return io(BACKEND_URL, {
    forceNew: true,
    reconnectionAttempts: Infinity,
    timeout: 10000,
    transports: ["websocket", "polling"], 
  });
};
