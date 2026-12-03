import { exec } from ".";

/**
 * Run a command, passing the provided input to it on stdin.
 */
export async function execWithInput(
  command: string,
  input: string,
): Promise<{ stdout: string; stderr: string }> {
  const process = exec(command);
  if (!process.child.stdin) {
    throw new Error(`couldn't write to stdin of command: ${command}`);
  }
  process.child.stdin.end(input);
  return process;
}
