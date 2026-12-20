# Connect your KallyAI account

Use a private computer and a trusted desktop MCP host. The Node connector operates as one signed-in US user. The example configuration uses stdio. The four assignment tools are available from version 1.2.0.

## Before you start

Use Node.js 20 or later. Run the setup command in your own terminal. If you are checking an unpublished source build, run `npm ci`, `npm run build` and `node dist/index.js --setup` in the repository instead of using the registry.

```bash
npx kallyai-mcp-server --version
npx kallyai-mcp-server --setup
```

1. Check the account before agreeing to replace a previous sign-in. Declining keeps the previous credentials.
2. Follow the browser sign-in. Finish on the same machine within three minutes. The browser returns to a temporary listener on `127.0.0.1`.
3. Wait for the terminal to verify account access and confirm that it saved the session. The connector uses `~/.kallyai_token.json` with owner-only permissions. Never paste the callback URL, file contents, password or token into chat or tool arguments.
4. Configure the local MCP host and restart it. For a checkout, use `node` and an absolute path to the built `dist/index.js`. For an installed package, use the example in the [README](README.md#quick-start).

## Check without contacting anyone

Ask the host to list the available tools. Ten should appear over stdio. Ask it to **prepare only** a comparison of two fictional quotes. The local preview reports whether the host supports an approval form. No submission is needed to verify discovery.

A host without form elicitation can prepare a preview and read saved work. Copy the text into the [app](https://kallyai.com/app) if you want to review it there. The site cannot fetch a draft from another process. A direct call is a separate action that needs specific permission.

## Troubleshooting

- If the browser did not open, use the sign-in link printed by your own terminal on the same computer. Start again if it expired.
- If the connection has been revoked, sign in again using `--setup`. Check the original account for any pending work before retrying. Changing credentials invalidates earlier previews.
- If the host shows only six tools, check the installed version and transport. Legacy Node HTTP has no assignment tools. Hosted ChatGPT and registered calls clients have their own permissions.
- Use [the review and retry guide](USAGE.md#reviewed-assignments-in-stdio) if a submission has an uncertain outcome. Avoid duplicate requests.
