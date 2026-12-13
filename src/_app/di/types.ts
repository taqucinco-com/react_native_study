import type { PokeBallReader } from '@/entities/pokeball'
import type { PokemonRepository } from '@/entities/pokemon'
import type { PokeBallUseCase } from '@/features/pokeball'
import type { RegisterUser } from '@/features/register-user'
import type { SyncPokeBallWidget } from '@/features/sync-widget'
import type { BatteryReader } from '@/shared/device'

/** 組み立て結果。query は読み取り用の repository、command は usecase */
export type Container = {
  // query
  pokemonRepository: PokemonRepository
  pokeBallReader: PokeBallReader
  batteryReader: BatteryReader
  // command
  pokeBall: PokeBallUseCase
  syncPokeBallWidget: SyncPokeBallWidget
  registerUser: RegisterUser
}
