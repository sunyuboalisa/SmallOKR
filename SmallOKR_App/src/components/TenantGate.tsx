import React, {useContext, useEffect, useState} from 'react';
import {ActivityIndicator, ScrollView, Text, TextInput, TouchableOpacity, View, StyleSheet} from 'react-native';
import axios from 'axios';
import {UserContext, UserDispatchContext} from '../state/UserContext';
import {ThemeContext} from '../state/ThemeContext';
import {userServiceUrl} from '../common/ApiConfig';



export const SwitchSpace = React.createContext<(() => void) | null>(null);

export function ProfileSpaceButton() {
  const switchSpace = useContext(SwitchSpace);
  const {userInfo} = useContext(UserContext);
  const colors = useContext(ThemeContext)?.theme.colors;
  if (!switchSpace) return null;
  const name = userInfo.tenantName || '当前空间';
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`切换空间，当前为${name}`}
      onPress={switchSpace}
      style={{minHeight: 44, maxWidth: '100%', justifyContent: 'center'}}
    >
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 8,
        backgroundColor: colors?.card, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 7}}>
        <Text numberOfLines={1} style={{flexShrink: 1, fontSize: 13, color: colors?.placeholder}}>{name}</Text>
        <Text style={{color: colors?.placeholder}}>⌄</Text>
      </View>
    </TouchableOpacity>
  );
}

type Tenant = {id: string; name: string; enabled: boolean; role: string};
function accountPayload(value: any) {
  if (value && typeof value === 'object' && 'code' in value) {
    if (String(value.code) !== '200') throw new Error('Account request failed');
    return value.data;
  }
  return value;
}

function isTenant(value: any): value is Tenant {
  return typeof value?.id === 'string' && value.id.length > 0 &&
    typeof value.name === 'string' && typeof value.enabled === 'boolean' &&
    typeof value.role === 'string';
}

export const CurrentSpace = React.createContext<Tenant | undefined>(undefined);
export default function TenantGate({children}: {children: React.ReactNode}) {
  const {userInfo} = useContext(UserContext);
  const dispatch = useContext(UserDispatchContext);
  const theme = useContext(ThemeContext)?.theme;
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    setLoading(true);setReady(false);setTenants([]);setError('');
    const client = axios.create({baseURL: userServiceUrl, timeout: 15000, headers: {Authorization: `Bearer ${userInfo.token}`}});
    (async () => {
      try {
        // The membership endpoint authenticates independently of capability discovery.
        let legacyCandidate = false;
        try {
          const {data} = await client.get('/api/v1/user/tenancy');
          const capability = accountPayload(data);
          if (capability?.enabled === false) {
            if (alive) setReady(true);
            return;
          }
        } catch (failure) {
          if (!axios.isAxiosError(failure)) throw failure;
          const status = failure.response?.status;
          if (status === 401 || status === 403) throw failure;
          legacyCandidate = status === 404;
        }
        if (!alive) return;
        let list;
        try {
          const response = await client.get('/api/v1/user/tenants');
          list = accountPayload(response.data);
        } catch (failure) {
          // Only legacy installations lack both routes.
          if (legacyCandidate && axios.isAxiosError(failure) && failure.response?.status === 404) {
            if (alive) setReady(true);
            return;
          }
          throw failure;
        }
        if (!Array.isArray(list) || !list.every(isTenant)) {
          throw new Error('Invalid tenant list');
        }
        const active = list.filter(tenant => tenant.enabled);
        if (alive) {
          setTenants(active);
          setReady(Boolean(userInfo.tenantId && active.some(tenant => tenant.id === userInfo.tenantId)));
        }
      } catch (failure) {
        if (!alive) return;
        const status = axios.isAxiosError(failure) ? failure.response?.status : undefined;
        if (status === 401) {
          dispatch({type: 'Logout', reason: '工作空间未通过身份验证，请重新登录。'});
        }
        else if (status === 403) setError('没有读取空间的权限，请联系管理员检查租户授权');
        else setError(status ? `无法获取空间列表（HTTP ${status}），请刷新重试` : '无法读取空间列表，请检查网络或服务响应后刷新');
      } finally {if (alive) setLoading(false);}
    })();
    return () => {alive = false;};
  }, [userInfo.namespaceUrl, userInfo.token, userInfo.tenantId, attempt, dispatch]);
  const choose = async (tenant: Tenant) => {
    setLoading(true);setError('');
    try {
      const response = await axios.post(`${userServiceUrl}/api/v1/user/tenants/${encodeURIComponent(tenant.id)}/token`, {}, {timeout: 15000, headers: {Authorization: `Bearer ${userInfo.token}`}});
      const grant = accountPayload(response.data);
      if (typeof grant?.access_token !== 'string' || !grant.access_token.trim() ||
          (grant.tenant_id != null && grant.tenant_id !== tenant.id)) throw new Error('Invalid tenant grant');
      dispatch({type: 'Login', user: {...userInfo, token: grant.access_token, tenantId: tenant.id, tenantName: tenant.name}});
    } catch {setError('无法进入该租户，请检查成员资格');setLoading(false);}
  };
  const create = async () => {
    if (!name.trim()) return;
    setLoading(true);setError('');
    try {
      const response = await axios.post(`${userServiceUrl}/api/v1/user/tenants`, {name: name.trim()}, {timeout: 15000, headers: {Authorization: `Bearer ${userInfo.token}`}});
      const id = accountPayload(response.data)?.tenantId;
      if (typeof id !== 'string' || !id) throw new Error('Invalid tenant ID');
      await choose({id, name: name.trim(), enabled: true, role: 'OWNER'});
    } catch {setError('创建租户失败，请稍后重试');setLoading(false);}
  };
  if (loading) return <View style={styles.center}><ActivityIndicator/><Text>正在加载空间…</Text></View>;
  if (ready) {
    return (
      <SwitchSpace.Provider value={userInfo.tenantId ? () => setReady(false) : null}>
        <CurrentSpace.Provider value={tenants.find(t => t.id === userInfo.tenantId)}>
          <View style={{flex: 1}}>{children}</View>
        </CurrentSpace.Provider>
      </SwitchSpace.Provider>
    );
  }
  return <ScrollView contentContainerStyle={[styles.container, {backgroundColor: theme?.colors.background}]}>
    <Text style={[styles.title, {color: theme?.colors.text}]}>选择工作空间</Text>
    <Text style={{color: theme?.colors.text}}>不同空间的目标和待办相互独立。</Text>
    {tenants.map(tenant => <TouchableOpacity accessibilityRole="button" key={tenant.id} style={styles.card} onPress={() => choose(tenant)}><Text style={{color: theme?.colors.text}}>{tenant.name} · {tenant.role}</Text></TouchableOpacity>)}
    {!error && tenants.length === 0 ? <><Text style={{color: theme?.colors.text}}>还没有可用空间。你可以创建，或在网页管理端接受邀请。</Text><TextInput accessibilityLabel="空间名称" style={[styles.card, {color: theme?.colors.text}]} placeholder="新空间名称" value={name} onChangeText={setName}/><TouchableOpacity accessibilityRole="button" style={styles.card} onPress={create}><Text style={{color: theme?.colors.primary}}>创建空间</Text></TouchableOpacity></> : null}
    {error ? <Text style={styles.error}>{error}</Text> : null}
    <TouchableOpacity accessibilityRole="button" style={styles.card} onPress={() => setAttempt(value => value + 1)}><Text style={{color: theme?.colors.primary}}>刷新</Text></TouchableOpacity>
    <TouchableOpacity accessibilityRole="button" style={styles.card} onPress={() => dispatch({type: 'Logout'})}><Text style={{color: theme?.colors.primary}}>退出登录</Text></TouchableOpacity>
  </ScrollView>;
}
const styles = StyleSheet.create({container: {width:"100%",maxWidth:640,alignSelf:"center",flexGrow: 1, padding: 24, gap: 14}, center: {flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12}, title: {fontSize: 23, fontWeight: '600'}, card: {borderWidth: StyleSheet.hairlineWidth, borderColor: '#888', borderRadius: 10, padding: 16}, error: {color: '#b42318'}});
