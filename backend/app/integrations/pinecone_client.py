from pinecone import Pinecone, ServerlessSpec

from app.core.config import get_settings


def get_pinecone_index():
    settings = get_settings()
    if not settings.pinecone_api_key:
        raise ValueError("PINECONE_API_KEY is required before using vector search.")

    client = Pinecone(api_key=settings.pinecone_api_key)
    listed_indexes = client.list_indexes()
    index_names = set()

    if hasattr(listed_indexes, "names"):
        index_names = set(listed_indexes.names())
    elif isinstance(listed_indexes, list):
        index_names = {
            item["name"] if isinstance(item, dict) else getattr(item, "name", "")
            for item in listed_indexes
        }
        index_names.discard("")

    if settings.pinecone_index_name not in index_names:
        client.create_index(
            name=settings.pinecone_index_name,
            dimension=1536,
            metric="cosine",
            spec=ServerlessSpec(
                cloud=settings.pinecone_cloud,
                region=settings.pinecone_region,
            ),
        )

    return client.Index(settings.pinecone_index_name)
