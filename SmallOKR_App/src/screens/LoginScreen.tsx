import { AuthLayout } from '../components/AuthLayout';
import React, { useContext, useEffect, useState } from 'react';
import {
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  View,
} from 'react-native';
import { UserContext, UserDispatchContext } from '../state/UserContext';
import useUserService from '../service/UserService';
import { MyStackScreenProps } from '../common/NativeScreenTypes';
import { useTheme } from '../state/ThemeContext';
import { AppConfigContext } from '../state/AppConfigContext';
export const LoginScreen = ({ navigation }: MyStackScreenProps<'Login'>) => {
  const { theme } = useTheme();
  const inputStyle = [
    styles.input,
    {
      color: theme.colors.text,
      borderColor: theme.dark ? '#485167' : '#d6ddeb',
      backgroundColor: theme.dark ? '#202637' : '#f8faff',
    },
  ];
  const keyboardAppearance = theme.dark ? 'dark' : 'light';
  const userService = useUserService();
  const userContext = useContext(UserContext);
  const dispatch = useContext(UserDispatchContext);
  const { rememberMe } = useContext(AppConfigContext);
  const rememberedUsername = rememberMe ? userContext.userInfo.username : '';
  const [usernameInput, setUsernameInput] = useState<string>();
  const username = usernameInput ?? rememberedUsername;
  const [visible, setVisible] = useState(false);
  const [password, setPassword] = useState('');
  const [namespaceUrl, setNamespaceUrl] = useState(
    userContext.userInfo?.namespaceUrl || '',
  );
  const [error, setError] = useState(userContext.sessionError || '');
  const [errorNamespace, setErrorNamespace] = useState('');

  const handleLogin = async () => {
    setError('');
    try {
      // 1. 健康检查
      const resCheck = await userService.healthCheck(namespaceUrl);

      if (!resCheck) {
        setErrorNamespace('无法连接到服务器，请检查空间地址是否正确');
        return;
      } else {
        setErrorNamespace('');
      }

      // 2. 登录
      const res = await userService.login({
        username: username,
        password: password,
      });
      if (String(res.data.code) === '200' && typeof res.data.data === 'string' && res.data.data.trim()) {
        const token = res.data.data;
        // 3. 更新 Context
        dispatch({
          type: 'Login',
          user: {
            username,
            password: '',
            token,
            namespaceUrl,
            status: 'online',
          },
        });
      } else {
        setError('用户名或密码错误');
      }
    } catch {
      setError('登录失败，请稍后重试');
    }
  };

  const handleRegister = () => {
    navigation.navigate('Register');
  };

  const handleForgotPassword = () => {
    navigation.navigate('ForgotPassword');
  };

  useEffect(() => {
    setNamespaceUrl(userContext.userInfo?.namespaceUrl || '');
  }, [userContext.userInfo?.namespaceUrl]);

  return (
    <AuthLayout>
      <Text
        style={{
          fontSize: 28,
          fontWeight: '700',
          color: theme.colors.text,
          marginBottom: 24,
        }}
      >
        登录账号
      </Text>
      <Text style={[styles.label, { color: theme.colors.text }]}>用户名</Text>
      <TextInput
        accessibilityLabel="用户名"
        autoCapitalize="none"
        autoComplete="username"
        style={inputStyle}
        placeholder="用户名"
        placeholderTextColor={theme.colors.placeholder}
        keyboardAppearance={keyboardAppearance}
        onChangeText={setUsernameInput}
        value={username}
      />
      <View style={styles.passwordActions}>
        <Text style={[styles.label, { color: theme.colors.text }]}>密码</Text>
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={handleForgotPassword}
        >
          <Text style={{ color: theme.colors.primary }}>忘记密码？</Text>
        </Pressable>
      </View>
      <View>
        <TextInput
          accessibilityLabel="密码"
          autoCapitalize="none"
          autoComplete="current-password"
          style={[inputStyle, { paddingRight: 62 }]}
          placeholder="密码"
          placeholderTextColor={theme.colors.placeholder}
          keyboardAppearance={keyboardAppearance}
          onChangeText={text => setPassword(text)}
          value={password}
          secureTextEntry={!visible}
        />
        <Pressable
          accessibilityRole="button"
          onPress={() => setVisible(v => !v)}
          style={{
            position: 'absolute',
            right: 0,
            top: 0,
            height: 48,
            width: 60,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ color: theme.colors.primary }}>
            {visible ? '隐藏' : '显示'}
          </Text>
        </Pressable>
      </View>
      {error ? (
        <Text style={[styles.error, { color: theme.colors.error }]}>
          {error}
        </Text>
      ) : null}
      <Text style={[styles.label, { color: theme.colors.text }]}>空间地址</Text>
      <TextInput
        accessibilityLabel="空间地址"
        autoCapitalize="none"
        style={inputStyle}
        placeholder="空间地址"
        onSubmitEditing={handleLogin}
        returnKeyType="go"
        placeholderTextColor={theme.colors.placeholder}
        keyboardAppearance={keyboardAppearance}
        onChangeText={text => {
          setNamespaceUrl(text);
          dispatch({
            type: 'UpdateNamespaceUrl',
            namespaceUrl: text,
          });
        }}
        value={namespaceUrl}
      />
      {errorNamespace ? (
        <Text style={[styles.error, { color: theme.colors.error }]}>
          {errorNamespace}
        </Text>
      ) : null}
      <TouchableOpacity
        accessibilityRole="button"
        onPress={handleLogin}
        style={styles.login}
      >
        <Text style={styles.loginText}>登录</Text>
      </TouchableOpacity>
      <TouchableOpacity
        accessibilityRole="button"
        style={{ alignItems: 'center', paddingVertical: 16 }}
        onPress={handleRegister}
      >
        <Text style={{ color: theme.colors.placeholder }}>
          还没有账号？{' '}
          <Text style={{ color: theme.colors.primary, fontWeight: '600' }}>
            注册账号
          </Text>
        </Text>
      </TouchableOpacity>
    </AuthLayout>
  );
};
const styles = StyleSheet.create({
  passwordActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  input: {
    height: 48,
    fontSize: 16,
    borderRadius: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    marginBottom: 18,
  },
  error: { marginBottom: 10 },
  login: {
    marginTop: 8,
    backgroundColor: '#4054dc',
    borderRadius: 10,
    minHeight: 48,
    justifyContent: 'center',
  },
  loginText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    color: 'white',
  },
});
export default LoginScreen;
