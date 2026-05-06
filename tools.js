import fs from "fs";
import path from "path";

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
  const content = fs.readFileSync(outputPath, "utf-8");
  return content;
}

export const tool_map = {
  writeFile: writeFile,
  readFile: readFile,
};