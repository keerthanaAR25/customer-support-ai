"""
Module 7 - RAG retrieval step:
User asks question -> Retrieve relevant chunks -> Pass context to LLM
"""
from typing import List, Dict, Optional

from backend.core.config import settings
from backend.embeddings.embedder import embed_query
from backend.vectorstore import chroma_store


def retrieve(query_text: str, domain: Optional[str] = None, top_k: int = None) -> List[Dict]:
    """Return a list of {text, source, domain, score} for the top matching chunks.

    `domain` lets a specialized agent bias retrieval to its own knowledge
    (e.g. the Billing Agent prioritizes refund_policy.pdf / pricing.pdf) while
    still falling back to the whole KB if nothing domain-specific is found.
    """
    top_k = top_k or settings.RETRIEVAL_TOP_K
    embedding = embed_query(query_text)

    where = {"domain": domain} if domain and domain != "general" else None
    result = chroma_store.query(embedding, top_k=top_k, where=where)

    hits = _format_hits(result)

    # Fallback: if a domain-filtered search returns nothing, search the whole KB.
    if not hits and where:
        result = chroma_store.query(embedding, top_k=top_k, where=None)
        hits = _format_hits(result)

    return hits


def _format_hits(result) -> List[Dict]:
    hits = []
    docs = result.get("documents", [[]])[0]
    metas = result.get("metadatas", [[]])[0]
    distances = result.get("distances", [[]])[0] if result.get("distances") else [None] * len(docs)

    for doc, meta, dist in zip(docs, metas, distances):
        hits.append({
            "text": doc,
            "source": meta.get("source"),
            "domain": meta.get("domain"),
            "score": (1 - dist) if dist is not None else None,  # cosine similarity
        })
    return hits


def build_context_block(hits: List[Dict]) -> str:
    """Format retrieved chunks into a context block for the LLM prompt, with citations."""
    if not hits:
        return "No relevant company documents were found."
    lines = []
    for i, h in enumerate(hits, start=1):
        lines.append(f"[Source {i}: {h['source']}]\n{h['text']}")
    return "\n\n".join(lines)
