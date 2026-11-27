import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";
import { analyzeFeedback } from "../lib/llm.mjs";

const dynamo = DynamoDBDocumentClient.from(new DynamoDBClient({}));

export async function handler(event) {
  const failures = [];

  for (const record of event.Records ?? []) {
    let message;
    try {
      message = JSON.parse(record.body);
      const analysis = await analyzeFeedback(message.text);

      const item = {
        feedbackId: message.feedbackId,
        customerId: message.customerId,
        text: message.text,
        source: message.source,
        status: "PROCESSED",
        sentiment: analysis.sentiment,
        summary: analysis.summary,
        topics: analysis.topics,
        submittedAt: message.submittedAt,
        processedAt: new Date().toISOString()
      };

      await dynamo.send(new PutCommand({
        TableName: process.env.FEEDBACK_TABLE_NAME,
        Item: item,
        ConditionExpression: "attribute_not_exists(feedbackId)"
      }));

      console.info(JSON.stringify({
        event: "feedback_processed",
        feedbackId: message.feedbackId,
        sentiment: analysis.sentiment
      }));
    } catch (error) {
      // A conditional write means this message was already stored successfully.
      if (error?.name === "ConditionalCheckFailedException") {
        console.info(JSON.stringify({
          event: "duplicate_feedback_skipped",
          messageId: record.messageId
        }));
        continue;
      }

      console.error("Feedback processing failed", {
        messageId: record.messageId,
        errorName: error?.name,
        errorMessage: error?.message
      });
      failures.push({ itemIdentifier: record.messageId });
    }
  }

  return { batchItemFailures: failures };
}
