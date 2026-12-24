import { loadAsync } from 'expo-font'
import { services } from 'blood-native'
import 'blood-native/entry'

services.add('fonts', { load: () => loadAsync({ Anton: require('./assets/Anton.ttf') }) })
