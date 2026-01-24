import React, { useEffect, useRef, useState } from "react";
import Client from "./Client";
import Editor from "./Editor";
import { initSocket } from "../Socket";
import { ACTIONS } from "../Actions";
import {
  useNavigate,
  useLocation,
  Navigate,
  useParams,
} from "react-router-dom";
import { toast } from "react-hot-toast";
import axios from "axios";

const LANGUAGES = [
  "python3", "java", "cpp", "nodejs", "c", "ruby", "go",
  "scala", "bash", "sql", "pascal", "csharp", "php",
  "swift", "rust", "r",
];

function EditorPage() {
  const [clients, setClients] = useState([]);
  const [output, setOutput] = useState("");
  const [isCompiling, setIsCompiling] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState("python3");
  const [socketReady, setSocketReady] = useState(false);

  const codeRef = useRef("");
  const socketRef = useRef(null);

  const location = useLocation();
  const navigate = useNavigate();
  const { roomId } = useParams();

  useEffect(() => {
    const init = async () => {
      socketRef.current = await initSocket();
      setSocketReady(true);

      const handleErrors = (err) => {
        console.log("socket error", err);
        toast.error("Socket connection failed, try again later.");
        navigate("/");
      };

      socketRef.current.on("connect_error", (err) => handleErrors(err));
      socketRef.current.on("connect_failed", (err) => handleErrors(err));

      // 1. Emit JOIN event
      socketRef.current.emit(ACTIONS.JOIN, {
        roomId,
        username: location.state?.username,
      });

      // 2. Listen for when someone joins
      socketRef.current.on(ACTIONS.JOINED, ({ clients, username, socketId }) => {
        if (username !== location.state?.username) {
          toast.success(`${username} joined the room`);
          
          //sync
          socketRef.current.emit(ACTIONS.SYNC_CODE, {
            code: codeRef.current,
            socketId,
          });
        }
        setClients(clients);
      });

      socketRef.current.on(ACTIONS.SYNC_CODE, ({ socketId }) => {
          socketRef.current.emit(ACTIONS.SYNC_CODE, {
              code: codeRef.current,
              socketId,
          });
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
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current.off(ACTIONS.JOINED);
        socketRef.current.off(ACTIONS.DISCONNECTED);
        socketRef.current.off(ACTIONS.SYNC_CODE);
      }
    };
  }, []);

  if (!location.state) {
    return <Navigate to="/" />;
  }

  const runCode = async () => {
    setIsCompiling(true);
    setOutput("Compiling...");
    try {
      const res = await axios.post(
        "https://collabide-rzjw.onrender.com/compile",
        { 
            code: codeRef.current, 
            language: selectedLanguage 
        }
      );
     
      setOutput(res.data.output || JSON.stringify(res.data));
    } catch (err) {
      setOutput("Error: Could not connect to the compilation server.");
    } finally {
      setIsCompiling(false);
    }
  };

  return (
    <div className="container-fluid vh-100 d-flex flex-column bg-dark text-light">
      <div className="row flex-grow-1">
        {/* Sidebar */}
        <div className="col-md-2 border-end border-secondary d-flex flex-column p-3">
          <div className="flex-grow-1">
            <h5 className="mb-4">Connected Members</h5>
            <div className="d-flex flex-wrap gap-2">
              {clients.map((client) => (
                <Client key={client.socketId} username={client.username} />
              ))}
            </div>
          </div>
          <button className="btn btn-outline-danger mt-auto" onClick={() => navigate("/")}>
            Leave Room
          </button>
        </div>

        {/* Editor Section */}
        <div className="col-md-10 d-flex flex-column p-0">
          <div className="bg-secondary p-2 d-flex justify-content-between align-items-center">
            <span className="ms-2">Room ID: <strong>{roomId}</strong></span>
            <div className="d-flex align-items-center">
              <label className="me-2 mb-0">Language:</label>
              <select
                className="form-select form-select-sm w-auto"
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>{lang}</option>
                ))}
              </select>
              <button
                className="btn btn-success btn-sm ms-3 px-4"
                onClick={runCode}
                disabled={isCompiling}
              >
                {isCompiling ? "Running..." : "Run Code"}
              </button>
            </div>
          </div>

          <div className="flex-grow-1">
            {socketReady && (
              <Editor
                socketRef={socketRef}
                roomId={roomId}
                codeRef={codeRef}
              />
            )}
          </div>

          {/* Output Terminal */}
          <div className="bg-black p-3" style={{ height: "20vh", overflowY: "auto", borderTop: "2px solid #444" }}>
            <h6 className="text-secondary mb-2">Output:</h6>
            <pre className="text-info m-0" style={{ whiteSpace: "pre-wrap" }}>
                {output}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}

export default EditorPage;
