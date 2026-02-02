// ===============================================================
// Voice Email Assistant — Reliable "Next" Flow (No Freeze Version)
// ===============================================================

const logEl = document.getElementById("log");
function log(msg) {
  logEl.textContent = msg + "\n" + logEl.textContent;
}

// Speak helper
function speak(text) {
  if (!("speechSynthesis" in window)) return;
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = 1;
  utter.pitch = 1;
  speechSynthesis.speak(utter);
}

// Mic glow
function micListening(active) {
  const mic = document.getElementById("mic-indicator");
  if (mic) mic.classList.toggle("glow", active);
}

// Live transcription display
const liveTextBox = document.createElement("div");
Object.assign(liveTextBox.style, {
  position: "fixed",
  bottom: "130px",
  left: "50%",
  transform: "translateX(-50%)",
  background: "rgba(0,0,0,0.6)",
  color: "white",
  fontSize: "18px",
  fontFamily: "monospace",
  padding: "10px 20px",
  borderRadius: "20px",
  minWidth: "240px",
  textAlign: "center",
  opacity: "0",
  transition: "opacity 0.3s ease",
});
document.body.appendChild(liveTextBox);

function showLiveText(text) {
  liveTextBox.innerText = text || "";
  liveTextBox.style.opacity = text ? "1" : "0";
}

window.addEventListener("load", () => {
  log("🎙️ Voice system ready...");
  speak("Voice email assistant activated. Say compose email, read inbox, or open inbox.");
  startVoiceRecognition(true);
});

document.getElementById("compose-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.target;
  const data = {
    recipient: form.recipient.value,
    subject: form.subject.value,
    body: form.body.value,
  };
  await sendEmail(data);
  form.reset();
});

async function sendEmail(data) {
  try {
    const res = await fetch("/api/compose", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const r = await res.json();
    if (r.ok) {
      log("✅ Email sent to " + data.recipient);
      speak("Email sent to " + data.recipient);
      showLiveText("");
    } else {
      log("❌ Error: " + (r.error || "Unknown"));
      speak("Error sending email");
    }
  } catch (err) {
    log("❌ Network error: " + err.message);
    speak("Network error");
  }
}

let currentEmail = { recipient: "", subject: "", body: "" };

function startVoiceRecognition(autoRestart = false) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return alert("Speech recognition not supported in this browser.");
  const recog = new SR();
  recog.lang = "en-US";
  recog.interimResults = false;
  recog.maxAlternatives = 1;
  micListening(true);
  recog.start();

  recog.onresult = (e) => {
    const text = e.results[0][0].transcript.toLowerCase().trim();
    log("🎤 Command: " + text);
    if (text.includes("compose")) startVoiceCompose();
    else if (text.includes("inbox")) window.location.href = "/inbox";
    else if (text.includes("read")) readLatestEmail();
    else speak("Command not recognized. Try saying compose email, read inbox, or open inbox.");
  };
  recog.onerror = () => micListening(false);
  recog.onend = () => {
    micListening(false);
    if (autoRestart) setTimeout(() => startVoiceRecognition(true), 1200);
  };
}

// ----------------------------------------------------------------
// Improved dictate function with internal timeout + continuous mode
// ----------------------------------------------------------------
function dictateToField(question, fieldName) {
  return new Promise((resolve) => {
    const field = document.querySelector(`[name="${fieldName}"]`);
    if (!field) return resolve("");

    speak(question);
    log("🗣️ " + question);
    showLiveText("Listening...");

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recog = new SR();
    recog.lang = "en-US";
    recog.interimResults = true;
    recog.continuous = true;
    recog.maxAlternatives = 1;

    let transcript = "";
    let stopByNext = false;
    let silenceTimer;

    function resetSilenceTimer() {
      clearTimeout(silenceTimer);
      // Allow up to 15 seconds of silence before restart
      silenceTimer = setTimeout(() => recog.stop(), 15000);
    }

    recog.onstart = () => {
      micListening(true);
      resetSilenceTimer();
    };

    recog.onresult = (event) => {
      resetSilenceTimer();
      let text = "";
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        text += event.results[i][0].transcript + " ";
      }
      text = text.toLowerCase().trim();
      showLiveText(text);
      field.value = text;

      if (text.includes("next")) {
        stopByNext = true;
        transcript = text.replace(/\bnext\b/gi, "").trim();
        recog.stop();
      } else {
        transcript = text;
      }
    };

    recog.onerror = (event) => {
      micListening(false);
      clearTimeout(silenceTimer);
      if (!stopByNext) {
        // Restart after error unless next was said
        recog.start();
      } else {
        resolve(transcript);
      }
    };

    recog.onend = () => {
      micListening(false);
      clearTimeout(silenceTimer);
      if (!stopByNext) {
        // Restart automatically unless user said next
        recog.start();
      } else {
        showLiveText("");
        resolve(transcript);
      }
    };

    recog.start();
  });
}

// ----------------------------------------------------------------
// Flow control for compose and confirmation
// ----------------------------------------------------------------
async function startVoiceCompose() {
  speak("Let's compose a new email.");

  currentEmail.recipient = await dictateToField("Who do you want to send the email to?", "recipient");
  await pause(1000);

  currentEmail.subject = await dictateToField("What is the subject?", "subject");
  await pause(1000);

  currentEmail.body = await dictateToField("What is the message?", "body");
  await pause(1000);

  await confirmAndSend();
}

async function confirmAndSend() {
  speak(`Here's your email: To ${currentEmail.recipient}, subject ${currentEmail.subject}, message ${currentEmail.body}.`);
  await pause(2000);
  speak("Would you like to send it, or edit something?");
  const response = await askVoice("Say send to confirm, or say edit subject, edit message, or edit recipient.");

  if (response.includes("send")) return await sendEmail(currentEmail);

  if (response.includes("subject"))
    currentEmail.subject = await dictateToField("What should the new subject be?", "subject");
  else if (response.includes("message") || response.includes("body"))
    currentEmail.body = await dictateToField("What should the new message be?", "body");
  else if (response.includes("recipient"))
    currentEmail.recipient = await dictateToField("Who should I send it to?", "recipient");
  else {
    speak("I didn’t catch that. Please say send, or specify what to edit.");
    return await confirmAndSend();
  }

  await pause(1000);
  speak("Okay, I've updated that. Would you like to send now?");
  const confirm = await askVoice("Say yes to send, or no to cancel.");
  if (confirm.toLowerCase().includes("yes")) await sendEmail(currentEmail);
  else speak("Email canceled.");
}

function askVoice(question) {
  return new Promise((resolve) => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recog = new SR();
    recog.lang = "en-US";
    recog.interimResults = true;
    let text = "";

    speak(question);
    showLiveText("Listening...");

    recog.onstart = () => micListening(true);
    recog.onresult = (event) => {
      text = event.results[0][0].transcript.toLowerCase().trim();
      showLiveText(text);
    };
    recog.onerror = () => resolve(text);
    recog.onend = () => {
      micListening(false);
      showLiveText("");
      resolve(text);
    };
    recog.start();
  });
}

function pause(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function readLatestEmail() {
  try {
    const res = await fetch("/api/read_latest");
    const result = await res.json();
    if (result.ok) {
      const e = result.email;
      const msg = `Latest email. To ${e.recipient}. Subject ${e.subject}. Message ${e.body}`;
      speak(msg);
    } else speak("Your inbox is empty");
  } catch {
    speak("Failed to fetch emails");
  }
}
