import { NextResponse } from "next/server";

import { connectToDatabase } from "@/lib/db/mongoose";

export async function GET() {
  if (!process.env.MONGODB_URI) {
    return NextResponse.json(
      { ok: false, error: "Database not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const conn = await connectToDatabase();
    const readyState = conn.connection.readyState;

    return NextResponse.json(
      {
        ok: readyState === 1,
        readyState,
      },
      {
        status: readyState === 1 ? 200 : 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Database connection failed.";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
