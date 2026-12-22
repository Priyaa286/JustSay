# JustSay – Your Business, Just a Conversation Away

### A Voice-First, AI-Powered Digital Ledger for Small Businesses

JustSay helps neighbourhood shopkeepers manage customer credit and payment transactions through natural voice conversations.

Instead of interrupting their work to type every transaction, shopkeepers can simply speak in their preferred language. JustSay converts their speech into structured transaction details, verifies the information and updates the customer ledger only after confirmation.

**Less typing. Less forgetting. More confidence.**

---

## The Problem

Small shopkeepers frequently manage customer credit and payments using notebooks, memory and manual calculations.

This creates everyday challenges:

- Forgetting to record transactions during busy hours.
- Losing or misplacing handwritten records.
- Difficulty tracking customer-wise outstanding balances.
- Spending valuable time maintaining accounts.
- Language and typing barriers in conventional digital applications.

JustSay addresses these challenges through a conversational, voice-first bookkeeping experience.

## Our Solution

JustSay transforms everyday conversations into structured and verifiable ledger entries.

**Speak → Understand → Review → Confirm → Update**

For example:

> "Ravi ku 500 rupees kadan ezhuthikko"

JustSay interprets the transaction as:

- Customer: Ravi
- Amount: ₹500
- Transaction type: Credit

The transaction is displayed for review. The shopkeeper confirms it before it becomes part of the confirmed ledger.

## Key Features

### 1. Voice-First Transaction Entry
Record customer credit and payment transactions using natural speech instead of manually typing every detail.

### 2. Multilingual Conversational Understanding
Designed to handle Tamil, Tanglish, English and other supported language inputs, including conversational and code-mixed expressions.

### 3. AI-Powered Speech Recognition
Uses Groq Whisper Large V3 to convert spoken input into text.

### 4. Intelligent Transaction Extraction
Uses Groq-hosted GPT-OSS 120B to interpret conversational input and extract:
- Customer name
- Transaction amount
- Credit or payment type
- Transaction description

### 5. Smart Customer Resolution
Identifies existing customers, handles multiple matching names and supports new-customer identification without silently assigning ambiguous transactions.

### 6. Human-in-the-Loop Confirmation
AI-generated transactions remain pending until the shopkeeper reviews and confirms them.

### 7. Customer-Wise Digital Ledger
Maintains individual customer transaction histories and outstanding balances.

### 8. Reliable Financial Processing
- Stores amounts as integer paise.
- Updates balances using confirmed transactions.
- Supports pending, confirmed and cancelled transaction states.
- Uses idempotent confirmation to prevent duplicate balance updates.

### 9. Ledger Queries
Allows shopkeepers to check customer balances and understand outstanding amounts using conversational queries.

### 10. Reminder and Notification Workflow
Supports payment reminder workflows and WhatsApp sharing. Notification-provider simulation is distinguished from actual message delivery.

---

## How JustSay Works

```text
             SHOPKEEPER
                  |
                  v
           Voice / Text Input
                  |
                  v
         GROQ WHISPER LARGE V3
             Speech-to-Text
                  |
                  v
           Transcribed Text
                  |
                  v
          GROQ GPT-OSS 120B
         Intent & Data Extraction
                  |
                  v
           NUMBER NORMALIZATION
                  |
                  v
             ZOD VALIDATION
                  |
                  v
          CUSTOMER RESOLUTION
                  |
                  v
          PENDING TRANSACTION
                  |
                  v
         SHOPKEEPER CONFIRMATION
                  |
                  v
          EXPRESS + PRISMA ORM
                  |
                  v
             SQLITE DATABASE
                  |
                  v
          CONFIRMED CUSTOMER LEDGER
```

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite |
| Backend | Node.js, Express.js |
| AI Inference | Groq API |
| Speech Recognition | Whisper Large V3 |
| Language Understanding | GPT-OSS 120B |
| Validation | Zod |
| Database | SQLite |
| ORM | Prisma |
| API Communication | REST API |
| Version Control | Git, GitHub |

## Financial Reliability

Financial correctness is one of the central design principles of JustSay.

### Transaction Lifecycle

```text
PENDING
   |
   | Shopkeeper confirms
   v
CONFIRMED
   |
   | Eligible for ledger calculation
   v
BALANCE UPDATED
```

A pending transaction does not affect the confirmed customer balance.

Cancelled transactions do not affect the balance either.

### Paise-Based Storage

To avoid floating-point precision issues, JustSay stores monetary amounts as integer paise.

Example:

| Rupee Amount | Stored Value |
|---|---:|
| ₹50 | 5000 |
| ₹200 | 20000 |
| ₹500 | 50000 |

### Idempotent Confirmation

Confirming an already confirmed transaction does not apply the same financial update again.

This helps protect the ledger from duplicate balance updates.

---

## Example Interaction

**Voice Input**

```text
Ravi ku 500 rupees kadan ezhuthikko
```

**Extracted Transaction**

```json
{
  "customer": "Ravi",
  "amount": 500,
  "type": "CREDIT"
}
```

**Transaction Workflow**

1. Speech is converted into text.
2. The AI extracts the transaction details.
3. The backend validates the extracted information.
4. The system resolves the customer.
5. A pending transaction is created.
6. The shopkeeper reviews and confirms it.
7. The confirmed transaction updates the ledger.

**Follow-up Query**

```text
How much does Ravi owe me?
```

JustSay retrieves the outstanding balance from confirmed ledger records.

---

## System Architecture

JustSay uses a modular architecture that separates the frontend, backend, AI processing and database responsibilities.

```text
JustSay/
│
├── ai/
│   ├── src/
│   │   ├── services/
│   │   ├── prompts/
│   │   ├── schemas/
│   │   └── utils/
│   └── tests/
│
├── frontend-v2/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── services/
│       └── ...
│
├── server/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   └── src/
│       ├── routes/
│       ├── controllers/
│       ├── services/
│       ├── middleware/
│       ├── validators/
│       └── ...
│
└── README.md
```

*Note: This is a high-level representation of the main project modules.*

## API Integration

### Groq Whisper

Responsible for converting voice recordings into text.

### Groq GPT-OSS 120B

Processes the transcript and extracts structured transaction information.

### Backend REST APIs

The Express backend coordinates:
- Voice processing
- Transaction extraction
- Customer management
- Transaction confirmation
- Ledger operations
- Reminder workflows

### Validation and Database Operations

Zod validates structured data before it enters the transaction workflow. Prisma manages database operations with SQLite.

---

## Reliability and Limitations

JustSay is designed with financial safety and user control in mind.

- AI-generated information is not automatically treated as a confirmed financial transaction.
- Customer ambiguity requires clarification.
- Failed processing must not be treated as a successful ledger update.
- Typed input provides an alternative when voice processing is unavailable.
- Voice processing depends on network connectivity and the external AI service.
- Fully offline AI processing is not currently implemented.
- Notification simulation does not imply actual SMS delivery.

---

## Testing

The project has undergone backend, AI workflow and frontend build testing.

The validation focus includes:

- Speech and transaction extraction.
- Credit and payment classification.
- Customer resolution.
- Transaction state transitions.
- Pending and confirmed ledger behaviour.
- Duplicate confirmation protection.
- Financial balance calculations.
- Frontend production build.

---

## Future Scope

- Expanded Indian language and dialect support.
- Improved offline-first transaction recording.
- Enhanced speech recognition in noisy environments.
- Business analytics and financial insights.
- Automated payment reminders.
- Multi-user business accounts.
- Cloud synchronization.
- Mobile application support.
- Digital payment integrations.

---

## Project Links

**GitHub Repository:**  
https://github.com/Priyaa286/JustSay

**Live Application:**  
https://justsay-ledger.onrender.com

**Demo Video:**  
https://drive.google.com/file/d/1sv4qNjTjuANfdoBKQ9h1FjF-kNTPkCJX/view?usp=sharing

---

## Our Vision

> "A shopkeeper should focus on serving customers, not remembering transactions."

We believe technology should adapt to the way people naturally communicate.

With JustSay, everyday conversations become structured business records, making digital bookkeeping more accessible to small businesses.

**JustSay – Your Business, Just a Conversation Away.**
