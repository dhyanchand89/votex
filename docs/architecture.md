# VoteChain X Architecture

```mermaid
flowchart LR
  U[Voter] --> FE[React Frontend]
  FE --> BE[Node/Express API]
  BE --> DB[(MongoDB)]
  FE --> MM[MetaMask Wallet]
  MM --> SC[VoteChain Smart Contract]
  BE --> SC
  SC --> BC[(Sepolia Blockchain)]

  subgraph Security
    AES[AES-256 Encrypt Vote]
    SHA[SHA-3 Hash Integrity]
    ECDSA[ECDSA Signature]
  end

  FE --> AES --> SHA --> ECDSA --> SC
```

Render this diagram to `architecture.png` using a Mermaid renderer (VS Code Mermaid extension or mermaid-cli).
