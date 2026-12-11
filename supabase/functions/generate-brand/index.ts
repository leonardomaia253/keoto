const origin = Deno.env.get("APP_ORIGIN") ?? "*";
const corsHeaders = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return respond({ error: "Method not allowed." }, 405);

  const geminiKey = Deno.env.get("GEMINI_API_KEY");
  if (!geminiKey) return respond({ error: "GEMINI_API_KEY is not configured for this Supabase project." }, 503);
  try {
    // Supabase's Edge gateway validates the signed-in user's JWT (verify_jwt=true).
    if (!req.headers.get("Authorization")?.startsWith("Bearer ")) {
      return respond({ error: "Authentication required." }, 401);
    }
    const { niche } = await req.json();
    if (typeof niche !== "string" || niche.trim().length < 2 || niche.length > 160) {
      return respond({ error: "Informe um tema entre 2 e 160 caracteres." }, 422);
    }

    const model = Deno.env.get("GEMINI_MODEL") ?? "gemini-3.8-flash";
    const aiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": geminiKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: `Crie uma identidade para um canal do YouTube sobre: ${niche.trim()}. Retorne apenas JSON válido com channel_name (string), bio (string), about_section (string), logo_prompt (string em inglês), banner_prompt (string em inglês), target_keywords (array de strings).` }] }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    });
    const aiPayload = await aiResponse.json();
    if (!aiResponse.ok) throw new Error(aiPayload.error?.message || `Gemini API returned ${aiResponse.status}.`);
    const rawText = aiPayload.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text ?? "").join("");
    if (!rawText) throw new Error("Gemini returned an empty response.");
    const brand = JSON.parse(rawText);

    const openAiKey = Deno.env.get("OPENAI_API_KEY");
    if (openAiKey) {
      const [logo, banner] = await Promise.all([
        generateImage(openAiKey, brand.logo_prompt, "1024x1024"),
        generateImage(openAiKey, brand.banner_prompt, "1792x1024"),
      ]);
      brand.logo_url = logo;
      brand.banner_url = banner;
    } else {
      brand.logo_url = null;
      brand.banner_url = null;
    }
    return respond(brand, 200);
  } catch (error) {
    console.error("generate-brand failed", error);
    return respond({ error: error instanceof Error ? error.message : "Identity generation failed." }, 500);
  }
});

async function generateImage(apiKey: string, prompt: string, size: string): Promise<string | null> {
  const response = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST", headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "dall-e-3", prompt, size, quality: "standard", n: 1 }),
  });
  if (!response.ok) throw new Error(`OpenAI image API returned ${response.status}.`);
  const payload = await response.json();
  return payload.data?.[0]?.url ?? null;
}

function respond(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}
