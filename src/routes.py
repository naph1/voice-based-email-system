from flask import render_template, request, jsonify
from email_handler import get_all_emails, save_email, get_latest_email

def register_routes(app):

    @app.route("/")
    def home():
        return render_template("index.html")

    @app.route("/inbox")
    def inbox():
        emails = get_all_emails()
        return render_template("inbox.html", inbox=emails)

    @app.route("/api/compose", methods=["POST"])
    def compose():
        data = request.get_json()
        save_email(
            data.get("recipient"),
            data.get("subject"),
            data.get("body")
        )
        return jsonify({"ok": True, "message": "Email saved!"})

    @app.route("/api/read_latest")
    def read_latest():
        email = get_latest_email()
        if email:
            return jsonify({"ok": True, "email": email})
        return jsonify({"ok": False, "error": "Inbox empty"})
