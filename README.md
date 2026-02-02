# Voice-Based Email System 📧🎙️

A voice-first email application designed to provide digital independence
for visually impaired users.

This system enables users to compose and read emails using voice commands,
eliminating the need for a keyboard or screen interaction.

---

## 🚀 Features
- Voice-driven email composition (conceptual STT pipeline)
- Text-to-Speech email reading
- Accessible inbox interface
- RESTful API endpoints
- Modular Flask backend architecture
- SQLite-based email storage

---

## 🧠 System Design
The system follows a modular backend architecture:

- `app.py` – Flask application entry point
- `routes.py` – API and view routing
- `email_handler.py` – Email persistence logic
- `db.py` – Database initialization and access layer

This structure improves scalability, testability, and maintainability.

---

## 🛠️ Tech Stack
- Python
- Flask
- SQLite
- REST APIs
- HTML / CSS

---

## ♿ Accessibility Focus
The application is designed around:
- Voice-based navigation
- Minimal visual complexity
- Screen-reader compatibility
- Audio-first interaction patterns

---

## ▶️ Running the Project
```bash
pip install -r requirements.txt
python src/app.py
