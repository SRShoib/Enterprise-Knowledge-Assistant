from langchain_core.messages import HumanMessage, SystemMessage

from app.chains.prompt_templates import SYSTEM_PROMPT
from app.integrations.openai_client import get_chat_model


def generate_answer(question: str, contexts: list[dict]) -> tuple[str, float]:
    if not contexts:
        return "I do not have enough approved information to answer that question.", 0.0

    llm = get_chat_model()
    context_text = "\n\n".join(
        f"{item['metadata'].get('title')}: {item['metadata'].get('text', '')}" for item in contexts
    )
    prompt = [
        SystemMessage(content=SYSTEM_PROMPT),
        HumanMessage(content=f"Question: {question}\n\nApproved context:\n{context_text}"),
    ]
    response = llm.invoke(prompt)

    average_score = sum(item.get("score", 0.0) for item in contexts) / len(contexts)
    answer = response.content if isinstance(response.content, str) else str(response.content)
    return answer, float(average_score)

