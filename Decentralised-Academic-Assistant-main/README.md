# 🎓 Decentralised Academic Assistant

A blockchain-powered academic communication platform combining **Solidity smart contracts**, an **AI RAG agent**, and a **Node.js backend** to create an immutable, intelligent system for university announcements.

---

# 🏗️ Architecture

```text
Frontend (HTML/CSS/JS + MetaMask)
              ↓
Backend (Node.js + Express)
        ↓              ↓
Blockchain (Sepolia)   AI Agent (Ollama RAG)
              ↓
        4 Smart Contracts
```

---

# 📋 Smart Contracts (Sepolia Testnet)

| Contract          | Address                                      |
| ----------------- | -------------------------------------------- |
| RoleManager       | `0x85fc66D050a5556584e2d4C09BF7c7331fcE1A58` |
| AnnouncementLog   | `0xB27df0f2d462C7574940cC8fFeBCa5A9Dd235398` |
| DocumentRegistry  | `0x343bE40B3847406330d2C84943092A91b94d5ce4` |
| AcknowledgmentLog | `0x6b87cf9794e8dCd272F00C955a59509B8302CEE6` |

---

# 🛠️ Tech Stack

### Blockchain

* Solidity 0.8.24
* OpenZeppelin v5
* Hardhat v3
* viem
* ethers.js

### Backend

* Node.js
* Express
* TypeScript

### AI Layer

* Ollama (`llama3.2:1b`)
* `nomic-embed-text`
* Retrieval-Augmented Generation (RAG)

### Frontend

* HTML
* CSS
* JavaScript
* MetaMask

---

# 🚀 Setup & Installation

## Prerequisites

* Node.js 18+
* MetaMask browser extension
* Ollama installed
* Sepolia ETH

---

## 1. Clone the repository

```bash
git clone <your-repository-url>
cd academic-assistant
npm install
```

---

## 2. Configure Hardhat secrets

```bash
npx hardhat keystore set SEPOLIA_RPC_URL
npx hardhat keystore set SEPOLIA_PRIVATE_KEY
```

---

## 3. Install backend dependencies

```bash
cd backend
npm install
```

---

## 4. Create `backend/.env`

```env
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY
PRIVATE_KEY=0xYOUR_PRIVATE_KEY
PORT=3001
```

---

## 5. Download Ollama models

```bash
ollama pull llama3.2:1b
ollama pull nomic-embed-text
```

---

## 6. Start the backend

```bash
cd backend
npx ts-node src/index.ts
```

---

## 7. Start the frontend

```bash
cd frontend
npx serve .
```

Open:

* Student Interface:

```text
http://localhost:3000/student.html
```

* Professor Interface:

```text
http://localhost:3000/professor.html
```

---

# 🧪 Running Tests

```bash
npx hardhat test
```

### Test Coverage

* Role-based access control
* Announcement publication and verification
* Document registration and integrity verification
* Student acknowledgment workflow
* Edge cases and failure scenarios

**Total:** 19 tests

---

# 📡 REST API

| Method | Endpoint                        | Access    | Description                   |
| ------ | ------------------------------- | --------- | ----------------------------- |
| POST   | `/api/announcements`            | Professor | Publish announcement on-chain |
| GET    | `/api/announcements`            | All       | Retrieve announcements        |
| GET    | `/api/announcements/verify/:id` | All       | Verify announcement integrity |
| POST   | `/api/documents`                | Professor | Register document hash        |
| POST   | `/api/documents/verify`         | All       | Verify document integrity     |
| POST   | `/api/chat`                     | All       | Query the AI assistant        |
| GET    | `/api/chat/stats`               | All       | View vector store statistics  |
| GET    | `/api/acknowledge/:id`          | All       | Retrieve acknowledgments      |
| GET    | `/api/acknowledge/:id/check`    | All       | Check acknowledgment status   |

---

# 🔐 System Workflow

## Blockchain Layer

1. A professor publishes an announcement.
2. Content is hashed using **keccak256**.
3. The hash is stored permanently on the Sepolia blockchain.
4. Integrity is verified by recomputing the hash.
5. Students acknowledge announcements through MetaMask.
6. A tamper-proof proof of acknowledgment is recorded on-chain.
7. User roles are managed by the `RoleManager` contract.

---

## AI Layer (RAG Pipeline)

### Index

Announcements are embedded using `nomic-embed-text` and stored inside a vector database.

### Retrieve

A student's query is embedded and compared using cosine similarity to find the most relevant chunks.

### Generate

Retrieved context and the user query are passed to `llama3.2:1b` to produce grounded answers.

### Permission Control

Only announcements belonging to the student's group are retrieved.

---

# 👥 Actors

| Role      | Permissions                                                   |
| --------- | ------------------------------------------------------------- |
| Admin     | Assign roles and manage groups                                |
| Professor | Publish announcements and upload documents                    |
| Student   | Read announcements, interact with AI and acknowledge messages |

---

# 📁 Project Structure

```text
academic-assistant/
│
├── contracts/
│   ├── RoleManager.sol
│   ├── AnnouncementLog.sol
│   ├── DocumentRegistry.sol
│   └── AcknowledgmentLog.sol
│
├── test/
│   └── AcademicAssistant.ts
│
├── ignition/
│   └── modules/
│       └── Deploy.ts
│
├── scripts/
│   └── assignRoles.js
│
├── backend/
│   └── src/
│       ├── config/
│       ├── services/
│       ├── middleware/
│       ├── routes/
│       └── index.ts
│
├── frontend/
│   ├── student.html
│   ├── professor.html
│   ├── css/
│   │   └── style.css
│   └── js/
│       └── api.js
│
└── README.md
```

---

# 🔗 Smart Contracts on Sepolia Etherscan

### RoleManager

```
https://sepolia.etherscan.io/address/0x85fc66D050a5556584e2d4C09BF7c7331fcE1A58
```

### AnnouncementLog

```
https://sepolia.etherscan.io/address/0xB27df0f2d462C7574940cC8fFeBCa5A9Dd235398
```

### DocumentRegistry

```
https://sepolia.etherscan.io/address/0x343bE40B3847406330d2C84943092A91b94d5ce4
```

### AcknowledgmentLog

```
https://sepolia.etherscan.io/address/0x6b87cf9794e8dCd272F00C955a59509B8302CEE6
```

---

# ✨ Features

✅ Immutable announcement records

✅ Hash-based integrity verification

✅ Role-based access control

✅ MetaMask authentication

✅ On-chain acknowledgments

✅ AI-powered academic assistant

✅ Retrieval-Augmented Generation (RAG)

✅ Group-level permission filtering

✅ Solidity smart contracts

✅ TypeScript backend

✅ Fully decentralized architecture
