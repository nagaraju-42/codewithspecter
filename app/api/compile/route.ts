import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSessionUser } from "@/lib/auth/session";

export const maxDuration = 30;

const compileSchema = z.object({
  engine: z.enum(["paiza", "codapi"]).optional().default("paiza"),
  language: z.enum(["java", "cpp", "python", "javascript", "sql"]),
  code: z.string().min(1).max(100_000),
  stdin: z.string().max(32_000).optional().default(""),
});

type CompileLang = "java" | "cpp" | "python" | "javascript" | "sql";

const SQLITE_DEMO_PRELUDE = `.headers on
.mode column
CREATE TABLE IF NOT EXISTS departments (dept_id INT PRIMARY KEY, dept_name TEXT);
INSERT OR IGNORE INTO departments VALUES (10,'Engineering'),(20,'Data'),(30,'Design');
CREATE TABLE IF NOT EXISTS employees (emp_id INT PRIMARY KEY, emp_name TEXT, first_name TEXT, last_name TEXT, dept_id INT, department TEXT, job_title TEXT, job_role TEXT, salary INT, bonus INT, manager_id INT, hire_date TEXT, status TEXT);
INSERT OR IGNORE INTO employees VALUES
  (1,'Asha Rao','Asha','Rao',10,'Engineering','Staff Engineer','Backend',145000,32000,NULL,'2023-03-01','ACTIVE'),
  (2,'Rohan Verma','Rohan','Verma',10,'Engineering','Senior Engineer','Backend',110000,15000,1,'2024-06-15','ACTIVE'),
  (3,'Meera Nair','Meera','Nair',20,'Data','Data Engineer','Data',98000,12000,1,'2025-01-10','ACTIVE'),
  (4,'Arjun Patel','Arjun','Patel',10,'Engineering','Software Engineer','Frontend',72000,8000,2,'2025-09-01','ACTIVE'),
  (5,'Diya Sharma','Diya','Sharma',30,'Design','Product Designer','Design',65000,5000,1,'2026-11-12','ON_LEAVE');
CREATE TABLE IF NOT EXISTS customers (customer_id INT PRIMARY KEY, name TEXT, email TEXT, city TEXT, country TEXT, phone TEXT, created_at TEXT);
INSERT OR IGNORE INTO customers VALUES
  (1,'Karthik','karthik@gmail.com','Hyderabad','India','9876500001','2025-11-01'),
  (2,'Neha','neha@gmail.com','Bengaluru','India','9876500002','2025-12-10'),
  (3,'Vikram','vikram@example.com','Pune','India',NULL,'2026-01-05');
CREATE TABLE IF NOT EXISTS products (product_id INT PRIMARY KEY, product_name TEXT, sku TEXT, category TEXT, supplier_id INT, price INT, stock_qty INT, is_discontinued INT);
INSERT OR IGNORE INTO products VALUES
  (1,'Mechanical Keyboard','SKU-101','Electronics',1,4500,24,0),
  (2,'USB-C Hub','SKU-102','Electronics',1,1800,0,0),
  (3,'Desk Lamp','SKU-103','Accessories',2,1200,15,0);
CREATE TABLE IF NOT EXISTS orders (order_id INT PRIMARY KEY, customer_id INT, product_id INT, category TEXT, region TEXT, amount INT, qty INT, status TEXT, order_date TEXT);
INSERT OR IGNORE INTO orders VALUES
  (101,1,1,'Electronics','South',4500,1,'PAID','2026-01-14'),
  (102,1,2,'Electronics','South',3600,2,'PAID','2026-02-09'),
  (103,2,1,'Electronics','South',4500,1,'PAID','2026-02-18'),
  (104,2,3,'Accessories','West',1200,1,'REFUNDED','2026-03-02');
CREATE TABLE IF NOT EXISTS users (id INT PRIMARY KEY, user_id INT, username TEXT, email TEXT, created_at TEXT);
INSERT OR IGNORE INTO users VALUES (1,1,'asha','asha@gmail.com','2026-01-01'),(2,2,'rohan','rohan@gmail.com','2026-01-12');
`;

const MYSQL_DEMO_PRELUDE = `CREATE TABLE IF NOT EXISTS departments (dept_id INT PRIMARY KEY, dept_name VARCHAR(60));
INSERT IGNORE INTO departments VALUES (10,'Engineering'),(20,'Data'),(30,'Design');
CREATE TABLE IF NOT EXISTS employees (emp_id INT PRIMARY KEY, emp_name VARCHAR(80), first_name VARCHAR(40), last_name VARCHAR(40), dept_id INT, department VARCHAR(60), job_title VARCHAR(80), job_role VARCHAR(60), salary INT, bonus INT, manager_id INT, hire_date VARCHAR(20), status VARCHAR(20));
INSERT IGNORE INTO employees VALUES
  (1,'Asha Rao','Asha','Rao',10,'Engineering','Staff Engineer','Backend',145000,32000,NULL,'2023-03-01','ACTIVE'),
  (2,'Rohan Verma','Rohan','Verma',10,'Engineering','Senior Engineer','Backend',110000,15000,1,'2024-06-15','ACTIVE'),
  (3,'Meera Nair','Meera','Nair',20,'Data','Data Engineer','Data',98000,12000,1,'2025-01-10','ACTIVE'),
  (4,'Arjun Patel','Arjun','Patel',10,'Engineering','Software Engineer','Frontend',72000,8000,2,'2025-09-01','ACTIVE'),
  (5,'Diya Sharma','Diya','Sharma',30,'Design','Product Designer','Design',65000,5000,1,'2026-11-12','ON_LEAVE');
`;

async function runPaizaEngine(
  language: CompileLang,
  rawCode: string,
  stdin: string,
  startedAt: number
) {
  const paizaLangMap: Record<CompileLang, string> = {
    java: "java",
    cpp: "cpp",
    python: "python3",
    javascript: "javascript",
    sql: "mysql",
  };

  let sourceCode = rawCode;
  if (language === "sql" && !/create\s+table/i.test(rawCode)) {
    sourceCode = `${MYSQL_DEMO_PRELUDE}\n${rawCode.trim()}`;
  }

  const createRes = await fetch("https://api.paiza.io/runners/create.json", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      source_code: sourceCode,
      language: paizaLangMap[language],
      input: stdin,
      api_key: "guest",
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!createRes.ok) {
    return {
      status: "runtime_error" as const,
      exitCode: createRes.status,
      stdout: "",
      stderr: `Paiza runner returned HTTP ${createRes.status}. Try switching to Codapi or OneCompiler.`,
      compilerError: "",
      elapsedMs: Date.now() - startedAt,
      runtimeLabel: "Fast Cloud (Paiza)",
    };
  }

  const created = (await createRes.json()) as { id?: string; error?: string };
  if (!created.id) {
    return {
      status: "runtime_error" as const,
      exitCode: 1,
      stdout: "",
      stderr: created.error || "Failed to queue Paiza execution job.",
      compilerError: "",
      elapsedMs: Date.now() - startedAt,
      runtimeLabel: "Fast Cloud (Paiza)",
    };
  }

  for (let i = 0; i < 36; i++) {
    await new Promise((r) => setTimeout(r, 250));
    const detailRes = await fetch(
      `https://api.paiza.io/runners/get_details.json?id=${encodeURIComponent(created.id)}&api_key=guest`,
      { signal: AbortSignal.timeout(8_000) }
    );
    if (!detailRes.ok) continue;

    const d = (await detailRes.json()) as {
      status?: string;
      build_result?: string;
      build_stderr?: string;
      stdout?: string;
      stderr?: string;
      exit_code?: number;
      result?: string;
    };

    if (d.status === "completed") {
      const compilerError = (d.build_stderr || "").trim();
      const stderr = (d.stderr || "").trim();
      const stdout = d.stdout || "";
      const exitCode = Number(d.exit_code ?? (d.result === "success" ? 0 : 1));
      let execStatus: "ok" | "compile_error" | "runtime_error" | "timeout" = "ok";

      if (d.build_result === "failure" || (compilerError && !stdout && exitCode !== 0)) {
        execStatus = "compile_error";
      } else if (d.result === "timeout") {
        execStatus = "timeout";
      } else if (exitCode !== 0 || d.result === "failure") {
        execStatus = "runtime_error";
      }

      return {
        status: execStatus,
        exitCode,
        stdout,
        stderr,
        compilerError,
        elapsedMs: Date.now() - startedAt,
        runtimeLabel: "Fast Cloud (Paiza)",
      };
    }
  }

  return {
    status: "timeout" as const,
    exitCode: 1,
    stdout: "",
    stderr: "Paiza execution timed out (>10s).",
    compilerError: "",
    elapsedMs: Date.now() - startedAt,
    runtimeLabel: "Fast Cloud (Paiza)",
  };
}

async function runCodapiEngine(
  language: CompileLang,
  rawCode: string,
  startedAt: number
) {
  if (language === "javascript") {
    return runPaizaEngine("javascript", rawCode, "", startedAt);
  }

  const sandboxMap: Record<Exclude<CompileLang, "javascript">, string> = {
    java: "java",
    cpp: "cpp",
    python: "python",
    sql: "sqlite",
  };

  let preparedCode = rawCode;
  if (language === "sql") {
    const trimmed = rawCode.trim();
    if (/^\s*\.(headers|mode)/im.test(trimmed)) {
      preparedCode = trimmed;
    } else if (/create\s+table/i.test(trimmed)) {
      preparedCode = `.headers on\n.mode column\n${trimmed}`;
    } else {
      preparedCode = `${SQLITE_DEMO_PRELUDE}\n${trimmed}`;
    }
  }

  const resp = await fetch("https://api.codapi.org/v1/exec", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sandbox: sandboxMap[language],
      command: "run",
      files: { "": preparedCode },
    }),
    signal: AbortSignal.timeout(15_000),
  });

  const elapsedMs = Date.now() - startedAt;
  if (!resp.ok) {
    return {
      status: "runtime_error" as const,
      exitCode: resp.status,
      stdout: "",
      stderr: `Codapi sandbox returned HTTP ${resp.status}.`,
      compilerError: "",
      elapsedMs,
      runtimeLabel: "Turbo (Codapi)",
    };
  }

  const data = (await resp.json()) as {
    ok?: boolean;
    stdout?: string;
    stderr?: string;
    duration?: number;
  };

  const errText = (data.stderr || "").trim();
  const outText = data.stdout || "";
  const isCompile =
    !data.ok && /error:|javac|compilation/i.test(errText) && !outText;

  return {
    status: data.ok
      ? ("ok" as const)
      : isCompile
        ? ("compile_error" as const)
        : ("runtime_error" as const),
    exitCode: data.ok ? 0 : 1,
    stdout: outText,
    stderr: isCompile ? "" : errText,
    compilerError: isCompile ? errText : "",
    elapsedMs,
    runtimeLabel: `Turbo (Codapi · ${data.duration ?? elapsedMs}ms exec)`,
  };
}

export async function POST(request: Request) {
  const { user } = await getCurrentSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to run code" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = compileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Unsupported engine, language, or invalid code payload" },
      { status: 400 }
    );
  }

  const { engine, language, code, stdin } = parsed.data;
  const startedAt = Date.now();

  try {
    const result =
      engine === "codapi"
        ? await runCodapiEngine(language, code, startedAt)
        : await runPaizaEngine(language, code, stdin, startedAt);

    return NextResponse.json(result);
  } catch (err) {
    const elapsedMs = Date.now() - startedAt;
    const isTimeout = err instanceof Error && err.name === "TimeoutError";
    return NextResponse.json({
      status: isTimeout ? "timeout" : "runtime_error",
      exitCode: 1,
      stdout: "",
      stderr: isTimeout
        ? "Execution timed out. Try OneCompiler or simplify loops."
        : err instanceof Error
          ? err.message
          : "Execution request failed",
      compilerError: "",
      elapsedMs,
      runtimeLabel: engine === "codapi" ? "Turbo (Codapi)" : "Fast Cloud (Paiza)",
    });
  }
}
