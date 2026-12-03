export interface LauncherCommand {
  id:
  | "rescan"
  | "settings"
  | "add"
  | "youtube"
  | "shortcuts"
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
  { id: "add", label: "Add app or web link", hint: "Pick .exe or https:// URL" },
  { id: "youtube", label: "Open YouTube player", hint: "Brave app mode" },
  { id: "shortcuts", label: "Keyboard shortcuts", hint: "View all hotkeys (F1)" },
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

const LENGTH_TO_M: Record<string, number> = {
  m: 1,
  km: 1000,
  cm: 0.01,
  mm: 0.001,
  mi: 1609.344,
  yd: 0.9144,
  ft: 0.3048,
  in: 0.0254,
};

const WEIGHT_TO_G: Record<string, number> = {
  g: 1,
  kg: 1000,
  mg: 0.001,
  lb: 453.59237,
  lbs: 453.59237,
  oz: 28.349523125,
};

const DATA_TO_MB: Record<string, number> = {
  kb: 1 / 1024,
  mb: 1,
  gb: 1024,
  tb: 1024 * 1024,
};

/**
 * Evaluates unit & base conversions like "100 km to mi", "72 f to c", "16 gb to mb", "0xff to dec".
 */
export function evaluateUnitConversion(input: string): string | null {
  const m = input
    .trim()
    .toLowerCase()
    .match(/^(0x[0-9a-f]+|0b[01]+|-?\d+(?:\.\d+)?)\s*([a-z]*)\s+(?:to|in)\s+([a-z]+)$/);
  if (!m) return null;

  const [, rawVal, fromUnit, toUnit] = m;

  // Base conversions (hex / bin / dec)
  if (rawVal.startsWith("0x") || rawVal.startsWith("0b") || (!fromUnit && ["hex", "dec", "bin"].includes(toUnit))) {
    const num = rawVal.startsWith("0x")
      ? parseInt(rawVal.slice(2), 16)
      : rawVal.startsWith("0b")
        ? parseInt(rawVal.slice(2), 2)
        : Number(rawVal);
    if (!Number.isFinite(num) || !Number.isInteger(num)) return null;
    if (toUnit === "hex") return `0x${num.toString(16).toUpperCase()}`;
    if (toUnit === "bin") return `0b${num.toString(2)}`;
    if (toUnit === "dec") return String(num);
    return null;
  }

  const val = Number(rawVal);
  if (!Number.isFinite(val) || !fromUnit) return null;

  // Temperature
  if (["c", "f", "k"].includes(fromUnit) && ["c", "f", "k"].includes(toUnit)) {
    const celsius =
      fromUnit === "c" ? val : fromUnit === "f" ? ((val - 32) * 5) / 9 : val - 273.15;
    const out =
      toUnit === "c" ? celsius : toUnit === "f" ? (celsius * 9) / 5 + 32 : celsius + 273.15;
    return `${Math.round(out * 100) / 100} °${toUnit.toUpperCase()}`;
  }

  // Length
  if (fromUnit in LENGTH_TO_M && toUnit in LENGTH_TO_M) {
    const out = (val * LENGTH_TO_M[fromUnit]) / LENGTH_TO_M[toUnit];
    return `${Math.round(out * 10000) / 10000} ${toUnit}`;
  }

  // Weight
  if (fromUnit in WEIGHT_TO_G && toUnit in WEIGHT_TO_G) {
    const out = (val * WEIGHT_TO_G[fromUnit]) / WEIGHT_TO_G[toUnit];
    return `${Math.round(out * 10000) / 10000} ${toUnit}`;
  }

  // Data size
  if (fromUnit in DATA_TO_MB && toUnit in DATA_TO_MB) {
    const out = (val * DATA_TO_MB[fromUnit]) / DATA_TO_MB[toUnit];
    return `${Math.round(out * 10000) / 10000} ${toUnit.toUpperCase()}`;
  }

  return null;
}
