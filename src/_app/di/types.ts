import type { PokeBallReader } from '@/entities/pokeball'
import type { PokemonRepository } from '@/entities/pokemon'
import type { PokeBallUseCase } from '@/features/pokeball'
import type { SyncPokeBallWidget } from '@/features/sync-widget'
import type { BatteryReader } from '@/shared/device'
import type { RegisterUser } from '@/usecase/user/registerUserUseCase'

/** 組み立て結果。query は読み取り用の port、command は usecase */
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
