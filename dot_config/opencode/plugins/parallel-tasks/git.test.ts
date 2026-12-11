import { expect, test } from "bun:test"
import { execFileSync } from "node:child_process"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { WorktreeLocationError } from "./dispatch.js"
import { prepareGitWorktrees } from "./git.js"

/** Runs noninteractive Git commands only in the disposable fixture. */
function git(directory: string, ...args: string[]) {
  return execFileSync("git", ["-C", directory, ...args], { encoding: "utf8" }).trim()
}

test("provisions a named branch at committed HEAD and retains handles for a missing subdirectory", async () => {
  const temp = await mkdtemp(join(tmpdir(), "parallel-tasks-test-"))
  try {
    const repo = join(temp, "repo")
    const pkg = join(repo, "packages", "app")
    const base = join(temp, "workers")
    const signal = new AbortController().signal
    await mkdir(pkg, { recursive: true })
    git(repo, "init", "-q")
    git(repo, "config", "core.hooksPath", "/dev/null")
    await writeFile(join(pkg, "label"), "committed")
    git(repo, "add", ".")
    git(repo, "-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "--no-gpg-sign", "-qm", "fixture")
    await writeFile(join(pkg, "label"), "uncommitted")

    const provision = await prepareGitWorktrees(pkg, signal, base)
    const tree = await provision("Check labels", signal)
    expect(tree.location).toBe(join(tree.directory, "packages", "app"))
    expect(git(tree.location, "symbolic-ref", "--short", "HEAD")).toBe(tree.branch)
    expect(git(tree.location, "rev-parse", "HEAD")).toBe(git(repo, "rev-parse", "HEAD"))
    expect(await readFile(join(tree.location, "label"), "utf8")).toBe("committed")

    const missing = join(repo, "untracked")
    await mkdir(missing)
    const provisionMissing = await prepareGitWorktrees(missing, signal, base)
    const error = await provisionMissing("Missing package", signal).catch((cause: unknown) => cause)
    expect(error).toBeInstanceOf(WorktreeLocationError)
    if (error instanceof WorktreeLocationError) {
      expect(git(error.directory, "symbolic-ref", "--short", "HEAD")).toBe(error.branch)
    }
  } finally {
    await rm(temp, { recursive: true, force: true })
  }
})
