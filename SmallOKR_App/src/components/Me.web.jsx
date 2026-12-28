import React, { useContext, useState } from 'react';
import { UserContext, UserDispatchContext } from '../state/UserContext';
import { useTheme } from '../state/ThemeContext';
import { SwitchSpace } from './TenantGate';
import { DesktopPage } from './DesktopPage';
import Ionicons from 'react-native-vector-icons/Ionicons';

export default function Me({ navigation }) {
  const { userInfo } = useContext(UserContext);
  const dispatch = useContext(UserDispatchContext);
  const { theme, toggleTheme } = useTheme();
  const switchSpace = useContext(SwitchSpace);
  const [leaving, setLeaving] = useState(false);
  return (
    <DesktopPage title="个人设置" variant="preferences">
      <section className="sheet account">
        <div className="initial">
          {Array.from(userInfo.username || '?')[0].toUpperCase()}
        </div>
        <div>
          <h2>{userInfo.username}</h2>
          {switchSpace && <small>{userInfo.tenantName || '当前空间'}</small>}
        </div>
        <button
          className="outline"
          onClick={() => navigation.navigate('PersonalInfo')}
        >
          个人信息
        </button>
      </section>
      <div className="settings-grid">
        <section className="sheet">
          <h2>
            <Ionicons name="person-outline" size={18} color="currentColor" />
            账号与空间
          </h2>
          {switchSpace && (
            <div className="setting">
              <span>工作空间</span>
              <button onClick={switchSpace}>切换空间</button>
            </div>
          )}
          <div className="setting">
            登录密码
            <button onClick={() => navigation.navigate('ChangePassword')}>
              修改密码
            </button>
          </div>
          <div className="setting">
            {leaving ? (
              <>
                <button onClick={() => setLeaving(false)}>取消</button>
                <button
                  className="danger"
                  onClick={() => dispatch({ type: 'Logout' })}
                >
                  确认退出
                </button>
              </>
            ) : (
              <button className="danger" onClick={() => setLeaving(true)}>
                退出登录
              </button>
            )}
          </div>
        </section>
        <section className="sheet">
          <h2>
            <Ionicons name="options-outline" size={18} color="currentColor" />
            偏好与分析
          </h2>
          <div className="setting">
            外观
            <div className="view-switch">
              {['浅色', '深色'].map((label, i) => (
                <button
                  key={label}
                  aria-pressed={theme.dark === !!i}
                  onClick={() => {
                    if (theme.dark !== !!i) toggleTheme();
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="setting">
            行为分析
            <button onClick={() => navigation.navigate('BehaviorAnalysis')}>
              查看报告
            </button>
          </div>
        </section>
      </div>
    </DesktopPage>
  );
}
