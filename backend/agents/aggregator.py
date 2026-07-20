"""
Response Aggregator (final step before "Final Response" in the architecture diagram).

When only one agent was invoked, its answer passes straight through.
When multiple agents were invoked (e.g. billing + technical), their answers
are merged and lightly smoothed by the LLM into a single coherent reply so
the customer doesn't receive two disjoint answers stapled together.
"""
from backend.core.llm_client import generate, generate_stream

MERGE_SYSTEM_PROMPT = """You are the Response Aggregator for a multi-agent customer
support system. You will be given draft answers from two or more specialized agents
that each addressed part of the customer's message. Merge them into ONE natural,
non-repetitive reply, preserving every concrete fact/step from each draft. Do not
mention "agents" or the merging process to the customer. Keep it concise."""


def aggregate_responses(agent_results: list[dict], multi_agent: bool) -> dict:
    if not agent_results:
        return {"final_answer": "I'm sorry, I wasn't able to process that. Let me connect you with a human agent."}

    if not multi_agent:
        return {"final_answer": agent_results[0]["answer"]}

    drafts = "\n\n".join(f"Draft from {r['agent']}:\n{r['answer']}" for r in agent_results)
    merged = generate(MERGE_SYSTEM_PROMPT, drafts, max_tokens=800, temperature=0.3)
    return {"final_answer": merged}


def aggregate_stream(agent_results: list[dict]):
    """Streaming variant (bonus) — used only for the multi-agent merge case.
    The individual agent drafts must still be generated normally (blocking)
    since the merge needs all of them complete before it can start; this is
    what streams the actual user-visible final text token-by-token."""
    drafts = "\n\n".join(f"Draft from {r['agent']}:\n{r['answer']}" for r in agent_results)
    yield from generate_stream(MERGE_SYSTEM_PROMPT, drafts, max_tokens=800, temperature=0.3)
