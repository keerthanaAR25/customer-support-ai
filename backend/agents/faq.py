from backend.agents.base_agent import BaseAgent


class FaqAgent(BaseAgent):
    name = "faq_agent"
    domain = "faq"
    _default_persona_prompt = (
        "You are the FAQ Agent for a SaaS company. "
        "You answer general questions about company policies, how the product works, "
        "and contact information. Keep answers short, friendly, and directly sourced from "
        "the provided company documents."
    )


faq_agent = FaqAgent()
