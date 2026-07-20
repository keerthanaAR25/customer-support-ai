"""
BONUS: Sentiment analysis for routing frustrated customers.

Uses VADER (lightweight, no GPU/API needed) to score sentiment on every
incoming customer message. A strongly negative score:
  1. Biases the Agent Router towards the Complaint Agent even if intent
     detection said something else, and
  2. Triggers automatic ticket creation + optional human handoff.
"""
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
from backend.core.config import settings

_analyzer = SentimentIntensityAnalyzer()


def analyze_sentiment(text: str) -> dict:
    scores = _analyzer.polarity_scores(text)
    compound = scores["compound"]
    if compound <= -0.5:
        label = "very_negative"
    elif compound <= -0.05:
        label = "negative"
    elif compound < 0.05:
        label = "neutral"
    elif compound < 0.5:
        label = "positive"
    else:
        label = "very_positive"
    return {"compound": compound, "label": label, "raw": scores}


def should_escalate(sentiment: dict) -> bool:
    return sentiment["compound"] <= settings.NEGATIVE_SENTIMENT_ESCALATION_THRESHOLD
