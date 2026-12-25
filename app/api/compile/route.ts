import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSessionUser } from "@/lib/auth/session";

const compileSchema = z.object({
  language: z.enum(["java", "cpp", "python", "javascript", "sql"]),
  code: z.string().min(1).max(100_000),
  stdin: z.string().max(32_000).optional().default(""),
});

export const maxDuration = 45;

const WANDBOX_ENDPOINT = "https://wandbox.org/api/compile.json";

const RUNTIME_MAP: Record<
  "java" | "cpp" | "python" | "javascript" | "sql",
  { compiler: string; label: string }
> = {
  java: { compiler: "openjdk-jdk-22+36", label: "Java (OpenJDK 22)" },
  cpp: { compiler: "gcc-13.2.0", label: "C++ (GCC 13.2)" },
  python: { compiler: "cpython-3.14.10", label: "Python (3.14)" },
  javascript: { compiler: "nodejs-20.17.0", label: "JavaScript (Node 20)" },
  sql: { compiler: "sqlite-3.46.1", label: "SQL (SQLite 3.46)" },
};

const SQL_DEMO_PRELUDE = `.headers on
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

function prepareSource(
  language: "java" | "cpp" | "python" | "javascript" | "sql",
  rawCode: string
): string {
  if (language === "java") {
    // Wandbox compiles single-file submissions as prog.java; remove `public` modifier on top-level classes
    return rawCode.replace(
      /(^|\n)\s*public\s+(?=(?:final\s+|abstract\s+)?class\s+)/g,
      "$1"
    );
  }
  if (language === "sql") {
    const trimmed = rawCode.trim();
    if (/^\s*\.(headers|mode)/im.test(trimmed)) return trimmed;
    if (/create\s+table/i.test(trimmed)) {
      return `.headers on\n.mode column\n${trimmed}`;
    }
    return `${SQL_DEMO_PRELUDE}\n${trimmed}`;
  }
  return rawCode;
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
      { error: "Unsupported language or invalid code payload" },
      { status: 400 }
    );
  }

  const { language, code, stdin } = parsed.data;
  const target = RUNTIME_MAP[language];
  const preparedCode = prepareSource(language, code);

  const startedAt = Date.now();

  try {
    const resp = await fetch(WANDBOX_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        compiler: target.compiler,
        code: preparedCode,
        stdin: stdin ?? "",
      }),
      signal: AbortSignal.timeout(35_000),
    });

    const elapsedMs = Date.now() - startedAt;

    if (!resp.ok) {
      return NextResponse.json(
        {
          status: "runtime_error",
          exitCode: resp.status,
          stdout: "",
          stderr: `Execution service returned HTTP ${resp.status}. Please retry in a moment.`,
          compilerError: "",
          elapsedMs,
          runtimeLabel: target.label,
        },
        { status: 200 }
      );
    }

    const data = (await resp.json()) as {
      status?: string | number;
      signal?: string;
      compiler_output?: string;
      compiler_error?: string;
      compiler_message?: string;
      program_output?: string;
      program_error?: string;
      program_message?: string;
    };

    const exitCode = Number(data.status ?? 0);
    const compilerError = String(data.compiler_error ?? data.compiler_message ?? "").trim();
    const stderr = String(data.program_error ?? "").trim();
    const stdout = String(data.program_output ?? "");

    let execStatus: "ok" | "compile_error" | "runtime_error" = "ok";
    if (compilerError && exitCode !== 0 && !stdout && !stderr) {
      execStatus = "compile_error";
    } else if (exitCode !== 0 || data.signal) {
      execStatus = compilerError && !stderr ? "compile_error" : "runtime_error";
    }

    return NextResponse.json({
      status: execStatus,
      exitCode,
      stdout,
      stderr: data.signal ? `${stderr}\nTerminated by signal: ${data.signal}`.trim() : stderr,
      compilerError,
      elapsedMs,
      runtimeLabel: target.label,
    });
  } catch (err) {
    const elapsedMs = Date.now() - startedAt;
    const isTimeout = err instanceof Error && err.name === "TimeoutError";
    return NextResponse.json({
      status: isTimeout ? "timeout" : "runtime_error",
      exitCode: 1,
      stdout: "",
      stderr: isTimeout
        ? "Execution timed out (>35s). Check for infinite loops or retry in a moment."
        : err instanceof Error
          ? err.message
          : "Execution request failed",
      compilerError: "",
      elapsedMs,
      runtimeLabel: target.label,
    });
  }
}
