"""
Module 7 - RAG ingestion pipeline:
Documents -> Split into chunks -> Generate embeddings -> Store embeddings

Supports .pdf, .txt and .md files in knowledge_base/. Run directly:
    python -m backend.rag.ingest
or trigger via the Admin Dashboard (Module 9 bonus: admin KB management).
"""
import os
import hashlib
from typing import List, Dict

from backend.core.config import settings
from backend.embeddings.embedder import embed_texts
from backend.vectorstore import chroma_store

# Map filenames -> domain, so retrieval can be filtered per-agent if desired.
DOMAIN_HINTS = {
    "refund": "billing",
    "billing": "billing",
    "pricing": "billing",
    "warranty": "product",
    "shipping": "product",
    "product": "product",
    "manual": "technical",
    "user_manual": "technical",
    "faq": "faq",
}


def _guess_domain(filename: str) -> str:
    lower = filename.lower()
    for key, domain in DOMAIN_HINTS.items():
        if key in lower:
            return domain
    return "general"


def _read_pdf(path: str) -> str:
    try:
        import pdfplumber
        text_parts = []
        with pdfplumber.open(path) as pdf:
            for page in pdf.pages:
                text_parts.append(page.extract_text() or "")
        return "\n".join(text_parts)
    except Exception:
        # Fallback to PyPDF2 if pdfplumber fails
        from PyPDF2 import PdfReader
        reader = PdfReader(path)
        return "\n".join((page.extract_text() or "") for page in reader.pages)


def load_document(path: str) -> str:
    ext = os.path.splitext(path)[1].lower()
    if ext == ".pdf":
        return _read_pdf(path)
    with open(path, "r", encoding="utf-8", errors="ignore") as f:
        return f.read()


def chunk_text(text: str, chunk_size: int = None, overlap: int = None) -> List[str]:
    """Simple sliding-window chunker on whitespace-normalized text."""
    chunk_size = chunk_size or settings.CHUNK_SIZE
    overlap = overlap or settings.CHUNK_OVERLAP
    text = " ".join(text.split())
    if not text:
        return []

    chunks = []
    start = 0
    while start < len(text):
        end = start + chunk_size
        chunks.append(text[start:end])
        start = end - overlap
        if start < 0 or end >= len(text):
            break
    return chunks


def ingest_file(path: str) -> Dict:
    filename = os.path.basename(path)
    domain = _guess_domain(filename)
    raw_text = load_document(path)
    chunks = chunk_text(raw_text)

    if not chunks:
        return {"file": filename, "chunks_indexed": 0}

    ids = [hashlib.md5(f"{filename}-{i}".encode()).hexdigest() for i in range(len(chunks))]
    metadatas = [{"source": filename, "domain": domain, "chunk_index": i} for i in range(len(chunks))]
    embeddings = embed_texts(chunks)

    chroma_store.upsert_chunks(ids=ids, embeddings=embeddings, documents=chunks, metadatas=metadatas)
    return {"file": filename, "domain": domain, "chunks_indexed": len(chunks)}


def ingest_knowledge_base(kb_dir: str = None) -> List[Dict]:
    kb_dir = kb_dir or settings.KNOWLEDGE_BASE_DIR
    results = []
    if not os.path.isdir(kb_dir):
        return results
    for filename in sorted(os.listdir(kb_dir)):
        if filename.lower().endswith((".pdf", ".txt", ".md")):
            results.append(ingest_file(os.path.join(kb_dir, filename)))
    return results


if __name__ == "__main__":
    summary = ingest_knowledge_base()
    total = sum(r["chunks_indexed"] for r in summary)
    print(f"Ingested {len(summary)} files, {total} chunks total:")
    for r in summary:
        print(f"  - {r}")
