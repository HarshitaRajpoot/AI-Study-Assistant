import { useState, useEffect, useRef } from "react";
import "./App.css";

function App() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [files, setFiles] = useState([]);
  const [pdfUrl, setPdfUrl] = useState(null);
  const [uploadStatus, setUploadStatus] = useState("");
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  const fileInputRef = useRef(null);
  const chatEndRef = useRef(null);

  // Auto scroll
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Convert file → URL
  useEffect(() => {
    if (files.length > 0) {
      const url = URL.createObjectURL(files[0]);
      setPdfUrl(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [files]);

  // 📄 Upload
  const handleUploadClick = () => {
    fileInputRef.current.click();
  };

  const handleFileChange = async (e) => {
    const selectedFiles = [...e.target.files];
    setFiles(selectedFiles);

    if (selectedFiles.length === 0) return;

    setUploadStatus("Uploading... ⏳");

    try {
      for (let file of selectedFiles) {
        const formData = new FormData();
        formData.append("file", file);

        await fetch("http://127.0.0.1:8000/upload-pdf/", {
          method: "POST",
          body: formData,
        });
      }

      setUploadStatus("✅ Uploaded");
    } catch {
      setUploadStatus("❌ Upload failed");
    }
  };

  // 💬 Ask
  const askQuestion = async () => {
    if (!question.trim()) return;

    const userMsg = { role: "user", content: question };
    setMessages((prev) => [...prev, userMsg]);
    setHistory((prev) => [...prev, question]);

    setLoading(true);

    try {
      const res = await fetch(
        `http://127.0.0.1:8000/ask/?query=${question}`,
        { method: "POST" }
      );

      const data = await res.json();

      let text = data.answer || "No response";
      let current = "";

      const botMsg = {
        role: "bot",
        content: "",
        sources: data.sources || [],
      };

      setMessages((prev) => [...prev, botMsg]);

      for (let i = 0; i < text.length; i++) {
        current += text[i];
        await new Promise((r) => setTimeout(r, 5));

        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            content: current,
          };
          return updated;
        });
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "bot", content: "❌ Backend error" },
      ]);
    }

    setLoading(false);
    setQuestion("");
  };

  // 📥 Download PDF Notes
  const downloadNotes = async () => {
    if (messages.length === 0) return alert("No notes");

    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF();

    let y = 10;

    messages.forEach((msg) => {
      const text = `${msg.role.toUpperCase()}: ${msg.content}`;
      const lines = doc.splitTextToSize(text, 180);

      doc.text(lines, 10, y);
      y += lines.length * 8;

      if (y > 270) {
        doc.addPage();
        y = 10;
      }
    });

    doc.save("AI_Notes.pdf");
  };

  return (
    <div className="app">
      {/* LEFT SIDEBAR */}
      <div className="sidebar">
        <h2>Chats</h2>
        {history.map((h, i) => (
          <div key={i} className="history-item">
            {h.slice(0, 40)}
          </div>
        ))}
      </div>

      {/* CENTER CHAT */}
      <div className="chat-section">
        <h1>AI Study Assistant</h1>

        <div className="chat-box">
          {messages.map((msg, i) => (
            <div key={i} className="msg-wrapper">
              <div className={msg.role === "user" ? "user" : "bot"}>
                {msg.content}
              </div>

              {msg.sources?.length > 0 && (
                <div className="sources">
                  {msg.sources.slice(0, 2).map((s, i) => (
                    <p key={i}>• {s.slice(0, 100)}...</p>
                  ))}
                </div>
              )}
            </div>
          ))}

          {loading && <div className="thinking">Thinking...</div>}
          <div ref={chatEndRef}></div>
        </div>

        <div className="input-box">
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && askQuestion()}
            placeholder="Ask something..."
          />
          <button onClick={askQuestion}>Send</button>
        </div>

        <button className="download-btn" onClick={downloadNotes}>
          ⬇ Download Notes (PDF)
        </button>
      </div>

      {/* RIGHT PANEL */}
      <div className="right-panel">
        <h3>Resources</h3>

        {/* Upload Button */}
        <button className="upload-btn" onClick={handleUploadClick}>
          Upload PDF
        </button>

        <input
          type="file"
          ref={fileInputRef}
          accept="application/pdf"
          multiple
          onChange={handleFileChange}
          style={{ display: "none" }}
        />

        <p className="status">{uploadStatus}</p>

        {/* PDF Viewer */}
        {pdfUrl && (
          <iframe
            src={pdfUrl}
            className="pdf-frame"
            title="PDF Viewer"
          />
        )}

        {/* Sticky Notes */}
        <div className="sticky-notes">
          <h4>Notes</h4>
          <textarea placeholder="Write important points..." />
        </div>
      </div>
    </div>
  );
}

export default App;