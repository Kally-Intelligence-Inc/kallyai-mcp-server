# KallyAI MCP Server

Connect an MCP host to KallyAI, an executive assistant for US tasks. Compare quotes, draft a follow-up, coordinate a meeting, or call a business. Check the saved result before treating the work as done.

## Start with a draft

> Compare a $330 quote plus $65 delivery with $360 including delivery. I need the order by Thursday at 10 am Chicago time. The second vendor only promises to ship on Thursday. Draft one question about arrival. Do not contact either vendor or place an order.

1. **kallyai_prepare_task** creates a local, ten-minute preview. Choose research, email, scheduling or follow-up.
2. **kallyai_submit_task** asks the user to approve the exact request in a form. Sending may use credits or contact other people.
3. **kallyai_list_tasks** lists saved tasks and subtasks. Use `next_offset` to read another page.
4. **kallyai_get_task** reads a saved goal or the latest reply for one conversation.

These four tools require a local single-user **stdio** connection. Submission additionally requires a host with MCP form elicitation. Without a form, review the draft in [KallyAI](https://kallyai.com/app) yourself. [See the example, controls and retry rules](USAGE.md#reviewed-assignments-in-stdio).

## Call and account tools

1. **kallyai_create_call** - Make an AI phone call
   - Restaurant reservations
   - Medical appointments
   - Hotel bookings
   - General inquiries

2. **kallyai_list_calls** - List call history with pagination

3. **kallyai_get_call** - Get detailed call information

4. **kallyai_get_transcript** - Retrieve conversation transcript

5. **kallyai_get_subscription** - Check subscription status

6. **kallyai_get_statistics** - Get usage and quota information

## Quick Start

### Step 1: Authenticate (one-time)

```bash
npx kallyai-mcp-server --setup
```

Follow the browser sign-in opened by the command. Do not copy the callback URL or token into chat. See [setup](SETUP.md) for the account and browser requirements.

### Step 2: Install in Claude Desktop

Add to your Claude Desktop config (`~/Library/Application Support/Claude/claude_desktop_config.json` on macOS):

```json
{
  "mcpServers": {
    "kallyai": {
      "command": "npx",
      "args": ["-y", "kallyai-mcp-server"]
    }
  }
}
```

**Windows**: `%APPDATA%\Claude\claude_desktop_config.json`

**Linux**: `~/.config/Claude/claude_desktop_config.json`

### Step 3: Restart Claude Desktop

Ask for a preview of the example above and check the proposed task. No call is needed to verify the setup.

## Verification

Test the server:
```bash
npx kallyai-mcp-server
# Should start successfully without errors
```

Check authentication:
```bash
# Verify token file exists
ls -la ~/.kallyai_token.json
```

## Troubleshooting

### "Authentication failed" or "No token found"
- Run `npx kallyai-mcp-server --setup` to re-authenticate
- Make sure you completed the sign-in flow at https://kallyai.com/app

### "Command not found: npx"
- Install Node.js from https://nodejs.org (version 20 or higher)
- Restart your terminal after installation

### "Server not showing in Claude Desktop"
- Check your config file path is correct for your OS
- Verify JSON syntax is valid (no trailing commas)
- Restart Claude Desktop completely (quit and reopen)

### "quota_exceeded" error
- Check your remaining credits before trying again.
- Upgrade your plan at https://kallyai.com/app/settings

## Authentication

The MCP server uses automatic token management:

1. **Automatic token management**: Reads tokens from `~/.kallyai_token.json`
2. **Auto-refresh**: Automatically refreshes expired tokens
3. **No manual token passing**: Users don't need to provide tokens in tool parameters

The authentication token is stored in `~/.kallyai_token.json` and used automatically by all MCP tools.

## Advanced Usage

### As a stdio server (local development)

```bash
npm install
npm run build
npm start
```

### Testing the six legacy tools over HTTP

Keep this service private. The Node HTTP transport uses one local account and cannot isolate different users. The hosted ChatGPT connector and partner calls API use separate authorization.

```bash
npm install
npm run build
KALLYAI_HTTP_HOST=127.0.0.1 TRANSPORT=http PORT=3000 npm start
```

## Configuration

Environment variables:
- `TRANSPORT`: Set to `http` for HTTP server, default is `stdio`
- `PORT`: HTTP server port (default: 3000)
- `KALLYAI_HTTP_HOST`: bind address, set 127.0.0.1 for loopback only
- `ALLOWED_ORIGINS`: Comma-separated list of allowed CORS origins for HTTP mode (default: `https://claude.ai,https://www.anthropic.com`)

### Security Features (HTTP Mode)

When running in HTTP mode, the server includes:
- **CORS Protection**: Restricts cross-origin requests to allowed domains
- **Rate Limiting**: 100 requests per 15 minutes per IP address
- **Security Headers**: Helmet middleware with CSP and HSTS
- **Request Size Limits**: 100kb maximum payload size

## Example Tool Calls

These examples use fictional US numbers. Never dial them. The direct call tool starts a call. Confirm the destination, timing, disclosure limits and permitted action with the user first.

### Create a restaurant reservation

```json
{
  "task_category": "restaurant",
  "task_description": "Reserve a table for 4 people at 7pm",
  "respondent_phone": "+14155550123",
  "business_name": "Italian Bistro",
  "user_name": "John Smith",
  "party_size": 4,
  "appointment_date": "2027-01-28",
  "appointment_time": "19:00",
  "timezone": "America/New_York"
}
```

Note: No `access_token` parameter needed - authentication is automatic!

### Schedule a medical appointment

```json
{
  "task_category": "clinic",
  "task_description": "Schedule a dental checkup",
  "respondent_phone": "+14155550123",
  "user_name": "Jane Doe",
  "time_preference_text": "morning before 11am",
  "timezone": "America/New_York"
}
```

### General inquiry

```json
{
  "task_category": "general",
  "task_description": "Ask if they have iPhone 15 in stock and the price",
  "respondent_phone": "+14155550129",
  "business_name": "Example Store",
  "call_language": "es",
  "timezone": "America/Los_Angeles"
}
```

These are sample inputs only. Run `npm test` for offline checks. The tests do not place calls.

## Call and account response formats

The six call and account tools support two response formats:
- `markdown` (default): Human-readable formatted text
- `json`: Machine-readable structured data

## Error Handling

The server provides detailed error messages for common scenarios:
- `quota_exceeded`: User out of credits, needs to upgrade
- `missing_phone_number`: Invalid phone number format
- `emergency_number`: Cannot call emergency services
- `country_restriction`: Country not supported
- `call_not_found`: Call ID doesn't exist

## Development

```bash
# Install dependencies
npm install

# Development mode with auto-reload
npm run dev

# Build
npm run build

# Clean build artifacts
npm run clean
```

## API Reference

Base URL: `https://api.kallyai.com/v1`

See the [API Reference](https://api.kallyai.com/docs) for complete documentation.

## Service region

United States

## Supported Languages

- English (`en`)
- Spanish (`es`)

## Privacy Policy

**Full Privacy Policy**: [PRIVACY.md](PRIVACY.md)

### Data flow

The connector reads and can refresh the owner-only OAuth file at `~/.kallyai_token.json`. Assignment previews stay in process memory for at most ten minutes. Your MCP host receives the preview. Check the host’s privacy settings before including personal information.

Approved requests go to the KallyAI API over HTTPS. They can include the task text, conversation identifier or, for calls, contact details and settings. The service retains account records under its [privacy policy](https://kallyai.com/privacy-policy). Tool results share selected details with the connected host.

### User Rights

You have the right to:
- Access your data via KallyAI API tools
- Delete your authentication tokens locally
- Revoke API access through the KallyAI dashboard
- Export your call history

### Contact

Privacy questions:
- **This MCP Server**: support@kallyintelligence.com
- **KallyAI Service**: privacy@kallyintelligence.com
- **GitHub Issues**: https://github.com/Kally-Intelligence-Inc/kallyai-mcp-server/issues

## License

[Kally Intelligence, Inc. Software License Agreement](LICENSE)

## Support

For issues and questions:
- API Documentation: https://api.kallyai.com/docs
- Website: https://kallyai.com
- Support: support@kallyintelligence.com
- GitHub Issues: https://github.com/Kally-Intelligence-Inc/kallyai-mcp-server/issues
