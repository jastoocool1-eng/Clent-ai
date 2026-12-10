
const recentRequests = new Map();

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const tunnelUrl = process.env.CLENT_AI_TUNNEL_URL;
  const secret = process.env.CLENT_AI_SECRET;

  if (!tunnelUrl || !secret) {
    return res.status(503).json({
      error: "Clent AI connection is not configured."
    });
  }

  // Temporary demo limit: 5 requests per minute per IP.
  const ip = String(
    req.headers["x-forwarded-for"] || "unknown"
  ).split(",")[0].trim();

  const now = Date.now();
  let record = recentRequests.get(ip);

  if (!record || now - record.start > 60000) {
    record = { start: now, count: 0 };
  }

  record.count++;
  recentRequests.set(ip, record);

  if (record.count > 5) {
    return res.status(429).json({
      error: "Too many messages. Please try again shortly."
    });
  }

  try {
    const body = typeof req.body === "string"
      ? JSON.parse(req.body)
      : req.body;

    if (
      !body ||
      typeof body.system !== "string" ||
      !Array.isArray(body.history) ||
      body.history.length > 20
    ) {
      return res.status(400).json({
        error: "Invalid request."
      });
    }

    const size = JSON.stringify(body).length;

    if (size > 50000) {
      return res.status(413).json({
        error: "Message is too large."
      });
    }

    for (const message of body.history) {
      if (
        !message ||
        !["user", "assistant"].includes(message.role) ||
        typeof message.content !== "string" ||
        message.content.length > 6000
      ) {
        return res.status(400).json({
          error: "Invalid chat message."
        });
      }
    }

    const upstream = await fetch(
      `${tunnelUrl.replace(/\/+$/, "")}/chat`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${secret}`
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(120000)
      }
    );

    if (!upstream.ok || !upstream.body) {
      return res.status(502).json({
        error: "Could not reach Clent AI on your PC."
      });
    }

    res.statusCode = 200;
    res.setHeader("Content-Type", "application/x-ndjson");
    res.setHeader("Cache-Control", "no-store");

    for await (const chunk of upstream.body) {
      res.write(Buffer.from(chunk));
    }

    res.end();

  } catch (error) {
    console.error("Clent AI error:", error.message);

    if (!res.headersSent) {
      return res.status(502).json({
        error: "Clent AI could not reply."
      });
    }

    res.end();
  }
}
