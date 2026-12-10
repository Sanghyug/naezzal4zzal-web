import test from "node:test";
import assert from "node:assert/strict";
import { heygenProvider } from "../server/launch/video.ts";

test("four-or-more analysis passes the job draw to the provider and can select every person in a seven-person photo", async (t) => {
  const prompts = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url, "https://api.openai.com/v1/responses");
    const request = JSON.parse(init.body);
    prompts.push(request.input[0].content[0].text);
    return new Response(JSON.stringify({
      status: "completed", model: "gpt-5.4", usage: {},
      output_text: JSON.stringify({ anchor_index: 0, motion_prompt_en: "Natural laughter.", observed_frames: ["01", "02", "03", "04"] }),
    }), { status: 200 });
  });
  const provider = heygenProvider("test-openai", "test-heygen");
  const images = Array(4).fill("data:image/png;base64,aA==");
  // The UI submits 4 for its four-or-more category, even when seven people are visible.
  for (let position = 1; position <= 7; position++) {
    const seed = Math.floor((position - 0.5) * 2 ** 32 / 7);
    await provider.analyze(images, "d06", 4, seed);
    const prompt = prompts.at(-1);
    assert.equal(Number(prompt.match(/7 people -> P(\d+)/)[1]), position);
    for (const [, count, actor] of prompt.matchAll(/(\d+) people -> P(\d+)/g)) {
      assert.ok(Number(actor) >= 1 && Number(actor) <= Number(count));
    }
  }
  await provider.analyze(images, "d06", 4, 0);
  assert.match(prompts.at(-1), /7 people -> P1;/);
  await provider.analyze(images, "d06", 4, 2 ** 32 - 1);
  assert.match(prompts.at(-1), /7 people -> P7;/);
  assert.equal(prompts.length, 9);
});
