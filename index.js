
```javascript
import Anthropic from "@anthropic-ai/sdk";
import * as readline from "readline";

const client = new Anthropic();

// Sistema de votación con gestión de conversación
interface Voter {
  id: string;
  name: string;
  hasVoted: boolean;
}

interface VoteOption {
  name: string;
  votes: number;
}

const conversationHistory: Array<{ role: string; content: string }> = [];
const voters: Map<string, Voter> = new Map();
const voteOptions: Map<string, VoteOption> = new Map();

// Inicializar opciones de voto
function initializeVotingSystem() {
  voteOptions.set("opcion1", { name: "Opción 1", votes: 0 });
  voteOptions.set("opcion2", { name: "Opción 2", votes: 0 });
  voteOptions.set("opcion3", { name: "Opción 3", votes: 0 });
  voteOptions.set("opcion4", { name: "Opción 4", votes: 0 });
}

// Función para interactuar con Claude
async function chatWithClaude(userMessage: string): Promise<string> {
  conversationHistory.push({
    role: "user",
    content: userMessage,
  });

  const response = await client.messages.create({
    model: "claude-3-5-sonnet-20241022",
    max_tokens: 1024,
    system: `Eres un asistente de un sistema de votación. Puedes ayudar a los usuarios a:
1. Registrarse como votantes
2. Emitir votos
3. Ver resultados
4. Consultar estadísticas

Cuando el usuario quiera registrarse, pide su nombre. Cuando quiera votar, pide que elija entre:
- Opción 1
- Opción 2
- Opción 3
- Opción 4

Sé amable y claro en tus respuestas.`,
    messages: conversationHistory.map((msg) => ({
      role: msg.role as "user" | "assistant",
      content: msg.content,
    })),
  });

  const assistantMessage =
    response.content[0].type === "text" ? response.content[0].text : "";

  conversationHistory.push({
    role: "assistant",
    content: assistantMessage,
  });

  return assistantMessage;
}

// Registrar un votante
function registerVoter(name: string): string {
  const voterId = `voter_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  voters.set(voterId, {
    id: voterId,
    name: name,
    hasVoted: false,
  });
  return voterId;
}

// Registrar un voto
function castVote(voterId: string, optionKey: string): boolean {
  const voter = voters.get(voterId);
  if (!voter) return false;
  if (voter.hasVoted) return false;

  const option = voteOptions.get(optionKey);
  if (!option) return false;

  option.votes += 1;
  voter.hasVoted = true;
  return true;
}

// Obtener resultados
function getResults(): string {
  let results = "=== RESULTADOS DE LA VOTACIÓN ===\n";
  let totalVotes = 0;

  const sortedOptions = Array.from(voteOptions.values()).sort(
    (a, b) => b.votes - a.votes
  );

  for (const option of sortedOptions) {
    totalVotes += option.votes;
  }

  for (const option of sortedOptions) {
    const percentage =
      totalVotes > 0 ? ((option.votes / totalVotes) * 100).toFixed(2) : "0.00";
    const barLength = Math.round(option.votes / 2);
    const bar = "█".repeat(Math.max(0, barLength)) || "▁";
    results += `${option.name}: ${option.votes} votos (${percentage}%) ${bar}\n`;
  }

  results += `\nTotal de votos: ${totalVotes}\n`;
  results += `Total de votantes registrados: ${voters.size}\n`;
  results += `Votantes que han emitido voto: ${Array.from(voters.values()).filter((v) => v.hasVoted).length}\n`;

  return results;
}

// Interfaz interactiva
async function runInteractiveSession() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  let currentVoterId: string | null = null;

  console.log("========================================");
  console.log("  SISTEMA DE VOTACIÓN CON CLAUDE");
  console.log("========================================\n");
  console.log("Bienvenido al sistema de votación.");
  console.log("Puedes:");
  console.log("  - Escribir 'registrar' para registrarte como votante");
  console.log("  - Escribir 'votar' para emitir tu voto");
  console.log("  - Escribir 'resultados' para ver los resultados");
  console.log("  - Escribir 'salir' para terminar\n");

  // Iniciar conversación con Claude
  const greeting = await chatWithClaude(
    "Hola, quiero participar en una votación. ¿Cómo funciona?"
  );
  console.log(`Claude: ${greeting}\n`);

  const askQuestion = () => {
    rl.question("Tú: ", async (input) => {
      const userInput = input.trim().toLowerCase();

      if (userInput === "salir") {
        console.log(
          "\nGracias por participar en la votación