import { randomUUID } from "node:crypto";
import { SQSClient, SendMessageCommand } from "@aws-sdk/client-sqs";
import { validateFeedback } from "../lib/validation.mjs";
import { jsonResponse } from "../lib/response.mjs";

const sqs = new SQSClient({});

export async function handler(event) {
  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return jsonResponse(400, { error: "Request body must contain valid JSON." });
  }

  const validation = validateFeedback(body);
  if (!validation.ok) {
    return jsonResponse(400, { error: validation.error });
  }

  const feedbackId = randomUUID();
  const submittedAt = new Date().toISOString();
  const message = {
    feedbackId,
    ...validation.value,
    submittedAt
  };

  try {
    await sqs.send(new SendMessageCommand({
      QueueUrl: process.env.FEEDBACK_QUEUE_URL,
      MessageBody: JSON.stringify(message)
    }));

    console.info(JSON.stringify({
      event: "feedback_queued",
      feedbackId
    }));

    return jsonResponse(202, {
      feedbackId,
      status: "QUEUED",
      message: "Feedback accepted for asynchronous processing."
    });
  } catch (error) {
    console.error("Failed to enqueue feedback", error);
    return jsonResponse(500, { error: "Unable to queue feedback right now." });
  }
}
