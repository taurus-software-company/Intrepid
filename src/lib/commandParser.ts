export interface LauncherCommand {
  id:
    | "rescan"
    | "settings"
    | "add"
    | "youtube"
    | "explorer"
    | "taskmgr"
    | "terminal"
    | "lock"
    | "sleep"
    | "signout"
    | "restart";
  label: string;
  hint: string;
}

export const LAUNCHER_COMMANDS: LauncherCommand[] = [
  { id: "rescan", label: "Rescan applications", hint: "Discover installed apps" },
  { id: "add", label: "Add application", hint: "Pick an .exe manually" },
  { id: "youtube", label: "Open YouTube player", hint: "Brave app mode" },
  { id: "settings", label: "Open settings", hint: "Policy, boot shell, theme" },
  { id: "explorer", label: "Launch Windows desktop", hint: "Start explorer.exe" },
  { id: "taskmgr", label: "Open Task Manager", hint: "taskmgr.exe" },
  { id: "terminal", label: "Open Terminal", hint: "Windows Terminal / PowerShell" },
  { id: "lock", label: "Lock workstation", hint: "Windows lock screen" },
  { id: "sleep", label: "Sleep computer", hint: "Suspend Windows" },
  { id: "signout", label: "Sign out", hint: "End Windows session" },
  { id: "restart", label: "Restart computer", hint: "Reboot Windows" },
];

export function isWindowsPath(input: string): boolean {
  const trimmed = input.trim();
  return /^[a-zA-Z]:\\/.test(trimmed) || trimmed.startsWith("\\\\");
}

export function matchLauncherCommands(query: string): LauncherCommand[] {
  const trimmed = query.trim();
  if (!trimmed.startsWith(">")) return [];
  const sub = trimmed.slice(1).trim().toLowerCase();
  if (!sub) return LAUNCHER_COMMANDS;
  return LAUNCHER_COMMANDS.filter(
    (c) => c.id.includes(sub) || c.label.toLowerCase().includes(sub)
  );
}

/**
 * Safe recursive-descent math expression evaluator (supports +, -, *, /, %, ^, parentheses).
 * Returns null if the input is not a valid arithmetic expression or is just a plain number.
 */
export function evaluateMathExpression(input: string): string | null {
  const expr = input.trim();
  if (!expr || !/[+\-*/%^()]/.test(expr)) return null;
  if (!/^[0-9+\-*/%^().\s]+$/.test(expr)) return null;

  let pos = 0;

  const skipWs = () => {
    while (pos < expr.length && /\s/.test(expr[pos])) pos++;
  };

  const parseExpr = (): number => {
    let left = parseTerm();
    while (true) {
      skipWs();
      const ch = expr[pos];
      if (ch === "+") {
        pos++;
        left += parseTerm();
      } else if (ch === "-") {
        pos++;
        left -= parseTerm();
      } else {
        break;
      }
    }
    return left;
  };

  const parseTerm = (): number => {
    let left = parsePower();
    while (true) {
      skipWs();
      const ch = expr[pos];
      if (ch === "*") {
        pos++;
        left *= parsePower();
      } else if (ch === "/") {
        pos++;
        const rhs = parsePower();
        if (rhs === 0) throw new Error("Division by zero");
        left /= rhs;
      } else if (ch === "%") {
        pos++;
        const rhs = parsePower();
        if (rhs === 0) throw new Error("Division by zero");
        left %= rhs;
      } else {
        break;
      }
    }
    return left;
  };

  const parsePower = (): number => {
    const base = parseUnary();
    skipWs();
    if (expr[pos] === "^") {
      pos++;
      return Math.pow(base, parsePower());
    }
    return base;
  };

  const parseUnary = (): number => {
    skipWs();
    if (expr[pos] === "+") {
      pos++;
      return parseUnary();
    }
    if (expr[pos] === "-") {
      pos++;
      return -parseUnary();
    }
    return parsePrimary();
  };

  const parsePrimary = (): number => {
    skipWs();
    if (expr[pos] === "(") {
      pos++;
      const val = parseExpr();
      skipWs();
      if (expr[pos] !== ")") throw new Error("Missing closing parenthesis");
      pos++;
      return val;
    }
    const start = pos;
    let seenDot = false;
    while (pos < expr.length) {
      const ch = expr[pos];
      if (ch >= "0" && ch <= "9") {
        pos++;
      } else if (ch === "." && !seenDot) {
        seenDot = true;
        pos++;
      } else {
        break;
      }
    }
    if (pos === start) throw new Error("Expected number");
    const num = Number(expr.slice(start, pos));
    if (!Number.isFinite(num)) throw new Error("Invalid number");
    return num;
  };

  try {
    const result = parseExpr();
    skipWs();
    if (pos !== expr.length || !Number.isFinite(result)) return null;
    const rounded = Math.round(result * 1e10) / 1e10;
    return String(rounded);
  } catch {
    return null;
  }
}
