import Editor from "@monaco-editor/react";
import { useEffect, useRef, useCallback } from "react";

interface MonacoEditorProps {
  value: string;
  onChange: (value: string) => void;
  language?: string;
  theme?: string;
  readOnly?: boolean;
  onMount?: (editor: any, monaco: any) => void;
}

export function MonacoEditor({
  value,
  onChange,
  language = "typescript",
  theme = "intrepid",
  readOnly = false,
  onMount,
}: MonacoEditorProps) {
  const editorRef = useRef<any>(null);
  const lastValueRef = useRef(value);

  const handleEditorChange = useCallback(
    (newValue: string | undefined) => {
      if (newValue !== undefined && newValue !== lastValueRef.current) {
        lastValueRef.current = newValue;
        onChange(newValue);
      }
    },
    [onChange]
  );

  useEffect(() => {
    lastValueRef.current = value;
  }, [value]);

  return (
    <Editor
      ref={editorRef}
      height="100%"
      defaultLanguage={language}
      defaultValue={value}
      theme={theme}
      options={{
        readOnly,
        fontSize: 13,
        fontFamily: "var(--font-mono)",
        lineHeight: 22,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        automaticLayout: true,
        tabSize: 2,
        insertSpaces: true,
        wordWrap: "on",
        bracketPairColorization: { enabled: true },
        guides: { bracketPairs: true },
        renderLineHighlight: "all",
        cursorBlinking: "smooth",
        cursorSmoothCaretAnimation: "on",
        smoothScrolling: true,
      }}
      onChange={handleEditorChange}
      onMount={onMount}
    />
  );
}