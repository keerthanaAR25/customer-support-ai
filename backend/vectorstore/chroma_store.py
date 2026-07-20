"""
Vector Database wrapper (Module 7 - "Store embeddings").

Uses ChromaDB in persistent local mode — no external vector DB service
required to run the project. One collection per knowledge-base "domain"
(billing, technical, product, complaint, faq, general) so retrieval can be
optionally filtered by the agent that's asking.
"""
import chromadb
from chromadb.config import Settings as ChromaSettings

from backend.core.config import settings

_client = None
COLLECTION_NAME = "company_knowledge_base"


def get_client():
    global _client
    if _client is None:
        _client = chromadb.PersistentClient(
            path=settings.VECTORSTORE_DIR,
            settings=ChromaSettings(anonymized_telemetry=False),
        )
    return _client


def get_collection():
    client = get_client()
    return client.get_or_create_collection(
        name=COLLECTION_NAME,
        metadata={"hnsw:space": "cosine"},
    )


def upsert_chunks(ids, embeddings, documents, metadatas):
    collection = get_collection()
    collection.upsert(ids=ids, embeddings=embeddings, documents=documents, metadatas=metadatas)


def query(embedding, top_k: int = 4, where: dict | None = None):
    collection = get_collection()
    return collection.query(
        query_embeddings=[embedding],
        n_results=top_k,
        where=where or None,
    )


def delete_by_source(source_filename: str):
    collection = get_collection()
    collection.delete(where={"source": source_filename})


def collection_stats():
    collection = get_collection()
    return {"total_chunks": collection.count()}
