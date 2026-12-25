import React, { useEffect, useRef, useState } from "react";
import Client from "./Client";
import Editor from "./Editor";
import { initSocket, BACKEND_URL } from "../Socket";
import { ACTIONS } from "../Actions";
import {
  useLocation,
  useNavigate,
  Navigate,
  useParams,
} from "react-router-dom";
import { toast } from "react-hot-toast";
import axios from "axios";

const LANGUAGES = [
  "python3","java","cpp","nodejs","c","ruby","go",
  "scala","bash","sql","pascal","csharp","php",
  "swift","rust","r",
];

function EditorPage() {
  const [clients, setClients] = useState([]);
  const [output, setOutput] = useState("");
  const [isCompileWindowOpen, setIsCompileWindowOpen] = useState(false);
  const [isCompiling, setIsCompiling] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState("python3");
  const [socketReady, setSocketReady] = useState(false);

  const codeRef = useRef("");
  const socketRef = useRef(null);

  const location = useLocation();
  const navigate = useNavigate();
  const { roomId } = useParams();

  // Start from this browser's saved copy of the room, if there is one
  const [savedCode] = useState(() => {
    try {
      return localStorage.getItem(`collabide:${roomId}`) || "";
    } catch {
      return "";
    }
  });

  useEffect(() => {
    // Opened by a bare link: the redirect below handles it
    if (!location.state?.username) return;

    codeRef.current = savedCode;

    const init = async () => {
      socketRef.current = await initSocket();
      setSocketReady(true);

      // Keep retrying: a sleeping server can take a while to wake up
      const handleErrors = () => {
        toast.loading("Connecting to server...", { id: "connection" });
      };

      socketRef.current.on("connect_error", handleErrors);
      socketRef.current.on("disconnect", (reason) => {
        if (reason !== "io client disconnect") {
          setClients([]);
          handleErrors();
        }
      });

      // Runs on the first connection and again after every reconnect
      socketRef.current.on("connect", () => {
        toast.dismiss("connection");
        socketRef.current.emit(ACTIONS.JOIN, {
          roomId,
          username: location.state?.username,
          code: codeRef.current,
        });
      });

      socketRef.current.on(ACTIONS.JOINED, ({ clients, username, socketId }) => {
        if (socketId !== socketRef.current.id) {
          toast.success(`${username} joined the room`);
        }
        setClients(clients);
      });

      socketRef.current.on(ACTIONS.DISCONNECTED, ({ socketId, username }) => {
        toast.success(`${username} left the room`);
        setClients((prev) =>
          prev.filter((client) => client.socketId !== socketId)
        );
      });
    };

    init();

    return () => {
      socketRef.current?.removeAllListeners();
      socketRef.current?.disconnect();
      toast.dismiss("connection");
    };
  }, []);

  if (!location.state) {
    return <Navigate to="/" />;
  }

  const copyRoomId = async () => {
    try {
      await navigator.clipboard.writeText(roomId);
      toast.success("Room ID copied");
    } catch {
      toast.error("Could not copy. Copy it from the address bar.");
    }
  };

  // Unmounting the page disconnects the socket
  const leaveRoom = () => navigate("/");

  const runCode = async () => {
    setIsCompiling(true);
    try {
      const res = await axios.post(
        `${BACKEND_URL}/compile`,
        { code: codeRef.current, language: selectedLanguage }
      );
      setOutput(res.data.output || res.data.error || "(no output)");
    } catch (err) {
      setOutput(
        err.response?.data?.error ||
          "Could not reach the server. Try again in a minute."
      );
    } finally {
      setIsCompiling(false);
    }
  };

  return (
    <div className="container-fluid vh-100 d-flex flex-column">
      <div className="row flex-grow-1">
        <div className="col-md-2 bg-dark text-light d-flex flex-column">
          <h5 className="mt-3">Members</h5>
          {clients.length === 0 && (
            <p className="text-secondary">Connecting...</p>
          )}
          {clients.map((client) => (
            <Client key={client.socketId} username={client.username} />
          ))}

          <div className="mt-auto mb-3 d-grid gap-2">
            <button type="button" className="btn btn-light" onClick={copyRoomId}>
              Copy Room ID
            </button>
            <button type="button" className="btn btn-danger" onClick={leaveRoom}>
              Leave Room
            </button>
          </div>
        </div>

        <div className="col-md-10 bg-dark text-light">
          <div className="p-2 d-flex justify-content-end">
            <select
              className="form-select w-auto"
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
            >
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>{lang}</option>
              ))}
            </select>
          </div>

          {socketReady && (
            <Editor
              socketRef={socketRef}
              roomId={roomId}
              codeRef={codeRef}
              language={selectedLanguage}
            />
          )}
        </div>
      </div>

      <button
        className="btn btn-primary position-fixed bottom-0 end-0 m-3"
        style={{ zIndex: 20 }}
        onClick={runCode}
        disabled={isCompiling}
      >
        {isCompiling ? "Compiling..." : "Run Code"}
      </button>

      {output && (
        <div className="compile-window bg-dark text-light p-3 border-top">
          <button
            type="button"
            className="btn-close btn-close-white float-end"
            aria-label="Close output"
            onClick={() => setOutput("")}
          />
          <pre className="mb-5">{output}</pre>
        </div>
      )}
    </div>
  );
}

export default EditorPage;
