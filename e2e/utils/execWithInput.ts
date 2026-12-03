import { exec } from ".";

/**
 * Run a command, passing the provided input to it on stdin.
 */
export async function execWithInput(
  command: string,
  input: string,
): Promise<{ stdout: string; stderr: string }> {
  const childProcess = exec(command);
  if (!childProcess.child.stdin) {
    throw new Error(`couldn't write to stdin of command: ${command}`);
  }
  childProcess.child.stdin.end(input);
  return childProcess;
}
