# Feedback Intelligence – Serverless AI Backend

A serverless backend for processing customer feedback asynchronously and extracting structured insights using a large language model.

The application uses AWS managed services to handle feedback ingestion, asynchronous processing, AI-based analysis, and persistent storage.

## Architecture

1. Amazon API Gateway exposes the `POST /feedback` endpoint.
2. An ingestion Lambda validates incoming requests and publishes messages to Amazon SQS.
3. An SQS-triggered worker Lambda processes feedback and calls an OpenAI-compatible chat-completions API.
4. Extracted sentiment and insights are stored in Amazon DynamoDB.
5. Amazon CloudWatch captures Lambda logs and metrics. Messages that repeatedly fail processing are routed to a dead-letter queue (DLQ).

```text
Client
  |
  v
API Gateway (HTTP API)
  |
  v
Ingestion Lambda -----> SQS Feedback Queue -----> Worker Lambda
                                                    |
                                                    +----> LLM API
                                                    |
                                                    +----> DynamoDB

CloudWatch Logs / Metrics
SQS Redrive Policy -----> Dead-Letter Queue
```

## Technology Stack

- **Backend:** Node.js
- **Compute:** AWS Lambda
- **API Management:** Amazon API Gateway
- **Messaging:** Amazon SQS
- **Database:** Amazon DynamoDB
- **Monitoring:** Amazon CloudWatch
- **AI Integration:** OpenAI-compatible LLM API
- **Infrastructure:** AWS SAM, CloudFormation

## Requirements

- Node.js 22 or later
- AWS CLI configured with credentials
- AWS SAM CLI
- API key for an OpenAI-compatible chat-completions endpoint

## Configuration

Copy the example environment file:

```bash
cp .env.example .env
```

Configure the following variables:

- `LLM_API_KEY`
- `LLM_BASE_URL` (optional)
- `LLM_MODEL` (optional)

Never commit `.env` files containing credentials or API keys.

## Deployment

Build the application:

```bash
sam build
```

Deploy using AWS SAM:

```bash
sam deploy --guided
```

During deployment, configure:

- `LlmApiKey`: LLM API key
- `LlmBaseUrl`: Defaults to `https://api.openai.com/v1`
- `LlmModel`: Defaults to `gpt-4o-mini`

The infrastructure template provisions:

- HTTP API
- Ingestion and worker Lambda functions
- SQS feedback queue and dead-letter queue
- DynamoDB table
- IAM roles and permissions
- CloudWatch log groups

Review the infrastructure template and estimated AWS costs before deployment.

After deployment, use the `ApiUrl` output to submit feedback:

```bash
curl -X POST "$API_URL/feedback" \
  -H "content-type: application/json" \
  -d '{
    "customerId": "customer-123",
    "text": "The delivery was quick, but the packaging was damaged.",
    "source": "web"
  }'
```

A successful request returns `202 Accepted` with a feedback ID. Processing happens asynchronously.

## API

### POST /feedback

Example request:

```json
{
  "customerId": "customer-123",
  "text": "The product is excellent, but shipping was slow.",
  "source": "web"
}
```

Validation rules:

- `customerId`: Required string, 1–100 characters
- `text`: Required string, 1–5000 characters
- `source`: Optional string, up to 100 characters

Response:

```json
{
  "feedbackId": "generated-uuid",
  "status": "QUEUED"
}
```

HTTP status: `202 Accepted`

## Data Storage

The DynamoDB record includes:

- Feedback ID
- Customer ID
- Original feedback text
- Source
- Processing status
- Extracted sentiment
- Summary
- Topics
- Timestamps

## Reliability and Monitoring

- SQS decouples request ingestion from slower AI processing.
- Partial batch failure reporting allows failed messages to be retried independently.
- An SQS redrive policy routes repeatedly failing messages to a dead-letter queue.
- Lambda execution logs are available through CloudWatch.
- The worker uses bounded request timeouts and validates structured LLM responses before storing results.
- SQS provides at-least-once delivery. Duplicate deliveries can cause repeated LLM calls; exactly-once model execution is not guaranteed.
- Production deployments should include authentication, rate limiting, monitoring alarms, dashboards, encryption, and appropriate data-retention policies.

## Local Development

Install dependencies:

```bash
npm install
```

Run tests:

```bash
npm test
```

Run syntax checks:

```bash
npm run check
```

The automated tests cover request validation and LLM response parsing. They do not call AWS or a live LLM endpoint.

## Project Structure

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

## Deployment Status

The repository contains the application code, AWS infrastructure template, and local tests. Local tests and syntax checks can be run using the commands above.

AWS deployment, live LLM integration, and production operation require separate verification in the target AWS environment.
