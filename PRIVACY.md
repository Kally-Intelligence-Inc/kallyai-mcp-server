# Privacy Policy for KallyAI MCP Server

**Last Updated**: December 20, 2026

## Overview

The KallyAI MCP Server connects your chosen MCP host to the KallyAI executive assistant. Requests can involve research, email, coordination, follow-up, calls or account records.

## Data handling

The connector reads and can refresh OAuth tokens in the local file `~/.kallyai_token.json`. The stdio connector temporarily holds the draft message, optional conversation identifier, category, request ID, timing, review state and a credential fingerprint in process memory. An unused preview expires after ten minutes. Preparation returns the text to your host. It can refresh authentication without sending the assignment to KallyAI.

Your host may have its own history and retention settings. Review those settings before providing personal details. Keep passwords, full card numbers and credentials out of requests.

## Data Transmission

### Secure Communication

All communication with the KallyAI API uses:
- HTTPS/TLS encryption
- OAuth2 Bearer token authentication
- Industry-standard security practices

### Data Flow

1. The host supplies a request to the connector. To submit a prepared assignment, the host must obtain approval in a form showing the exact request.
2. The connector sends the approved assignment and optional conversation identifier to KallyAI. The existing call and account tools make their own API requests.
3. The host receives results, which may include the text of saved replies, summaries, statuses or call records.

## KallyAI API

For service data handling see [KallyAI’s privacy policy](https://kallyai.com/privacy-policy). The connector uses https://api.kallyai.com to submit work and retrieve account results.

The KallyAI API may collect:
- Submitted messages, conversation identifiers, task records and results
- Phone numbers you call
- Call transcripts and recordings
- Usage statistics
- Subscription information

Please review the [KallyAI Privacy Policy](https://kallyai.com/privacy-policy) for details.

## Local Storage

### Token Storage

- Authentication tokens are stored locally in `~/.kallyai_token.json`
- File permissions are set to 0o600 (owner read/write only)
- Sign-in returns the session through the local browser callback. The connector uses the stored credentials with the KallyAI API. Keep callback URLs private.
- To disconnect locally, stop the connector and remove its credential file. This does not revoke a remote session.

## User Rights

You have the right to:

1. **Access**: Review your token file at any time
2. **Delete**: Remove your authentication tokens
3. **Revoke**: Revoke API access through the KallyAI dashboard
4. **Export**: Export your call history via the KallyAI API
5. **Opt-out**: Stop using the connector at any time

## Children's Privacy

The KallyAI MCP Server is not directed to individuals under 13 years of age. We do not knowingly collect personal information from children.

## Changes to This Policy

We may update this privacy policy from time to time. The "Last Updated" date at the top indicates when the policy was last revised.

## Contact Information

For privacy-related questions about:

- **This MCP Server**: Create an issue at [GitHub Repository](https://github.com/Kally-Intelligence-Inc/kallyai-mcp-server)
- **KallyAI Service**: Contact support@kallyintelligence.com
- **Data Requests**: privacy@kallyintelligence.com

## Prohibited Activities

You shall NOT:

1. **Reverse Engineer**: Attempt to reverse engineer, decompile, disassemble, or derive source code, algorithms, or data structures from the KallyAI API
2. **Security Testing**: Conduct penetration testing, vulnerability scanning, or any security research on the KallyAI API or MCP Server without prior written consent
3. **Circumvent Controls**: Attempt to bypass, disable, or circumvent any security features, authentication mechanisms, or rate limits
4. **Unauthorized Access**: Access or attempt to access any systems, data, or accounts without authorization
5. **API Abuse**: Use automated tools to scrape, harvest, or extract data beyond normal usage patterns

Violations may result in immediate termination of access and legal action.

## Compliance

We respect user privacy and comply with:
- General Data Protection Regulation (GDPR)
- California Consumer Privacy Act (CCPA)
- Other applicable data protection laws

---

**Note**: This privacy policy applies only to the KallyAI MCP Server connector. For information about how Claude AI or the KallyAI service handles your data, please refer to their respective privacy policies:

- [Anthropic (Claude) Privacy Policy](https://www.anthropic.com/privacy)
- [KallyAI Privacy Policy](https://kallyai.com/privacy-policy)
