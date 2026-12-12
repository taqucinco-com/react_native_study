import { Image as RNImage, type ImageStyle, type StyleProp } from 'react-native'

type Props = {
  source?: string | null
  style?: StyleProp<ImageStyle>
  contentFit?: 'contain' | 'cover' | 'fill' | 'none' | 'scale-down'
}

/**
 * expo-image は expo-modules-core を読み込み、dev サーバーの依存の事前バンドルが失敗する。
 * 画面が使う分だけを、react-native-web の Image で描く。
 */
export function Image({ source, style, contentFit = 'cover' }: Props) {
  if (!source) return <RNImage style={style} />
  const resizeMode =
    contentFit === 'fill' ? 'stretch' : contentFit === 'contain' ? 'contain' : 'cover'
  return <RNImage source={{ uri: source }} style={style} resizeMode={resizeMode} />
}
