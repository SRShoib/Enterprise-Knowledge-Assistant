from app.schemas.chat import CitationItem


def build_citations(matches: list[dict]) -> list[CitationItem]:
    return [
        CitationItem(
            document_id=item["metadata"].get("document_id", ""),
            title=item["metadata"].get("title", "Untitled"),
            chunk_id=item["metadata"].get("chunk_id", ""),
            content_preview=item["metadata"].get("text", "")[:220],
            score=float(item.get("score", 0.0)),
        )
        for item in matches
    ]

