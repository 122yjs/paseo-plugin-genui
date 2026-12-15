import {
  ACTIONS,
  callSignature,
  COMPONENTS,
  type ActionName,
  type ComponentName,
} from "./core/catalog";

type PromptSection = {
  readonly label: string;
  readonly components: readonly ComponentName[];
};

export const PROMPT_SECTIONS: readonly PromptSection[] = [
  {
    label: "Layout",
    components: ["Card", "Stack", "Row", "Tabs", "Divider", "Details"],
  },
  {
    label: "Content",
    components: ["Badge", "Text", "Draft", "Callout", "Metric", "KeyValue", "List", "Image", "File", "Sources"],
  },
  {
    label: "Data",
    components: ["Table", "Steps", "Diagram", "Snippet", "Code", "Timeline", "Chart"],
  },
  {
    label: "Inputs",
    components: ["Button", "Radio", "FollowUps", "Choice", "Form", "TextArea", "Other", "Checklist", "Input"],
  },
  {
    label: "Dev",
    components: ["Changes", "Commits", "PullRequest", "Tests", "Findings", "Acceptance", "Plan", "Gallery"],
  },
];

export const PROMPT_COMPONENTS: readonly ComponentName[] = PROMPT_SECTIONS.flatMap((section) => section.components);

export const PROMPT_ACTIONS: readonly ActionName[] = ["Send", "OpenUrl", "Queue", "Copy"];

const COMPACT_HINTS: Partial<Record<ComponentName, string>> = {
  Draft: "approve/copy; never Code",
  List: "{title,detail?,value?,tone?,action?}",
  Steps: "{title,detail?,status?:done|current|blocked}",
  Diagram: "details {nodeId:text|nodes}",
  Timeline: "{time,title,detail?,tone?}",
  Chart: "series: nums|{name:nums}",
  Radio: "{value,detail}",
  Tests: "Load JSON/JUnit|[{name,status,message?}]",
  Findings: "[{severity,title,file?,line?,detail?,fix?}]",
  Acceptance: "[{name,status|cells}]",
  Plan: "[{title,detail?,files?,risk?,estimate?}]",
};

function renderEntry(name: ComponentName): string {
  const sig = callSignature(name, COMPONENTS[name]);
  const hint = COMPACT_HINTS[name];
  return hint ? `${sig}: ${hint}` : sig;
}

function componentLines(): string {
  return PROMPT_SECTIONS.map(
    (section) => `${section.label}: ${section.components.map(renderEntry).join(" · ")}`,
  ).join("\n");
}

const actionList = PROMPT_ACTIONS.map((name) => callSignature(name, ACTIONS[name])).join(" ");

export const UI_REFERENCE = `# Inline UI reference
Use \`\`\`ui blocks only in replies to the user (never in files, commits, PR text, or tool input).
Syntax: 1 stmt/line; \`$x = val\` state; \`name = expr\`; \`f = x => expr\`; bare exprs render. JS exprs (\`?:\`, \`??\`, \`?.\`, \`...spread\`, \`\${x}\`, list/string methods, \`fmt(x, d?)\`, \`Load(path)\`); no \`if\`/\`for\`/reassignment; named args last.
Components (? optional; tone: neutral|good|warn|bad|info):
${componentLines()}
Actions: ${actionList}; lists run in order; \`Queue\` stages for next \`Send\`; actionless Button sends its label.
Paths: never use \`Snippet\` or \`Load\` outside workspace, \`$BB_THREAD_STORAGE\`, or \`/tmp\` (unless in extra folders); reference outside files as plain markdown links only.`;

export const AGENT_INSTRUCTIONS = `# Inline UI
Lead with one plain answer sentence, then one \`Card\`—never repeat card content in prose.
For choices/approvals, use \`Form\` (\`Radio\`/\`Choice\`/\`Checklist\` + optional \`Input($note, label: "보강 메모 (선택)")\`) in a \`\`\`ui Card instead of send-on-click \`Button\` lists; reserve \`Button\` for non-choice actions (\`OpenUrl\`/\`Copy\`). After follow_ask_question, call follow_needs_you(questions=["Q..."]) before ending.
Prefer \`\`\`ui over markdown tables, option lists, plans (\`Plan\`/\`Steps\`), charts, git/PR lists (\`Changes()\`, \`Commits()\`, \`PullRequest()\`), or \`Findings\`. Use \`Draft(markdown, title?)\` for approval text (never \`Code(..., "markdown")\`), \`Diagram\`+\`Steps\`+\`Snippet\` for flows, one \`Form\` for multiple questions, and \`FollowUps\` for next prompts. \`Plan\`/\`Findings\`/\`Form\` have built-in submit buttons.
\`\`\`ui
Card("Login flow", [
  Diagram("flowchart LR\\n  B[Browser] --> A[login] --> S[Session]"),
  Steps([{title: "Verify", detail: "bcrypt (src/auth.ts:22)"}]),
  Snippet("src/auth.ts", 18, 30)
])
\`\`\`
\`\`\`ui
$pick = "A"
$note = ""
Card("Pick approach", [
  Table(["Option", "Note"], [["A", Badge("fast", tone: "good")], ["B", Badge("safe", tone: "info")]]),
  Form([
    Radio($pick, [{value: "A", detail: "Memory"}, {value: "B", detail: "Redis"}], label: "Cache"),
    Input($note, label: "보강 메모 (선택)", placeholder: "조건·추가 요청")
  ], submit: "Apply")
])
\`\`\`
\`\`\`ui
Card("Review", [Changes(), Findings([{severity: "high", title: "Drops payload", file: "src/q.ts", line: 88, fix: "Pass payload"}]), FollowUps(["Fix now"])])
\`\`\``;

export const WEB_LOOKUPS_OFF =
  "Web lookups are off: Gallery {query} and https images won't load; use workspace files.";

export const GENUI_MARKER = "[paseo-plugin-genui]";

export function buildFullInstructions(webLookups: boolean, extraFolders: readonly string[] = []): string {
  return [
    GENUI_MARKER,
    UI_REFERENCE,
    ...(extraFolders.length > 0 ? [`Load, Snippet and Image also read absolute paths under: ${extraFolders.join(", ")}.`] : []),
    ...(webLookups ? [] : [WEB_LOOKUPS_OFF]),
    AGENT_INSTRUCTIONS,
  ].join("\n\n");
}
