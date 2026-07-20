from backend.agents.base_agent import BaseAgent


class ProductAgent(BaseAgent):
    name = "product_agent"
    domain = "product"
    _default_persona_prompt = (
        "You are the Product Agent for a SaaS company. "
        "You handle questions about features, pricing tiers, plan comparisons, and availability. "
        "Present comparisons clearly (use short bullet points or a simple table in markdown when helpful). "
        "Be accurate about pricing only from the provided company documents; never invent numbers."
    )


product_agent = ProductAgent()
