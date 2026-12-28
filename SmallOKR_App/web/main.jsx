import { AppRegistry, Alert } from 'react-native';
import App from '../App';
import './style.css';

Alert.alert = (title, message, buttons) => {
  window.alert([title, message].filter(Boolean).join('\n'));
  buttons?.[0]?.onPress?.();
};
AppRegistry.registerComponent('SmallOKR', () => App);
AppRegistry.runApplication('SmallOKR', {
  rootTag: document.getElementById('root'),
});
