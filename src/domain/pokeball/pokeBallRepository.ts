import type { PokemonResource } from '@/entities/pokemon/@x/pokeball'

/** 読み取り(query)側に渡す port。書き込みはできない */
export interface PokeBallReader {
  getAll(): Promise<PokemonResource[]>
}

/** 書き込み(command)を行う usecase が使う port */
export interface PokeBallRepository extends PokeBallReader {
  insert(pokemon: PokemonResource): Promise<void>
  delete(name: string): Promise<void>
}
