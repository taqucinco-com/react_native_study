import { Text, VStack } from '@expo/ui/swift-ui'
import { containerBackground, font, foregroundStyle } from '@expo/ui/swift-ui/modifiers'
import { createWidget, type WidgetEnvironment } from 'expo-widgets'

type MyWidgetProps = {
  count: number
}

const MyWidget = (props: MyWidgetProps, environment: WidgetEnvironment) => {
  'widget'
  return (
    <VStack modifiers={[containerBackground('#E6F0FF', 'widget')]}>
      <Text modifiers={[font({ weight: 'bold', size: 16 }), foregroundStyle('#000000')]}>
        Count: {props.count}
      </Text>
      <Text>Family: {environment.widgetFamily}</Text>
    </VStack>
  )
}

export default createWidget('MyWidget', MyWidget, { count: 0 })
