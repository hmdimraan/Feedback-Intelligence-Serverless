# Feedback Intelligence – Serverless AI Backend

A reference implementation of an event-driven feedback-processing backend:

1. `POST /feedback` is exposed through Amazon API Gateway.
2. The API Lambda validates the request and publishes it to Amazon SQS.
3. An SQS-triggered worker Lambda calls an OpenAI-compatible LLM API.
4. Structured sentiment and insight results are stored in DynamoDB.
5. Lambda logs and metrics are available in CloudWatch; failed SQS messages are routed to a dead-letter queue (DLQ).

## Architecture

```text
Client
  |
  v
API Gateway (HTTP API)
  |
  v
Ingestion Lambda -----> SQS feedback queue -----> Worker Lambda
                                                    |
                                                    +----> LLM API
                                                    |
                                                    +----> DynamoDB
  CloudWatch Logs / Metrics                         |
  SQS redrive policy <----- DLQ <-------------------+
```

## Requirements

- Node.js 22+
- AWS CLI configured with credentials
- AWS SAM CLI
- An API key for an OpenAI-compatible chat-completions endpoint

## Configure

Copy the example environment file:

```bash
cp .env.example .env
```

Set `LLM_API_KEY` and, if needed, `LLM_BASE_URL` and `LLM_MODEL`.

The deployed Lambda receives these values from CloudFormation parameters. Do not commit `.env` or real API keys.

## Deploy with AWS SAM

```bash
sam build
sam deploy --guided
```

During guided deployment, provide:
- `LlmApiKey`: your LLM API key
- `LlmBaseUrl`: defaults to `https://api.openai.com/v1`
- `LlmModel`: defaults to `gpt-4o-mini`

The stack creates an HTTP API, two Lambda functions, an SQS queue and DLQ, a DynamoDB table, IAM roles, and CloudWatch log groups. Review `template.yaml` and your AWS account's costs before deploying.

After deployment, copy the `ApiUrl` output and submit feedback:

```bash
curl -X POST "$API_URL/feedback" \
  -H "content-type: application/json" \
  -d '{
    "customerId": "customer-123",
    "text": "The delivery was quick, but the packaging was damaged.",
    "source": "web"
  }'
```

A successful request returns `202 Accepted` with a `feedbackId`. Processing is asynchronous. The worker stores the result in DynamoDB.

## Example response

```json
{
  "feedbackId": "generated-uuid",
  "status": "QUEUED"
}
```

## Local checks

```bash
npm install
npm test
```

The tests cover request validation and LLM response parsing. They do not call AWS or a live LLM.

## API

### `POST /feedback`

Request:

```json
{
  "customerId": "customer-123",
  "text": "The product is excellent, but shipping was slow.",
  "source": "web"
}
```

Rules:
- `customerId`: required string, 1–100 characters
- `text`: required string, 1–5000 characters
- `source`: optional string, up to 100 characters

Response: `202 Accepted`

### Stored record

The DynamoDB item includes the feedback ID, customer ID, original feedback, source, processing status, extracted sentiment, summary, topics, and timestamps.

## Reliability and operational notes

- SQS decouples request ingestion from slower LLM processing.
- The SQS event source mapping uses partial batch failure reporting, so only failed messages are retried.
- A redrive policy sends repeatedly failing messages to a DLQ.
- Lambda logs are written to CloudWatch.
- The worker uses bounded request timeouts and validates the LLM's structured response before storing it.
- SQS delivery is at-least-once. This starter does not guarantee exactly-once LLM execution; duplicate deliveries can cause repeated model calls. Add a DynamoDB idempotency/lease design before claiming exactly-once processing.
- Configure alarms, dashboards, WAF/rate limits, authentication, data-retention policies, encryption requirements, and private networking according to your production threat model.
- The sample HTTP API is intentionally a learning/demo endpoint. Do not expose customer data publicly without adding authentication and abuse protection.

## Project structure

```text
src/
  handlers/
    ingest.mjs
    process-feedback.mjs
  lib/
    validation.mjs
    llm.mjs
    response.mjs
tests/
  validation.test.mjs
  llm.test.mjs
template.yaml
samconfig.toml.example
.env.example
```

## Important

This is a clean reference implementation you can study, test, and adapt. Before publishing it as your own completed work, verify it against the AWS resources and implementation you actually built. Do not claim production traffic, performance benchmarks, or security controls that you have not tested.
