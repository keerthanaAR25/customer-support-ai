┌────────────────────────────────────────────┐
│                                            │
│           Customer Support AI             │
│                                            │
│          [Logo/Icon]                      │
│                                            │
│  ┌──────────────────────────────────────┐ │
│  │ Email Address                        │ │
│  │ [_____________________________]       │ │
│  └──────────────────────────────────────┘ │
│                                            │
│  ┌──────────────────────────────────────┐ │
│  │ Password                             │ │
│  │ [_____________________________]       │ │
│  │                      [Show/Hide]      │ │
│  └──────────────────────────────────────┘ │
│                                            │
│  ┌──────────────────────────────────────┐ │
│  │          [LOGIN BUTTON]              │ │
│  └──────────────────────────────────────┘ │
│                                            │
│       Don't have an account?              │
│       [Create Account]                    │
│                                            │
│                                            │
└────────────────────────────────────────────┘

Colors:
- Background: Light gray (#F5F5F5)
- Buttons: Blue (#2563EB)
- Text: Dark gray (#1F2937)
- Border: Light gray (#E5E7EB)

States:
- Normal: Blue button
- Hover: Dark blue (#1D4ED8)
- Loading: Button disabled + spinner
- Error: Red border + error message

┌────────────────────────────────────────────┐
│                                            │
│        Create Your Account                │
│                                            │
│  ┌──────────────────────────────────────┐ │
│  │ Full Name                            │ │
│  │ [_____________________________]       │ │
│  └──────────────────────────────────────┘ │
│                                            │
│  ┌──────────────────────────────────────┐ │
│  │ Email Address                        │ │
│  │ [_____________________________]       │ │
│  └──────────────────────────────────────┘ │
│                                            │
│  ┌──────────────────────────────────────┐ │
│  │ Password (min 8 characters)          │ │
│  │ [_____________________________]       │ │
│  │ Password Strength: [████░░░░]        │ │
│  └──────────────────────────────────────┘ │
│                                            │
│  ┌──────────────────────────────────────┐ │
│  │ Confirm Password                     │ │
│  │ [_____________________________]       │ │
│  └──────────────────────────────────────┘ │
│                                            │
│  ☐ I agree to Terms & Conditions         │
│                                            │
│  ┌──────────────────────────────────────┐ │
│  │       [CREATE ACCOUNT]               │ │
│  └──────────────────────────────────────┘ │
│                                            │
│       Already have an account? [Login]   │
│                                            │
└────────────────────────────────────────────┘

Validations:
- Email: Valid email format
- Password: Min 8 chars, 1 uppercase, 1 number
- Confirm: Matches password field

┌─────────────────────────────────────────────────────┐
│                                                     │
│ ┌─────────────┐  ┌────────────────────────────┐   │
│ │ Recent      │  │                            │   │
│ │ Chats       │  │   Customer Support AI      │   │
│ ├─────────────┤  ├────────────────────────────┤   │
│ │             │  │                            │   │
│ │ [+ New Chat]│  │ Billing Question   11:23   │   │
│ │             │  │ [Helpful response about]   │   │
│ │ Chat 1      │  │ [your billing issue]       │   │
│ │ Jan 20      │  │                            │   │
│ │             │  │              You: I have   │   │
│ │ Chat 2 ◄───┼──┤              a question    │   │
│ │ Jan 19      │  │                    11:24   │   │
│ │             │  │                            │   │
│ │ Chat 3      │  │ Assistant: I'll help       │   │
│ │ Jan 18      │  │ you with that. Let me...   │   │
│ │             │  │                    11:24   │   │
│ │ Chat 4      │  │                            │   │
│ │ Jan 17      │  │ ●●● (typing indicator)    │   │
│ │             │  │                            │   │
│ │ ...         │  │                            │   │
│ │             │  ├────────────────────────────┤   │
│ │ [Logout]    │  │ [Type your message...]  [→]│   │
│ │             │  │                            │   │
│ └─────────────┘  └────────────────────────────┘   │
│                                                     │
└─────────────────────────────────────────────────────┘

Sidebar (Left):
- Width: 250px
- Background: Dark gray (#374151)
- Text: White
- Max conversations: 20 (paginated)

Chat Area (Right):
- Messages: Scrollable
- User messages: Right-aligned, blue bubble
- AI messages: Left-aligned, gray bubble
- Input field: At bottom with placeholder

Features:
- Copy button on AI messages (top-right)
- Timestamp on messages (small, gray)
- Typing indicator (3 dots animation)
- Auto-scroll to latest message

┌────────────────────────────────────────────────────┐
│                                                    │
│  Analytics Dashboard          [↻ Refresh] [⚙ Settings]
│                                                    │
│  ┌──────────────┐  ┌──────────────┐              │
│  │ Total Chats  │  │ Avg Response │              │
│  │    150       │  │    2.5s      │              │
│  └──────────────┘  └──────────────┘              │
│                                                    │
│  ┌──────────────┐  ┌──────────────┐              │
│  │ Most Used    │  │ Satisfaction │              │
│  │  Agent       │  │  Score       │              │
│  │ Billing (45%)│  │  4.2/5 ⭐    │              │
│  └──────────────┘  └──────────────┘              │
│                                                    │
│  ┌────────────────────────────────────────────┐  │
│  │ Agent Usage Distribution                   │  │
│  │                                             │  │
│  │ Billing     ████████░░░░ 40%               │  │
│  │ Technical   ██████░░░░░░ 30%               │  │
│  │ Product     ███░░░░░░░░░ 15%               │  │
│  │ Complaint   ███░░░░░░░░░ 10%               │  │
│  │ FAQ         ██░░░░░░░░░░  5%               │  │
│  │                                             │  │
│  └────────────────────────────────────────────┘  │
│                                                    │
│  ┌────────────────────────────────────────────┐  │
│  │ Intent Distribution (Last 7 Days)          │  │
│  │                                             │  │
│  │ BILLING    ████░░░░░░ 35%                  │  │
│  │ TECHNICAL  ███░░░░░░░ 25%                  │  │
│  │ PRODUCT    ██░░░░░░░░ 15%                  │  │
│  │ COMPLAINT  ██░░░░░░░░ 15%                  │  │
│  │ FAQ        █░░░░░░░░░ 10%                  │  │
│  │                                             │  │
│  └────────────────────────────────────────────┘  │
│                                                    │
│  Recent Escalations:                              │
│  1. User #123 - "Your service is terrible" (now) │
│  2. User #456 - "Can't log in for 2 hours"      │
│  3. User #789 - "Charged twice last month"      │
│                                                    │
│  [Download Report] [Export CSV]                   │
│                                                    │
└────────────────────────────────────────────────────┘

Metrics Displayed:
- Total conversations
- Average response time
- Most used agent
- Satisfaction score
- Agent usage pie chart
- Intent distribution bar chart
- Recent escalations list
- Export options