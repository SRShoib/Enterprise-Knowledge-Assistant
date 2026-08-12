from app.integrations.openai_client import get_embeddings_model
from app.integrations.pinecone_client import get_pinecone_index
from app.retrieval.metadata_filter import build_role_filter


def retrieve_context(question: str, role: str, top_k: int) -> list[dict]:
    index = get_pinecone_index()
    embeddings = get_embeddings_model()
    query_vector = embeddings.embed_query(question)

    results = index.query(
        namespace="knowledge-base",
        vector=query_vector,
        top_k=top_k,
        include_metadata=True,
        filter=build_role_filter(role),
    )
    if isinstance(results, dict):
        raw_matches = results.get("matches", [])
    else:
        raw_matches = getattr(results, "matches", [])

    # Pinecone may return either dicts or ScoredVector-like objects. Normalize
    # to plain dicts so downstream consumers can rely on dict access.
    return [_match_to_dict(match) for match in raw_matches]


def _match_to_dict(match) -> dict:
    if isinstance(match, dict):
        return match
    return {
        "id": getattr(match, "id", None),
        "score": getattr(match, "score", 0.0),
        "metadata": getattr(match, "metadata", None) or {},
    }

