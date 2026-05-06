import fs from "fs";
import path from "path";
import axios from "axios";

export async function writeFile(args) {
  const { filename, content } = JSON.parse(args);
  const outputPath = path.resolve(filename);
  fs.writeFileSync(outputPath, content, "utf-8");
  return `File "${filename}" has been created successfully.`;
}

export async function readFile(args) {
  const { filename } = JSON.parse(args);
  const outputPath = path.resolve(filename);
  if (!fs.existsSync(outputPath)) {
    return `File "${filename}" does not exist.`;
  }
  return fs.readFileSync(outputPath, "utf-8");
}

export async function fetchWebsite(args) {
  const { url } = JSON.parse(args);
  try {
    const response = await axios.get(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (HTML, KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.5",
      },
      timeout: 15000,
    });

    let html = response.data;

    // Extract useful parts — head (for colors/fonts) and body (for structure)
    const headMatch = html.match(/<head[\s\S]*?<\/head>/i);
    const bodyMatch = html.match(/<body[\s\S]*?<\/body>/i);

    let extracted = "";
    if (headMatch) extracted += headMatch[0].substring(0, 5000);
    if (bodyMatch) extracted += bodyMatch[0].substring(0, 10000);

    if (!extracted) {
      extracted = html.substring(0, 15000);
    }

    return extracted + "\n<!-- Content trimmed for length -->";
  } catch (err) {
    return `Failed to fetch website: ${err.message}`;
  }
}

export const tool_map = {
  writeFile,
  readFile,
  fetchWebsite,
};
