import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { HttpError, requireSession, type Session } from "./session";

type Ctx<P> = { params: Promise<P> };

function checkOrigin(req: Request) {
  if (req.method === "GET" || req.method === "HEAD") return;
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (origin && host && new URL(origin).host !== host) throw new HttpError(403, "Cross-site request blocked");
}

function fail(e: unknown) {
  if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
  if (e instanceof ZodError) return NextResponse.json({ error: "Some details weren't valid.", issues: e.issues }, { status: 400 });
  console.error(e);
  return NextResponse.json({ error: "Something went wrong. Nothing was lost — please try again." }, { status: 500 });
}

/** Public handler (no account needed). */
export function publicRoute<P = Record<string, string>>(fn: (req: Request, params: P) => Promise<unknown>) {
  return async (req: Request, ctx: Ctx<P>) => {
    try {
      checkOrigin(req);
      const r = await fn(req, await ctx.params);
      return r instanceof Response ? r : NextResponse.json(r ?? { ok: true });
    } catch (e) { return fail(e); }
  };
}

/** Authenticated handler: every query must be scoped by session.profile.id. */
export function route<P = Record<string, string>>(fn: (req: Request, s: Session, params: P) => Promise<unknown>) {
  return async (req: Request, ctx: Ctx<P>) => {
    try {
      checkOrigin(req);
      const s = await requireSession();
      const r = await fn(req, s, await ctx.params);
      return r instanceof Response ? r : NextResponse.json(r ?? { ok: true });
    } catch (e) { return fail(e); }
  };
}

export async function body<T>(req: Request, schema: { parse: (x: unknown) => T }): Promise<T> {
  const raw = await req.json().catch(() => { throw new HttpError(400, "Invalid JSON"); });
  return schema.parse(raw);
}
