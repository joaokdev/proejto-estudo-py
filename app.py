"""Estante Aberta — um diário de leitura simples feito com Flask e SQLite."""

from __future__ import annotations

import os
import sqlite3
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from flask import Flask, jsonify, render_template, request

ROOT = Path(__file__).resolve().parent
DB_PATH = Path(os.environ.get("ESTANTE_DB", ROOT / "instance" / "estante.db"))
app = Flask(__name__)

SAMPLE_BOOKS = [
    ("A biblioteca da meia-noite", "Matt Haig", "Lendo", 184, 304, "https://covers.openlibrary.org/b/id/10909258-L.jpg"),
    ("Pequeno manual antirracista", "Djamila Ribeiro", "Quero ler", 0, 136, "https://covers.openlibrary.org/b/isbn/9788535932415-L.jpg"),
    ("Essencialismo", "Greg McKeown", "Concluído", 288, 288, "https://covers.openlibrary.org/b/isbn/9788543102146-L.jpg"),
    ("O poder do hábito", "Charles Duhigg", "Lendo", 92, 408, "https://covers.openlibrary.org/b/isbn/9788539004119-L.jpg"),
]


def connect_db() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def init_db() -> None:
    with connect_db() as db:
        db.execute("""CREATE TABLE IF NOT EXISTS books (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            author TEXT NOT NULL DEFAULT 'Autor desconhecido',
            status TEXT NOT NULL DEFAULT 'Quero ler',
            current_page INTEGER NOT NULL DEFAULT 0,
            total_pages INTEGER NOT NULL DEFAULT 0,
            cover_url TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )""")
        count = db.execute("SELECT COUNT(*) FROM books").fetchone()[0]
        if count == 0:
            db.executemany(
                "INSERT INTO books(title, author, status, current_page, total_pages, cover_url) VALUES (?, ?, ?, ?, ?, ?)",
                SAMPLE_BOOKS,
            )


def serialize_book(row: sqlite3.Row) -> dict:
    book = dict(row)
    book["progress"] = round(book["current_page"] / book["total_pages"] * 100) if book["total_pages"] else 0
    return book


@app.get("/")
def home():
    init_db()
    return render_template("index.html")


@app.get("/api/books")
def list_books():
    init_db()
    with connect_db() as db:
        rows = db.execute("SELECT * FROM books ORDER BY created_at DESC, id DESC").fetchall()
    return jsonify([serialize_book(row) for row in rows])


@app.post("/api/books")
def add_book():
    payload = request.get_json(silent=True) or {}
    title = str(payload.get("title", "")).strip()
    if not title:
        return jsonify(error="O título do livro é obrigatório."), 400
    with connect_db() as db:
        cursor = db.execute(
            "INSERT INTO books(title, author, status, current_page, total_pages, cover_url) VALUES (?, ?, ?, ?, ?, ?)",
            (title[:200], str(payload.get("author", "Autor desconhecido"))[:120], "Quero ler", 0,
             max(0, int(payload.get("total_pages", 0) or 0)), str(payload.get("cover_url", ""))[:500]),
        )
        row = db.execute("SELECT * FROM books WHERE id = ?", (cursor.lastrowid,)).fetchone()
    return jsonify(serialize_book(row)), 201


@app.patch("/api/books/<int:book_id>")
def update_book(book_id: int):
    payload = request.get_json(silent=True) or {}
    with connect_db() as db:
        row = db.execute("SELECT * FROM books WHERE id = ?", (book_id,)).fetchone()
        if row is None:
            return jsonify(error="Livro não encontrado."), 404
        page = max(0, int(payload.get("current_page", row["current_page"])))
        total = max(0, int(payload.get("total_pages", row["total_pages"])))
        if total:
            page = min(page, total)
        status = payload.get("status", row["status"])
        if status not in ("Lendo", "Quero ler", "Concluído"):
            return jsonify(error="Status inválido."), 400
        if total and page >= total:
            status = "Concluído"
        db.execute("UPDATE books SET current_page = ?, total_pages = ?, status = ? WHERE id = ?", (page, total, status, book_id))
        updated = db.execute("SELECT * FROM books WHERE id = ?", (book_id,)).fetchone()
    return jsonify(serialize_book(updated))


@app.delete("/api/books/<int:book_id>")
def delete_book(book_id: int):
    with connect_db() as db:
        db.execute("DELETE FROM books WHERE id = ?", (book_id,))
    return "", 204


@app.get("/api/search")
def search_books():
    query = request.args.get("q", "").strip()
    if not query:
        return jsonify([])
    url = "https://openlibrary.org/search.json?" + urlencode({"q": query, "limit": 8, "fields": "key,title,author_name,cover_i,number_of_pages_median,first_publish_year"})
    req = Request(url, headers={"User-Agent": "EstanteAberta/1.0 (student reading project)"})
    try:
        with urlopen(req, timeout=8) as response:
            docs = __import__("json").load(response).get("docs", [])
    except Exception:
        return jsonify(error="Não foi possível buscar agora. Tente novamente em instantes."), 502
    results = []
    for item in docs:
        cover_id = item.get("cover_i")
        results.append({
            "title": item.get("title", "Título sem nome"),
            "author": (item.get("author_name") or ["Autor desconhecido"])[0],
            "total_pages": item.get("number_of_pages_median") or 0,
            "year": item.get("first_publish_year"),
            "cover_url": f"https://covers.openlibrary.org/b/id/{cover_id}-L.jpg" if cover_id else "",
        })
    return jsonify(results)


if __name__ == "__main__":
    init_db()
    app.run(debug=True, port=int(os.environ.get("PORT", "5000")))
