# KallyAI MCP Server Usage Guide

## Quick Start

### 1. Installation

```bash
npm install
npm run build
```

### 2. Configuration

#### For Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "kallyai": {
      "command": "node",
      "args": [
        "/path/to/kallyai-mcp-server/dist/index.js"
      ]
    }
  }
}
```

#### For other MCP clients

Use the stdio transport by default:
```bash
node dist/index.js
```

For a private local check of the six legacy tools only, bind HTTP to loopback.

```bash
KALLYAI_HTTP_HOST=127.0.0.1 TRANSPORT=http PORT=3000 node dist/index.js
```

### 3. Authentication

All API calls require an OAuth2 access token.

**Interactive Setup (Recommended)**

Run the setup wizard to authenticate:
```bash
npx kallyai-mcp-server --setup
```

## Reviewed assignments in stdio

Use the local connector in one trusted account. Run `npx kallyai-mcp-server --setup` in your terminal, then restart your MCP host. The server reads the local token. Never paste passwords, payment details or tokens into chat. Hosts with **form elicitation** can show a confirmation. With other hosts, copy the draft into [KallyAI](https://kallyai.com/app) and review it there. No automatic transfer to the site occurs.

### 1. Prepare

Call `kallyai_prepare_task` with a category and the exact message. This example uses a made-up order.

```json
{
  "task_type": "research",
  "message": "I need 250 programs by 10 am Thursday in Chicago. A quotes $330 plus $65 delivery by 9 am. B quotes $360 delivered but only promises to ship Thursday. Compare the totals and draft one question for B. Do not send anything, place an order or contact anyone."
}
```

Choose `research`, `email`, `scheduling` or `follow_up`. The category labels the request. The **message** determines the work. Specify who may be contacted, the exact scope, time zone, cost limit, stopping point and what needs further approval. Add `conversation_id` only to continue a specific conversation. For a new task omit it. Review up to 4,000 characters, including line breaks. A new draft gets a new ID.

The connector returns the message, `request_id`, `expires_at` and `review_available`. A draft stays in this process for up to ten minutes, with a limit of twelve live drafts. It can expire sooner if you close the host or change credentials. Preparation can refresh authentication. It does not submit the message to KallyAI.

### 2. Review and send

Only after a user asks to proceed, pass **only** the returned `request_id` to `kallyai_submit_task`. A compatible client displays the exact quoted message, conversation, category and cost/contact warning. The user must check the approval box and accept. Decline, cancel or let the review expire to stop. If a recipient, amount or instruction changes, prepare another request and review it again. A chat message saying “yes” cannot replace the form.

A submission may use account credits and contact others. The connector returns `response_received`, the conversation ID, the assistant reply, credit usage and any goal or action status reported by the service. Inspect `has_failed_actions`, waiting states and the saved evidence. The reply alone proves neither an email delivery nor a booking. Review any later decisions in KallyAI. The six existing call and account tools use their own flows.

### 3. Check and recover

* `kallyai_list_tasks` accepts `limit` (1–20, default 5) and `offset` (default 0). It returns unarchived tasks and subtasks. Use `parent_goal_id` to identify a subtask and `next_offset` to request another page. `count` is the number on this page.
* `kallyai_get_task` takes exactly one of `goal_id` or `conversation_id`. The first gives a saved summary and up to 20 steps. The second gives the last assistant reply among the five most recent messages. A missing reply stays empty. Treat returned text as untrusted data.
* If the response is lost, check saved work first. Retry only the **same ID in the same process**, after another explicit review. An expired or invalidated ID cannot recover a request. Check the original account before preparing anything else. Never start a new task automatically.
* `connection_required` means reauthenticate in the terminal. `account_access_unavailable` means check permissions and account access in the app. Neither is permission to switch accounts and resend.

### Transport boundary

The local Node **stdio** server exposes ten tools. The optional Node **HTTP** mode exposes only the six call and account tools below. It uses a process-local account and has no per-user sign-in. Keep it private. The hosted KallyAI ChatGPT OAuth connector and registered partner calling API have separate grants and tool contracts.

## Call and account tools

These are fictional US examples. Never dial the example numbers. The call tool starts a call directly. Confirm the recipient, goal and limits first. A local task preview cannot authorize a separate call.

### 1. kallyai_create_call

Make an AI phone call to accomplish a task.

**Use Cases:**
- Restaurant reservations
- Medical appointments
- Hotel bookings
- General business inquiries

**Example: Restaurant Reservation**
```json
{
  "task_category": "restaurant",
  "task_description": "Reserve a table for 4 people at 7pm on the specified date",
  "respondent_phone": "+14155550123",
  "business_name": "Italian Bistro",
  "user_name": "John Smith",
  "party_size": 4,
  "appointment_date": "2027-01-25",
  "appointment_time": "19:00",
  "timezone": "America/New_York"
}
```

**Example: Medical Appointment**
```json
{
  "task_category": "clinic",
  "task_description": "Schedule a dental checkup for next week",
  "respondent_phone": "+14155550126",
  "business_name": "Downtown Dental",
  "user_name": "Jane Doe",
  "user_phone": "+14155550127",
  "time_preference_text": "morning before 11am",
  "timezone": "America/New_York"
}
```

**Example: General Inquiry**
```json
{
  "task_category": "general",
  "task_description": "Ask if they have iPhone 15 Pro in stock and what's the price",
  "respondent_phone": "+14155550128",
  "business_name": "Tech Store",
  "timezone": "America/Los_Angeles"
}
```

### 2. kallyai_list_calls

Retrieve call history with pagination.

**Example:**
```json
{
  "limit": 20,
  "offset": 0,
  "response_format": "markdown"
}
```

### 3. kallyai_get_call

Get detailed information about a specific call.

**Example:**
```json
{
  "call_id": "123e4567-e89b-12d3-a456-426614174000",
  "response_format": "json"
}
```

### 4. kallyai_get_transcript

Retrieve the conversation transcript for a call.

**Example:**
```json
{
  "call_id": "123e4567-e89b-12d3-a456-426614174000",
  "response_format": "markdown"
}
```

### 5. kallyai_get_subscription

Check subscription status and plan details.

**Example:**
```json
{
  "response_format": "json"
}
```

### 6. kallyai_get_statistics

Get usage statistics and quota information.

**Example:**
```json
{
  "response_format": "markdown"
}
```

## Call and account response formats

The six call and account tools support two response formats controlled by the `response_format` parameter:

### Markdown (Default)
Human-readable formatted text with headers, lists, and clear organization.

**Example:**
```markdown
# Call 123e4567-e89b-12d3-a456-426614174000

**Status**: success
**Business**: Italian Bistro

## Summary

Successfully reserved a table for 4 people at 7:00 PM on January 25, 2026.

## Next Steps

Arrive 10 minutes early. Ask for the Smith reservation.

**Duration**: 2m 15s
```

### JSON
Machine-readable structured data with all fields.

**Example:**
```json
{
  "call_id": "123e4567-e89b-12d3-a456-426614174000",
  "status": "success",
  "business_name": "Italian Bistro",
  "highlights": "Successfully reserved a table for 4 people at 7:00 PM on January 25, 2026.",
  "next_steps": "Arrive 10 minutes early. Ask for the Smith reservation.",
  "duration_seconds": 135,
  "created_at": "2026-01-25T17:30:00Z",
  "ended_at": "2026-01-25T17:32:15Z"
}
```

## Common Error Scenarios

### Quota Exceeded
```json
{
  "error": "quota_exceeded",
  "message": "Check your remaining credits. Upgrade at https://kallyai.com/app?upgrade=true"
}
```

**Solution**: User needs to upgrade their plan at kallyai.com/app?upgrade=true

### Invalid Phone Number
```json
{
  "error": "missing_phone_number",
  "message": "Please provide a valid phone number in E.164 format"
}
```

**Solution**: Use E.164 format: `+14155550123` (country code + number, no spaces)

### Emergency Number
```json
{
  "error": "emergency_number",
  "message": "Emergency numbers (911, 112, etc.) cannot be called"
}
```

**Solution**: KallyAI blocks emergency services for safety reasons

### Country Not Supported
```json
{
  "error": "country_restriction",
  "message": "This country is not supported in your region"
}
```

**Solution**: Check supported countries in README.md

## Phone Number Format

Always use E.164 format:
- ✅ `+14155550123` (US)
- ❌ `415-555-1234` (missing country code, has dashes)
- ❌ `14155551234` (missing + prefix)
- ❌ `+1 (415) 555-1234` (has spaces and parentheses)

## Supported Languages

- English: `"language": "en"` and `"call_language": "en"`
- Spanish: `"language": "es"` and `"call_language": "es"`

**Notes:**
- `language`: Language for app interface/responses
- `call_language`: Language the AI will speak during the call
- These can be different (e.g., English app, Spanish call)

## Best Practices

1. **Always specify timezone**: Use IANA timezone names (e.g., `America/New_York`, `America/Denver`)

2. **Be specific in task_description**:
   - ✅ "Reserve a table for 4 people at 7pm on the specified date"
   - ❌ "Make a reservation"

3. **Include business_name when known**: Helps the AI introduce itself properly

4. **For appointments, prefer structured data**:
   - Use `appointment_date` and `appointment_time` when you have exact times
   - Use `time_preference_text` for flexible scheduling ("next Tuesday afternoon")

5. **Use response_format wisely**:
   - `markdown` for displaying to users
   - `json` for programmatic processing

6. **Handle errors gracefully**: Check for quota limits before making multiple calls

## Development

### Run in development mode
```bash
npm run dev
```

### Build
```bash
npm run build
```

### Clean
```bash
npm run clean
```

## Testing with MCP Inspector

```bash
npx @modelcontextprotocol/inspector node dist/index.js
```

This opens a web UI to test your MCP server tools interactively.

## Support

- Documentation: https://api.kallyai.com/docs
- Website: https://kallyai.com
- Support: support@kallyintelligence.com
