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

  // INIT EDITOR
  useEffect(() => {
    editorRef.current = CodeMirror(editorContainerRef.current, {
      mode: "javascript",
      theme: "dracula",
      lineNumbers: true,
      autoCloseTags: true,
      autoCloseBrackets: true,
    });

    editorRef.current.setSize("100%", "100%");

    editorRef.current.on("change", (instance, changes) => {
      const { origin } = changes;
      const code = instance.getValue();
      codeRef.current = code;

      if (origin !== "setValue") {
        socketRef.current.emit(ACTIONS.CODE_CHANGE, {
          roomId,
          code,
        });
      }
    });
  }, []);

  // LISTEN FOR BOTH SYNC & LIVE CHANGES
  useEffect(() => {
    if (!socketRef.current) return;

    const applyCode = ({ code }) => {
      if (code !== null) {
        const current = editorRef.current.getValue();
        if (current !== code) {
          editorRef.current.setValue(code);
        }
      }
    };

    socketRef.current.on(ACTIONS.CODE_CHANGE, applyCode);
    socketRef.current.on(ACTIONS.SYNC_CODE, applyCode);

    return () => {
      socketRef.current.off(ACTIONS.CODE_CHANGE, applyCode);
      socketRef.current.off(ACTIONS.SYNC_CODE, applyCode);
    };
  }, [socketRef]);

  return (
    <div style={{ height: "80vh", width: "100%" }}>
      <div ref={editorContainerRef} style={{ height: "100%" }} />
    </div>
  );
}

export default Editor;
