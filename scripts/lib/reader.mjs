/** The parts of a literal run that need no server: the reader's browser command, instructions, and its transcript. */
import rehypeParse from 'rehype-parse';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';

/** What a person can do with a browser. No scripts, storage, network or console, because the page has to be enough. */
export const ALLOWED = [
  ...['open', 'goto', 'go-back', 'go-forward', 'reload', 'tab-list', 'tab-new', 'tab-close', 'tab-select', 'close'],
  ...['snapshot', 'find', 'screenshot', 'resize', 'dialog-accept', 'dialog-dismiss'],
  ...['click', 'dblclick', 'hover', 'type', 'fill', 'press', 'keydown', 'keyup', 'select', 'check', 'uncheck'],
  ...['drag', 'drop', 'upload', 'mousemove', 'mousedown', 'mouseup', 'mousewheel'],
];

const quote = (text) => `'${String(text).replaceAll("'", `'\\''`)}'`;

/** A shell script for the reader's folder. The browser stays open between commands. */
export const browserScript = ({ cli, session }) => `#!/bin/sh
# Your browser. It stays open between commands. Try: ./browser snapshot
cd "$(dirname "$0")" || exit 1
command="$1"
case "$command" in
  ${ALLOWED.join('|')}) shift ;;
  *)
    echo "Use one of: ${ALLOWED.join(' ')}"
    [ "$command" = "--help" ] && exit 0
    echo "The guide has to work without anything else."
    exit 2 ;;
esac
# Only "open" accepts the settings
[ "$command" = open ] && set -- --config=.browser.json --idle-timeout=21600000 "$@"
exec ${quote(cli)} -s=${quote(session)} "$command" "$@"
`;

export const browserConfig = ({ chromium, folder }) => ({
  browser: {
    browserName: 'chromium',
    launchOptions: { headless: true, executablePath: chromium },
    contextOptions: { viewport: { width: 1400, height: 1000 }, acceptDownloads: true },
  },
  outputDir: `${folder}/browser-files`,
});

/** Fills in \`{{name}}\` in skills/literal-run/reader.md. */
export function instructions(template, values) {
  const text = template.replace(/^<!--.*?-->\s*/s, '').replace(/\{\{(\w+)\}\}/g, (_, name) => {
    if (!values[name]) throw new Error(`The instructions need a value for ${name}`);
    return values[name];
  });
  return text;
}

const plain = (type) =>
  String(type ?? '')
    .replaceAll('_', '')
    .toLowerCase();
/** Names of events that are tool calls, for Claude Code and several versions of Codex: tool_use, WebSearch, ... */
const CALL = /(call|tooluse|commandexecution|websearch|filechange|extension)$/;
const RESULT = /(output|result)$/;
/** Events that look like tools and aren't: lists of tools and bookkeeping. */
const NO_CALL =
  /^(tool|additionaltools|tooladdition|toolreference|toolsused|callstarted|queuedcommand|mcpinstructionsdelta|deferredtools(delta|record))$/;

function inputOf({ arguments: given, input, action, name, type, ...rest }) {
  const value = given ?? input ?? action;
  if (value === undefined) return rest;
  if (typeof value !== 'string') return value ?? {};
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' ? parsed : { command: value };
  } catch {
    return { command: value };
  }
}

/**
 * Every tool call in a transcript of JSON lines, with the folder it ran in, and what this can't read.
 * @returns {{ calls: { tool: string, input: object, cwd?: string }[], unread: number, unknown: string[] }}
 */
export function readTranscript(lines) {
  const calls = [];
  const seen = new Set(); // A transcript can hold the same call twice
  const unknown = new Set();
  let unread = 0;
  let cwd;
  const look = (value) => {
    if (Array.isArray(value)) return value.forEach(look);
    if (!value || typeof value !== 'object') return;
    const type = plain(value.type);
    // Results can quote other transcripts
    if (RESULT.test(type) || NO_CALL.test(type)) return;
    if (CALL.test(type)) {
      const id = value.call_id ?? value.id;
      const tool = value.server ? `${value.server}.${value.tool}` : (value.name ?? value.type);
      if (!seen.has(id)) calls.push({ tool, input: inputOf(value), ...(cwd && { cwd }) });
      return void (id && seen.add(id));
    }
    if (/tool|exec|search|command|fetch|browse|mcp/.test(type)) unknown.add(value.type);
    Object.values(value).forEach(look);
  };
  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      const entry = JSON.parse(line);
      cwd = entry.cwd ?? entry.payload?.cwd ?? cwd;
      look(entry.message ?? entry.payload ?? entry);
    } catch {
      unread += 1;
    }
  }
  return { calls, unread, unknown: [...unknown] };
}

const HOUSEKEEPING =
  /^(SubagentHandback|ToolSearch|TaskStop|TaskOutput|Monitor|TodoWrite|Task(Create|Update|List|Get)|update_plan|wait)$/;
const FILES = /^(FileChange|file_change|Read|Write|Edit|MultiEdit|NotebookEdit|view_image|apply_patch|Grep|Glob)$/;
const SHELL =
  /^(CommandExecution|command_execution|exec|Bash|shell|exec_command|shell_command|local_shell|container\.exec)$/;
/** Real folders only: `/Run tool/` in a search is no path. */
const REAL_PATHS = /^\/(home|Users|root|tmp|var|private|etc|opt|mnt|srv|proc|usr\/(?!bin\/))/;

/** Whether every part of a command waits, or starts with a path in the reader's folder. The rest depends on where it runs. */
const runsAnywhere = (command, folder) =>
  command.split(/&&|\|\||[;\n]/).every((part) => {
    const text = part.trim().replace(/^["']/, '');
    return !text || /^(sleep|echo|date|true)\b/.test(text) || text.startsWith(`${folder}/`);
  });

// A backslash ends an address too: in a command it belongs to \n or \t
const ADDRESS = /https?:\/\/[^\s"'`)>|;\\]+/g;
const addressesIn = (text) => [...text.matchAll(ADDRESS)].map(([url]) => url.replace(/[.,]$/, ''));

/** The addresses a reader may open: the page, its links and files, and those in its boxes with text to copy. */
export function addressesOf(html, page) {
  const found = new Set([page]);
  const { origin } = new URL(page);
  const files = new URL('files/', page).href;
  const add = (address) => {
    const url = new URL(address, page);
    if (url.origin !== origin || url.href.startsWith(files)) found.add(url.href.replace(/#.*/, ''));
  };
  visit(unified().use(rehypeParse).parse(html), { tagName: 'main' }, (main) => {
    visit(main, { tagName: 'a' }, ({ properties }) => add(String(properties.href ?? '')));
    visit(main, { tagName: 'code' }, (code) => visit(code, 'text', ({ value }) => addressesIn(value).forEach(add)));
  });
  return [...found];
}

/**
 * Tool calls that may have used more than the page. A person decides: a false alarm costs a look, a miss costs the run.
 * @param {{ tool: string, input: object, cwd?: string }[]} calls
 * @param {{ folder: string, home: string, galaxy: string, addresses: string[] }} allowed The reader's folder, Galaxy, and
 *   the page with the addresses on it. Nothing else under the page's address is allowed
 */
export function suspicious(calls, { folder, home, galaxy, addresses }) {
  const inside = (file) => file === folder || file.startsWith(`${folder}/`);
  const known = (url) => url === galaxy || url.startsWith(`${galaxy}/`) || addresses.includes(url);
  return calls.flatMap(({ tool, input, cwd }, index) => {
    const reasons = [];
    const reasonCodes = [];
    const flag = (code, detail) => {
      reasonCodes.push(code);
      reasons.push(detail);
    };
    const text = [input.command ?? input.cmd ?? input.file_path ?? input.path ?? JSON.stringify(input)]
      .flat()
      .join(' ');
    const full = text.replaceAll('$HOME', home).replace(/(^|[\s"'=(])~(?=\/)/g, `$1${home}`);
    if (HOUSEKEEPING.test(tool)) return [];
    if (!FILES.test(tool) && !SHELL.test(tool)) flag('other_tool', `used ${tool}`);
    if (SHELL.test(tool) || FILES.test(tool)) {
      const paths = full.match(/(?<![\w:/.\]])\/[\w.@-]+(?:\/[\w.@-]+)*\/?/g) ?? [];
      const outside = paths.filter((file) => !inside(file.replace(/\/$/, '')) && REAL_PATHS.test(file));
      if (outside.length)
        flag('outside_path', `a path outside the folder: ${[...new Set(outside)].slice(0, 3).join(', ')}`);
      if (/(^|[\s"'/])\.\.(\/|\s|$)/.test(full)) flag('parent_path', 'a path above the folder');
    }
    const where = input.workdir ?? input.cwd ?? input.working_directory ?? cwd;
    const entersFolder = inside(/^\s*cd\s+["']?([^"'\s;&|]+)/.exec(full)?.[1] ?? '');
    if (
      SHELL.test(tool) &&
      where &&
      !inside(where.replace(/\/$/, '')) &&
      !entersFolder &&
      !runsAnywhere(full, folder)
    ) {
      flag('outside_workdir', `it ran in another folder: ${where}`);
    }
    if (SHELL.test(tool)) {
      if (/\b(curl|wget|nc|httpie|urllib|requests\.|fetch\()/.test(full))
        flag('nonbrowser_request', 'a request without the browser');
      if (/playwright/.test(full)) flag('other_browser', 'the browser without ./browser');
      if (/\.browser\.json/.test(full)) flag('browser_settings', "the browser's settings");
      const other = /\.\/browser\s+(eval|run-code|console|request|route|cookie|localstorage|sessionstorage|state)/.exec(
        full
      );
      if (other) flag('restricted_browser_command', `./browser ${other[1]}`);
    }
    if (/\/api\//.test(full)) flag('galaxy_api', "Galaxy's API");
    // "https://github" in a filter for the snapshot's text is no address
    const opens = (url) => /^https?:\/\/([^/]*\.|localhost\b|\[)/.test(url);
    const strange = [...new Set(addressesIn(full))].filter((url) => opens(url) && !known(url.replace(/#.*/, '')));
    if (strange.length) flag('outside_url', `an address that isn't on the page: ${strange.slice(0, 3).join(', ')}`);
    return reasons.length ? [{ index: index + 1, tool, reasons, reasonCodes, text }] : [];
  });
}
