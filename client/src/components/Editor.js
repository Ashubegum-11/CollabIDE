import React, { useEffect, useRef } from "react";
import CodeMirror from "codemirror";
import "codemirror/lib/codemirror.css";
import "codemirror/mode/javascript/javascript";
import "codemirror/mode/python/python";
import "codemirror/mode/clike/clike";
import "codemirror/mode/ruby/ruby";
import "codemirror/mode/go/go";
import "codemirror/mode/shell/shell";
import "codemirror/mode/sql/sql";
import "codemirror/mode/pascal/pascal";
import "codemirror/mode/php/php";
import "codemirror/mode/swift/swift";
import "codemirror/mode/rust/rust";
import "codemirror/mode/r/r";
import "codemirror/theme/dracula.css";
import "codemirror/addon/edit/closetag";
import "codemirror/addon/edit/closebrackets";
import { ACTIONS } from "../Actions";

const MODES = {
  python3: "python",
  java: "text/x-java",
  cpp: "text/x-c++src",
  nodejs: "javascript",
  c: "text/x-csrc",
  ruby: "ruby",
  go: "go",
  scala: "text/x-scala",
  bash: "shell",
  sql: "sql",
  pascal: "pascal",
  csharp: "text/x-csharp",
  php: "text/x-php",
  swift: "swift",
  rust: "rust",
  r: "r",
};

// Replace only the part that differs, so the local cursor and scroll stay put
function applyRemote(editor, code) {
  const current = editor.getValue();
  const next = code.replace(/\r\n?/g, "\n");
  if (current === next) return;

  let start = 0;
  const max = Math.min(current.length, next.length);
  while (start < max && current[start] === next[start]) start++;

  let end = 0;
  while (end < max - start && current[current.length - 1 - end] === next[next.length - 1 - end]) end++;

  editor.replaceRange(
    next.slice(start, next.length - end),
    editor.posFromIndex(start),
    editor.posFromIndex(current.length - end),
    "remote"
  );
}

function Editor({ socketRef, roomId, codeRef, language }) {
  const editorRef = useRef(null);
  const editorContainerRef = useRef(null);

  // INIT EDITOR
  useEffect(() => {
    editorRef.current = CodeMirror(editorContainerRef.current, {
      value: codeRef.current,
      mode: MODES[language],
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
      try {
        localStorage.setItem(`collabide:${roomId}`, code);
      } catch {
        // storage can be full or blocked; syncing still works
      }

      if (origin !== "remote") {
        socketRef.current.emit(ACTIONS.CODE_CHANGE, {
          roomId,
          code,
        });
      }
    });
  }, []);

  useEffect(() => {
    editorRef.current.setOption("mode", MODES[language]);
  }, [language]);

  // LISTEN FOR REMOTE CHANGES
  useEffect(() => {
    if (!socketRef.current) return;

    const applyCode = ({ code }) => {
      if (typeof code === "string") {
        applyRemote(editorRef.current, code);
      }
    };

    socketRef.current.on(ACTIONS.CODE_CHANGE, applyCode);

    return () => {
      socketRef.current.off(ACTIONS.CODE_CHANGE, applyCode);
    };
  }, [socketRef]);

  return (
    <div style={{ height: "80vh", width: "100%" }}>
      <div ref={editorContainerRef} style={{ height: "100%" }} />
    </div>
  );
}

export default Editor;
