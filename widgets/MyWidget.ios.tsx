import { Text, VStack } from '@expo/ui/swift-ui'
import { containerBackground, font, foregroundStyle } from '@expo/ui/swift-ui/modifiers'
import { createWidget } from 'expo-widgets'

import type { MyWidgetProps } from './MyWidgetProps'

const MyWidget = (props: MyWidgetProps) => {
  'widget'
  const remaining = props.capacity - props.captured
  return (
    <VStack spacing={4} modifiers={[containerBackground('#E6F0FF', 'widget')]}>
      <Text modifiers={[font({ size: 13 }), foregroundStyle('#3C4A66')]}>捕獲したポケモン</Text>
      <Text modifiers={[font({ weight: 'bold', size: 32 }), foregroundStyle('#000000')]}>
        {`${props.captured} / ${props.capacity} 匹`}
      </Text>
      <Text modifiers={[font({ size: 13 }), foregroundStyle('#3C4A66')]}>
        {remaining > 0 ? `あと ${remaining} 匹つかまえられます` : 'ボールがいっぱいです'}
      </Text>
    </VStack>
  )
}

// 起動時の同期(SyncPokeBallWidget)で実際の数に更新するまでの、初期の表示。
// widgets/ は entities の値を読めない(型だけを使える)ので、上限は POKE_BALL_CAPACITY と同じ値を書く
export default createWidget('MyWidget', MyWidget, { captured: 0, capacity: 3 })
