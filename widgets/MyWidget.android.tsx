import { Column, Text } from '@expo/ui/jetpack-compose'
import { background, fillMaxSize, paddingAll } from '@expo/ui/jetpack-compose/modifiers'
import { createWidget } from 'expo-widgets'

import type { MyWidgetProps } from './MyWidgetProps'

// Android のウィジェットが使える部品と modifier は一部だけ(Column、Text、background、paddingAll など)。
// 色は modifier や Text の color で付ける
const MyWidget = (props: MyWidgetProps) => {
  'widget'
  const remaining = props.capacity - props.captured
  return (
    <Column modifiers={[fillMaxSize(), background('#E6F0FF'), paddingAll(12)]}>
      <Text color="#3C4A66" style={{ fontSize: 13 }}>
        捕獲したポケモン
      </Text>
      <Text color="#000000" style={{ fontSize: 32, fontWeight: 'bold' }}>
        {`${props.captured} / ${props.capacity} 匹`}
      </Text>
      <Text color="#3C4A66" style={{ fontSize: 13 }}>
        {remaining > 0 ? `あと ${remaining} 匹つかまえられます` : 'ボールがいっぱいです'}
      </Text>
    </Column>
  )
}

// 起動時の同期(SyncPokeBallWidget)で実際の数に更新するまでの、初期の表示。
// widgets/ は entities の値を読めない(型だけを使える)ので、上限は POKE_BALL_CAPACITY と同じ値を書く
export default createWidget('MyWidget', MyWidget, { captured: 0, capacity: 3 })
