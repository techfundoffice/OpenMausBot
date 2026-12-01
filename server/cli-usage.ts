export { HEADLESS_VERBS as HEADLESS_VERB_NAMES } from "./headless/args.ts";

export const HEADLESS_USAGE = `Drive a running workspace (scripts, CI, other agents):
  ai-office-bot doctor                    check the server answers and an engine is ready
  ai-office-bot bots | channels | models  your bots, your rooms, the engines and their models
  ai-office-bot run BOT "do this"         give a bot one job and wait until it and every teammate it asked are done
  ai-office-bot send BOT "text"           send one message and return at once
  ai-office-bot wait BOT                  wait on work already running
  ai-office-bot messages BOT              the latest messages of a conversation
  ai-office-bot interrupt BOT [--tree]    press Stop (--tree: and every teammate on its job)
  ai-office-bot export BOT --out DIR      write a job's transcripts, files and screens to DIR
  ai-office-bot events [--job THREAD]     the server's live events as JSON lines
  ai-office-bot team apply FILE           make the workspace match a team file (team export writes one)
  ai-office-bot engine set claude --key-env ANTHROPIC_API_KEY   give it an engine without a screen
  ai-office-bot connect URL --code CODE --out FILE              get a token for a workspace elsewhere
  ai-office-bot new-bot | new-channel | set-model | edit | mcp

  Server: --url URL (or AI_OFFICE_BOT_URL), --port N (or OMB_PORT), else this computer's.
  Token: AI_OFFICE_BOT_TOKEN or --token-file FILE. --json prints one JSON document;
  progress goes to stderr (--quiet drops it). ai-office-bot help VERB for the details.`;

export const USAGE = `ai-office-bot — your team of AI bots, ready in a few steps

  ai-office-bot                         set up once, then open your workspace
  ai-office-bot setup [--data-dir DIR]
  ai-office-bot start [the same options as serve]
  ai-office-bot serve [--port 8799] [--data-dir DIR] [--label NAME]
                    [--public-url https://host] [--tailscale | --tunnel | --domain HOST] [--no-pair]
  ai-office-bot pair  [--label NAME] [--client] [--phone ios|android]
                    [--public-url https://host]
  ai-office-bot sessions [revoke ID]
  ai-office-bot status
  ai-office-bot login [--email you@example.com]
  ai-office-bot logout
  ai-office-bot access list | add EMAIL [--chat-only] | remove EMAIL
  ai-office-bot service install [--domain HOST | --tunnel | --tailscale] [--port N] [--data-dir DIR] | uninstall
                    [--sentinel]   (the health scan below, every two minutes, instead of the server)
  ai-office-bot sentinel [--data-dir DIR] [--out DIR] [--once] [--json]   (read-only health scan; see --help)
  ai-office-bot browser install [--with-deps] | status
  ai-office-bot fleet init --domain HOST [--operator USER] | create NAME --admin EMAIL [--member EMAIL] [--brand FILE]
                    [--anthropic-key-file FILE] [--cap USD] [--license-key KEY] [--memory 1G]
                  | list | users NAME add|remove EMAIL [--chat-only] | suspend NAME | resume NAME
                  | delete NAME --yes [--keep-data] | upgrade   (all take --dry-run)
                  | agent [--socket PATH] [--group USER]   (root; installed by init --operator)

setup   choose AI access and optional phone access; keep existing bots and chats
start   same as ai-office-bot: use your saved settings and open the workspace
serve   starts the server without prompts and prints a pairing link + QR code
pair    mints a pairing code against a running server (--client: chat only)
sessions lists paired devices; "sessions revoke ID" signs one out
status  what the server says about itself
login   signs this machine in to an AI Office Bot account (an emailed code)
        and reserves its public address for --tunnel
logout  releases that address and signs out
access  who may sign in with an emailed code at /pair: an address or
        @domain; --chat-only gives chat and approvals without settings.
        Takes effect at once, no restart.
service keep the server running across reboots: writes a systemd unit
        (Linux) or a launchd agent (macOS) for the same serve options and
        prints the commands that install it. Install the package
        permanently first (npm install -g ai-office-bot).
browser install: the bots' browser engine (agent-browser, pinned) into the
        data dir, and Chrome for Testing into the user's browser cache.
        --with-deps also installs
        the Linux libraries Chrome needs (run as root once). Then run
        browser install as the user running serve, from that user's home.
        status: what the current user and data directory have.
fleet   many client workspaces on one Linux server, each its own account,
        service, data folder, brand, sign-in list and keys at NAME.HOST
        behind the system Caddy. Plans are printed unless run as root;
        --dry-run always prints. Install the package permanently first.
        init --operator USER also installs the fleet agent, a root service
        on a Unix socket only USER may open, so the workspace running as
        USER manages the others from Settings → Installations.

--tailscale  serve over your tailnet: Tailscale terminates HTTPS and the
             link uses this machine's MagicDNS name (needs Tailscale signed in
             and HTTPS certificates enabled for the tailnet)
--tunnel     serve at a public https://c-… address through a
             Cloudflare tunnel: no domain, no proxy, no open port. Run
             \`ai-office-bot login\` once on this machine first.
--domain     serve at https://HOST on your own domain: a pinned Caddy is
             downloaded once and run alongside the server, and gets the
             certificate itself. Point the domain's DNS at this machine and
             open ports 80 and 443.

--no-open   do not open a browser window
--no-pair   skip phone setup and do not print a pairing code
--local     start locally this time, ignoring saved remote-access settings

${HEADLESS_USAGE}

Install once with \`npm install -g ai-office-bot\`, then type \`ai-office-bot\`.
Or run without a global install: \`npx ai-office-bot\`. Node 24+ is required.
`;
