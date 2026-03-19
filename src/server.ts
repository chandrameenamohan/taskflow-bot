import express from "express";
import { handleSlashCommand, verifySlackSignature } from "./slash-command.js";

const app = express();
const PORT = parseInt(process.env.PORT || "3000", 10);
const SLACK_SIGNING_SECRET = process.env.SLACK_SIGNING_SECRET || "";

// Capture raw body for signature verification, then parse as URL-encoded
app.use(
  express.urlencoded({
    extended: false,
    verify: (req, _res, buf) => {
      (req as any).rawBody = buf.toString();
    },
  })
);

app.post("/slack/commands", (req, res) => {
  if (SLACK_SIGNING_SECRET) {
    const sig = req.headers["x-slack-signature"] as string | undefined;
    const ts = req.headers["x-slack-request-timestamp"] as string | undefined;
    const rawBody = (req as any).rawBody as string;

    if (!verifySlackSignature(SLACK_SIGNING_SECRET, sig, ts, rawBody)) {
      res.status(401).json({ error: "Invalid signature" });
      return;
    }
  }

  handleSlashCommand(req, res);
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.listen(PORT, () => {
  console.log(`taskflow-bot listening on port ${PORT}`);
});

export default app;
