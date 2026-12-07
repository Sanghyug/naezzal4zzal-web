import { meter, fetchOpenAI } from "../server/launch/costs.ts";
/// <reference types="node" />
import { validateCells } from "../src/lib/photoGeometry.js";
import { aiAccessRestricted, requirePreviewAiAccount } from "../server/launch/preview.ts";
import { runtime } from "../server/launch/runtime.ts";
import { dayKst, dailyAiCost, rate, requireRule, RuleError } from "../server/launch/domain.ts";
import { createHmac } from "node:crypto";
import { imageSize } from "../server/launch/dimensions.ts";
type Request = { method?: string; body?: { image?: unknown }; headers: Record<string, string | string[] | undefined> };
type Response = { setHeader: (key: string, value: string) => void; status: (code: number) => Response; json: (body: unknown) => unknown; end: () => unknown };
export default async function handler(req: Request, res: Response) {
  res.setHeader("Cache-Control", "no-store");
  const origin = req.headers.origin;
  const allowed = (process.env.ALLOWED_ORIGINS || "https://naezzal4zzal-web.vercel.app,capacitor://localhost,https://localhost").split(",").map(v => v.trim());
  if (process.env.LAUNCH_OFFICIAL_DOMAIN) allowed.push("https://" + process.env.LAUNCH_OFFICIAL_DOMAIN);
  if (process.env.VERCEL_URL) allowed.push("https://" + process.env.VERCEL_URL);
  if (typeof origin === "string" && !allowed.includes(origin)) return res.status(403).json({ error: "Origin not allowed" });
  if (typeof origin === "string") { res.setHeader("Access-Control-Allow-Origin", origin); res.setHeader("Vary", "Origin"); }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (process.env.LAUNCH_PREVIEW_SAFE === "1" && process.env.ENABLE_LIVE_EXTRACTION !== "1") return res.status(503).json({ error: "출시 미리보기에서는 실제 AI 분석을 호출하지 않아요." });
  const image = req.body?.image;
  if (typeof image !== "string" || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(image)) return res.status(400).json({ error: "A base64 image is required" });
  if (image.length > 4_000_000) return res.status(413).json({ error: "Image too large" });
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return res.status(503).json({ error: "AI is not configured" });
  const preview = process.env.VERCEL_ENV === "preview";
  if (preview && process.env.LAUNCH_ENABLED !== "1") return res.status(503).json({ error: "AI 분석을 준비하고 있어요." });
  if (process.env.LAUNCH_ENABLED === "1") {
    try {
      const r = await runtime();
      if (r.demo || process.env.ENABLE_LIVE_EXTRACTION !== "1") return res.status(503).json({error:"테스트 환경에서는 실제 AI 분석을 호출하지 않아요."});
      const publicGifExtraction = process.env.VERCEL_ENV === "production" &&
        process.env.LAUNCH_OFFICIAL_DOMAIN === "4zzal.com";
      if (aiAccessRestricted() && !publicGifExtraction) {
        const auth = req.headers.authorization;
        const identity = typeof auth === "string" && auth.startsWith("Bearer ")
          ? await r.auth(auth.slice(7)) : undefined;
        requirePreviewAiAccount(identity?.id);
      }
      const size = imageSize(Buffer.from(image.split(",")[1],"base64"));
      requireRule(size.width <= 1000 && size.height <= 1000,"분석 사진 크기를 확인해주세요.");
      await r.service.store.tx(s => {
        const now = Date.now(), day = dayKst(now), ip = String(req.headers["x-vercel-forwarded-for"] || req.headers["x-real-ip"] || "unknown");
        rate(s,"extract-rate:"+createHmac("sha256",r.cookieSecret).update(ip).digest("hex"),10,60000,now);
        const used = dailyAiCost(s,day);
        requireRule(used+s.config.extractionReserveUsd<=s.config.dailyUsd,"오늘 AI 분석 한도에 도달했어요.",429);
        rate(s,"extract-cost:"+day,preview ? 2 : 500,2*86400000,now);
      });
    } catch (error) {
      if (error instanceof RuleError) return res.status(error.status).json({ error: error.message });
      return res.status(503).json({error:"AI 분석 한도 또는 연결을 확인해주세요."});
    }
  }
  const rect = { type: "object", properties: { x: { type: "number" }, y: { type: "number" }, width: { type: "number" }, height: { type: "number" } }, required: ["x", "y", "width", "height"], additionalProperties: false };
  const point = { type: "object", properties: { x: { type: "number" }, y: { type: "number" } }, required: ["x", "y"], additionalProperties: false };
  try {
    const response = await fetchOpenAI(process.env.LAUNCH_ENABLED === "1" ? meter((await runtime()).service.store) : undefined,"extraction","https://api.openai.com/v1/responses", {
      method: "POST", signal: AbortSignal.timeout(22000),
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + apiKey },
      body: JSON.stringify({
        model: process.env.LAUNCH_ENABLED === "1" ? "gpt-5.4" : process.env.OPENAI_VISION_MODEL || "gpt-5.4", store: false, max_output_tokens: 3200,
        input: [{ role: "user", content: [
          { type: "input_text", text: "The input is an EXACTLY SQUARE image with a 0 to 1000 coordinate scale on BOTH axes. A faint numbered grid is a coordinate guide, not part of the photo. The original image may be a phone screenshot: ignore phone status bars, buttons, table and other surroundings. Locate the FOUR actual photo panels INSIDE the photographed Korean/Japanese photo-booth paper. Return a tight bounding rectangle around EACH photo, excluding paper margins, decorative frames, captions, logos, QR codes and gaps. Do not identify people or infer personal attributes. Coordinates use a 1000 by 1000 grid relative to the ENTIRE input image: x,y is top left; width,height are sizes. Support one vertical column of four or a two-by-two grid. Order top-to-bottom for a column and row-major for a grid. Do NOT divide the paper into equal quarters: inspect each panel's visible edges independently. If four panels cannot be found reliably, return layout unknown and cells []. Return axis-aligned rectangles. If the print is tilted or photographed at an angle, also return the true inner corners of each photo in matching order as an array of four point arrays. Each array goes top-left, top-right, bottom-right, bottom-left. Use corners [] if the photo panels are axis-aligned or the perspective corners cannot be located reliably. Carefully read the grid at the left, right, top and bottom edges of each actual panel. Include the entire photographic background above the heads; exclude the printed logo above panel 1. Never include part of the next photo panel in a rectangle. Check that the four rectangles have similar widths and reasonable similar heights. In particular inspect the bottom edge of panel 4: exclude the printed bottom border, dots and paper margin. Compare panel aspect ratios after accounting for perspective; if one is taller, recheck its edges, but never crop people just to force equal sizes. Do not invent coordinates from an example. Count visible people separately in each photo panel, ignoring decorative drawings. Return person_count as the common count if clear and consistent, 0 if uncertain, 4 for four or more. Do not infer gender or age." },
          { type: "input_image", image_url: image, detail: "high" },
        ] }],
        text: { format: { type: "json_schema", name: "photo_panels", strict: true, schema: {
          type: "object", properties: { person_count: {type:"integer",enum:[0,1,2,3,4]}, layout: { type: "string", enum: ["1x4", "2x2", "unknown"] }, cells: { type: "array", items: rect }, corners: { type: "array", items: { type: "array", items: point } } }, required: ["layout", "cells", "corners", "person_count"], additionalProperties: false,
        } } },
      }),
    });
    if (!response.ok) {
      const failure = await response.json().catch(() => null);
      console.warn("vision_api_failure", JSON.stringify({status: response.status, code: failure?.error?.code, type: failure?.error?.type}));
      return res.status(502).json({ error: "AI analysis unavailable", code: failure?.error?.code || "upstream_error" });
    }
    const data = await response.json();
    if (data.status && data.status !== "completed") return res.status(502).json({ error: "AI analysis incomplete" });
    const output = data.output_text || data.output?.flatMap((item: { content?: Array<{ type: string; text?: string }> }) => item.content || []).find((item: { type: string }) => item.type === "output_text")?.text;
    if (typeof output !== "string") return res.status(502).json({ error: "AI result unavailable" });
    const parsed = JSON.parse(output);
    const cells = validateCells(parsed.cells, 1000, 1000);
    if (process.env.VISION_DIAGNOSTICS === "1") console.info("vision_geometry", JSON.stringify({model: data.model, layout: parsed.layout, cells: parsed.cells}));
    const valid = cells.length === 4 && ["1x4", "2x2"].includes(parsed.layout);
    return res.status(200).json({ personCount: valid && [1,2,3,4].includes(parsed.person_count) ? parsed.person_count : 0, layout: valid ? parsed.layout : "unknown", cells: valid ? cells : [], corners: valid && Array.isArray(parsed.corners) ? parsed.corners : [], model: data.model, reason: valid ? "detected" : parsed.layout === "unknown" ? "not_found" : "invalid_geometry" });
  } catch { return res.status(502).json({ error: "AI analysis failed" }); }
}
