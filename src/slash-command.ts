import crypto from "node:crypto";
import type { Request, Response } from "express";

export interface Task {
  id: string;
  title: string;
  created_at: string;
  created_by: string;
}

const tasks: Task[] = [];

export function parseCommand(text: string): { action: string; title: string } | null {
  const match = text.match(/^(create)\s+(.+)$/i);
  if (!match) return null;
  return { action: match[1].toLowerCase(), title: match[2].trim() };
}

function createTask(title: string, userId: string): Task {
  const task: Task = {
    id: crypto.randomUUID(),
    title,
    created_at: new Date().toISOString(),
    created_by: userId,
  };
  tasks.push(task);
  return task;
}

export function handleSlashCommand(req: Request, res: Response): void {
  const { text, user_id, user_name } = req.body;

  if (!text) {
    res.json({
      response_type: "ephemeral",
      text: "Usage: `/task create <title>`",
    });
    return;
  }

  const parsed = parseCommand(text);
  if (!parsed) {
    res.json({
      response_type: "ephemeral",
      text: `Unknown command: \`${text}\`\nUsage: \`/task create <title>\``,
    });
    return;
  }

  if (parsed.action === "create") {
    const task = createTask(parsed.title, user_id);
    res.json({
      response_type: "in_channel",
      text: `Task created by <@${user_id}>:\n*${task.title}*\nID: \`${task.id}\``,
    });
    return;
  }

  res.json({
    response_type: "ephemeral",
    text: `Unknown action: \`${parsed.action}\``,
  });
}

export function verifySlackSignature(
  signingSecret: string,
  signature: string | undefined,
  timestamp: string | undefined,
  body: string
): boolean {
  if (!signature || !timestamp) return false;

  const fiveMinutesAgo = Math.floor(Date.now() / 1000) - 60 * 5;
  if (parseInt(timestamp, 10) < fiveMinutesAgo) return false;

  const sigBasestring = `v0:${timestamp}:${body}`;
  const hmac = crypto.createHmac("sha256", signingSecret);
  hmac.update(sigBasestring);
  const computed = `v0=${hmac.digest("hex")}`;

  return crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(signature));
}
