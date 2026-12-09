import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Inputs } from './types';
import { runEslint } from './eslint';

const inputs = vi.hoisted(() => ({}) as Inputs);
const mocks = vi.hoisted(() => ({
  exec: vi.fn(),
  getFiles: vi.fn(),
}));

vi.mock('./inputs', () => ({ default: inputs }));
vi.mock('./get-files', () => ({ default: mocks.getFiles }));
vi.mock('@actions/exec', () => ({ exec: mocks.exec }));
vi.mock('@actions/core', () => ({ notice: vi.fn(), info: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();

  Object.assign(inputs, {
    token: 'token',
    annotations: true,
    eslintArgs: ['--quiet'],
    workingDirectory: 'app',
    extensions: ['js'],
    ignorePath: '',
    ignorePatterns: [],
    allFiles: false,
    packageManager: 'npm',
  } satisfies Inputs);
});

describe('runEslint', () => {
  it('passes eslint args before files, separated by --', async () => {
    mocks.getFiles.mockResolvedValue(['a.js', 'b.js']);

    await runEslint();

    expect(mocks.exec).toHaveBeenCalledWith('npx', ['eslint', '--quiet', '--', 'a.js', 'b.js'], {
      cwd: 'app',
    });
  });

  it('keeps files named like flags after the -- separator', async () => {
    mocks.getFiles.mockResolvedValue(['legit.js', '--format=./evil.js']);

    await runEslint();

    const args = mocks.exec.mock.calls[0][1] as string[];
    expect(args.indexOf('--format=./evil.js')).toBeGreaterThan(args.indexOf('--'));
  });

  it('uses the project eslint with pnpm exec', async () => {
    inputs.packageManager = 'pnpm';
    mocks.getFiles.mockResolvedValue(['a.js']);

    await runEslint();

    expect(mocks.exec).toHaveBeenCalledWith('pnpm', ['exec', 'eslint', '--quiet', '--', 'a.js'], {
      cwd: 'app',
    });
  });

  it('does not run eslint when there are no files', async () => {
    mocks.getFiles.mockResolvedValue([]);

    await runEslint();

    expect(mocks.exec).not.toHaveBeenCalled();
  });
});
