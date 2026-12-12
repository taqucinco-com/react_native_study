/** SQL は実行せず、呼び出しを記録する。SQL が実機で正しく動くかは E2E で確かめる */
export function createFakeDatabase({
  userVersion = 0,
  rows = [],
}: { userVersion?: number | null; rows?: unknown[] } = {}) {
  return {
    getFirstAsync: jest
      .fn()
      .mockResolvedValue(userVersion === null ? null : { user_version: userVersion }),
    getAllAsync: jest.fn().mockResolvedValue(rows),
    execAsync: jest.fn().mockResolvedValue(undefined),
    runAsync: jest.fn().mockResolvedValue(undefined),
  }
}
