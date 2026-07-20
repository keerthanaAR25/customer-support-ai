"""
Module 4 - Agent Router.

Given the detected intent(s), invokes one or more specialized agents in
parallel-equivalent fashion (sequential calls here for simplicity/clarity)
and hands their individual answers to the Response Aggregator.

Example from the spec:
  "I paid yesterday but Premium is still locked."
  -> intents: [billing, technical] -> invokes BillingAgent + TechnicalAgent
  -> Response Aggregator merges both into one coherent final reply.
"""
from backend.agents.billing import billing_agent
from backend.agents.technical import technical_agent
from backend.agents.product import product_agent
from backend.agents.complaint import complaint_agent
from backend.agents.faq import faq_agent
from backend.agents.aggregator import aggregate_responses, aggregate_stream

AGENT_MAP = {
    "billing": billing_agent,
    "refund": billing_agent,       # refund is handled by the billing agent
    "technical": technical_agent,
    "product": product_agent,
    "complaint": complaint_agent,
    "faq": faq_agent,
}


def route(intents: list[str], message: str, language: str = "en", history_snippet: str = "") -> dict:
    """Invoke every unique agent implied by the detected intents, then aggregate."""
    # De-duplicate agents (e.g. "billing" and "refund" both map to billing_agent)
    seen = {}
    for intent in intents:
        agent = AGENT_MAP.get(intent, faq_agent)
        seen[agent.name] = agent

    agent_results = [agent.respond(message, language=language, history_snippet=history_snippet)
                      for agent in seen.values()]

    final = aggregate_responses(agent_results, multi_agent=len(agent_results) > 1)
    final["agents_invoked"] = [r["agent"] for r in agent_results]
    final["sources"] = sorted({s for r in agent_results for s in r["sources"]})
    return final


def route_stream(intents: list[str], message: str, language: str = "en", history_snippet: str = ""):
    """Streaming variant (bonus) of route(). Returns (chunk_generator, agents_invoked, sources) —
    the metadata is known immediately (before generation finishes) so the SSE
    endpoint can decide when to send it, without waiting on the text stream.

    Single agent: streams directly from that agent's own generation call —
    genuine token-by-token output from the provider.

    Multiple agents: each agent's draft must be generated normally first
    (blocking) since the aggregator needs all drafts complete to merge them
    coherently — but the merge itself, which is the actual text the customer
    sees, is streamed token-by-token.
    """
    seen = {}
    for intent in intents:
        agent = AGENT_MAP.get(intent, faq_agent)
        seen[agent.name] = agent
    agents = list(seen.values())

    if not agents:
        agents = [faq_agent]

    if len(agents) == 1:
        chunks, sources = agents[0].stream_answer(message, language=language, history_snippet=history_snippet)
        return chunks, [agents[0].name], sources

    agent_results = [agent.respond(message, language=language, history_snippet=history_snippet)
                      for agent in agents]
    chunks = aggregate_stream(agent_results)
    agents_invoked = [r["agent"] for r in agent_results]
    sources = sorted({s for r in agent_results for s in r["sources"]})
    return chunks, agents_invoked, sources
