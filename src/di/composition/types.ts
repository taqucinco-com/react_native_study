import type { BatteryReader } from '@/domain/battery/batteryReader'
import type { PokeBallReader } from '@/domain/pokeball/pokeBallRepository'
import type { PokemonRepository } from '@/domain/pokemon/pokemonRepository'
import type { PokeBallUseCase } from '@/usecase/pokeball/pokeBallUseCase'
import type { SyncPokeBallWidget } from '@/usecase/pokeball/syncPokeBallWidgetUseCase'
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
