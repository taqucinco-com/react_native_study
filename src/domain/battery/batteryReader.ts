export type BatteryReader = {
  /** 電池残量(0〜100)。端末から取得できない環境では null */
  getLevel(): Promise<number | null>
}
