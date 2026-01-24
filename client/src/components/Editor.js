import React, { useEffect, useRef } from "react";
import CodeMirror from "codemirror";
import "codemirror/lib/codemirror.css";
import "codemirror/mode/javascript/javascript";
import "codemirror/theme/dracula.css";
import "codemirror/addon/edit/closetag";
import "codemirror/addon/edit/closebrackets";
import { ACTIONS } from "../Actions";

function Editor({ socketRef, roomId, codeRef }) {
  const editorRef = useRef(null);
  const editorContainerRef = useRef(null);

  useEffect(() => {
    // Initialize CodeMirror
    editorRef.current = CodeMirror(editorContainerRef.current, {
      mode: { name: "javascript", json: true },
      theme: "dracula",
      lineNumbers: true,
      autoCloseTags: true,
      autoCloseBrackets: true,
    });

    editorRef.current.setSize("100%", "100%");

    // Handle internal changes
    editorRef.current.on("change", (instance, changes) => {
      const { origin } = changes;
      const code = instance.getValue();
      codeRef.current = code; // Keep the ref updated for sync

      if (origin !== "setValue") {
        socketRef.current.emit(ACTIONS.CODE_CHANGE, {
          roomId,
          code,
        });
      }
    });
  }, []);

  useEffect(() => {
    if (!socketRef.current) return;

    // This function applies code changes from other users
    const handleCodeChange = ({ code }) => {
      if (code !== null) {
        const currentCode = editorRef.current.getValue();
        if (currentCode !== code) {
          editorRef.current.setValue(code);
        }
      }
    };

    // Listen for real-time changes
    socketRef.current.on(ACTIONS.CODE_CHANGE, handleCodeChange);
    
    socketRef.current.on(ACTIONS.SYNC_CODE, handleCodeChange);

    return () => {
      socketRef.current.off(ACTIONS.CODE_CHANGE);
      socketRef.current.off(ACTIONS.SYNC_CODE);
    };
  }, [socketRef.current]);

  return (
    <div style={{ height: "80vh", width: "100%" }}>
      <div ref={editorContainerRef} style={{ height: "100%" }} />
    </div>
  );
}

export default Editor;
