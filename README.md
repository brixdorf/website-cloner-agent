# Website Cloner Agent 🤖

An AI-powered CLI tool that takes a website URL as input, scrapes its HTML, analyzes its design, and generates a working clone as a single HTML file — all autonomously through a reasoning loop.

---

## What It Does

You type a URL in the terminal. The agent does the rest:

1. Fetches the real HTML of the target website
2. Analyzes the structure, colors, fonts, and layout
3. Reasons through the task step by step
4. Writes a complete, styled HTML clone to disk
5. Opens ready to view in any browser

---

## Agent Loop

The agent follows the ReAct pattern — Reasoning + Acting — in a strict loop:

```
START → THINK → TOOL → OBSERVE → THINK → TOOL → OBSERVE → OUTPUT
```

Each step is a JSON object. The agent does one step at a time, waits for the result, then decides what to do next. It never completes everything in a single shot.

---

## Tools

| Tool           | What It Does                             |
| -------------- | ---------------------------------------- |
| `fetchWebsite` | Visits a URL and downloads its real HTML |
| `writeFile`    | Creates the output HTML file on disk     |
| `readFile`     | Reads an existing file if needed         |

---

## Tech Stack

- **Runtime:** Node.js
- **AI Model:** LLaMA 3.3 70B via Nvidia NIM API
- **HTTP Requests:** Axios
- **CLI Input:** Node.js Readline

---

## Setup & Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/your-username/website-cloner-agent
   cd website-cloner-agent
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a `.env` file in the root folder:

   ```
   NVIDIA_API_KEY=your_nvidia_nim_api_key_here
   ```

4. Run the agent:

   ```bash
   node index.js
   ```

5. Enter a URL when prompted:
   ```
   Enter website URL to clone: https://scaler.com
   ```

---

## Output

The agent creates `scaler_clone.html` in the project root. Open it in any browser to view the result.

---

## Project Structure

```
website-cloner-agent/
├── index.js        ← Main agent loop and CLI
├── tools.js        ← Tool definitions (fetchWebsite, writeFile, readFile)
├── .env            ← API key (not committed)
├── .gitignore      ← Ignores .env and node_modules
└── README.md       ← This file
```

---

## Example Run

```
=================================
   Website Cloner Agent 🤖
=================================

Enter website URL to clone: https://scaler.com

--- Agent Started ---

🚀 START: Acknowledged. I will clone https://scaler.com.
💭 THINK: I will fetch the HTML to analyze structure and design.
🔧 TOOL: calling fetchWebsite
✅ OBSERVE: <!DOCTYPE html><html...
💭 THINK: Analyzing colors, fonts, layout from fetched HTML.
💭 THINK: Planning the clone with Header, Hero, and Footer.
🔧 TOOL: calling writeFile
✅ OBSERVE: File "scaler_clone.html" has been created successfully.
✨ OUTPUT: The Scaler clone is ready. Open scaler_clone.html in your browser.

--- Agent Finished ---
```
