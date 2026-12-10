import { fetchOpenAI } from "./costs.ts";
import type { Meter } from "./costs.ts";
import { createHash } from "node:crypto";
import { imageSize } from "./dimensions.ts";
import { readFile, writeFile, mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import ffmpeg from "ffmpeg-static";
import { requireRule } from "./domain.ts";
import type { Job } from "./domain.ts";
import { drawingPrompt } from "./prompts.ts";
import { relationshipScene } from "../../src/lib/relationshipScenes.ts";
export const ANALYSIS_VERSION = "gpt-5.4-motion-v2";
export const motionInstruction = `Four ordered photos 01 to 04 from one session. Track people with fixed IDs by hair/clothes, even if positions change. Record observations for all four frames; separate observed poses from inferred transitions. Distinguish screen and anatomical left/right. Never guess hidden hands, fingers, contact points or uncertain identity matches. Distinguish individual finger/two-hand hearts from shared hearts, and describe V signs and their positions. Plan 2-3 major changes in FIVE seconds with final key pose held about one second. Keep the selected anchor image's lanes, explicitly omit position swaps. Do not invent waves or shared hearts. Compare all four images for facial sharpness, focus, motion blur, complete visible people, eyes, lighting and stable composition. Select the best frame using anchor_index (zero-based 0 to 3). The video model receives ONLY that selected image, never refer to unseen photos in motion_prompt_en. Write a self-contained English motion prompt with subjects described by selected-anchor clothing and positions. Other fields may be Korean. Arrays contain descriptive strings, observed_frames has four entries 01 through 04. Record uncertainties and omitted poses. Do not infer sensitive attributes or identities, and do not give success probabilities.`;
export function relationshipInstruction(sceneId: string, count: number, role: number) {
  const scene = relationshipScene(sceneId);
  requireRule(scene && count >= scene.min && count <= scene.max, "상황을 확인해주세요.");
  const composition = scene.id === "a03"
    ? "Keep exact appearance, clothing, background, count and left-to-right identities. Allow the inward torso turns, arm movements and small lean needed for the mutual embrace; fixed composition does not mean frozen bodies. Never swap sides. Prefer an anchor with clear faces and enough visible upper-body space for the hug."
    : scene.id === "d01" || scene.id === "d05" || scene.id === "d06"
    ? "Keep exact appearance, clothing, background, left-to-right order and front/back placement. Allow natural head, shoulder and visible arm movement within each person's space. Count and describe EVERY actual visible person in the selected anchor, including all back-row and edge people; the four-or-more category does not mean exactly four. A seven-person photo must keep all seven people participating. Name a feasible reaction for each positional ID in motion_prompt_en. Prefer an anchor with clear faces and enough room for these motions."
    : "Keep exact appearance, clothing, background, positions and count.";
  const timing = scene.id === "a03"
    ? "Start from the original pose, release raised photo gestures and turn to meet each other's eyes (0–1s); move into the mutual embrace (1–2s); each person gently pats the other's upper back twice while holding the hug (2–4s); remain embraced with warm expressions and a relaxed shared glance where natural (4–5s)."
    : scene.id === "d01"
    ? "Begin from the anchor, release photo gestures and turn attention to companions immediately (0–0.8s); exchange short conversational looks and brief speech-like mouth movements with nearby people (0.8–2.2s); everyone begins laughing together at about 2.2s, continuing to glance between companions (2.2–4s); finish still laughing warmly with the group (4–5s). No camera-facing monologue at the beginning or end."
    : scene.id === "d05"
    ? "Begin from the anchor and release photo gestures into a watching pose (0–0.8s); all focus on the same imagined match with restrained anticipation (0.8–2s); at exactly the same goal beat around 2s, everyone bursts into a joyful cheer and makes one compact upward celebration (2–3.5s); sustain the celebration and broad smiles without repetitive waving (3.5–5s). Do not stagger the goal reaction or spend the opening seconds smiling and posing."
    : scene.id === "d06"
    ? "Use one continuous FIVE-second scene with overlapping individual reactions, not synchronized phases. The performer begins the pout and compact head-scratching early, around 0.3–0.7s, then keeps the funny face readable. A first companion notices around 0.7–1.1s and immediately laughs; a second notices and immediately laughs around 1.2–1.7s; later companions notice and immediately laugh at their own different moments through about 3.5s. These are loose timing windows, not a mechanical left-to-right wave. For the ACTUAL number of people, give every companion a distinct plausible noticing time and an immediate laughter onset in motion_plan and motion_prompt_en; spread extra people across the overlapping windows instead of making a back-row group react in unison. Earlier laughter continues while later people notice. Each person uses one small, individually assigned reaction, not several gestures in rapid succession. After the last companion is laughing, around 3.8–5s, the performer sees the successful reaction, relaxes into a pleased grin, lowers the hand and joins the laughter LAST. Do not hold everyone silently watching until a common laugh cue or finish in a camera pose."
    : "Start from original pose (0–1s), enact one clear action and reciprocal reaction (1–4s), hold the resulting expression (4–5s).";
  const contact = scene.id === "a03"
    ? "Keep contact light, voluntary and age-appropriate. The embrace is a newly planned action and need not already appear in the photos. Original V signs or forward-facing poses are not reasons to omit it. Only if the actual count or physical framing makes a mutual embrace impossible, adapt to a harmless shared glance and smile, without inventing people or limbs, and explain the specific limitation."
    : scene.id === "d06"
    ? "Keep the randomly assigned performer; adapt the arm path to that person's visible space rather than replacing them with the most central or convenient person. Use one compact bent-elbow movement and small crown-scratching motions, not both arms flailing overhead. If that person's framing makes the arm motion impossible, retain their puffed-cheek imitation and omit only the impossible arm motion, explaining the limitation. Among the laughing companions, assign the mouth-cover gesture only to someone with a visible hand: loosely cover the mouth briefly, leave the eyes readable and lower the hand naturally. Assign the single playful tap only between reachable neighbors with a clear visible upper arm or shoulder; it is a light, friendly open-hand touch during laughter, never a forceful strike, face slap, repeated hitting, recoil or body displacement. Use a small head tilt, not an extreme backward bend or hidden face. If a particular gesture is physically impossible, replace it for that companion with a different small facial or shoulder reaction while preserving their individual timing. Never invent hidden hands, pass limbs through bodies or cover another person's face. Never replace this scene with cheering or an animal transformation."
    : scene.id === "d01" || scene.id === "d05"
    ? "No physical contact is required. In a crowded composition, use smaller head, expression and shoulder movements while preserving the selected scene and its shared laughter or goal timing. Keep hidden hands hidden, avoid covering faces, and do not freeze or omit anyone because hand gestures are impossible. Explain any physical adaptations without inventing people or limbs."
    : "Keep contact light, voluntary and age-appropriate; if framing or actual count makes the selected action impossible, adapt to a harmless shared glance and smile, without inventing people or limbs.";
  const gaze = scene.id === "d06"
    ? "Each companion discovers the performer at their own moment using eye movement first and a modest head turn, then laughs immediately. Some are prompted to look by a neighbor already laughing. Once laughing they can glance at that neighbor and back toward the performer; do not force an uninterrupted group stare or turn faces fully away from the camera. The performer keeps the imitation while checking reactions, then joins the laughter only after the friends are laughing."
    : "Mutual eye contact is preferred unless the selected scene explicitly calls for looking forward.";
  const assignment = scene.id === "d06"
    ? `After choosing the clearest complete anchor, count ALL actual visible people and assign P1 through PN by face-center screen-left to screen-right; break ties by front row before back row. Use this precomputed random draw for that ACTUAL count, not the four-or-more menu value: ${Array.from({ length: scene.max }, (_, i) => `${i + 1} people -> P${Math.floor(((role >>> 0) / 0x100000000) * (i + 1)) + 1}`).join("; ")}. Keep exactly that selected person as performer; name their positional ID and clothing explicitly in the final video prompt. Do not choose the anchor to favor a particular performer. The draw is already done: do not redraw or choose a more convenient person.`
    : `For three-person role assignment, choose the person at zero-based left-to-right index ${role % count} as the distinct third person when the scene requires one. For other scenes choose reachable actors based on visible space.`;
  return `Create a fictional, wholesome interpersonal scene, not a reconstruction of actual events. Four ordered photos 01 to 04 are provided only to observe appearance and composition. Compare all four images for facial sharpness, focus, blur, lighting, complete visible people and usable composition. Select the best frame using anchor_index (zero-based 0 to 3). The selected image is the only frame the video model receives. Expected visible people: ${count === 4 ? 'four or more' : count}, based on user selection; verify visually, never add or remove people to match that count. Use screen-left to screen-right positional IDs and clothing, never infer gender, age, identity, romantic relationship or real emotions. ${composition} The selected action is: ${scene.action} ${assignment} ${timing} Follow the selected action faithfully. ${gaze} Do not default to V signs or generic laughter when another action is specified. Never create sexual, coercive, violent, humiliating or dangerous interactions. ${contact} No cuts, no camera movement, no audio, no text. Write one self-contained English motion_prompt_en without references to unseen frames, and describe any adaptations in summary_ko and uncertainties. observed_frames must contain four entries. Other fields follow the JSON schema; arrays contain strings.`;
}
export const sha = (value: string | Buffer) =>
  createHash("sha256").update(value).digest("hex");
export function validateImages(value: unknown): asserts value is string[] {
  requireRule(
    Array.isArray(value) && value.length === 4,
    "편집한 네 사진이 필요해요.",
  );
  for (const image of value) {
    requireRule(
      typeof image === "string" &&
        image.length < 850000 &&
        /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(image),
      "사진 파일을 확인해주세요.",
    );
    const bytes = Buffer.from(image.split(",")[1], "base64");
    requireRule(
      image.startsWith("data:image/png")
        ? bytes
            .subarray(0, 8)
            .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
        : bytes[0] === 255 && bytes[1] === 216,
      "사진 형식을 확인해주세요.",
    );
    const size = imageSize(bytes);
    requireRule(
      size.width <= 640 &&
        size.height <= 480 &&
        size.width >= 64 &&
        size.height >= 64,
      "사진은 640×480 이하로 준비해주세요.",
    );
  }
}
export function videoPayload(
  style: Job["style"],
  images: string[],
  motion?: string,
) {
  const refs = images.map((i) => ({
    type: "base64",
    media_type: i.slice(5, i.indexOf(";")),
    data: i.split(",")[1],
  }));
  const common = {
    model: "heygen-video-1",
    duration: 5,
    resolution: "480p",
    prompt_enhancement: "disabled",
  };
  if (style === "drawing")
    return {
      ...common,
      mode: "reference_to_video",
      aspect_ratio: "4:3",
      reference_images: refs,
      prompt: drawingPrompt,
    };
  requireRule(
    motion &&
      motion.length < 12000 &&
      !/(?:picture|photo|image)\s*0?[234]/i.test(motion),
    "동작 설명을 다시 확인해야 해요.",
    502,
  );
  return {
    ...common,
    mode: "image_to_video",
    image: refs[0],
    prompt:
      "One continuous FIVE-second photorealistic shot, locked camera. Preserve the exact faces, hair, clothing, background, person count and first-image left-to-right identities. Natural skin texture, no beautification, cuts, new people, captions, logos, watermark, dialogue or music. Silent. Only the described motions.\n\n" +
      motion,
  };
}
export type Analysis = {
  anchor_index?: number;
  motion_prompt_en: string;
  characters: string[];
  observed_frames: string[];
  uncertainties: string[];
  motion_plan: string[];
  omitted_poses: string[];
  summary_ko: string;
};
export interface VideoProvider {
  kind: "mock" | "heygen";
  analyze(
    images: string[], sceneId?: string, personCount?: number, performerSeed?: number,
  ): Promise<{ analysis: Analysis; model: string; usage: unknown }>;
  submit(job: Job, images: string[], motion?: string): Promise<string>;
  status(id: string): Promise<{ status: string; url?: string }>;
  mockFile?(): Promise<Buffer>;
}
export function heygenProvider(openai: string, heygen: string, record?: Meter): VideoProvider {
  async function api(url: string, body?: unknown, id?: string) {
    const r = await fetch(url, {
      method: body ? "POST" : "GET",
      headers: {
        "x-api-key": heygen,
        "Content-Type": "application/json",
        ...(id ? { "Idempotency-Key": id } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(25000),
    });
    requireRule(r.ok, "영상 공급자 응답을 다시 확인할게요.", 502);
    const data = JSON.parse(await r.text());
    return data.data || data;
  }
  return {
    kind: "heygen",
    async analyze(images, sceneId, personCount, performerSeed) {
      const fields = [
        "anchor_index",
        "characters",
        "observed_frames",
        "uncertainties",
        "motion_plan",
        "omitted_poses",
        "motion_prompt_en",
        "summary_ko",
      ];
      const properties = Object.fromEntries(
        fields.map((k) => [
          k,
          k === "anchor_index" ? {type:"integer",enum:[0,1,2,3]} : ["motion_prompt_en", "summary_ko"].includes(k)
            ? { type: "string" }
            : { type: "array", items: { type: "string" } },
        ]),
      );
      const r = await fetchOpenAI(record,"motion","https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + openai,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-5.4",
          store: false,
          max_output_tokens: 3200,
          reasoning: { effort: "low" },
          input: [
            {
              role: "user",
              content: [
                { type: "input_text", text: sceneId ? relationshipInstruction(sceneId, personCount || 0, sceneId === "d06" && performerSeed !== undefined ? performerSeed : parseInt(sha(images[0]).slice(0, 8), 16)) : motionInstruction },
                ...images.map((image_url) => ({
                  type: "input_image",
                  image_url,
                  detail: "high",
                })),
              ],
            },
          ],
          text: {
            format: {
              type: "json_schema",
              name: "motion_analysis",
              strict: true,
              schema: {
                type: "object",
                properties,
                required: fields,
                additionalProperties: false,
              },
            },
          },
        }),
        signal: AbortSignal.timeout(45000),
      });
      requireRule(r.ok, "동작 분석 응답 확인이 필요해요.", 502);
      const d = JSON.parse(await r.text());
      requireRule(
        d.status === "completed",
        "동작 분석이 완료되지 않았어요.",
        502,
      );
      const text =
        d.output_text ||
        d.output
          ?.flatMap(
            (x: { content?: { type: string; text?: string }[] }) =>
              x.content || [],
          )
          .find((x: { type: string }) => x.type === "output_text")?.text;
      const analysis = JSON.parse(text) as Analysis;
      requireRule(
        analysis.observed_frames?.length === 4 &&
          Number.isInteger(analysis.anchor_index) && analysis.anchor_index! >= 0 && analysis.anchor_index! <= 3 &&
          typeof analysis.motion_prompt_en === "string",
        "동작 분석 형식을 확인해야 해요.",
        502,
      );
      videoPayload("memory", images, analysis.motion_prompt_en);
      return { analysis, model: d.model, usage: d.usage };
    },
    async submit(job, images, motion) {
      const d = await api(
        "https://api.heygen.com/v3/models/videos",
        videoPayload(job.style, images, motion),
        "launch-" + job.id,
      );
      requireRule(
        typeof d.video_id === "string",
        "제작 접수 확인이 필요해요.",
        502,
      );
      return d.video_id;
    },
    async status(id) {
      const d = await api(
        "https://api.heygen.com/v3/models/videos/" + encodeURIComponent(id),
      );
      return { status: d.status, url: d.video_url };
    },
  };
}
let mockBytes: Promise<Buffer> | undefined;
export function mockVideoProvider(): VideoProvider {
  return {
    kind: "mock",
    async analyze() {
      return {
        analysis: {
          anchor_index: 0,
          characters: ["모의 인물"],
          observed_frames: ["01", "02", "03", "04"],
          uncertainties: ["모의 분석"],
          motion_plan: ["모의 연결"],
          omitted_poses: [],
          motion_prompt_en:
            "Keep the first-image people in place, gently move between the observed poses and end in individual hearts.",
          summary_ko: "모의 분석",
        },
        model: "mock",
        usage: null,
      };
    },
    async submit(j) {
      return "mock-" + j.id;
    },
    async status() {
      return { status: "completed" };
    },
    mockFile() {
      if (!mockBytes)
        mockBytes = (async () => {
          requireRule(ffmpeg, "모의 영상 준비 중이에요.");
          const dir = await mkdtemp(join(tmpdir(), "nz-mock-"));
          try {
            const out = join(dir, "mock.mp4");
            await promisify(execFile)(
              ffmpeg,
              [
                "-nostdin",
                "-v",
                "error",
                "-f",
                "lavfi",
                "-i",
                "testsrc2=size=640x480:rate=24",
                "-t",
                "5",
                "-c:v",
                "libx264",
                "-pix_fmt",
                "yuv420p",
                "-an",
                out,
              ],
              { timeout: 20000 },
            );
            const bytes = await readFile(out);
            await writeFile(join(dir, "checked.bin"), bytes);
            return bytes;
          } finally {
            await rm(dir, { recursive: true, force: true });
          }
        })();
      return mockBytes;
    },
  };
}
