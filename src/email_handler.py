import sqlite3
from db import DB_NAME

def get_all_emails():
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute("SELECT id, recipient, subject, body FROM emails ORDER BY id DESC")
    rows = c.fetchall()
    conn.close()
    return [
        {"id": r[0], "recipient": r[1], "subject": r[2], "body": r[3]}
        for r in rows
    ]

def save_email(recipient, subject, body):
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute(
        "INSERT INTO emails (recipient, subject, body) VALUES (?, ?, ?)",
        (recipient, subject, body)
    )
    conn.commit()
    conn.close()

def get_latest_email():
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute("SELECT recipient, subject, body FROM emails ORDER BY id DESC LIMIT 1")
    row = c.fetchone()
    conn.close()
    if row:
        return {"recipient": row[0], "subject": row[1], "body": row[2]}
    return None
