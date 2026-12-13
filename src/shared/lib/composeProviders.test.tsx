import { render, screen } from '@testing-library/react-native'
import { Text } from 'react-native'

import { composeProviders, provide } from '@/shared/lib/composeProviders'
import { createDependency } from '@/shared/lib/createDependency'

const [NameProvider, useName] = createDependency<{ name: string }>('Name')
const [CountProvider, useCount] = createDependency<{ count: number }>('Count')

function Probe() {
  const { name } = useName()
  const { count } = useCount()
  return <Text>{`${name}:${count}`}</Text>
}

describe('composeProviders', () => {
  it('一覧のすべての受け口に値を渡す', async () => {
    await render(
      <>
        {composeProviders(
          [provide(NameProvider, { name: 'pikachu' }), provide(CountProvider, { count: 3 })],
          <Probe />,
        )}
      </>,
    )

    expect(screen.getByText('pikachu:3')).toBeOnTheScreen()
  })

  it('先頭が外側になる(同じ受け口なら、後ろの値が内側で使われる)', async () => {
    await render(
      <>
        {composeProviders(
          [
            provide(NameProvider, { name: 'outer' }),
            provide(CountProvider, { count: 1 }),
            provide(NameProvider, { name: 'inner' }),
          ],
          <Probe />,
        )}
      </>,
    )

    expect(screen.getByText('inner:1')).toBeOnTheScreen()
  })
})
