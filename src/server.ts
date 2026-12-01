import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { Mistral } from "@mistralai/mistralai";

try {
  process.loadEnvFile();
} catch {
  // .env absent : la clé doit alors venir de l'environnement
}

const apiKey = process.env.MISTRAL_API_KEY;
if (!apiKey) {
  console.error("MISTRAL_API_KEY manquante : créez un fichier .env (voir .env.example).");
  process.exit(1);
}

const mistral = new Mistral({ apiKey });
const MODEL = "mistral-small-latest";
const PORT = Number(process.env.PORT ?? 3000);

const publicDir = fileURLToPath(new URL("../public/", import.meta.url));

const mimeTypes: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
};

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

function isChatMessage(value: unknown): value is ChatMessage {
  if (typeof value !== "object" || value === null) return false;
  const msg = value as Record<string, unknown>;
  return (
    (msg.role === "system" || msg.role === "user" || msg.role === "assistant") &&
    typeof msg.content === "string"
  );
}

async function handleChat(body: unknown): Promise<{ reply: string }> {
  const messages = (body as { messages?: unknown })?.messages;
  if (!Array.isArray(messages) || messages.length === 0 || !messages.every(isChatMessage)) {
    throw Object.assign(new Error("Champ 'messages' invalide."), { statusCode: 400 });
  }

  const response = await mistral.chat.complete({
    model: MODEL,
    messages: messages as ChatMessage[],
  });

  const content = response.choices?.[0]?.message?.content;
  const reply =
    typeof content === "string"
      ? content
      : (content ?? [])
          .map((chunk) => ("text" in chunk ? chunk.text : ""))
          .join("");

  return { reply };
}

const server = createServer(async (req, res) => {
  try {
    if (req.method === "POST" && req.url === "/api/chat") {
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(chunk as Buffer);
      const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      const result = await handleChat(body);
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify(result));
      return;
    }

    if (req.method === "GET") {
      const urlPath = req.url === "/" ? "/index.html" : req.url ?? "";
      const filePath = normalize(join(publicDir, urlPath));
      if (!filePath.startsWith(publicDir)) {
        res.writeHead(403).end("Interdit");
        return;
      }
      const data = await readFile(filePath);
      res.writeHead(200, {
        "Content-Type": mimeTypes[extname(filePath)] ?? "application/octet-stream",
      });
      res.end(data);
      return;
    }

    res.writeHead(405).end("Méthode non autorisée");
  } catch (error) {
    const statusCode = (error as { statusCode?: number })?.statusCode ?? 500;
    const message = error instanceof Error ? error.message : "Erreur interne";
    if (statusCode === 500) console.error(error);
    res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: message }));
  }
});

server.listen(PORT, () => {
  console.log(`Chat disponible sur http://localhost:${PORT}`);
});
