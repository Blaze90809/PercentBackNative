// Fallback for using MaterialIcons on Android and web.

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SymbolViewProps, SymbolWeight } from 'expo-symbols';
import { ComponentProps } from 'react';
import { type ColorValue, type StyleProp, type TextStyle } from 'react-native';

type SFSymbolName = Extract<SymbolViewProps['name'], string>;
type MaterialIconName = ComponentProps<typeof MaterialIcons>['name'];

/**
 * Add your SF Symbols to Material Icons mappings here.
 * - see Material Icons in the [Icons Directory](https://icons.expo.fyi).
 * - see SF Symbols in the [SF Symbols](https://developer.apple.com/sf-symbols/) app.
 */
const MAPPING = {
  'house.fill': 'home',
  'paperplane.fill': 'send',
  'chevron.left.forwardslash.chevron.right': 'code',
  'chevron.left': 'chevron-left',
  'chevron.right': 'chevron-right',
  'chevron.down': 'keyboard-arrow-down',
  'plus.circle.fill': 'add-circle',
  'list.bullet': 'format-list-bulleted',
  'chart.xyaxis.line': 'show-chart',
  'rectangle.portrait.and.arrow.right': 'logout',
  'person.crop.circle': 'account-circle',
  'doc.text': 'description',
  trash: 'delete-outline',
  pencil: 'edit',
  magnifyingglass: 'search',
  calendar: 'calendar-today',
  'arrow.up': 'arrow-upward',
  'arrow.down': 'arrow-downward',
  'xmark.circle.fill': 'cancel',
} as const satisfies Partial<Record<SFSymbolName, MaterialIconName>>;

export type IconSymbolName = keyof typeof MAPPING;

/**
 * An icon component that uses native SF Symbols on iOS, and Material Icons on Android and web.
 * This ensures a consistent look across platforms, and optimal resource usage.
 * Icon `name`s are based on SF Symbols and require manual mapping to Material Icons.
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: ColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  const resolvedColor = typeof color === 'number' ? undefined : (color ?? undefined);
  return <MaterialIcons color={resolvedColor} size={size} name={MAPPING[name]} style={style} />;
}
