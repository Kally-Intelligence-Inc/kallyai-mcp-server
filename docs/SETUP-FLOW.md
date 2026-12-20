# Local connector sign-in

The public Node connector uses the browser flow in `src/cli/setup.ts`. Start with [the setup guide](../SETUP.md). The hosted ChatGPT connector and partner Calls API use separate authorization.

## Sign-in sequence

1. `src/index.ts` recognizes `--setup` before starting an MCP transport. The CLI asks for confirmation before replacing an existing session.
2. The CLI chooses a free loopback port between 8740 and 8760, generates a fresh state value and opens the KallyAI API sign-in route `/v1/auth/cli` with that state and a loopback redirect URI.
3. The local receiver waits up to three minutes. Only the matching browser return can finish the pending session. The response page uses fixed text and asks caches and referrers to omit the callback.
4. The CLI checks the returned session, calls the subscription read endpoint, then saves the session under `~/.kallyai_token.json` with mode 0600. The user never needs to type token JSON.
5. The token manager reads the owner-only file and refreshes the session when required. An error requires checking the account. Never log the callback URL, response body or tokens.

## Boundaries for assignments

The existing CLI sign-in issues an account credential. The connector does not request another grant per assignment. Keep the process and account private. The credential can include billing and recording scopes in addition to the session, call, transcript and subscription permissions used by the tools. The four assignment tools expose no billing or recording operation.

The public preview is local to one stdio process. A changed credential, including a refresh, invalidates the preview. The host must show the exact message and collect an affirmative decision before each submission attempt. See [the implementation](../IMPLEMENTATION.md#reviewed-assignments) for expiry, replay and status behavior.
