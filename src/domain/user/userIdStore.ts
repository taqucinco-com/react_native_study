export interface UserIdStore {
  get(): Promise<string | null>
  set(userId: string): Promise<void>
}
