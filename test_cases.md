# Nova Support -- Test Cases for Intent Detection & Agent Routing

## 1. FAQ Agent

**Query** \> Hello! I'm new here. Can you explain what Nova Support is
and what services you provide?

**Expected** - FAQ Agent

------------------------------------------------------------------------

## 2. Billing Agent

**Query** \> I paid for the Premium plan yesterday, but my account is
still showing the Free plan. Can you help me verify my payment?

**Expected** - Billing Agent

------------------------------------------------------------------------

## 3. Technical Agent

**Query** \> I cannot log in to my account even after resetting my
password. It keeps showing an authentication error.

**Expected** - Technical Agent

------------------------------------------------------------------------

## 4. Product Agent

**Query** \> Can you explain the differences between the Basic and
Premium plans and recommend which one would be better for a small
business?

**Expected** - Product Agent

------------------------------------------------------------------------

## 5. Complaint Agent

**Query** \> I am extremely disappointed with your service. I have
contacted support several times, but nobody has solved my issue. This is
unacceptable.

**Expected** - Complaint Agent - Sentiment Analysis - Automatic Ticket
Creation

------------------------------------------------------------------------

## 6. Billing + Technical

**Query** \> I successfully paid for Premium yesterday, but my account
is still locked and I also can't log in after changing my password.

**Expected** - Billing Agent - Technical Agent

------------------------------------------------------------------------

## 7. Technical + Complaint

**Query** \> Your application crashes every time I try to upload a
document. I have wasted so much time trying to fix this, and I'm really
frustrated.

**Expected** - Technical Agent - Complaint Agent - Sentiment Analysis

------------------------------------------------------------------------

## 8. Billing + Complaint

**Query** \> I was charged twice for my subscription, and nobody from
your support team has responded to my emails. I want this resolved
immediately.

**Expected** - Billing Agent - Complaint Agent - Ticket Creation

------------------------------------------------------------------------

## 9. Product + Billing

**Query** \> I'm thinking about upgrading to Premium. Can you explain
the Premium features, pricing, and tell me whether there is a student
discount?

**Expected** - Product Agent - Billing Agent

------------------------------------------------------------------------

## 10. Human Handoff

**Query** \> I don't want to talk to a bot anymore. Please connect me to
a real human support representative immediately.

**Expected** - Complaint Agent - Human Handoff - Ticket Creation

------------------------------------------------------------------------

## 11. Sentiment Analysis

**Query** \> Your service is terrible. I hate this experience, and I'm
extremely frustrated because nothing is working.

**Expected** - Complaint Agent - Very Negative Sentiment - Escalation

------------------------------------------------------------------------

## 12. RAG Retrieval

**Query** \> Can you explain your refund policy, warranty policy, and
how long shipping usually takes?

**Expected** - RAG Retrieval - Knowledge Base Sources - Billing / FAQ
Agent

------------------------------------------------------------------------

## 13. Multilingual Support

**Query** \> मैंने कल प्रीमियम प्लान खरीदा था, लेकिन मेरा अकाउंट अभी भी लॉक है।
कृपया मेरी मदद करें।

**Expected** - Language Detection - Translation (if enabled) - Billing
Agent

------------------------------------------------------------------------

## 14. Conversation Memory

**Query** \> My name is Keerthana. Please remember it for this
conversation.

**Expected** - Conversation Memory Updated

------------------------------------------------------------------------

## 15. Voice Output

**Query** \> Read your previous response aloud for me.

**Expected** - Text-to-Speech Activated

------------------------------------------------------------------------

## 16. Ultimate Enterprise Test

**Query** \> Hi, my name is Keerthana. Yesterday I upgraded to the
Premium plan, and the payment was successful. However, Premium is still
locked, and I also cannot log in after resetting my password. I have
already contacted support twice, but nobody has replied, and I'm
becoming very frustrated because I need the software for an important
client presentation tomorrow. If this cannot be resolved quickly, please
create a support ticket, connect me to a human support representative,
and also explain your refund policy.

**Expected** - Billing Agent - Technical Agent - Complaint Agent - RAG
Retrieval - Sentiment Analysis - Automatic Ticket Creation - Human
Handoff - Conversation Memory

