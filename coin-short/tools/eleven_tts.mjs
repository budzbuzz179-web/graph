// ElevenLabs narration. The key is read from .env by Node itself (never put it in code):
//   node --env-file=.env tools/eleven_tts.mjs voices                       -> list the premade voices (id: name)
//   node --env-file=.env tools/eleven_tts.mjs say <voiceName|id> <script.txt> <out.mp3> [model=eleven_v3] [speed=1.2]
// speed (0.7-1.2) works on v2/v3 models, not eleven_v4.
import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import { createWriteStream, readFileSync, existsSync } from "fs";
import { Readable } from "stream";
import { finished } from "stream/promises";

if (!process.env.ELEVENLABS_API_KEY) throw new Error("ELEVENLABS_API_KEY missing: run with node --env-file=.env");
const client = new ElevenLabsClient();
const [cmd, ...a] = process.argv.slice(2);

const premade = async () => (await client.voices.getAll()).voices.filter((v) => v.category === "premade");

if (cmd === "voices") {
  for (const v of await premade()) console.log(`${v.voiceId}: ${v.name}`);
} else if (cmd === "say") {
  const [who, script, out, model = "eleven_v3", speed = "1.2"] = a;
  if (existsSync(out)) throw new Error(`${out} exists: pick a new name`);
  const vs = await premade();
  const v = vs.find((x) => x.voiceId === who) ?? vs.find((x) => (x.name ?? "").toLowerCase().startsWith(who.toLowerCase()));
  if (!v) throw new Error(`voice ${who} not found among premade voices`);
  const text = readFileSync(script, "utf8").trim();
  const settings = model === "eleven_v4" ? { stability: 0.4, similarityBoost: 0.8 } : { stability: 0.4, similarityBoost: 0.8, style: 0.35, speed: Number(speed), useSpeakerBoost: true };
  const audio = await client.textToSpeech.convert(v.voiceId, { text, modelId: model, outputFormat: "mp3_44100_128", voiceSettings: settings });
  await finished(Readable.fromWeb(audio).pipe(createWriteStream(out)));
  console.log(`wrote ${out} with ${v.name} (${model}, speed ${model === "eleven_v4" ? "n/a" : speed})`);
} else {
  console.log("usage: voices | say <voice> <script.txt> <out.mp3> [model] [speed]");
}
