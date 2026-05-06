import "dotenv/config";
import readline from "readline";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { tool_map } from "./tools.js";

const client = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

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
You are an AI agent that clones websites by generating HTML, CSS, and JavaScript code.
You work in a strict loop format: START, THINK, TOOL, OBSERVE, OUTPUT.
You will break down the task into smaller steps and do one step at a time.

You have access to these tools:
1. writeFile(args: JSON string with "filename" and "content") — creates a file with the given content
2. readFile(args: JSON string with "filename") — reads content of an existing file

Rules:
1. Always respond in valid JSON format only. No extra text outside the JSON.
2. Do one step at a time. Wait for OBSERVE before continuing.
3. Always do multiple THINK steps before using a TOOL.
4. The output HTML file must include a Header, Hero Section, and Footer that visually resembles the Scaler Academy website.
5. Use inline CSS and JS inside the single HTML file.
6. The final file must be named scaler_clone.html.

Output format:
{ "step": "START | THINK | TOOL | OBSERVE | OUTPUT", "content": "string", "tool_name": "string", "tool_args": "string" }

Example:
user: Clone the Scaler website
assistant: { "step": "START", "content": "User wants me to clone the Scaler Academy website." }
assistant: { "step": "THINK", "content": "I need to create an HTML file with a Header, Hero Section, and Footer that looks like Scaler." }
assistant: { "step": "THINK", "content": "I will write all the HTML, CSS, and JS in a single file named scaler_clone.html." }
assistant: { "step": "TOOL", "tool_name": "writeFile", "tool_args": "{\"filename\": \"scaler_clone.html\", \"content\": \"...full HTML here...\"}" }
developer: { "step": "OBSERVE", "content": "File scaler_clone.html has been created successfully." }
assistant: { "step": "OUTPUT", "content": "The Scaler Academy clone has been created as scaler_clone.html. Open it in your browser to view it." }
`;

async function runAgent(userMessage) {
  const messages = [
    {
      role: "user",
      parts: [{ text: system_prompt + "\n\nUser instruction: " + userMessage }],
    },
  ];

  const model = client.getGenerativeModel({ model: "gemini-2.5-flash-lite" });

  console.log("\n--- Agent Started ---\n");

  while (true) {
    const result = await model.generateContent({
      contents: messages,
    });

    const rawText = result.response.text().trim();

    let parsed;
    try {
      const cleaned = rawText.replace(/^```json|^```|```$/gm, "").trim();
      parsed = JSON.parse(cleaned);
    } catch (e) {
      console.log("Could not parse response:", rawText);
      break;
    }

    messages.push({
      role: "model",
      parts: [{ text: JSON.stringify(parsed) }],
    });

    if (parsed.step === "START") {
      console.log("🚀 START:", parsed.content);
    } else if (parsed.step === "THINK") {
      console.log("💭 THINK:", parsed.content);
    } else if (parsed.step === "TOOL") {
      console.log(`🔧 TOOL: calling ${parsed.tool_name}`);
      if (!tool_map[parsed.tool_name]) {
        const observe = { step: "OBSERVE", content: "This tool is not available." };
        messages.push({ role: "user", parts: [{ text: JSON.stringify(observe) }] });
      } else {
        const toolResult = await tool_map[parsed.tool_name](parsed.tool_args);
        console.log("✅ OBSERVE:", toolResult);
        const observe = { step: "OBSERVE", content: toolResult };
        messages.push({ role: "user", parts: [{ text: JSON.stringify(observe) }] });
      }
    } else if (parsed.step === "OUTPUT") {
      console.log("\n✨ OUTPUT:", parsed.content);
      console.log("\n--- Agent Finished ---\n");
      break;
    }
  }
}

async function main() {
  console.log("Welcome to the Website Cloner Agent!");
  console.log('Type your instruction (e.g. "Clone the Scaler Academy website")\n');

  const userInput = await askUser("You: ");
  rl.close();
  await runAgent(userInput);
}

main();