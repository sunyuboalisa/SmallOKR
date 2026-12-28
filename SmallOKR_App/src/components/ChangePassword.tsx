import React, { useContext, useRef, useState, useEffect } from 'react';
import {
  Alert,
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { UserContext, UserDispatchContext } from '../state/UserContext';
import { useTheme } from '../state/ThemeContext';
import useUserService from '../service/UserService';
import { AccountPage, accountStyles as shared } from './AccountPage';

const fields = [
  { key: 'current', label: '当前密码', hint: '请输入当前密码' },
  { key: 'next', label: '新密码', hint: '至少 8 个字符' },
  { key: 'confirm', label: '确认新密码', hint: '请再次输入新密码' },
] as const;
const empty = { current: '', next: '', confirm: '' };
type Errors = Partial<typeof empty>;
function validate({ current, next, confirm }: typeof empty) {
  const errors: Errors = {};
  if (!current) errors.current = '请输入当前密码';
  const characters = Array.from(next);
  const bytes = characters.reduce((size, char) => {
    const point = char.codePointAt(0)!;
    return size + (point < 128 ? 1 : point < 2048 ? 2 : point < 65536 ? 3 : 4);
  }, 0);
  if (!next.trim()) errors.next = '请输入新密码';
  else if (characters.length < 8) errors.next = '新密码至少需要 8 个字符';
  else if (bytes > 72)
    errors.next = '新密码过长，请控制在 72 个 UTF-8 字节以内';
  else if (next === current) errors.next = '新密码不能与当前密码相同';
  if (!confirm) errors.confirm = '请再次输入新密码';
  else if (next !== confirm) errors.confirm = '两次输入的新密码不一致';
  return errors;
}

export default function ChangePasswordScreen() {
  const { changePassword } = useUserService();
  const { userInfo } = useContext(UserContext);
  const dispatch = useContext(UserDispatchContext);
  const {
    theme: { colors, dark },
  } = useTheme();
  const focused = useIsFocused();
  const [values, setValues] = useState(empty);
  const [shown, setShown] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const [checked, setChecked] = useState(false);
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const inputs = useRef<(TextInput | null)[]>([]);
  const errors: Errors = checked ? validate(values) : {};
  const warning = { color: dark ? '#ff9e9e' : '#bd293b' };
  useEffect(() => {
    if (!focused) {
      setShown({ current: false, next: false, confirm: false });
      setValues(empty);
      setChecked(false);
      setFailure('');
    }
  }, [focused]);
  async function submit() {
    if (submitting.current) return;
    setChecked(true);
    const issues = validate(values);
    const index = fields.findIndex(field => issues[field.key]);
    if (index !== -1) {
      inputs.current[index]?.focus();
      return;
    }
    submitting.current = true;
    setBusy(true);
    setFailure('');
    let success = false;
    try {
      const { status, data } = await changePassword({
        username: userInfo.username,
        currentPassword: values.current,
        newPassword: values.next,
      });
      if (
        status !== 200 ||
        String(data?.code) !== '200' ||
        data.data !== true
      ) {
        setFailure('密码未修改，请检查当前密码后重试。');
        return;
      }
      success = true;
      setValues(empty);
      setChecked(false);
      Alert.alert(
        '密码已修改',
        '请使用新密码重新登录。',
        [{ text: '重新登录', onPress: () => dispatch({ type: 'Logout' }) }],
        { cancelable: false },
      );
    } catch {
      setFailure('未能确认修改结果，请检查网络后重试。');
    } finally {
      if (!success) {
        submitting.current = false;
        setBusy(false);
      }
    }
  }
  return (
    <AccountPage>
      <Text style={[shared.title, { color: colors.placeholder }]}>
        账号安全
      </Text>
      <View style={[shared.panel, { backgroundColor: colors.card }]}>
        {fields.map(({ key, label, hint }, i) => {
          const visible = focused && shown[key];
          return (
            <View
              key={key}
              style={[
                styles.field,
                i > 0 && styles.divider,
                { borderColor: dark ? '#39435a' : '#dce2f0' },
              ]}
            >
              <Text style={[shared.label, { color: colors.placeholder }]}>
                {label}
              </Text>
              <View style={styles.inputRow}>
                <TextInput
                  ref={node => {
                    inputs.current[i] = node;
                  }}
                  accessibilityLabel={label}
                  placeholder={hint}
                  placeholderTextColor={colors.placeholder}
                  autoComplete={
                    key === 'current' ? 'current-password' : 'new-password'
                  }
                  secureTextEntry={!visible}
                  autoCorrect={false}
                  autoCapitalize="none"
                  editable={!busy}
                  value={values[key]}
                  onChangeText={text => {
                    setFailure('');
                    setValues(old => ({ ...old, [key]: text }));
                  }}
                  style={[styles.input, { color: colors.text }]}
                  returnKeyType={key === 'confirm' ? 'done' : 'next'}
                  onSubmitEditing={() =>
                    key === 'confirm'
                      ? submit()
                      : inputs.current[i + 1]?.focus()
                  }
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={(visible ? '隐藏' : '显示') + label}
                  style={shared.action}
                  disabled={busy}
                  onPress={() =>
                    setShown(old => ({ ...old, [key]: !old[key] }))
                  }
                >
                  <Icon
                    name={visible ? 'eye-off-outline' : 'eye-outline'}
                    color={colors.placeholder}
                    size={21}
                  />
                </Pressable>
              </View>
              {!!errors[key] && (
                <Text
                  accessibilityRole="alert"
                  style={[styles.message, warning]}
                >
                  {errors[key]}
                </Text>
              )}
            </View>
          );
        })}
      </View>
      {!!failure && (
        <Text accessibilityRole="alert" style={[styles.note, warning]}>
          {failure}
        </Text>
      )}
      <Text style={[styles.note, { color: colors.placeholder }]}>
        修改成功后，请使用新密码重新登录。
      </Text>
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        accessibilityState={{ disabled: busy, busy }}
        onPress={submit}
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: colors.primary },
          (pressed || busy) && shared.pressed,
        ]}
      >
        <Text style={[styles.buttonText, { color: dark ? '#111626' : '#fff' }]}>
          {busy ? '正在修改…' : '确认修改'}
        </Text>
      </Pressable>
    </AccountPage>
  );
}
const styles = StyleSheet.create({
  field: { marginHorizontal: 18, paddingTop: 14, paddingBottom: 6 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: {
    flex: 1,
    minWidth: 0,
    fontSize: 16,
    paddingVertical: 10,
    paddingHorizontal: 0,
    minHeight: 44,
  },
  message: { fontSize: 13, marginBottom: 8 },
  note: { fontSize: 13, lineHeight: 20, marginHorizontal: 4, marginTop: 12 },
  button: {
    marginTop: 20,
    minHeight: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontSize: 16, fontWeight: '600' },
});
