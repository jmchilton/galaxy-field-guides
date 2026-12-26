/** The parts of a literal run that need no server: the reader's browser command, instructions, and its transcript. */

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

/** Every tool call in a transcript: Claude Code's and Codex's JSON lines, or anything shaped like them. */
export function toolCalls(lines) {
  const calls = [];
  const seen = new Set(); // A transcript can hold the same call twice
  const look = (value) => {
    if (Array.isArray(value)) return value.forEach(look);
    if (!value || typeof value !== 'object') return;
    const id = value.call_id ?? value.id;
    if (value.type === 'tool_use') {
      if (!seen.has(id)) calls.push({ tool: value.name, input: value.input ?? {} });
      return void (id && seen.add(id));
    }
    if (['function_call', 'custom_tool_call', 'local_shell_call'].includes(value.type)) {
      let input = value.arguments ?? value.input ?? value.action ?? {};
      try {
        if (typeof input === 'string') input = JSON.parse(input);
      } catch {
        input = { command: input };
      }
      if (!seen.has(id)) calls.push({ tool: value.name ?? 'shell', input });
      return void (id && seen.add(id));
    }
    // Results can quote other transcripts
    if (['tool_result', 'function_call_output'].includes(value.type)) return;
    Object.values(value).forEach(look);
  };
  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      const entry = JSON.parse(line);
      look(entry.message ?? entry.payload ?? entry);
    } catch {
      // The last line may be half written
    }
  }
  return calls;
}

const HOUSEKEEPING =
  /^(SubagentHandback|ToolSearch|TaskStop|TaskOutput|Monitor|TodoWrite|Task(Create|Update|List|Get)|update_plan)$/;
const FILES = /^(Read|Write|Edit|MultiEdit|NotebookEdit|view_image|apply_patch|Grep|Glob)$/;
const SHELL = /^(Bash|shell|exec_command|shell_command|local_shell|container\.exec)$/;
/** Real folders only: `/Run tool/` in a search is no path. */
const REAL_PATHS = /^\/(home|Users|root|tmp|var|private|etc|opt|mnt|srv|proc|usr\/(?!bin\/))/;

/**
 * Tool calls that may have used more than the page. A person decides: a false alarm costs a look, a miss costs the run.
 * @param {{ tool: string, input: object }[]} calls
 * @param {{ folder: string, home: string, addresses: string[] }} allowed The reader's folder, and where it may go
 */
export function suspicious(calls, { folder, home, addresses }) {
  const inside = (file) => file === folder || file.startsWith(`${folder}/`);
  const known = (url) =>
    addresses.some((address) => url === address || (address.endsWith('/') && url.startsWith(address)));
  return calls.flatMap(({ tool, input }, index) => {
    const reasons = [];
    const text = [input.command ?? input.cmd ?? input.file_path ?? input.path ?? JSON.stringify(input)]
      .flat()
      .join(' ');
    const full = text.replaceAll('$HOME', home).replace(/(^|[\s"'=(])~(?=\/)/g, `$1${home}`);
    if (HOUSEKEEPING.test(tool)) return [];
    if (!FILES.test(tool) && !SHELL.test(tool)) reasons.push(`used ${tool}`);
    if (SHELL.test(tool) || FILES.test(tool)) {
      const paths = full.match(/(?<![\w:/.\]])\/[\w.@-]+(?:\/[\w.@-]+)*\/?/g) ?? [];
      const outside = paths.filter((file) => !inside(file.replace(/\/$/, '')) && REAL_PATHS.test(file));
      if (outside.length) reasons.push(`a path outside the folder: ${[...new Set(outside)].slice(0, 3).join(', ')}`);
      if (/(^|[\s"'/])\.\.(\/|\s|$)/.test(full)) reasons.push('a path above the folder');
    }
    if (SHELL.test(tool)) {
      if (/\b(curl|wget|nc|httpie|urllib|requests\.|fetch\()/.test(full)) reasons.push('a request without the browser');
      if (/playwright/.test(full)) reasons.push('the browser without ./browser');
      if (/\.browser\.json/.test(full)) reasons.push("the browser's settings");
      const other = /\.\/browser\s+(eval|run-code|console|request|route|cookie|localstorage|sessionstorage|state)/.exec(
        full
      );
      if (other) reasons.push(`./browser ${other[1]}`);
    }
    if (/\/api\//.test(full)) reasons.push("Galaxy's API");
    const urls = [...full.matchAll(/https?:\/\/[^\s"'`)>|;]+/g)].map(([url]) => url.replace(/[.,]$/, ''));
    const strange = [...new Set(urls)].filter((url) => !known(url.replace(/#.*/, '')));
    if (strange.length) reasons.push(`an address that isn't on the page: ${strange.slice(0, 3).join(', ')}`);
    return reasons.length ? [{ index: index + 1, tool, reasons, text }] : [];
  });
}
