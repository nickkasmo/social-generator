import { runAiFill, aiFillErrorStatus } from "../lib/aiFill.js";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Ongeldige JSON in request body." }, { status: 400 });
  }

  try {
    const result = await runAiFill(body);
    return Response.json(result);
  } catch (error) {
    return Response.json(
      { error: error.message || "OpenAI request mislukt" },
      { status: aiFillErrorStatus(error) }
    );
  }
}
