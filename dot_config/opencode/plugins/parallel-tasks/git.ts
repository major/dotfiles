import { execFile } from "node:child_process"
import { randomUUID } from "node:crypto"
import { mkdir, realpath, stat } from "node:fs/promises"
import { homedir } from "node:os"
import { isAbsolute, join, relative, sep } from "node:path"
import { promisify } from "node:util"
import { errorMessage, METADATA_KEY, WorktreeLocationError } from "./dispatch.js"

const exec = promisify(execFile)

/** Resolves the source checkout and committed HEAD once, then provisions named worktrees on demand. */
export async function prepareGitWorktrees(
  directory: string,
  signal: AbortSignal,
  base = join(process.env.XDG_DATA_HOME || join(homedir(), ".local", "share"), "opencode", METADATA_KEY, "worktrees"),
) {
  signal.throwIfAborted()
  const source = await realpath(directory)
  const top = await exec("git", ["-C", source, "rev-parse", "--show-toplevel"], { encoding: "utf8", signal })
  const root = await realpath(top.stdout.replace(/\r?\n$/, ""))
  const subdir = relative(root, source)
  if (isAbsolute(subdir) || subdir === ".." || subdir.startsWith(`..${sep}`))
    throw new Error(`Session directory ${source} is not inside Git checkout ${root}`)
  const head = await exec("git", ["-C", root, "rev-parse", "--verify", "HEAD^{commit}"], { encoding: "utf8", signal })
  const commit = head.stdout.trim()
  signal.throwIfAborted()
  await mkdir(base, { recursive: true })
  const worktrees = await realpath(base)

  /** Creates a worktree on a unique, portable branch without using the raw title as a path. */
  return async (title: string, workerSignal: AbortSignal) => {
    workerSignal.throwIfAborted()
    const slug = title
      .replace(/[^A-Za-z0-9]+/g, "-")
      .replace(/^-/, "")
      .slice(0, 40)
      .replace(/-$/, "")
      .toLowerCase()
    const branch = `task-${slug || "work"}-${randomUUID()}`
    const directory = join(worktrees, branch)
    const location = join(directory, subdir)
    try {
      // Let an in-flight add finish so cancellation cannot leave Git midway through writing its worktree records.
      await exec("git", ["-C", root, "worktree", "add", "-q", "-b", branch, "--", directory, commit])
    } catch (error) {
      throw new Error(`Could not add worktree ${directory} on branch ${branch}: ${errorMessage(error)}`, { cause: error })
    }
    try {
      // A path changed in the committed tree may be missing or may redirect through a symlink.
      if (!(await stat(location)).isDirectory() || relative(directory, await realpath(location)) !== subdir)
        throw new Error("The committed worktree does not have the corresponding session directory")
    } catch (error) {
      throw new WorktreeLocationError(
        `Could not use session directory ${location} in worktree ${directory} on branch ${branch}: ${errorMessage(error)}`,
        directory,
        branch,
        error,
      )
    }
    return { directory, location, branch }
  }
}
