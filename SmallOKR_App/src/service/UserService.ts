import { useApiService } from '../hooks/useApiService';
import {
  publishUserRegister,
  publishUserError,
} from '../common/EventBusPubSub';
import { useContext } from 'react';
import { UserDispatchContext } from '../state/UserContext';
import React from 'react';
import {userServiceUrl} from '../common/ApiConfig';

const useUserService = () => {
  const { get, sendRequest } = useApiService();
  const dispatch = useContext(UserDispatchContext);
  const userService = React.useMemo(() => {
    const send = (param: { email: string }) => {
      return sendRequest('post', '/api/v1/user/send', param);
    };

    const getProfile = async () => {
      const { data } = await get('/api/v1/user/profile', undefined, {
        showLoading: false,
      });
      const profile = data?.data;
      if (
        String(data?.code) !== '200' ||
        typeof profile?.username !== 'string' ||
        !profile.username.trim() ||
        (profile.email != null && typeof profile.email !== 'string')
      ) {
        throw new Error('个人信息加载失败');
      }
      return {
        username: profile.username as string,
        email: (profile.email?.trim() ?? '') as string,
      };
    };

    const login = (param: { username: string; password: string; totpCode?: string }) =>
      sendRequest('post', '/api/v1/user/signin', param);

    const logout = async () => {
      try {
        const response = await sendRequest('post', '/api/v1/user/logout');
        if (response.status === 200) {
          dispatch({ type: 'Logout' });
        }
        return response;
      } catch (error) {
        throw error;
      }
    };

    const signup = async (param: {
      username: string;
      password: string;
      email: string;
    }) => {
      try {
        const response = await sendRequest(
          'post',
          '/api/v1/user/signup',
          param,
        );
        publishUserRegister(param); // 注册成功，发布用户注册事件
        return response;
      } catch (error) {
        publishUserError('Signup failed'); // 发布用户错误事件
        throw error;
      }
    };

    const changePassword = async (param: {
      newPassword: string;
      username?: string;
      currentPassword?: string;
      code?: string;
      email?: string;
    }) => {
      try {
        const response = await sendRequest(
          'post',
          '/api/v1/user/change-password',
          param,
        );
        return response;
      } catch (error) {
        publishUserError('Password change failed'); // 发布用户错误事件
        throw error;
      }
    };

    const healthCheck = async (baseURL: string) => {
      try {
        // 显式拼接完整的 URL
        const fullUrl = `${userServiceUrl || baseURL}/api/v1/user/health`;
        const response = await get(fullUrl, {}, { baseURL: '' });
        if (response.status === 200) {
          return true;
        } else {
          return false;
        }
      } catch (error) {
        return false;
      }
    };

    return {
      send,
      login,
      getProfile,
      logout,
      signup,
      changePassword,
      healthCheck,
    };
  }, [get, sendRequest, dispatch]);

  return userService;
};

export default useUserService;
