import { useState } from "react";
import * as api from "../services/api";

export default function FeedbackStars({ sessionId }) {
  const [rating, setRating] = useState(0);
  const [submitted, setSubmitted] = useState(false);

  if (!sessionId) return null;
  if (submitted) return <div className="feedback-row">Thanks for the feedback! 🙏</div>;

  const rate = async (value) => {
    setRating(value);
    setSubmitted(true);
    try {
      await api.sendFeedback(sessionId, value);
    } catch {
      /* non-blocking */
    }
  };

  return (
    <div className="feedback-row">
      How was this conversation?
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          className={`star-btn ${n <= rating ? "filled" : ""}`}
          onClick={() => rate(n)}
          aria-label={`Rate ${n} stars`}
        >
          ★
        </button>
      ))}
    </div>
  );
}
