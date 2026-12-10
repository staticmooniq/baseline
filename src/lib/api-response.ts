import { NextResponse } from "next/server";

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function serverError(err: unknown) {
  console.error("[Baseline Server Error]", err);
  return NextResponse.json(
    { error: "Something went wrong on our side. Try again in a moment." },
    { status: 500 }
  );
}
