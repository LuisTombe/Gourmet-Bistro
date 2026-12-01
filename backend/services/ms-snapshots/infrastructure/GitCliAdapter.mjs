import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

/**
 * Adaptador Secundario (Git CLI) para lectura del historial de commits y rama activa.
 */
export class GitCliAdapter {
  async readInfo() {
    try {
      const [{ stdout: branchOut }, { stdout: hashOut }, { stdout: logOut }] = await Promise.all([
        execFileAsync('git', ['rev-parse', '--abbrev-ref', 'HEAD']),
        execFileAsync('git', ['rev-parse', '--short', 'HEAD']),
        execFileAsync('git', ['log', '-n', '10', '--pretty=format:%h|%an|%aI|%s']),
      ]);
      const commits = logOut
        .split(/\r?\n/)
        .filter(Boolean)
        .map((line) => {
          const [hash, author, date, ...msg] = line.split('|');
          return { hash, author, date, message: msg.join('|') };
        });
      return {
        branch: branchOut.trim() || 'local',
        headHash: hashOut.trim() || 'local',
        commits,
      };
    } catch {
      return { branch: 'local', headHash: 'local', commits: [] };
    }
  }
}
