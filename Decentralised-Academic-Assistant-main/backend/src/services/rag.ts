import { Ollama } from "ollama";

const ollama = new Ollama({ host: "http://localhost:11434" });
const MODEL       = "llama3.2:1b";
const EMBED_MODEL = "nomic-embed-text";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Document {
  id:          string;
  content:     string;
  metadata:    {
    type:        string; // "announcement" | "document"
    category?:   string;
    targetGroup: string;
    timestamp?:  number;
  };
  embedding?:  number[];
}

// ─── In-memory vector store ───────────────────────────────────────────────────
// Stores all indexed documents with their embeddings
const vectorStore: Document[] = [];

// ─── Cosine similarity ────────────────────────────────────────────────────────
// Measures how similar two vectors are (1 = identical, 0 = unrelated)
function cosineSimilarity(a: number[], b: number[]): number {
  const dot      = a.reduce((sum, val, i) => sum + val * b[i], 0);
  const normA    = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
  const normB    = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
  return dot / (normA * normB);
}

// ─── Get embedding for a text ─────────────────────────────────────────────────
// Converts text into a vector of numbers using Ollama
async function getEmbedding(text: string): Promise<number[]> {
  const response = await ollama.embeddings({
    model:  EMBED_MODEL,
    prompt: text,
  });
  return response.embedding;
}
// ─── Index a document ─────────────────────────────────────────────────────────
/**
 * Adds a document to the vector store.
 * Called when a professor publishes an announcement or uploads a document.
 */
export async function indexDocument(
  id:          string,
  content:     string,
  type:        string,
  targetGroup: string,
  category?:   string,
  timestamp?:  number
): Promise<void> {
  // Check if already indexed
  const existing = vectorStore.findIndex(d => d.id === id);
  if (existing !== -1) {
    vectorStore.splice(existing, 1);
  }

  const embedding = await getEmbedding(content);

  vectorStore.push({
    id,
    content,
    metadata: { type, category, targetGroup, timestamp },
    embedding,
  });

  console.log(`Indexed document: ${id} (${type})`);
}

// ─── Retrieve relevant documents ──────────────────────────────────────────────
/**
 * Finds the K most relevant documents for a query.
 * Filters by the student's group so they only see what's meant for them.
 */
async function retrieve(
  query:      string,
  userGroup:  string,
  topK:       number = 3
): Promise<Document[]> {
  if (vectorStore.length === 0) return [];

  const queryEmbedding = await getEmbedding(query);

  // Filter documents the user is allowed to see
  const accessible = vectorStore.filter(doc =>
    doc.metadata.targetGroup === "all" ||
    doc.metadata.targetGroup === userGroup
  );

  if (accessible.length === 0) return [];

  // Score each document by cosine similarity
  const scored = accessible
    .filter(doc => doc.embedding)
    .map(doc => ({
      doc,
      score: cosineSimilarity(queryEmbedding, doc.embedding!),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  return scored.map(s => s.doc);
}

// ─── Generate answer ──────────────────────────────────────────────────────────
/**
 * RAG pipeline:
 * 1. Retrieve relevant documents
 * 2. Build a prompt with the context
 * 3. Send to LLM and return the answer
 */
export async function chat(
  question:      string,
  userGroup:     string,
  userAddress:   string,
  userRole:      string
): Promise<{ answer: string; sources: string[] }> {

  // Step 1 — Retrieve
  const relevantDocs = await retrieve(question, userGroup);

  // Step 2 — Build context
  const context = relevantDocs.length > 0
    ? relevantDocs.map((doc, i) =>
        `[Source ${i + 1}] (${doc.metadata.type} - ${doc.metadata.category || "general"}):\n${doc.content}`
      ).join("\n\n")
    : "No relevant announcements or documents found.";

  // Step 3 — Build prompt
  const systemPrompt = `You are an academic assistant. Answer the student's question using ONLY the context below.
Read the context carefully and extract the relevant information.
If the answer is in the context, state it clearly and directly.
If the context does not contain the answer, say "I don't have that information."

Student group: ${userGroup}

CONTEXT:
${context}

Important: The context above contains real announcements. Use them to answer.`;

  // Step 4 — Generate
  const response = await ollama.chat({
    model: MODEL,
    messages: [
      { role: "system",    content: systemPrompt },
      { role: "user",      content: question     },
    ],
    options: {
      temperature: 0.1,
    },
  });

  const sources = relevantDocs.map(doc => doc.id);

  return {
    answer:  response.message.content,
    sources,
  };
}

// ─── Get store stats ──────────────────────────────────────────────────────────
export function getStoreStats() {
  return {
    totalDocuments: vectorStore.length,
    documents: vectorStore.map(d => ({
      id:          d.id,
      type:        d.metadata.type,
      targetGroup: d.metadata.targetGroup,
    })),
  };
}