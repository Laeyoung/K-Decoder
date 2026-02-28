import { NextResponse } from "next/server";

export async function GET() {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        return NextResponse.json({ error: "API key not configured" }, { status: 500 });
    }

    // NOTE: In a production app, this should be protected. 
    // For this demo/personal project, we return it to the client to establish the WebSocket connection.
    return NextResponse.json({ apiKey });
}
