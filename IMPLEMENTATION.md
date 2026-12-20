# KallyAI MCP Server - Implementation Summary

## Overview

The Node server connects an MCP client to the KallyAI executive assistant. The default stdio transport provides the six call and account tools plus four reviewed assignment tools. The optional HTTP transport keeps the six legacy tools.

## Architecture

### Technology Stack
TypeScript with the MCP SDK, Axios and Zod. See `package-lock.json` for the versions tested together.

### Project Structure
```
kallyai-mcp-server/
├── src/
│   ├── index.ts              # Main server with tool registrations
│   ├── constants.ts          # Enums and constants
│   ├── types.ts              # TypeScript interfaces
│   ├── schemas/
│   │   └── index.ts          # Zod validation schemas
│   ├── services/
│   │   └── api-client.ts     # Shared API client and error handling
│   └── tools/
│       ├── tasks.ts          # Reviewed assignments, stdio only
│       ├── calls.ts          # Call management tools
│       └── user.ts           # User/subscription tools
├── dist/                     # Compiled JavaScript (generated)
├── package.json
├── tsconfig.json
├── README.md
├── USAGE.md
└── .gitignore
```

## Reviewed assignments

`src/tools/tasks.ts` registers four tools in stdio only. [Usage and retry rules](USAGE.md#reviewed-assignments-in-stdio) describe the client contract.

* The process holds up to twelve ten-minute drafts. Each has a random review ID, normalized body, credential fingerprint, timestamp and in-flight flag. No review data is persisted to disk.
* A form asks for one explicit user decision on that body. Check credentials, expiry and cancellation again before dispatch. A changed token, including a refresh, invalidates the approval. Reject extra input keys and avoid logging request or error payloads.
* POST `/v1/coordination/message` uses the exact message, optional conversation ID and a stable `Idempotency-Key` derived from the review ID and original timestamp. Only an explicit retry of that review can reuse it. Retain the same body after an uncertain result.
* GET `/v1/coordination/goals` requests one extra row to establish pagination. GET `/v1/coordination/goals/{id}` and GET `/v1/coordination/history` return allowlisted, bounded fields for one goal or conversation. Check the current credential again before returning any account response. A switch, sign-out or refresh withholds the prior response. Never return pending browser forms or private action payloads.
* Structured results and their text equivalents include separate service status and failed action indicators. Treat all account content as untrusted. A new task can involve credits and external contact.

### Read-only evaluation

After `npm run build`, use `node test/evaluation-server.mjs` as a private stdio fixture with `test/evaluation.xml`. It exposes only list and detail on nine fictional workshop records. Never run these questions on a customer account. `npm test` verifies the ten answer keys by paging through the records with the MCP SDK. This checks fixture consistency. An actual model assessment requires a separate run.

## Call and account tools

### 1. kallyai_create_call
**Purpose**: Create AI phone calls for various tasks
**Category**: Destructive operation (creates external side effects)
**Annotations**:
- readOnlyHint: false
- destructiveHint: false (not destructive in data sense)
- idempotentHint: false (each call is unique)
- openWorldHint: true (interacts with external phone system)

**Key Features**:
- Full validation with Zod (phone format, date format, constraints)
- Support for all task categories (restaurant, clinic, hotel, general)
- Flexible time specification (structured or natural language)
- Timezone-aware
- Both markdown and JSON response formats

### 2. kallyai_list_calls
**Purpose**: Retrieve call history with pagination
**Category**: Read-only operation
**Annotations**:
- readOnlyHint: true
- destructiveHint: false
- idempotentHint: true
- openWorldHint: true

**Key Features**:
- Pagination support (limit, offset)
- Automatic truncation if response exceeds CHARACTER_LIMIT
- Formatted markdown with clear sections
- Structured JSON with pagination metadata

### 3. kallyai_get_call
**Purpose**: Get detailed information about a specific call
**Category**: Read-only operation
**Annotations**: Same as list_calls

**Key Features**:
- UUID validation for call_id
- Complete call information including highlights and next steps
- Duration formatting (minutes and seconds)
- Timestamp display

### 4. kallyai_get_transcript
**Purpose**: Retrieve conversation transcript
**Category**: Read-only operation
**Annotations**: Same as list_calls

**Key Features**:
- Speaker identification (AI vs HUMAN)
- Timestamped entries
- Clear markdown formatting
- Structured JSON for programmatic processing

### 5. kallyai_get_subscription
**Purpose**: Check subscription status
**Category**: Read-only operation
**Annotations**: Same as list_calls

**Key Features**:
- Plan details (type, period, minutes)
- Expiration and auto-renewal information
- Management URL for upgrades
- Provider information (Stripe, Apple, Google)

### 6. kallyai_get_statistics
**Purpose**: Get usage and quota information
**Category**: Read-only operation
**Annotations**: Same as list_calls

**Key Features**:
- Minutes and calls tracking (allocated, used, remaining)
- Percentage calculation
- Billing period information
- Subscription status

## Design Decisions

### 1. Code Reusability
The six call and account tools use shared utilities:
- **api-client.ts**: Single API request function with consistent error handling
- **Formatting functions**: Separate functions for markdown/JSON formatting
- **Error handler**: Centralized error mapping with actionable messages

### 2. Error Handling
Comprehensive error handling with:
- Specific error codes mapped to user-friendly messages
- HTTP status code fallbacks
- Network error handling (timeouts, connection issues)
- Suggested next steps in error messages

### 3. Response Formats
The six call and account tools support dual formats:
- **Markdown**: Human-readable with headers, lists, clear sections
- **JSON**: Structured data with complete schema

### 4. Input Validation
Strong validation using Zod:
- Phone number E.164 format regex
- Date YYYY-MM-DD format regex
- Time HH:MM 24-hour format regex
- String length constraints
- Number range constraints
- Enum validation for categories and languages

### 5. Type Safety
Full TypeScript strict mode:
- All interfaces defined
- No `any` types
- Index signatures added for MCP SDK compatibility
- Proper error type guards (axios.isAxiosError)

### 6. Character Limits
- CHARACTER_LIMIT constant (25,000 chars)
- Automatic truncation with clear messages
- Guidance on pagination for large results

## API Coverage

The server provides comprehensive coverage of KallyAI's core functionality:

**Assignments in stdio**

- Prepare locally and submit with approval (POST /v1/coordination/message)
- List or inspect saved work (GET /v1/coordination/goals and GET /v1/coordination/goals/{id})
- Read the latest reply (GET /v1/coordination/history)

✅ **Call Management**
- Create calls (POST /v1/calls)
- List calls (GET /v1/calls)
- Get call details (GET /v1/calls/{id})
- Get transcript (GET /v1/calls/{id}/transcript)

✅ **User Management**
- Get subscription (GET /v1/users/me/subscription)
- Get statistics (GET /v1/users/me/statistics)

⏭️ **Not Implemented** (lower priority):
- Get calendar event (GET /v1/calls/{id}/calendar.ics)
- Get billing portal (GET /v1/stripe/billing-portal)
- Authentication endpoints (handled by OAuth flow)

## Authentication

The server supports KallyAI's OAuth2 authentication:
- Local sign-in via `--setup` and an owner-only credential file. Tool arguments never carry access tokens.
- Token validated by API on each request
- Clear error messages for auth failures
- The CLI sign-in and the hosted ChatGPT grant are separate.

## Verification

Run `npm ci` and `npm test`. The tests start the built server over both transports, exercise form elicitation with an SDK client, and inspect serialized API requests with a test adapter. They use no customer credentials and dispatch no real tasks.

## Transport Options

### stdio (Default)
For local integrations and Claude Desktop:
```bash
node dist/index.js
```

### Streamable HTTP
For isolated local testing of the legacy tools only:
```bash
KALLYAI_HTTP_HOST=127.0.0.1 TRANSPORT=http PORT=3000 node dist/index.js
```

## Testing

Use MCP Inspector for interactive testing:
```bash
npx @modelcontextprotocol/inspector node dist/index.js
```

## Future Enhancements

Potential additions based on usage:
1. **Calendar integration**: Add calendar.ics endpoint
2. **Billing portal**: Add billing portal URL retrieval
3. **Call filtering**: Add status/date filters to list_calls
4. **Batch operations**: Create multiple calls in one request
5. **Webhooks**: Subscribe to call status updates
6. **Advanced search**: Search calls by business name, date range
7. **Call analytics**: Aggregate statistics over time

## Documentation

- **README.md**: Overview, installation, features
- **USAGE.md**: Detailed usage guide with examples
- **IMPLEMENTATION.md**: This file - technical details
- **claude-desktop-config.example.json**: Example configuration

## Maintenance

### Dependencies
Use `npm ci` with the checked-in lockfile. The assignment tools use the MCP SDK form API. The locked `open` dependency for CLI setup requires Node 20 or later.

### Updates
To update dependencies:
```bash
npm update
npm run build
# Test thoroughly after updates
```

## Deployment

### As a Package
Can be published to npm for easy installation:
```bash
npm install kallyai-mcp-server
```

### Hosting

The Node server uses a local credential file. Keep it isolated per user. Do not expose a shared HTTP process to untrusted clients.

## Compliance

The implementation follows:
- MCP Best Practices (naming, pagination, errors)
- TypeScript SDK patterns (registerTool, Zod schemas)
- REST API conventions
- OAuth2 security standards
- E.164 phone number format
- IANA timezone identifiers

## License

[Kally Intelligence, Inc. Software License Agreement](LICENSE)

## Support

For issues or questions:
- KallyAI API: https://api.kallyai.com/docs
- MCP Protocol: https://modelcontextprotocol.io
- Issues: File GitHub issues in the repository
