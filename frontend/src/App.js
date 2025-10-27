import React, { useState } from "react";
import "./App.css";

function App() {
  const [messages, setMessages] = useState([
    {
      sender: "bot",
      text: "👋 Hey there! I can help you plan your finances. Tell me your income, expenses, and savings goal!",
    },
  ]);
  const [input, setInput] = useState("");
  const [stage, setStage] = useState("start");
  const [userData, setUserData] = useState({ income: 0, expenses: 0, goal: 0 });

  const formatText = (text) =>
    text.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br>");

  const delay = (ms) => new Promise((res) => setTimeout(res, ms));

  const addBotMessage = async (text, type = "final") => {
    if (type === "typing") {
      setMessages((prev) => [...prev, { sender: "bot", text: "Thinking..." }]);
      return;
    }

    setMessages((prev) => {
      const newMsgs = [...prev];
      const lastMsg = newMsgs[newMsgs.length - 1];
      if (lastMsg && lastMsg.text === "Thinking...") newMsgs.pop();
      return [...newMsgs, { sender: "bot", text, html: formatText(text) }];
    });
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMsg = { sender: "user", text: input };
    setMessages((prev) => [...prev, userMsg]);
    const text = input.trim().toLowerCase();
    setInput("");

    const numbers = text.split(",").map((x) => parseFloat(x.trim()));
    let botResponse = "";

    if (numbers.length === 3 && numbers.every((n) => !isNaN(n))) {
      const [income, expenses, goal] = numbers;
      setUserData({ income, expenses, goal });

      await addBotMessage("Thinking...", "typing");
      await delay(800);

      try {
        const res = await fetch("https://smart-finance-ai-production.up.railway.app/api/finance/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ income, expenses, goal }),
        });
        const data = await res.json();
        botResponse = `${data.message}\n${data.remaining}\nWould you like me to suggest an **investment plan**?`;
        setStage("suggest_investment");
      } catch {
        botResponse = "⚠️ Error connecting to the server.";
      }

      await addBotMessage(botResponse);
      return;
    }

    if (stage === "suggest_investment" && text.includes("yes")) {
      await addBotMessage("Thinking...", "typing");
      await delay(800);

      try {
        const res = await fetch("https://smart-finance-ai-production.up.railway.app/api/finance/investment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(userData),
        });
        const data = await res.json();
        botResponse = data.message;
        setStage("report_option");
      } catch {
        botResponse = "⚠️ Could not fetch investment plan.";
      }

      await addBotMessage(botResponse);
      return;
    }

    if (stage === "report_option" && text.includes("yes")) {
      await addBotMessage("Thinking...", "typing");
      await delay(800);

      try {
        const res = await fetch("https://smart-finance-ai-production.up.railway.app/api/finance/report", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(userData),
        });
        const data = await res.json();
        botResponse = data.message;
        setStage("offer_report");
      } catch {
        botResponse = "⚠️ Could not generate report.";
      }

      await addBotMessage(botResponse);
      return;
    }

    if (stage === "offer_report" && text.includes("yes")) {
      await addBotMessage("Preparing your report...", "typing");
      await delay(1000);
      try {
        await downloadReportFromServer(userData, "pdf");
        botResponse = "Your PDF report has been downloaded successfully!";
      } catch {
        botResponse = "⚠️ Failed to download report. Please try again.";
      }
      setStage("done");
      await addBotMessage(botResponse);
      return;
    }

    botResponse =
      "I can help you plan your finances. Tell me your income, expenses, and goal like this — `30000, 10000, 10000`";
    setStage("start");
    await addBotMessage(botResponse);
  };

  return (
    <div className="app">
      <div className="chat-container">
        <h2>💬 Budget Planner AI</h2>

        <div className="messages">
          {messages.map((msg, index) => (
            <div
              key={index}
              className={`message ${msg.sender}`}
              dangerouslySetInnerHTML={{ __html: msg.html || msg.text }}
            />
          ))}
        </div>

        <div className="input-container">
          <input
            type="text"
            placeholder="Type your message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
          />
          <button onClick={handleSend}>Send</button>
        </div>
      </div>
    </div>
  );
}
async function downloadReportFromServer(userData, format = "pdf") {
  const res = await fetch("https://smart-finance-ai-production.up.railway.app/api/finance/download", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...userData, format }),
  });

  if (!res.ok) throw new Error("Download failed");

  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  const ext = format === "csv" ? "csv" : "pdf";
  a.href = url;
  a.download = `smart-finance-report.${ext}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

export default App;
