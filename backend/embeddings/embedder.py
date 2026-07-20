"""
Embedding Model wrapper (Module 7 - RAG: "Generate embeddings").

Uses a local sentence-transformers model so the project works fully offline
with no paid embedding API required. Swap `EMBEDDING_MODEL` in .env for any
other SentenceTransformer-compatible model.
"""
from functools import lru_cache
from typing import List
from sentence_transformers import SentenceTransformer

from backend.core.config import settings


@lru_cache(maxsize=1)
def _get_model() -> SentenceTransformer:
    return SentenceTransformer(settings.EMBEDDING_MODEL)


def embed_texts(texts: List[str]) -> List[List[float]]:
    """Embed a batch of texts and return plain python lists (Chroma-friendly)."""
    model = _get_model()
    vectors = model.encode(texts, normalize_embeddings=True, show_progress_bar=False)
    return vectors.tolist()


def embed_query(text: str) -> List[float]:
    return embed_texts([text])[0]
