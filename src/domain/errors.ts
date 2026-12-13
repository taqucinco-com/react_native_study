export class PokeBallFullError extends Error {
  constructor(readonly capacity: number) {
    super(`モンスターボールへの捕獲は${capacity}匹までです。`)
    this.name = 'PokeBallFullError'
  }
}
