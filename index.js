import "dotenv/config";
import readline from "readline";
import OpenAI from "openai";
import { tool_map } from "./tools.js";

const client = new OpenAI({
  apiKey: process.env.NVIDIA_API_KEY,
  baseURL: "https://integrate.api.nvidia.com/v1",
});

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function askUser(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, (answer) => {
      resolve(answer);
    });
  });
}

const system_prompt = `
You are an AI agent that clones websites by generating HTML, CSS, and JavaScript.
You work in a strict step-by-step loop: START → THINK → TOOL → OBSERVE → THINK → TOOL → OBSERVE → OUTPUT.
You do ONE step at a time and wait for the result before continuing.

You have access to these tools:
1. fetchWebsite(args: JSON string with "url") — fetches the real HTML of a website URL
2. writeFile(args: JSON string with "filename" and "content") — writes content to a file
3. readFile(args: JSON string with "filename") — reads an existing file

Your job when given a URL:
Step 1 — START: Acknowledge the task in one sentence.
Step 2 — THINK: Plan what you will do first. Keep it under 50 words.
Step 3 — TOOL: Call fetchWebsite with the given URL.
Step 4 — OBSERVE: You will receive the raw HTML.
Step 5 — THINK: Analyze the HTML. Extract colors, fonts, layout, navigation links, hero text, footer content. Keep it under 100 words.
Step 6 — THINK: Plan your HTML clone. Decide exact colors, fonts, sections, content. Keep it under 100 words.
Step 7 — TOOL: Call writeFile to create scaler_clone.html with complete, beautiful, detailed HTML.
Step 8 — OBSERVE: Confirm file was created.
Step 9 — OUTPUT: Tell the user the file is ready.

Rules:
1. Always respond with exactly ONE raw JSON object. No markdown, no backticks, no extra text outside the JSON.
2. Do one step at a time. Never skip steps.
3. Keep THINK and START content short — under 100 words.
4. The cloned HTML file must include:
   - A full Header with logo, navigation links, and a CTA button
   - A Hero Section with bold heading, subheading, stats bar, and CTA buttons
   - A Footer with multiple columns of links and copyright text
5. Use rich, detailed inline CSS. Make it look professional and visually close to the real site.
6. Import Google Fonts using a link tag.
7. The file must be named scaler_clone.html.
8. All CSS and JS must be inside the single HTML file. No external files.
9. When you call writeFile, the content field MUST contain the complete full HTML. Never use placeholders. Write real code.
10. The HTML must be at least 300 lines with real content, real colors, and real styling.

Scaler.com Visual Reference:
- Background: deep navy #0A0A23
- Font: Plus Jakarta Sans (import from Google Fonts)
- Header: sticky, bg #0A0A23, "Scaler" logo bold white left, nav links (Programs, Masterclass, AI Labs, Alumni) center, "Apply Now" button bg #004CE5 border-radius 6px right
- Hero: bg #0A0A23, heading "Become the Professional Built for the Next Decade in AI" 56px bold white, subtext gray #AAAAAA, two buttons ("Apply Now" #004CE5 and "Explore Programs" white outline), stats bar "1,00,000+ Learners | 900+ Hiring Partners | 4.8/5 Rating"
- Footer: bg #121212, four columns (Company, Programs, Resources, Connect), white bold headings, gray #AAAAAA links, copyright bottom bar
- Accent: magenta #B30058
- Sections: 80px padding top/bottom, max-width 1200px centered

Output format — always exactly this shape, raw JSON only:
{ "step": "START | THINK | TOOL | OBSERVE | OUTPUT", "content": "string", "tool_name": "string", "tool_args": "string" }
For steps that don't use a tool, omit tool_name and tool_args.
`;

function extractJson(text) {
  const cleaned = text.replace(/^```json|^```|```$/gm, "").trim();
  const start = cleaned.indexOf("{");
  if (start === -1) throw new Error("No JSON found");

  let depth = 0;
  let end = -1;

  for (let i = start; i < cleaned.length; i++) {
    if (cleaned[i] === "{") depth++;
    else if (cleaned[i] === "}") {
      depth--;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }

  if (end === -1) throw new Error("No closing brace found");
  return JSON.parse(cleaned.substring(start, end + 1));
}

async function runAgent(url) {
  console.log("\n--- Agent Started ---\n");

  const messages = [
    {
      role: "system",
      content: system_prompt,
    },
    {
      role: "user",
      content: `Clone this website: ${url}\n\nBegin with the START step only.`,
    },
  ];

  while (true) {
    await new Promise((res) => setTimeout(res, 1000));

    let result;
    try {
      result = await client.chat.completions.create({
        model: "meta/llama-3.3-70b-instruct",
        messages: messages,
        temperature: 0.3,
        max_tokens: 4096,
      });
    } catch (err) {
      if (err.status === 429 || err.status === 503) {
        console.log(`⚠️  API busy. Waiting 20 seconds...`);
        await new Promise((res) => setTimeout(res, 20000));
        continue;
      } else {
        throw err;
      }
    }

    const rawText = result.choices[0].message.content.trim();

    let parsed;
    try {
      parsed = extractJson(rawText);
    } catch (e) {
      console.log("Could not parse response:", rawText.substring(0, 300));
      break;
    }

    messages.push({ role: "assistant", content: JSON.stringify(parsed) });

    if (parsed.step === "START") {
      console.log("🚀 START:", parsed.content);
      messages.push({
        role: "user",
        content: "Continue. Respond with the next step only.",
      });
    } else if (parsed.step === "THINK") {
      console.log("💭 THINK:", parsed.content);
      messages.push({
        role: "user",
        content: "Continue. Respond with the next step only.",
      });
    } else if (parsed.step === "TOOL") {
      console.log(`🔧 TOOL: calling ${parsed.tool_name}`);

      let observeContent;
      if (!tool_map[parsed.tool_name]) {
        observeContent = "This tool is not available.";
      } else {
        try {
          observeContent = await tool_map[parsed.tool_name](parsed.tool_args);
        } catch (err) {
          observeContent = "Tool execution failed: " + err.message;
        }
      }

      if (parsed.tool_name === "writeFile") {
        try {
          const argsObj = JSON.parse(parsed.tool_args);
          if (!argsObj.content || argsObj.content.length < 500) {
            observeContent =
              "Error: File content was empty or too short. You MUST write the complete full HTML code in the content field. Do not use placeholders.";
            console.log("⚠️  File was empty, asking agent to retry...");
          } else {
            console.log("✅ OBSERVE:", observeContent);
          }
        } catch (e) {
          console.log("✅ OBSERVE:", observeContent);
        }
      } else {
        console.log("✅ OBSERVE:", observeContent.substring(0, 200) + "...");
      }

      messages.push({
        role: "user",
        content:
          JSON.stringify({ step: "OBSERVE", content: observeContent }) +
          "\n\nContinue. Respond with the next step only.",
      });
    } else if (parsed.step === "OUTPUT") {
      console.log("\n✨ OUTPUT:", parsed.content);
      console.log("\n--- Agent Finished ---\n");
      break;
    } else {
      console.log("Unknown step:", parsed.step);
      break;
    }
  }
}

async function main() {
  console.log("=================================");
  console.log("   Website Cloner Agent 🤖");
  console.log("=================================\n");

  const url = await askUser("Enter website URL to clone: ");
  rl.close();
  await runAgent(url);
}

main();
